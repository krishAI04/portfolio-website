// The panda as a performer for videos: everything the website panda does, plus walking, jumping, pointing,
// talking, expressions, gestures and holding things. Give it a list of actions and it plays them in order.
//
//   const actor = new PandaActor(buildPanda({ full: true }));
//   actor.walkTo(-2).pointAt('right', 3).swapLaptop().putLaptopAway().jump();
//   every frame: actor.update(1 / 30)
//
// Left and right always mean the viewer's left and right. Actions add what they need by themselves:
// walking stands up first, and pointing moves the laptop to the other paw if it is in the way.
import * as THREE from 'three';
import { PandaAnimator, Spring, track } from './panda-animator.js';
import { GRIP } from './panda-model.js';
import { MOODS, MOOD_KEYS } from './panda-moods.js';
import { buildPhone, buildSign } from './panda-props.js';
import { mouthFromText } from './voice.js';

const V = (x, y, z) => new THREE.Vector3(x, y, z);
const X = V(1, 0, 0), Y = V(0, 1, 0);
const mix = (a, b, t) => a + (b - a) * t;
const smooth = t => t * t * (3 - 2 * t);
const clamp = THREE.MathUtils.clamp;
const SIDES = ['R', 'L'];
const sign = k => (k === 'R' ? -1 : 1);                               // R is the panda's right paw: the viewer's left
const other = k => (k === 'R' ? 'L' : 'R');
const flip = (v, k) => (k === 'R' ? v.clone().setX(-v.x) : v.clone()); // poses are written for L and mirrored for R
const arc = (t, a, b, h) => { const u = (t - a) / (b - a); return u > 0 && u < 1 ? h * 4 * u * (1 - u) : 0; };

/* Standing */
const UP = 0.95, LIFT = 0.9;                                          // seconds to get up; how much higher the body is
const HIP = V(0.52, 0.55, 0.05), SOLE = 0.36;                         // hip in the body; foot centre above the ground
const SIT_PAW = V(0.92, 1.12, 1.36), STAND_PAW = V(1.56, 0.36, 0.34);  // where an empty paw rests
const SIT_HINT = V(1, -0.25, -0.3), STAND_HINT = V(0.75, 0, -0.8);

const BELLY = [[0.12, 1], [0.42, 1.34], [0.9, 1.4], [1.5, 1.28], [2.05, 1.06], [2.5, 0.8]], ROOM = 0.28; // the hoodie's width at each height; space for a paw

/* Walking: feet stay planted on the ground and step only when the body has moved on */
const SPEED = 2, PUSH = 5, TURN = 1.05, STEP = 0.32, STEP_UP = 0.24;  // units a second; acceleration; radians; seconds; height

/* Jumping: crouch, take off, land, settle. Same gravity as the happy hop. */
const JUMP = 1.45, OFF = 0.36, LAND = 0.9, HIGH = 1.25;
const CROUCH = [[0, 0], [0.2, 1], [0.24, 1], [OFF, -0.1], [LAND, 0], [0.99, 0.85], [1.2, -0.08], [1.38, 0]];
const STRETCH = [[0, 0], [0.2, -0.7], [0.4, 0.8], [0.62, 0], [LAND, 0.4], [0.98, -0.9], [1.14, 0.25], [1.3, 0]];

/* Gestures: a paw goes somewhere, holds, and comes back */
const REACH = 0.45, ARM = 1.76;
const COUNT = 0.75, TUCKED = 0.42;                                    // seconds per finger; length of a folded finger
const DIRECTIONS = {
  left: [-1, 0.05, 0.3], right: [1, 0.05, 0.3], up: [0.25, 1, 0.3],
  'up left': [-0.8, 0.62, 0.3], 'up right': [0.8, 0.62, 0.3], 'down left': [-0.8, -0.5, 0.45], 'down right': [0.8, -0.5, 0.45],
  camera: [0.2, 0.08, 1],
};

/* Laptop */
const SWAP = 1.45, STOW = 1.25, HIDDEN = 0.86;                        // HIDDEN: the moment it is behind the back
const MIDDLE = V(0, 1.9, 2.36), MIDDLE_GRIP = V(0.55, -0.3, -0.7);    // both paws hold it here for a moment
const BEHIND = new THREE.CatmullRomCurve3([V(1.5, 1.42, 1.55), V(2.2, 1.35, 0.8), V(2.02, 1.3, -0.4), V(1.2, 1.35, -1.15)]);

/* Sign and phone: the paw goes behind the back and returns with it */
const FETCH = 1.25;
const HOLD = {
  sign: { paw: V(2.0, 1.72, 1.15), turn: [0, 0.06, -0.24] },
  phone: { paw: V(1.72, 2.02, 1.4), turn: [-0.04, -0.12, -0.1] },
};

