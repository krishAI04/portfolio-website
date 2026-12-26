// Moves the panda. Every frame starts from the still pose and adds offsets, so nothing drifts
// and the animations can be layered.
import * as THREE from 'three';
import { LID_OPEN } from './panda-model.js';

const LID_SHUT = 0.08;
const V = (x, y, z) => new THREE.Vector3(x, y, z);
const mix = (a, b, t) => a + (b - a) * t;
const smooth = t => t * t * (3 - 2 * t);

/** Pose-to-pose: `keys` is [[seconds, value], ...]; eases in and out between poses. */
export function track(keys, t) {
  if (t <= keys[0][0]) return keys[0][1];
  for (let i = 1; i < keys.length; i++) {
    const [t0, a] = keys[i - 1], [t1, b] = keys[i];
    if (t < t1) return a + (b - a) * smooth((t - t0) / (t1 - t0));
  }
  return keys.at(-1)[1];
}

const BREATH = 4;                                                     // seconds; calm
const breathAt = t => track([[0, 0], [1.6, 1], [1.85, 1], [3.6, 0], [BREATH, 0]], ((t % BREATH) + BREATH) % BREATH);
const BLINK = [[0, 0], [0.07, 1], [0.11, 1], [0.27, 0]];              // shuts fast, opens slower
const TWITCH = [[0, 0], [0.07, -0.08], [0.16, 0.34], [0.27, -0.11], [0.38, 0.13], [0.5, -0.03], [0.64, 0]]; // wind-up, flick, settle

/* Typing: the laptop travels from the paw to the lap, then both paws reach the keys. */
const SIT_DOWN = 1.6;                                                 // seconds from holding to typing
const LAP = V(0, 0.99, 2.34);
const KEYS = { R: V(-0.37, 1.43, 1.6), L: V(0.37, 1.43, 1.6) };
const TYPING_HINT = { R: V(-1, -0.55, -0.25), L: V(1, -0.55, -0.25) };
const TAP = [[0, 0], [0.09, 1], [0.15, 0]];                           // lifts, then strikes faster

/* Waving: wind-up, lift in an arc with overshoot, three swings that fade, then down and settle. */
const WAVE = 3;                                                       // seconds
const WAVE_AT = V(-2.2, 2.82, 0.85);

/* Happy: crouch, hop, land, a smaller hop, settle. Hops are real arcs, so gravity feels right. */
const HOP = 1.2;                                                      // seconds
const CHEER_AT = V(-1.72, 2.5, 1.3);
const arc = (t, a, b, h) => { const u = (t - a) / (b - a); return u > 0 && u < 1 ? h * 4 * u * (1 - u) : 0; };
const hopAt = t => arc(t, 0.15, 0.52, 0.58) + arc(t, 0.62, 0.88, 0.17);
const SQUASH = [[0, 0], [0.13, -1], [0.21, 0.75], [0.33, 0], [0.45, 0.5], [0.52, 0.3], [0.58, -0.9], [0.66, 0.3], [0.75, 0], [0.88, 0.1], [0.94, -0.35], [1.07, 0.1], [HOP, 0]];

/** Eases to a target from any state without a jerk; damping below 1 overshoots a little. */
export class Spring {
  constructor(stiffness, damping) { this.k = stiffness; this.c = 2 * damping * Math.sqrt(stiffness); this.x = this.v = 0; }
  step(target, dt) {
    const n = Math.ceil(dt * 120), h = dt / (n || 1);
    for (let i = 0; i < n; i++) { this.v += (this.k * (target - this.x) - this.c * this.v) * h; this.x += this.v * h; }
    return this.x;
  }
}

