// The panda as a performer for videos: everything the website panda does, plus standing, walking,
// jumping, pointing and handling the laptop. Give it a list of actions and it plays them in order.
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
const SIT_PAW = V(0.92, 1.12, 1.36), STAND_PAW = V(1.74, 0.86, 0.5);  // where an empty paw rests
const SIT_HINT = V(1, -0.25, -0.3), STAND_HINT = V(1, 0.1, -0.7);

/* Walking: feet stay planted on the ground and step only when the body has moved on */
const SPEED = 2, PUSH = 5, TURN = 1.05, STEP = 0.32, STEP_UP = 0.24;  // units a second; acceleration; radians; seconds; height

/* Jumping: crouch, take off, land, settle. Same gravity as the happy hop. */
const JUMP = 1.45, OFF = 0.36, LAND = 0.9, HIGH = 1.25;
const CROUCH = [[0, 0], [0.2, 1], [0.24, 1], [OFF, -0.1], [LAND, 0], [0.99, 0.85], [1.2, -0.08], [1.38, 0]];
const STRETCH = [[0, 0], [0.2, -0.7], [0.4, 0.8], [0.62, 0], [LAND, 0.4], [0.98, -0.9], [1.14, 0.25], [1.3, 0]];

/* Pointing */
const REACH = 0.45, ARM = 1.76;
const DIRECTIONS = {
  left: [-1, 0.05, 0.3], right: [1, 0.05, 0.3], up: [0.25, 1, 0.3],
  'up left': [-0.8, 0.62, 0.3], 'up right': [0.8, 0.62, 0.3], 'down left': [-0.8, -0.5, 0.45], 'down right': [0.8, -0.5, 0.45],
  camera: [0.2, 0.08, 1],
};