export class PandaActor extends PandaAnimator {
  constructor(panda, options) {
    super(panda, options);
    this.queue = []; this.now = null;
    this.up = 0; this.standing = false;                               // 0 = sitting .. UP = on its feet
    this.x = this.speed = 0; this.goal = null;
    this.face = 0; this.heading = new Spring(70, 1);                  // where it wants to face, and where it faces now
    this.roll = new Spring(110, 0.8); this.swing = new Spring(160, 0.9);
    this.steps = Object.fromEntries(SIDES.map(k => [k, { ...this.home(k, 0, 0), t: 1 }]));
    this.carry = 'L'; this.move = null;                               // the paw with the laptop, or null; a laptop action in progress
    this.jumpT = 99;
    this.gesture = this.prop = this.headMove = this.lean = null;      // what the paw, the held thing, the head and the body are doing
    this.edge = 13;                                                   // how far from the middle is out of sight; the video stage sets it
    this.mood = MOODS.calm;
    this.feeling = Object.fromEntries(MOOD_KEYS.map(k => [k, new Spring(k.startsWith('gaze') ? 260 : 130, 0.82)]));
    this.speech = this.voice = null; this.voiceAt = 0;
    this.talk = { open: 0, wide: 1 }; this.stress = new Spring(60, 0.9); this.chinSpring = new Spring(90, 0.95);
    this.ready = [];                                                  // pictures still loading; wait for these before saving a video
    const { laptop } = panda.parts;
    this.atSide = { p: laptop.position.clone(), r: laptop.rotation.clone() };
  }

  /* ---------- what you can ask for ---------- */
  add(name, ...args) { this.queue.push({ name, args }); return this; }
  standUp() { return this.add('standUp'); }
  sitDown() { return this.add('sitDown'); }
  /** Walk to a place on the stage: 0 is the middle, negative is left. The panda is about 5 wide. */
  walkTo(x) { return this.add('walkTo', x); }
  jump(times = 1) { for (let i = 0; i < times; i++) this.add('jump'); return this; }
  /** Walks in from outside the picture ('left' or 'right') to x. Use it first. */
  enterFrom(side, x = 0) { return this.add('enterFrom', side, x); }
  leaveTo(side) { return this.add('leaveTo', side); }
  /** 'left', 'right', 'up', 'up left', 'up right', 'down left', 'down right', 'camera', or { x, y } on the stage. */
  pointAt(where, seconds = 2) { return this.add('pointAt', where, seconds); }
  /** Open paw towards 'left' or 'right': "here it is". */
  present(side, seconds = 2) { return this.add('present', side, seconds); }
  /** Counts 1, 2, 3 on its fingers. */
  count(to = 3) { return this.add('count', to); }
  thumbsUp(seconds = 1.2) { return this.add('thumbsUp', seconds); }
  nod(times = 2) { return this.add('nod', times); }
  shakeHead(times = 2) { return this.add('shakeHead', times); }
  /** Leans in for a closer look: 'left', 'right' or 'camera'. */
  leanIn(where = 'camera', seconds = 2) { return this.add('leanIn', where, seconds); }
  /** 'thinking', 'surprised', 'confused', 'oops', 'sad' or 'calm'. Stays until the next one; other actions carry on. */
  feel(mood) { return this.add('feel', mood); }
  /** Moves the mouth as if saying this. The next actions start straight away; the next say() waits its turn. */
  say(text) { return this.add('say', text); }
  finishTalking() { return this.add('finishTalking'); }
  /** Follows a real voice: `track` comes from mouthFromSound(). `start` is when the recording begins. */
  speakWith(track, start = 0) { this.voice = track; this.voiceAt = start; return this; }
  showSign(text, side) { return this.add('showProp', 'sign', text, side); }
  showPhone(image, side) { return this.add('showProp', 'phone', image, side); }
  putPropAway() { return this.add('putPropAway'); }
  /** Holds the next action until this moment of the video, to match a voice recording. */
  startAt(seconds) { return this.add('startAt', seconds); }
  swapLaptop() { return this.add('swapLaptop'); }
  putLaptopAway() { return this.add('putLaptopAway'); }
  /** The side it appears on: 'right' (as in the still image) or 'left'. */
  takeLaptopOut(side = 'right') { return this.add('takeLaptopOut', side); }
  sayHello() { return this.add('sayHello'); }
  celebrate() { return this.add('celebrate'); }
  typeFor(seconds = 3) { return this.add('typeFor', seconds); }
  wait(seconds) { return this.add('wait', seconds); }
  get talking() { return !!this.speech && this.time - this.speech.start < this.speech.seconds; }
  get busy() { return !!this.now || this.queue.length > 0 || this.talking; }