export class PandaAnimator {
  /** `random` can be replaced to get the same performance every time (used for checks). */
  constructor(panda, { random = Math.random } = {}) {
    this.panda = panda;
    this.random = random;
    this.time = 0;
    this.free = 'R';                                                  // the paw that waves and cheers
    this.held = { R: 0, L: 1 };                                       // how much each paw is holding the laptop
    this.mode = 'idle';
    this.base = {};
    for (const [name, o] of Object.entries(panda.parts))
      this.base[name] = { p: o.position.clone(), r: o.rotation.clone(), s: o.scale.clone() };
    this.blinkAt = 1.2;
    this.twitch = { R: -9, L: -9 };
    this.twitchAt = 2.2;

    const { laptop } = panda.parts;
    laptop.updateMatrix();
    this.holdPoint = panda.rest.L.hand.clone().applyMatrix4(laptop.matrix.clone().invert()); // where the paw grips it
    this.sit = 0;                                                     // 0 = holding the laptop, SIT_DOWN = typing
    this.look = 0;                                                    // 0 = at the screen, 1 = at the visitor
    this.lookUpAt = 0;
    this.waveAt = this.jumpAt = this.happyUntil = -9;
    this.joy = this.cheer = this.height = 0;
    this.springs = { joy: new Spring(200, 0.9), cheer: new Spring(130, 0.75) };
    this.target = { x: 0, y: 0 };                                     // where to look: -1..1 left to right, up to down
    this.chase = {                                                    // eyes arrive first, then the head, then the body
      eyes: [new Spring(190, 0.95), new Spring(190, 0.95)],
      head: [new Spring(34, 0.9), new Spring(34, 0.9)],
      body: new Spring(14, 1),
    };
    this.at = { eyes: [0, 0], head: [0, 0], body: 0 };
    this.taps = { R: { at: -9, next: 0, x: 0, to: 0 }, L: { at: -9, next: 0.1, x: 0, to: 0 } };
  }

  between(a, b) { return a + (b - a) * this.random(); }

  /** 'idle' or 'typing'. Can be changed at any moment; the panda moves over smoothly. */
  play(mode) {
    if (mode === 'typing' && this.mode !== 'typing') this.lookUpAt = this.time + 6;
    this.mode = mode;
  }

  get waving() { return this.time - this.waveAt < WAVE; }

  /** Say hello once, from any pose. Ignored while a wave is already running. */
  wave() { if (!this.waving) this.waveAt = this.time; }

  /** Look towards a point: x and y from -1 to 1 around the face. Call lookAt(null) to look at the visitor again. */
  lookAt(x, y = 0) {
    const to = x === null ? { x: 0, y: 0 } : { x: THREE.MathUtils.clamp(x, -1, 1), y: THREE.MathUtils.clamp(y, -1, 1) };
    // People often blink when their eyes make a big move; so does the panda.
    if (Math.hypot(to.x - this.at.eyes[0], to.y - this.at.eyes[1]) > 0.9 && this.time - this.blinkAt > 1.5) this.blinkAt = this.time;
    this.target = to;
  }

  /** The reaction to a click. Clicking again keeps the panda happy and makes it hop again. */
  happy() {
    this.happyUntil = this.time + 1.9;
    if (this.time - this.jumpAt >= HOP) this.jumpAt = this.time;
  }

  /** Put every part back in the still pose. */
  reset() {
    const { parts, rest, setHand } = this.panda;
    for (const [name, b] of Object.entries(this.base)) {
      const o = parts[name];
      o.position.copy(b.p); o.rotation.copy(b.r); o.scale.copy(b.s);
    }
    parts.openMouth.visible = false;
    setHand('R', rest.R.hand, rest.R.hint);
    setHand('L', rest.L.hand, rest.L.hint);
  }

