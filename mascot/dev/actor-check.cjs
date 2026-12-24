// Plays every video movement and looks for sliding feet, sudden jumps, paws leaving the laptop and paws inside the head or body.
const path = require('path'), fs = require('fs'), dir = path.join(__dirname, '..');
const esbuild = require(require.resolve('esbuild', { paths: [process.env.ESBUILD_FROM || dir] }));
const out = path.join(dir, 'preview', 'actor-check.bundle.cjs');
esbuild.buildSync({ stdin: { contents: "export * from './src/panda-model.js'; export * from './src/panda-actor.js'; export * as THREE from 'three';", resolveDir: dir }, bundle: true, platform: 'node', format: 'cjs', outfile: out, nodePaths: process.env.THREE_FROM ? [process.env.THREE_FROM] : [] });
const { buildPanda, PandaActor, THREE } = require(out); fs.unlinkSync(out);
// Just enough of a page for the sign and phone pictures.
const ctx = new Proxy({}, { get: (_, k) => (k === 'measureText' ? t => ({ width: t.length * 20 }) : () => {}), set: () => true });
globalThis.document = { createElement: () => ({ getContext: () => ctx, width: 0, height: 0 }) };
const belly = [[0.12, 1], [0.42, 1.34], [0.9, 1.4], [1.5, 1.28], [2.05, 1.06], [2.5, 0.8]]; // the hoodie's shape: height, radius
const radius = y => { const i = belly.findIndex(q => q[0] >= y); if (i < 1) return 0; const [a, b] = [belly[i - 1], belly[i]]; return a[1] + (b[1] - a[1]) * (y - a[0]) / (b[0] - a[0]); };
const scenes = {
  'gestures (laptop)': a => a.standUp().present('left').present('right').count(3).thumbsUp().nod(3).shakeHead().leanIn('left').leanIn('right').leanIn(),
  'gestures (free)': a => a.putLaptopAway().standUp().present('right').present('left').count(2).thumbsUp().swapLaptop(),
  moods: a => a.feel('thinking').wait(1.5).feel('surprised').wait(1).feel('confused').wait(1).feel('oops').wait(1).feel('sad').wait(1).feel('thinking').wait(1).sayHello().feel('calm').celebrate(),
  'moods standing': a => a.standUp().feel('thinking').wait(1).pointAt('left').walkTo(2).feel('calm').wait(1).swapLaptop().feel('thinking').wait(1).swapLaptop(),
  props: a => a.standUp().showSign('Hi').walkTo(2).jump().showPhone().showSign('A', 'right').pointAt('left').showPhone(undefined, 'left').pointAt('left').takeLaptopOut('left').showSign('B').typeFor(1),
  'in and out': a => a.enterFrom('left', -2).say('Hello there, my friend.').sayHello().leaveTo('right'),
  talking: a => a.say('One two three.').say('Four five.').count(3).finishTalking().startAt(12).nod(),
  'stand, sit': a => a.standUp().sitDown(), walk: a => a.walkTo(4).walkTo(-4).walkTo(-3.5).walkTo(0), jump: a => a.standUp().jump(2),
  'point (laptop right)': a => a.standUp().pointAt('left').pointAt('up').pointAt('camera').pointAt('up left').pointAt('down left'),
  'point (laptop left)': a => a.standUp().swapLaptop().pointAt('right').pointAt('up').pointAt('camera').pointAt('up right').pointAt('down right').pointAt({ x: 5, y: 7 }),
  'point sitting': a => a.pointAt('left').pointAt('right').pointAt('up'),
  swap: a => a.swapLaptop().swapLaptop().standUp().swapLaptop(), 'away, out': a => a.putLaptopAway().takeLaptopOut('left').standUp().putLaptopAway().takeLaptopOut('right'),
  'empty paws': a => a.putLaptopAway().walkTo(2).jump().sayHello().celebrate().pointAt('right').pointAt('left'),
  'left paw waves': a => a.swapLaptop().sayHello().celebrate().standUp().sayHello().celebrate(), typing: a => a.standUp().swapLaptop().typeFor(2).jump(),
};
let fail = 0;
for (const [name, play] of Object.entries(scenes)) {
  let seed = 7; const actor = new PandaActor(buildPanda({ full: true }), { random: () => (seed = seed * 16807 % 2147483647) / 2147483647 });
  play(actor); const P = actor.panda.parts, r = { slide: 0, jump: 0, where: '', gap: 0, gapAt: 0, belly: 9, bellyAt: '', head: 9, headAt: '', under: 9, bad: 0 }, prev = {};
  const at = (o, v = new THREE.Vector3()) => o.getWorldPosition(v);
  let i = 0;
  for (; actor.busy && i < 6000; i++) {
    actor.update(1 / 60); actor.panda.root.updateMatrixWorld(true);
    for (const k of ['pawR', 'pawL', 'skull', 'footR', 'footL', 'laptop']) {
      const p = at(P[k]).clone(); if (![p.x, p.y, p.z].every(Number.isFinite)) r.bad++;
      if (prev[k] && (k !== 'laptop' || (P.laptop.visible && prev.vis))) { const d = p.distanceTo(prev[k]); if (d > r.jump) { r.jump = d; r.where = `${k} ${actor.time.toFixed(2)}s`; } }
      if (k.startsWith('foot')) {
        r.under = Math.min(r.under, p.y);
        if (prev[k] && actor.up >= 0.95 && p.y < 0.361 && prev[k].y < 0.361) r.slide = Math.max(r.slide, Math.hypot(p.x - prev[k].x, p.z - prev[k].z));
      }
      prev[k] = p;
    }
    prev.vis = P.laptop.visible;
    for (const k of ['R', 'L']) {
      const q = P['paw' + k].position, out = radius(q.y) ? Math.hypot(q.x, q.z / 0.92) - radius(q.y) : 9;
      if (out < r.belly) { r.belly = out; r.bellyAt = `${k} ${actor.time.toFixed(2)}s`; }
      const v = P.skull.worldToLocal(at(P['paw' + k]).clone()), d = Math.hypot(v.x / 2.42, v.y / 2.22, v.z / 2.15);
      if (d < r.head) { r.head = d; r.headAt = `${k} ${actor.time.toFixed(2)}s`; }
      if (actor.carry === k && !actor.move && actor.sit <= 0) { const g = actor.holdPoint.clone(); if (k === 'R') g.x *= -1; const e = P.laptop.localToWorld(g).distanceTo(at(P['paw' + k])); if (e > r.gap) { r.gap = e; r.gapAt = actor.time; } }
    }
  }
  const ok = !r.bad && r.slide < 0.002 && r.gap < 0.03 && r.head > 1 && r.belly > 0.2 && r.jump < 0.3 && r.under > 0.3 && i < 6000; if (!ok) fail++;
  console.log(ok ? 'ok  ' : 'FAIL', name.padEnd(22), `${(i / 60).toFixed(1)}s  foot slide ${r.slide.toFixed(4)}  biggest move ${r.jump.toFixed(3)} (${r.where})  laptop gap ${r.gap.toFixed(3)} @${r.gapAt.toFixed(2)}  head ${r.head.toFixed(2)} (${r.headAt})  belly ${r.belly.toFixed(2)} (${r.bellyAt})  lowest foot ${r.under.toFixed(2)} bad ${r.bad}`);
}
process.exit(fail ? 1 : 0);