  /* ---------- the running order ---------- */
  /** Starts an action and returns a function that says when it is finished; null if something else must happen first. */
  start({ name, args }) {
    const first = (...need) => { this.queue.unshift({ name: need[0], args: need.slice(1) }, { name, args }); return null; };
    // Makes sure a paw is empty; true if something had to be queued before this action.
    const clear = k => (this.prop?.k === k || (this.prop && this.carry === k) ? (first('putPropAway'), true) : this.carry === k ? (first('swapLaptop'), true) : false);
    const side = v => { if (v !== 'left' && v !== 'right') throw new Error(`${name} needs 'left' or 'right'`); return v === 'left' ? 'R' : 'L'; };
    const t0 = this.time, after = s => () => this.time - t0 >= s - 1e-6, done = () => true;
    switch (name) {
      case 'standUp': this.standing = true; return () => this.up >= UP;
      case 'sitDown': this.standing = false; return () => this.up <= 0;
      case 'wait': return after(args[0]);
      case 'walkTo':
        if (!Number.isFinite(args[0])) throw new Error('walkTo needs a number, for example walkTo(-3)');
        if (!this.standing) return first('standUp');
        this.goal = args[0];
        return () => this.goal === null && Math.abs(this.heading.x) < 0.03 && this.settled;
      case 'jump':
        if (!this.standing) return first('standUp');
        this.jumpT = 0; return after(JUMP);
      case 'enterFrom': {
        const m = sign(side(args[0]));
        this.x = m * this.edge; this.standing = true; this.up = UP; this.goal = args[1];
        this.heading.x = this.face = -m * TURN; this.speed = SPEED;    // already walking when it comes into view
        for (const k of SIDES) Object.assign(this.steps[k], this.home(k, this.x, this.face), { t: 1 });
        this.queue.unshift({ name: 'walkTo', args: [args[1]] }); return null;
      }
      case 'leaveTo': this.queue.unshift({ name: 'walkTo', args: [sign(side(args[0])) * this.edge] }); return null;
      case 'pointAt': {
        const { k, dir, arm, ahead } = this.aim(args[0]);
        if (clear(k)) return null;
        const palm = Math.abs(dir.y) > 0.8 ? V(0, 0.2, 1) : V(0, -1, 0.15);
        return this.begin({ k, dir, palm, arm, reach: ARM, look: ahead ? 0 : 1, turn: ahead ? -0.18 : 0.1, seconds: args[1], mouth: 0.8, fingers: () => [2.05, TUCKED, TUCKED, 0] });
      }
      case 'present': {
        const k = side(args[0]), m = sign(k);
        if (clear(k)) return null;
        return this.begin({ k, dir: V(m * 0.85, 0.16, 0.5), palm: V(0, 1, 0.55), arm: V(m * 0.82, -0.2, 0.55), reach: 1.6, look: 0.8, turn: 0.12, seconds: args[1], mouth: 0.8, fingers: () => [1.15, 1.15, 1.1, 0.75] });
      }
      case 'count': {
        const k = this.free, m = sign(k), n = clamp(Math.round(args[0]), 1, 3);
        if (clear(k)) return null;
        const up = (t, i) => (i < n ? track([[0, TUCKED], [REACH + i * COUNT, TUCKED], [REACH + i * COUNT + 0.13, 1.5], [REACH + i * COUNT + 0.24, 1.35]], t) : TUCKED);
        return this.begin({ k, dir: V(m * 0.1, 1, 0.05), palm: V(0, 0, 1), spot: V(m * 2.24, 2.72, 1), look: 0, turn: 0, seconds: n * COUNT + 0.35, fingers: t => [up(t, 0), up(t, 1), up(t, 2), 0],
          beat: t => { const u = (t - REACH) % COUNT; return t > REACH && t < REACH + n * COUNT ? Math.sin(Math.PI * clamp(u / 0.3, 0, 1)) : 0; } });
      }
      case 'thumbsUp': {
        const k = this.free, m = sign(k);
        if (clear(k)) return null;
        return this.begin({ k, dir: V(-m, 0, 0.15), palm: V(0, 0, -1), spot: V(m * 1.62, 1.98, 1.5), look: 0, turn: -0.08, seconds: args[0], mouth: 0.9, fingers: () => [TUCKED, TUCKED, TUCKED, 1], beat: t => Math.sin(Math.PI * clamp((t - 0.42) / 0.3, 0, 1)) });
      }
      case 'nod': case 'shakeHead': this.headMove = { name, times: args[0], t: 0 }; return () => !this.headMove;
      case 'leanIn':
        if (args[0] !== 'camera') side(args[0]);
        this.lean = { m: args[0] === 'camera' ? 0 : sign(side(args[0])), seconds: args[1], t: 0 }; return () => !this.lean;
      case 'feel':
        if (!MOODS[args[0]]) throw new Error(`Feel what? Use ${Object.keys(MOODS).join(', ')}`);
        this.mood = MOODS[args[0]]; return done;
      case 'say': return () => !this.talking && !!(this.speech = { ...mouthFromText(args[0]), start: this.time });
      case 'finishTalking': return () => !this.talking;
      case 'startAt': return () => this.time >= args[0] - 1e-6;
      case 'showProp': {
        const [kind, what, where] = args, k = where ? side(where) : this.free;
        if (this.prop) return first('putPropAway');
        if (clear(k)) return null;
        const mesh = (kind === 'sign' ? buildSign : buildPhone)(what);
        if (mesh.ready) this.ready.push(mesh.ready);
        this.panda.parts.body.add(mesh);
        this.prop = { kind, mesh, k, t: 0, away: false }; return () => this.prop.t >= FETCH;
      }
      case 'putPropAway':
        if (!this.prop) return done;
        this.prop.away = true; return () => !this.prop;
      case 'swapLaptop':
        if (!this.carry) return done;
        if (this.prop) return first('putPropAway');
        this.move = { kind: 'swap', k: this.carry, t: 0 }; return () => !this.move;
      case 'putLaptopAway':
        if (!this.carry) return done;
        this.move = { kind: 'away', k: this.carry, t: 0 }; return () => !this.move;
      case 'takeLaptopOut': {
        const k = args[0] === 'left' ? 'R' : 'L';
        if (this.carry) return this.carry === k ? done : first('swapLaptop');
        if (this.prop?.k === k) return first('putPropAway');
        this.move = { kind: 'out', k, t: STOW }; return () => !this.move;
      }
      case 'sayHello': if (clear(this.free)) return null; this.wave(); return after(3);
      case 'celebrate': if (clear(this.free)) return null; this.happy(); return after(2.4);
      case 'typeFor':
        if (this.standing) return first('sitDown');
        if (this.prop) return first('putPropAway');
        if (this.carry !== 'L') return first('takeLaptopOut', 'right');
        this.play('typing');
        return () => { if (this.time - t0 >= args[0] + 1.6) this.play('idle'); return this.mode === 'idle' && this.sit <= 0; };
      default: throw new Error(`The panda doesn't know "${name}"`);
    }
  }