  update(dt) {
    dt = Math.min(dt, 0.1);                                           // no jump after the tab was hidden
    this.time += dt;
    this.sit = THREE.MathUtils.clamp(this.sit + (this.mode === 'typing' ? dt : -dt * 1.15), 0, SIT_DOWN);
    const glad = this.time < this.happyUntil;
    this.joy = Math.max(0, this.springs.joy.step(glad ? 1 : 0, dt));  // face and ears
    this.cheer = Math.max(0, this.springs.cheer.step(glad && !this.waving ? 1 : 0, dt)); // raised paw; a running wave goes first
    this.mouthOpen = this.height = 0;
    this.reset();
    const { rest } = this.panda;
    const hands = { R: { p: rest.R.hand.clone(), hint: rest.R.hint.clone() }, L: { p: rest.L.hand.clone(), hint: rest.L.hint.clone() } };
    this.prepare(dt, hands);
    if (this.sit > 0) this.typing(this.time, dt, hands);
    if (this.waving) this.hello(this.time - this.waveAt, hands);
    if (this.joy > 0.001 || this.time - this.jumpAt < HOP + 0.2) this.delight(this.time - this.jumpAt, hands);
    this.follow(dt);
    this.smile(Math.max(this.mouthOpen, 1.1 * this.joy));
    this.idle(this.time, hands);
    this.finish(hands);
  }

  /** For PandaActor: runs before the other movements are added. */
  prepare() {}

  finish(hands) { for (const k of ['R', 'L']) this.panda.setHand(k, hands[k].p, hands[k].hint); }

  typing(t, dt, hands) {
    const { parts: P } = this.panda, s = this.sit;
    const move = track([[0.2, 0], [0.95, 1]], s);                     // laptop to the lap
    const lift = track([[0, 0], [0.22, 0.1], [0.55, 0.26], [0.95, 0], [1.03, -0.03], [1.14, 0]], s); // wind-up, arc, landing
    const turn = track([[0.1, 0], [1.05, 1]], s);                     // body turns so the paws can be seen
    const reach = { R: track([[0.55, 0], [1.15, 1]], s), L: track([[0.98, 0], [1.5, 1]], s) };
    const attend = track([[0, 0], [0.4, 1]], s);                      // the eyes go first
    const ready = track([[1.42, 0], [SIT_DOWN, 1]], s);

    const hello = this.waving ? track([[0, 0], [0.55, 1], [2.25, 1], [2.9, 0]], t - this.waveAt) : 0;
    const toVisitor = Math.max(hello, this.joy);
    const yaw = 0.88 * turn * (1 - 0.8 * toVisitor);                    // turns back to the visitor to react
    P.body.rotation.y += yaw;
    P.laptop.position.lerp(LAP, move);
    P.laptop.position.y += lift;
    P.laptop.position.z += 0.25 * Math.sin(Math.PI * move);           // swings out around the knee
    P.laptop.rotation.set(P.laptop.rotation.x * (1 - move), P.laptop.rotation.y * (1 - move), P.laptop.rotation.z * (1 - move) - 0.12 * Math.sin(Math.PI * move));
    P.laptopLid.rotation.x += 0.14 * move;

    /* Every few seconds the panda stops and looks up at the visitor. */
    if (t > this.lookUpAt + 1.5) this.lookUpAt = t + this.between(5, 8);
    const pausing = (t > this.lookUpAt && this.mode === 'typing') || hello > 0 || this.time < this.happyUntil;
    this.look += ((pausing ? 1 : 0) - this.look) * (1 - Math.exp(-dt * 9));

    /* Paws: each one keeps its own uneven rhythm, in short bursts. */
    const strike = {};
    for (const k of ['R', 'L']) {
      const tap = this.taps[k], side = k === 'R' ? -1 : 1;
      if (t > tap.next && !pausing && ready > 0.9) {
        tap.at = t; tap.to = this.between(-0.16, 0.16);
        tap.next = t + 0.17 + (this.random() < 0.12 ? this.between(0.25, 0.5) : this.between(0.02, 0.14));
      }
      tap.x += (tap.to - tap.x) * (1 - Math.exp(-dt * 22));
      const up = track(TAP, t - tap.at);
      strike[k] = track([[0.13, 0], [0.16, 1], [0.27, 0]], t - tap.at) * ready;
      const target = KEYS[k].clone();
      target.x += tap.x * ready;
      target.y += 0.2 * up * ready + 0.05 * this.look * ready;

      const h = hands[k], w = reach[k];
      if (k === 'L') {                                                // holds the laptop until it has landed
        P.laptop.updateMatrix();
        h.p.copy(this.holdPoint).applyMatrix4(P.laptop.matrix);
      }
      h.p.lerp(target, w);
      const arc = Math.sin(Math.PI * w);
      h.p.y += (k === 'L' ? 0.3 : 0.34) * arc;
      h.p.x += side * (k === 'L' ? 0.62 : 0.12) * arc;                // around the screen, not through it
      h.hint.lerp(TYPING_HINT[k], w);

      const f = P['fingers' + k].rotation;
      f.x = mix(f.x, 1.85 - 0.28 * up * ready, w);
      f.y = mix(k === 'L' ? f.y * (1 - move) : f.y, 0, w);
      P['fingerSet' + k].position.z *= 1 - w;
    }

    /* Head and eyes follow the work; small nods come from the taps. */
    const screen = attend * (1 - this.look), hits = strike.R + strike.L;
    const settled = track([[0.4, 0], [1.2, 1]], s);
    P.head.rotation.x += 0.15 * screen * settled + 0.012 * hits;
    P.head.rotation.y += mix(0.3 * attend * (1 - settled), -0.4, settled) * (1 - this.look) - 0.86 * yaw * this.look * settled;
    P.head.rotation.z += 0.07 * this.look * settled;                  // friendly tilt when it looks up
    const read = 0.13 * Math.sin(t * 1.7) * settled;                  // eyes run along the lines
    for (const k of ['R', 'L']) {
      P['gaze' + k].rotation.x += 0.34 * screen;
      P['gaze' + k].rotation.y += (0.3 * (1 - settled) + 0.2 * settled + read) * screen;
      P['string' + (k)].rotation.x += 0.02 * hits;
    }
    P.laptop.position.y -= 0.008 * hits;
  }