/* Laptop */
const SWAP = 1.45, STOW = 1.25, HIDDEN = 0.86;                        // HIDDEN: the moment it is behind the back
const MIDDLE = V(0, 1.9, 2.36), MIDDLE_GRIP = V(0.55, -0.3, -0.7);    // both paws hold it here for a moment
const BEHIND = new THREE.CatmullRomCurve3([V(1.5, 1.42, 1.55), V(2.2, 1.35, 0.8), V(2.02, 1.3, -0.4), V(1.2, 1.35, -1.15)]);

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
    this.jumpT = this.pointT = 99; this.point = null;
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
  /** 'left', 'right', 'up', 'up left', 'up right', 'down left', 'down right', 'camera', or { x, y } on the stage. */
  pointAt(where, seconds = 2) { return this.add('pointAt', where, seconds); }
  swapLaptop() { return this.add('swapLaptop'); }
  putLaptopAway() { return this.add('putLaptopAway'); }
  /** The side it appears on: 'right' (as in the still image) or 'left'. */
  takeLaptopOut(side = 'right') { return this.add('takeLaptopOut', side); }
  sayHello() { return this.add('sayHello'); }
  celebrate() { return this.add('celebrate'); }
  typeFor(seconds = 3) { return this.add('typeFor', seconds); }
  wait(seconds) { return this.add('wait', seconds); }
  get busy() { return !!this.now || this.queue.length > 0; }

  /* ---------- the running order ---------- */
  /** Starts an action and returns a function that says when it is finished; null if something else must happen first. */
  start({ name, args }) {
    const first = (...need) => { this.queue.unshift({ name: need[0], args: need.slice(1) }, { name, args }); return null; };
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
      case 'pointAt': {
        const point = this.aim(args[0]);
        if (this.carry === point.k) return first('swapLaptop');
        this.point = { ...point, seconds: args[1] }; this.pointT = 0;
        return after(args[1] + REACH * 2);
      }
      case 'swapLaptop':
        if (!this.carry) return done;
        this.move = { kind: 'swap', k: this.carry, t: 0 }; return () => !this.move;
      case 'putLaptopAway':
        if (!this.carry) return done;
        this.move = { kind: 'away', k: this.carry, t: 0 }; return () => !this.move;
      case 'takeLaptopOut': {
        const k = args[0] === 'left' ? 'R' : 'L';
        if (this.carry) return this.carry === k ? done : first('swapLaptop');
        this.move = { kind: 'out', k, t: STOW }; return () => !this.move;
      }
      case 'sayHello': this.wave(); return after(3);
      case 'celebrate': this.happy(); return after(2.4);
      case 'typeFor':
        if (this.standing) return first('sitDown');
        if (this.carry !== 'L') return first('takeLaptopOut', 'right');
        this.play('typing');
        return () => { if (this.time - t0 >= args[0] + 1.6) this.play('idle'); return this.mode === 'idle' && this.sit <= 0; };
      default: throw new Error(`The panda doesn't know "${name}"`);
    }
  }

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
    this.jumpT += dt; this.pointT += dt;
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
    const fly = track([[0, 0], [0.22, -0.5], [0.62, 1], [0.82, 0.85], [1.05, -0.15], [1.35, 0]], j < JUMP ? j : 0);
    for (const k of SIDES) {
      const m = sign(k), h = hands[k], f = P['fingers' + k].rotation, ahead = (k === 'R' ? -1 : 1) * this.swing.x;
      h.p.copy(flip(SIT_PAW.clone().lerp(STAND_PAW, this.stand), k));
      h.hint.copy(flip(SIT_HINT.clone().lerp(STAND_HINT, this.stand), k));
      h.p.z += 0.95 * ahead * this.stand; h.p.y += 0.22 * Math.max(0, ahead);
      h.p.x += m * (0.12 * Math.sin(Math.PI * this.stand) + 0.42 * Math.max(0, fly));
      h.p.y += 1.15 * Math.max(0, fly); h.p.z += 0.7 * fly;
      f.set(mix(1.5, 2.75, this.stand) - 1.5 * Math.max(0, fly), m * -mix(0.35, 0.15, this.stand), m * -0.3 * Math.max(0, fly));
    }
    this.laptop(dt, hands, 0.3 * drag - 0.5 * this.bob);
    this.pointing(hands);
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

  /* ---------- pointing ---------- */
  pointing(hands) {
    const t = this.pointT, p = this.point;
    if (!p || t > p.seconds + REACH * 2) return;
    const { parts: P } = this.panda, { k, dir, arm } = p, m = sign(k), h = hands[k], end = REACH + p.seconds;
    const out = track([[0, 0], [0.13, -0.08], [REACH, 1.04], [REACH + 0.14, 1], [end, 1], [end + REACH, 0]], t), w = clamp(out, 0, 1);
    const nudge = Math.sin(Math.PI * clamp((t - 0.95) / 0.34, 0, 1));    // one small "look here"
    const goal = P['upperArm' + k].position.clone().addScaledVector(arm, ARM - 0.16 * nudge);
    h.p.lerp(goal, out);
    h.p.x += m * 0.25 * Math.sin(Math.PI * w);
    h.hint.lerp(V(m * 0.3, -1, -0.2), w);

    // One finger out, the others tucked in, palm down.
    const palm = V(0, -1, 0.15), hand = P['fingers' + k];
    if (Math.abs(dir.y) > 0.8) palm.set(0, 0.2, 1);
    palm.addScaledVector(dir, -palm.dot(dir)).normalize();
    const aim = new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().makeBasis(dir.clone().cross(palm), dir, palm));
    hand.quaternion.slerp(aim, w);
    P['pointer' + k].scale.set(mix(1, 1.25, w), mix(1, 2.05, w), mix(1, 1.25, w)); P['pointer' + k].position.x *= 1 - 0.45 * w;
    P['others' + k].scale.set(1, mix(1, 0.42, w), 1);
    if (w > 0.4) P['pads' + k].visible = false;                       // they belong to open fingers

    // Eyes and head go to the thing first, then back to the viewer.
    const there = track([[0, 0], [0.3, 1], [0.45 + p.seconds * 0.5, 1], [0.85 + p.seconds * 0.5, 0]], t) * (p.ahead ? 0 : 1);
    P.head.rotation.y += 0.38 * dir.x * there; P.head.rotation.x -= 0.28 * dir.y * there;
    for (const s of SIDES) { P['gaze' + s].rotation.y += 0.42 * dir.x * there; P['gaze' + s].rotation.x -= 0.3 * dir.y * there; }
    P.body.rotation.y += (p.ahead ? -m * 0.18 : m * 0.1) * w; P.body.rotation.z += -m * (0.05 * w - 0.02 * nudge);
    P.head.rotation.z += m * 0.05 * w;
    this.mouthOpen = Math.max(this.mouthOpen, track([[0.2, 0], [0.45, 0.8], [end - 0.3, 0.8], [end, 0]], t));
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
    super.finish(hands);
  }
}