  begin(gesture) { gesture.dir.normalize(); this.gesture = { ...gesture, t: 0 }; return () => !this.gesture; }

  /** Which paw points, and which way. The arm keeps clear of the big head; the finger does the exact aiming. */
  aim(where) {
    let k, dir;
    if (typeof where === 'string') {
      if (!DIRECTIONS[where]) throw new Error(`Point where? Use ${Object.keys(DIRECTIONS).join(', ')} or { x, y }`);
      dir = V(...DIRECTIONS[where]);
      k = where === 'up' || where === 'camera' ? this.free : dir.x < 0 ? 'R' : 'L';
      dir.x = sign(k) * Math.abs(dir.x);
    } else {
      const dx = where.x - this.x;
      k = dx < 0 ? 'R' : 'L';
      dir = V(dx - sign(k) * 0.92, where.y - 1.95 - (this.standing ? LIFT : 0), 0).normalize().setZ(0.3);
    }
    dir.normalize();
    const arm = dir.clone();
    if (dir.y > 0.45) arm.set(sign(k) * 0.75, 0.6, 0.5).normalize();
    return { k, dir, arm, ahead: where === 'camera' };
  }

  update(dt) {
    dt = Math.min(dt, 0.1);
    if (this.now?.()) this.now = null;
    while (!this.now && this.queue.length) this.now = this.start(this.queue.shift());
    super.update(dt);
  }

  /* ---------- feet ---------- */
  /** Where a foot belongs when the panda stands at x, facing `yaw`. */
  home(k, x, yaw) { return { x: x + Math.cos(yaw) * sign(k) * HIP.x, z: -Math.sin(yaw) * sign(k) * HIP.x, yaw: yaw + sign(k) * 0.16 }; }

  walk(dt) {
    const going = this.goal !== null, left = going ? this.goal - this.x : 0, dir = Math.sign(left), far = Math.abs(left);
    this.face = going && far > 0.3 ? dir * TURN : 0;
    const h = this.heading.step(this.face, dt);
    if (going) {
      const turned = dir * h > 0.4 * TURN || far < 0.3 || this.speed > 0;
      const want = turned ? Math.min(SPEED, Math.sqrt(2 * PUSH * far)) : 0;
      this.speed = Math.min(want, this.speed + PUSH * dt);
      this.x += dir * Math.min(this.speed * dt, far);
      if (Math.abs(this.goal - this.x) < 0.004) { this.x = this.goal; this.goal = null; this.speed = 0; }
    }

    const S = this.steps, grounded = this.jumpT >= JUMP;
    let moving = SIDES.find(k => S[k].t < 1);
    if (this.up <= 0) for (const k of SIDES) Object.assign(S[k], this.home(k, this.x, 0), { t: 1 });
    else if (!moving && grounded) {
      // The next foot lands ahead of where the body will be, so the body passes over it.
      const ahead = going ? dir * Math.min(this.speed * STEP * 1.5, Math.abs(this.goal - this.x)) : 0;
      const off = k => { const a = this.home(k, this.x + ahead, this.face); return Math.hypot(a.x - S[k].x, a.z - S[k].z) + 0.4 * Math.abs(a.yaw - S[k].yaw); };
      const k = off('R') > off('L') ? 'R' : 'L';
      if (off(k) > 0.05) { S[k].from = { x: S[k].x, z: S[k].z, yaw: S[k].yaw }; S[k].to = this.home(k, this.x + ahead, this.face); S[k].t = 0; moving = k; }
    }
    this.settled = !moving;
    for (const k of SIDES) {
      const f = S[k]; f.y = f.tip = 0;
      if (f.t >= 1) continue;
      f.t = Math.min(1, f.t + dt / STEP);
      const u = smooth(f.t), size = clamp(Math.hypot(f.to.x - f.from.x, f.to.z - f.from.z) / 0.8, 0.35, 1);
      for (const a of ['x', 'z', 'yaw']) f[a] = mix(f.from[a], f.to[a], u);
      f.y = STEP_UP * size * Math.sin(Math.PI * f.t);
      f.tip = 0.45 * size * Math.sin(2 * Math.PI * f.t);               // heel leaves first, heel lands first
    }
    this.bob = moving ? 0.07 * Math.sin(Math.PI * S[moving].t) : 0;
    this.roll.step(moving ? sign(moving) * 0.06 : 0, dt);             // weight goes over the foot on the ground
    this.swing.step((S.R.x - S.L.x) * Math.sin(h) + (S.R.z - S.L.z) * Math.cos(h), dt); // how far the right foot is ahead
  }