  follow(dt) {
    const { parts: P } = this.panda, { x, y } = this.target, { chase, at } = this;
    at.eyes = [chase.eyes[0].step(x, dt), chase.eyes[1].step(y, dt)];
    at.head = [chase.head[0].step(x, dt), chase.head[1].step(y, dt)];
    at.body = chase.body.step(x, dt);
    // At the laptop the screen comes first; the panda only finds the mouse when it looks up.
    const free = mix(1, this.look, track([[0, 0], [0.6, 1]], this.sit));
    const busy = this.waving ? track([[0, 1], [0.4, 0.35], [2.3, 0.35], [2.9, 1]], this.time - this.waveAt) : 1;
    const head = free * busy * (1 - 0.6 * Math.min(1, this.joy));
    P.head.rotation.y += 0.36 * at.head[0] * head;
    P.head.rotation.x += 0.2 * at.head[1] * head;
    P.head.rotation.z -= 0.05 * at.head[0] * head;                    // a curious tilt
    P.body.rotation.y += 0.07 * at.body * head;
    for (const k of ['R', 'L']) {
      P['gaze' + k].rotation.y += 0.4 * at.eyes[0] * free;
      P['gaze' + k].rotation.x += 0.32 * at.eyes[1] * free;
      P['ear' + k].rotation.z += 0.05 * (at.head[0] - at.eyes[0]) * head; // ears trail the turn
    }
    this.lidDrop = 0.2 * at.eyes[1] * free;                           // lids follow the eyes up and down
  }

  hello(w, hands) {
    const { parts: P } = this.panda, h = hands[this.free], m = this.free === 'R' ? 1 : -1; // m mirrors it for the other paw
    const wind = track([[0, 0], [0.2, 1], [0.42, 0]], w);             // small dip before the lift
    const up = track([[0.2, 0], [0.62, 1.06], [0.78, 1], [2.2, 1], [2.78, 0]], w);
    const fade = track([[0.55, 0], [0.8, 1], [1.7, 0.85], [2.25, 0]], w);
    const swing = at => Math.sin((at - 0.62) * Math.PI * 2 / 0.52) * fade;
    const rock = swing(w), trail = swing(w - 0.07);                   // the fingers arrive just after the arm

    h.p.y -= 0.12 * wind;
    h.p.z -= 0.1 * wind;
    const goal = WAVE_AT.clone();
    goal.x = m * (goal.x + 0.3 * rock);
    goal.y -= 0.1 * rock * rock;                                      // an arc around the elbow, not a straight line
    h.p.lerp(goal, up);
    h.p.x -= m * 0.35 * Math.sin(Math.PI * Math.min(up, 1));              // swings out past the knee and hood
    h.hint.lerp(V(-0.55 * m, -1, -0.1), Math.min(up, 1));
    const f = P['fingers' + this.free].rotation;
    f.x = mix(f.x, -0.08, up);
    f.y = mix(f.y, 0.12 * m, up);
    f.z = mix(f.z, m * (0.12 - 0.42 * trail), up);

    P.body.rotation.z += m * (0.012 * wind - 0.035 * up);                   // leans away to balance the arm
    P.body.scale.y *= 1 - 0.018 * wind + 0.008 * up;
    P.head.rotation.x += 0.05 * wind - 0.03 * up;
    P.head.rotation.z += m * (-0.11 * up + 0.018 * trail);
    P.head.rotation.y += -0.05 * up * m;
    for (const [k, s] of [['R', -1], ['L', 1]]) P['ear' + k].rotation.z += -s * (0.1 * up - 0.12 * wind) + 0.03 * trail;
    P.stringR.rotation.z += 0.05 * trail;
    P.stringL.rotation.z += 0.07 * trail;

    this.mouthOpen = track([[0.3, 0], [0.55, 1.12], [0.7, 1], [2.1, 1], [2.45, 0]], w);
  }

  smile(open) {
    const { openMouth, mouth } = this.panda.parts;
    openMouth.visible = open > 0.03;
    openMouth.scale.set(0.6 + 0.4 * open, Math.max(open, 0.001), 1);
    mouth.scale.x *= 1 + 0.06 * open;
  }

  delight(j, hands) {
    const { parts: P } = this.panda, joy = this.joy, up = this.cheer;
    const y = hopAt(j), q = track(SQUASH, j);
    const drag = hopAt(j - 0.05) - y;                                 // loose things arrive a little late
    const bounce = track(SQUASH, j - 0.06);
    this.height += y;
    P.body.position.y += y;
    P.body.scale.y *= 1 + 0.1 * q;                                    // squash and stretch, keeping the same volume
    P.body.scale.x *= 1 / Math.sqrt(1 + 0.1 * q);
    P.body.scale.z *= 1 / Math.sqrt(1 + 0.1 * q);

    P.head.position.y += 0.07 * bounce + 0.12 * drag;
    P.head.rotation.x += -0.05 * bounce - 0.03 * joy;
    P.head.rotation.z += 0.05 * joy * Math.sin(j * 7);                // a happy wiggle
    for (const [k, s] of [['R', -1], ['L', 1]]) {
      P['ear' + k].rotation.z += s * (0.24 * joy + 0.45 * drag);      // ears perk up, then trail the hop
      P['ear' + k].scale.y *= 1 + 0.07 * joy;
      P['string' + k].rotation.x += -0.7 * drag;
    }
    P.hood.rotation.x += Math.min(0.1, Math.max(-0.02, 0.14 * drag));

    // One paw goes up; the other keeps hold of the laptop.
    const h = hands[this.free], m = this.free === 'R' ? 1 : -1, goal = CHEER_AT.clone();
    goal.x *= m;
    goal.y += 0.12 * bounce + 0.5 * drag;
    h.p.lerp(goal, up);
    h.p.x -= m * 0.3 * Math.sin(Math.PI * up);
    h.hint.lerp(V(-0.8 * m, -1, -0.2), up);
    const f = P['fingers' + this.free].rotation;
    f.x = mix(f.x, -0.05, up); f.y = mix(f.y, 0.15 * m, up); f.z = mix(f.z, 0.22 * m, up);
    const holding = this.sit > 0 ? 0 : 1, late = holding * (0.35 * drag + 0.05 * bounce);
    const grip = Math.min(1, this.held.R + this.held.L);
    for (const k of ['R', 'L']) hands[k].p.y += late * this.held[k];
    P.laptop.position.y += late * grip;
    P.laptop.rotation.z += 0.05 * bounce * holding * grip;
  }