  /* ---------- pose ---------- */
  prepare(dt, hands) {
    const { parts: P, root } = this.panda;
    this.up = clamp(this.up + (this.standing ? dt : -dt), 0, UP);
    this.jumpT += dt;
    this.walk(dt);
    root.position.x = this.x; root.rotation.y = this.heading.x;

    const j = this.jumpT, high = arc(j, OFF, LAND, HIGH), low = j < JUMP ? track(CROUCH, j) : 0, pull = j < JUMP ? track(STRETCH, j) : 0;
    const drag = arc(j - 0.06, OFF, LAND, HIGH) - high;                // loose things arrive a little late
    const s = this.up, rise = track([[0.2, 0], [0.7, 1.04], [UP, 1]], s), effort = track([[0, 0], [0.24, 1], [0.7, 0]], s);
    this.stand = track([[0.05, 0], [0.6, 1]], s);
    this.height = high;
    P.body.position.y += LIFT * rise + high - 0.36 * low + this.bob - 0.05 * effort;
    P.body.rotation.x += 0.2 * effort + 0.05 * this.speed / SPEED + 0.16 * low;
    P.body.rotation.z += this.roll.x + this.stand * 0.012 * Math.sin(this.time * 0.8);
    P.body.scale.y *= 1 + 0.07 * pull;
    P.body.scale.x *= 1 / Math.sqrt(1 + 0.07 * pull);
    P.body.scale.z *= 1 / Math.sqrt(1 + 0.07 * pull);
    P.head.rotation.x -= 0.12 * effort + 0.04 * this.speed / SPEED + 0.14 * low;
    P.head.rotation.y -= 0.55 * this.heading.x;                        // keeps the face towards the viewer while walking
    P.head.rotation.z -= 0.6 * this.roll.x;
    P.head.position.y += 0.1 * drag;
    for (const k of SIDES) { P['ear' + k].rotation.z += sign(k) * (0.3 * drag + 0.8 * this.bob); P['string' + k].rotation.x -= 0.5 * drag + 1.2 * this.bob; }
    this.mouthOpen = Math.max(this.mouthOpen, track([[0.3, 0], [0.42, 1], [0.95, 1], [1.2, 0]], j < JUMP ? j : 0));

    /* Empty paws: on the lap when sitting, beside the body when standing, swinging against the legs when walking. */
    const fly = track([[0, 0], [0.2, -0.35], [0.7, 1], [0.76, 0.97], [1.12, -0.08], [1.36, 0]], j < JUMP ? j : 0);
    for (const k of SIDES) {
      const m = sign(k), h = hands[k], f = P['fingers' + k].rotation, ahead = (k === 'R' ? -1 : 1) * this.swing.x;
      h.p.copy(flip(SIT_PAW.clone().lerp(STAND_PAW, this.stand), k));
      h.hint.copy(flip(SIT_HINT.clone().lerp(STAND_HINT, this.stand), k));
      h.p.z += 0.85 * ahead * this.stand; h.p.y += (0.3 * Math.max(0, ahead) + 0.1 * Math.max(0, -ahead)) * this.stand; // an arc from the shoulder
      h.p.x += m * (0.12 * Math.sin(Math.PI * this.stand) + 0.42 * Math.max(0, fly));
      h.p.y += mix(1.15, 1.75, this.stand) * Math.max(0, fly); h.p.z += 0.7 * fly;
      f.set(mix(1.5, 2.98, this.stand) - 2.3 * Math.max(0, fly), m * -mix(0.35, 0.15, this.stand), m * -0.3 * Math.max(0, fly));
    }
    this.laptop(dt, hands, 0.3 * drag - 0.5 * this.bob);
    this.holding(dt, hands);
    this.express(dt, hands);
    this.gesturing(dt, hands);
  }

  /* ---------- laptop ---------- */
  laptop(dt, hands, late) {
    const { laptop, laptopLid } = this.panda.parts, P = this.panda.parts, move = this.move, held = this.held;
    held.R = held.L = 0;
    if (this.carry) held[this.carry] = 1;
    laptop.visible = !!this.carry || !!move;
    const place = (p, r, k) => { laptop.position.copy(flip(p, k)); laptop.rotation.set(r.x, sign(k) * r.y, sign(k) * r.z); };
    const take = (k, spot, w) => { hands[k].p.lerp(spot, w); hands[k].hint.lerp(flip(V(1, -0.7, -0.3), k), w); };
    const grips = (k, middle) => { laptop.updateMatrix(); return flip(this.holdPoint.clone().lerp(MIDDLE_GRIP, middle), k).applyMatrix4(laptop.matrix); };

    if (!move) {
      if (this.carry) { place(this.atSide.p, this.atSide.r, this.carry); laptop.position.y += late; take(this.carry, grips(this.carry, 0), 1); }
    } else if (move.kind === 'swap') {
      const t = move.t = Math.min(SWAP, move.t + dt), a = move.k, b = other(a);
      const go = track([[0.08, 0], [0.62, 0.5], [0.8, 0.5], [1.36, 1]], t), k = go < 0.5 ? a : b, middle = 1 - Math.abs(2 * go - 1);
      place(this.atSide.p.clone().lerp(MIDDLE, middle), { x: this.atSide.r.x, y: this.atSide.r.y * (1 - middle), z: this.atSide.r.z * (1 - middle) }, k);
      laptop.position.y += 0.12 * Math.sin(Math.PI * middle) - 0.05 * track([[0, 0], [0.1, 1], [0.25, 0]], t) + late;
      held[a] = 1 - track([[0.76, 0], [1.24, 1]], t); held[b] = track([[0.12, 0], [0.62, 1]], t);
      // Each paw keeps to its own side of the laptop until the other one has it.
      take(a, grips(a, k === a ? middle : 1), held[a]); take(b, grips(b, k === b ? middle : 1), held[b]);
      P.head.rotation.x += 0.1 * middle; P.head.rotation.y += 0.16 * sign(a) * (1 - 2 * go) * track([[0, 0], [0.3, 1], [1.1, 1], [SWAP, 0]], t);
      for (const s of SIDES) P['gaze' + s].rotation.x += 0.3 * track([[0, 0], [0.2, 1], [1, 1], [1.3, 0]], t);
      if (t >= SWAP) { this.carry = b; this.free = a; this.move = null; }
    } else {
      const out = move.kind === 'out', k = move.k, m = sign(k);
      const t = move.t = clamp(move.t + (out ? -dt : dt), 0, STOW);
      const shut = track([[0, 0], [0.32, 1]], t), go = track([[0.16, 0], [HIDDEN, 1]], t), back = track([[HIDDEN, 0], [STOW, 1]], t);
      const paw = flip(BEHIND.getPoint(go), k), r = { x: this.atSide.r.x, y: mix(this.atSide.r.y, 1.75, go), z: this.atSide.r.z };
      const size = mix(1, 0.4, track([[0.62, 0], [HIDDEN, 1]], t));     // shrinks once the body hides it
      laptop.scale.setScalar(size); laptop.visible = t < HIDDEN;
      laptopLid.rotation.x = mix(laptopLid.rotation.x, -1.52, shut);
      place(V(0, 0, 0), r, k);
      laptop.position.copy(paw).sub(flip(this.holdPoint, k).multiplyScalar(size).applyEuler(laptop.rotation));
      laptop.position.y += late;
      held[k] = 1 - back;
      take(k, paw.setY(paw.y + late), 1 - back);
      hands[k].p.x += m * 0.75 * Math.sin(Math.PI * back);              // comes back around the body, not through it
      hands[k].hint.lerp(V(m, -0.2, -0.6), Math.sin(Math.PI * Math.min(1, go)) * 0.6 + 0.4 * go * (1 - back));
      P.body.rotation.y += -m * 0.12 * go * (1 - back); P.head.rotation.y += m * 0.2 * Math.sin(Math.PI * go);
      if (out ? t <= 0 : t >= STOW) { this.carry = out ? k : null; this.free = out ? other(k) : 'R'; this.move = null; }
    }
    for (const k of SIDES) {
      const f = P['fingers' + k].rotation, w = held[k];
      f.set(mix(f.x, 0, w), mix(f.y, sign(k) * 0.3, w), mix(f.z, 0, w));
      P['fingerSet' + k].position.z = GRIP * w;
      P['pads' + k].visible = w < 0.5;
    }
  }

  /* ---------- sign and phone ---------- */
  holding(dt, hands) {
    const p = this.prop;
    if (!p) return;
    p.t = clamp(p.t + (p.away ? -dt : dt), 0, FETCH);
    if (p.away && p.t <= 0) {
      p.mesh.removeFromParent();
      p.mesh.traverse(o => { o.geometry?.dispose(); o.material?.map?.dispose(); o.material?.dispose(); });
      this.prop = null; return;
    }
    const { parts: P } = this.panda, { k, t, mesh } = p, m = sign(k), h = hands[k], pose = HOLD[p.kind];
    const back = track([[0, 0], [0.45, 1]], t), out = track([[0.45, 1], [1.02, 0]], t), show = track([[0.72, 0], [1.16, 1.04], [FETCH, 1]], t);
    h.p.lerp(flip(BEHIND.getPoint(1), k), back); h.p.x += m * 0.75 * Math.sin(Math.PI * back);
    if (t > 0.45) h.p.copy(flip(BEHIND.getPoint(out), k)).lerp(flip(pose.paw, k), show);
    h.hint.lerp(V(m, -0.45, -0.5), back);
    const f = P['fingers' + k].rotation, grip = track([[0.3, 0], [0.45, 1]], t);
    f.set(mix(f.x, 0, grip), mix(f.y, m * 0.3, grip), mix(f.z, 0, grip));
    P['fingerSet' + k].position.z = GRIP * grip; P['pads' + k].visible = grip < 0.5;
    mesh.visible = t > 0.45;
    mesh.scale.setScalar(mix(0.3, 1, track([[0.5, 0], [1.05, 1]], t)));
    const sway = 0.02 * Math.sin(this.time * 1.4) - 0.5 * this.roll.x;  // it swings a little when the panda moves
    mesh.rotation.set(pose.turn[0], m * pose.turn[1], m * (pose.turn[2] - 1.1 * (1 - Math.min(1, show))) + sway);
    P.head.rotation.z += m * 0.04 * show;
  }