  idle(t, hands) {
    const { parts: P } = this.panda, holding = 1 - track([[0, 0], [0.9, 1]], this.sit);

    // Breathing: the chest leads; shoulders, head, paws, laptop and strings follow slightly later.
    const chest = breathAt(t), shoulders = breathAt(t - 0.08), head = breathAt(t - 0.18), late = breathAt(t - 0.26), loose = breathAt(t - 0.4);
    P.chest.scale.set(1 + 0.022 * chest, 1 + 0.02 * chest, 1 + 0.036 * chest);
    P.upperArmR.position.y += 0.045 * shoulders;
    P.upperArmL.position.y += 0.045 * shoulders;
    P.head.position.y += 0.05 * head;
    P.head.rotation.x += -0.022 * head;
    P.stringR.rotation.x += 0.05 * (chest - loose);
    P.stringL.rotation.x += 0.08 * (chest - loose);

    // A slow, uneven sway, so the panda is never frozen or perfectly mirrored.
    P.head.rotation.z += 0.014 * Math.sin(t * 0.47) + 0.006 * Math.sin(t * 1.13);
    P.head.rotation.y += 0.022 * Math.sin(t * 0.31 + 1);

    for (const k of ['R', 'L']) hands[k].p.y += mix(0.018, 0.05, this.held[k]) * late * holding;
    P.laptop.position.y += 0.05 * late * holding * Math.min(1, this.held.R + this.held.L);

    // Blinking: irregular, sometimes double.
    if (t > this.blinkAt + 0.3) this.blinkAt = t + (this.random() < 0.16 ? 0.06 : this.between(2.2, 5.2));
    const shut = track(BLINK, t - this.blinkAt);
    const lowered = 0.32 * (1 - this.joy) * track([[0.4, 0], [1.2, 1]], this.sit) * (1 - this.look) + this.lidDrop * (1 - Math.min(1, this.joy)); // lids drop a little when reading
    P.lidR.rotation.x = P.lidL.rotation.x = mix(LID_OPEN + lowered, LID_SHUT, shut);
    if (this.joy > 0.01) for (const lid of [P.lidR, P.lidL]) {        // smiling eyes: the cheeks push the lids up from below
      lid.rotation.z = Math.PI;
      lid.rotation.x = mix(-LID_OPEN, -LID_SHUT, Math.min(1, this.joy * 1.08));
    }

    // Ear twitches: usually one ear; the other sometimes answers a moment later.
    if (t > this.twitchAt) {
      const first = this.random() < 0.5 ? 'R' : 'L', other = first === 'R' ? 'L' : 'R';
      this.twitch[first] = t;
      if (this.random() < 0.3) this.twitch[other] = t + 0.12;
      this.twitchAt = t + this.between(4, 9);
    }
    for (const k of ['R', 'L']) {
      const s = k === 'R' ? -1 : 1, a = track(TWITCH, t - this.twitch[k]);
      P['ear' + k].rotation.z += -s * (a + 0.03 * (head - loose));    // ears lag behind the head
      P['ear' + k].rotation.x += a * 0.45;
    }
  }
}