  /* ---------- face, voice, nodding, leaning ---------- */
  express(dt, hands) {
    const { parts: P } = this.panda, m = this.free === 'R' ? 1 : -1, F = {};
    for (const key of MOOD_KEYS) F[key] = this.feeling[key].step(this.mood[key] || 0, dt);
    this.F = F;
    P.head.rotation.x += F.pitch; P.head.rotation.y += F.yaw; P.head.rotation.z += F.roll; P.head.position.y += F.lift;
    for (const k of SIDES) {
      const s = sign(k), odd = k === 'R' ? 1 : -1;
      P['gaze' + k].rotation.y += F.gazeX; P['gaze' + k].rotation.x += F.gazeY;
      P['ear' + k].rotation.z -= s * (F.ears + Math.max(0, odd * F.earOdd));
      const brow = P['brow' + k], seen = clamp(F.brow, 0, 1);
      brow.visible = seen > 0.18;
      brow.scale.setScalar(Math.max(0.001, seen));
      brow.position.y += F.browY + Math.max(0, odd * F.browOdd) - 0.12 * (1 - seen);
      brow.rotation.z += -s * F.browTilt;
    }
    // Thinking: the empty paw goes to the chin.
    const k = this.free, chin = clamp(F.chin, 0, 1) * (this.prop?.k === k || this.move ? 0 : 1);
    this.chin = clamp(this.chinSpring.step(chin, dt), 0, 1);
    if (this.chin > 0.01) {
      hands[k].p.lerp(V(-m * 0.5, 2.36, 1.72), this.chin); hands[k].hint.lerp(V(-m * 0.7, -1, 0), this.chin);
      hands[k].p.z += 0.3 * Math.sin(Math.PI * this.chin);
      this.shape(k, V(m * 0.25, 1, 0.1), V(0, 0, -1), [1.25, TUCKED, TUCKED, 0], this.chin);
    }

    // Talking: the mouth follows the sound; the head gives small accents.
    const t = this.time + 0.03, v = this.talking ? this.speech.at(this.time - this.speech.start) : this.voice ? this.voice.at(t - this.voiceAt) : { open: 0, wide: 1 };
    this.talk = v;
    const stress = this.stress.step(v.open, dt);
    P.head.rotation.x += 0.055 * stress; P.head.position.y -= 0.03 * stress;
    P.head.rotation.z += 0.03 * stress * Math.sin(this.time * 1.9); P.head.rotation.y += 0.05 * stress * Math.sin(this.time * 1.27);

    const n = this.headMove;
    if (n) {
      n.t += dt;
      const one = n.name === 'nod' ? 0.46 : 0.56, end = one * n.times, u = n.t / one;
      const fade = track([[0, 0], [0.1, 1], [end - 0.12, 0.75], [end, 0]], n.t);
      if (n.name === 'nod') { const down = Math.sin(2 * Math.PI * u - 0.6); P.head.rotation.x += (0.17 * down + 0.05) * fade; for (const k of SIDES) P['gaze' + k].rotation.x -= 0.1 * down * fade; }
      else { const turn = Math.sin(2 * Math.PI * u); P.head.rotation.y += 0.3 * turn * fade; for (const k of SIDES) { P['gaze' + k].rotation.y -= 0.22 * turn * fade; P['ear' + k].rotation.z += 0.08 * Math.cos(2 * Math.PI * u) * fade; } }
      if (n.t >= end) this.headMove = null;
    }

    const l = this.lean;
    if (l) {
      l.t += dt;
      const w = track([[0, 0], [0.15, -0.1], [0.65, 1.04], [0.85, 1], [0.65 + l.seconds, 1], [1.2 + l.seconds, 0]], l.t);
      P.body.rotation.z -= l.m * 0.17 * w; P.body.rotation.x += (l.m ? 0.07 : 0.2) * w; P.body.rotation.y += l.m * 0.22 * w;
      P.head.rotation.y += l.m * 0.24 * w; P.head.rotation.x -= (l.m ? 0 : 0.12) * w; P.head.rotation.z += (l.m ? -l.m * 0.04 : 0.09) * w;
      P.head.position.z += 0.14 * w;
      for (const k of SIDES) P['gaze' + k].rotation.y += l.m * 0.38 * w;
      if (l.t >= 1.2 + l.seconds) this.lean = null;
    }
  }

  smile(open) {
    const { openMouth, mouth } = this.panda.parts, F = this.F, speaking = this.talking || (this.voice && this.time < this.voiceAt + this.voice.seconds);
    const said = this.talk.open > 0.03 ? 0.12 + 1.15 * this.talk.open : 0;
    const o = speaking ? Math.max(said, 0.6 * F.round) : Math.max(open, F.round);
    super.smile(Math.max(0, o));
    // Larger than the website's happy mouth, so speech reads from a distance.
    openMouth.scale.x *= speaking ? 1.25 * this.talk.wide : 1 - 0.12 * Math.max(0, F.round);
    openMouth.scale.y *= speaking ? 1.3 : 1 + 0.35 * Math.max(0, F.round);
    // The smile flattens, then turns down.
    const { frown } = this.panda.parts, turn = 1 - F.flat;
    mouth.visible = turn > 0; frown.visible = turn <= 0;
    mouth.scale.y = Math.max(0.12, turn); mouth.position.y = -0.87 * (1 - mouth.scale.y);
    frown.scale.y = clamp(-turn * 1.4, 0.12, 1.1); frown.position.y = -0.9 * (1 - frown.scale.y); frown.position.z = 0.05 * (1 - Math.min(1, frown.scale.y));
    mouth.scale.x *= speaking ? mix(1, 0.9 + 0.1 * this.talk.wide, this.talk.open) : 1;
    mouth.position.z += 0.1 * clamp(F.flat, 0, 1);
  }

  /* ---------- paws ---------- */
  /** Turns a paw so the fingers point along `dir` with the palm facing `palm`. Lengths: pointing finger, middle, outer, thumb. */
  shape(k, dir, palm, [pointer, middle, outer, thumb], w) {
    const { parts: P } = this.panda, y = dir.clone().normalize(), z = palm.clone().addScaledVector(y, -palm.dot(y)).normalize();
    P['fingers' + k].quaternion.slerp(new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().makeBasis(y.clone().cross(z), y, z)), w);
    for (const [part, long] of [['pointer', pointer], ['middle', middle], ['outer', outer]]) {
      const thick = long > 1.3 ? 1.25 : 1;
      P[part + k].scale.set(mix(1, thick, w), mix(1, long, w), mix(1, thick, w));
    }
    if (pointer > 1.6) P['pointer' + k].position.x *= 1 - 0.45 * w;
    P['thumb' + k].visible = thumb * w > 0.05; P['thumb' + k].scale.setScalar(Math.max(0.001, thumb * w));
    if (w > 0.4 && (middle < 1 || outer < 1)) P['pads' + k].visible = false; // they belong to open fingers
  }

  gesturing(dt, hands) {
    const g = this.gesture;
    if (!g) return;
    const t = g.t += dt, { parts: P } = this.panda, { k, dir } = g, m = sign(k), h = hands[k], end = REACH + g.seconds;
    if (t >= end + REACH) { this.gesture = null; return; }
    const out = track([[0, 0], [0.13, -0.08], [REACH, 1.04], [REACH + 0.14, 1], [end, 1], [end + REACH, 0]], t), w = clamp(out, 0, 1);
    const nudge = g.beat ? g.beat(t) : Math.sin(Math.PI * clamp((t - 0.95) / 0.34, 0, 1)); // one small "look here"
    const goal = g.spot ? g.spot.clone() : P['upperArm' + k].position.clone().addScaledVector(g.arm.clone().normalize(), g.reach - 0.16 * nudge);
    if (g.spot) goal.y += 0.13 * nudge;
    h.p.lerp(goal, out);
    h.p.x += m * 0.25 * Math.sin(Math.PI * w);
    h.hint.lerp(V(m * 0.3, -1, -0.2), w);
    this.shape(k, dir, g.palm, g.fingers(t), w);

    // Eyes and head go to the thing first, then back to the viewer.
    const there = track([[0, 0], [0.3, 1], [0.45 + g.seconds * 0.5, 1], [0.85 + g.seconds * 0.5, 0]], t) * g.look;
    P.head.rotation.y += 0.38 * dir.x * there; P.head.rotation.x -= 0.28 * dir.y * there;
    for (const s of SIDES) { P['gaze' + s].rotation.y += 0.42 * dir.x * there; P['gaze' + s].rotation.x -= 0.3 * dir.y * there; }
    P.body.rotation.y += m * g.turn * w; P.body.rotation.z += -m * (0.05 * w - 0.02 * nudge);
    P.head.rotation.z += m * 0.05 * w; P.head.position.y += g.spot ? 0.03 * nudge : 0;
    if (g.mouth) this.mouthOpen = Math.max(this.mouthOpen, track([[0.2, 0], [0.45, g.mouth], [end - 0.3, g.mouth], [end, 0]], t));
  }

  /* ---------- last: plant the feet, whatever the body has done ---------- */
  finish(hands) {
    const { parts: P, feet, setFoot } = this.panda, w = this.stand, h = this.heading.x;
    P.body.updateMatrix();
    const inverse = P.body.matrix.clone().invert(), turnBack = P.body.quaternion.clone().invert();
    const tuck = arc(this.jumpT, OFF, LAND, 1);
    for (const k of SIDES) {
      const f = this.steps[k], sit = feet[k], x = f.x - this.x;
      const spot = V(x * Math.cos(h) - f.z * Math.sin(h), SOLE + f.y + this.height + 0.22 * tuck, x * Math.sin(h) + f.z * Math.cos(h) - 0.12 * tuck);
      const turn = new THREE.Quaternion().setFromAxisAngle(Y, f.yaw - h).multiply(new THREE.Quaternion().setFromAxisAngle(X, Math.PI / 2 + f.tip + 0.5 * tuck));
      const foot = sit.foot.clone().applyMatrix4(P.body.matrix).lerp(spot, w);
      foot.y += 0.2 * Math.sin(Math.PI * w);
      setFoot(k, { hip: sit.hip.clone().lerp(flip(HIP, k), w), foot: foot.applyMatrix4(inverse), turn: sit.turn.clone().slerp(turnBack.clone().multiply(turn), w) });
    }
    // Paws go around the body, never through it.
    for (const k of SIDES) {
      const p = hands[k].p, out = Math.hypot(p.x, p.z / 0.92), room = track(BELLY, p.y) + ROOM;
      if (p.y < 2.3 && out < room) { const push = mix(1, room / Math.max(out, 0.2), clamp((2.3 - p.y) / 0.3, 0, 1)); p.x *= push; p.z *= push; }
    }
    super.finish(hands);
    if (this.prop) this.prop.mesh.position.copy(P['paw' + this.prop.k].position).add(V(0, 0, 0.3)); // between the palm and the fingers
    // Eyelids last, on top of the blinking.
    const F = this.F;
    for (const k of SIDES) {
      // Smaller pupils stay just above the white of the eye, and return to normal size while the eye blinks.
      const p = 1 - Math.max(0, F.pupil) * clamp(-P['lid' + k].rotation.x / 1.2, 0, 1);
      P['gaze' + k].scale.set(p, p, Math.max(1, Math.sqrt((0.995 - p * p * 0.376) / 0.624)));
    }
    if (this.joy < 0.01) for (const k of SIDES) {
      const low = clamp(F.lid + (k === 'L' ? F.lidOdd : 0), 0, 0.8), lid = P['lid' + k].rotation;
      lid.x = lid.x + (0.08 - lid.x) * low - 0.2 * F.wide * clamp(-lid.x / 2.4, 0, 1);
    }
  }
}
