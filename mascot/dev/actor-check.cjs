// Plays every video movement and looks for sliding feet, sudden jumps, paws leaving the laptop and paws inside the head or body.
const path = require('path'), fs = require('fs'), dir = path.join(__dirname, '..');
const esbuild = require(require.resolve('esbuild', { paths: [process.env.ESBUILD_FROM || dir] }));
const out = path.join(dir, 'preview', 'actor-check.bundle.cjs');
esbuild.buildSync({ stdin: { contents: "export * from './src/panda-model.js'; export * from './src/panda-actor.js'; export * as THREE from 'three';", resolveDir: dir }, bundle: true, platform: 'node', format: 'cjs', outfile: out, nodePaths: process.env.THREE_FROM ? [process.env.THREE_FROM] : [] });
const { buildPanda, PandaActor, THREE } = require(out); fs.unlinkSync(out);
const scenes = {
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
  play(actor); const P = actor.panda.parts, r = { slide: 0, jump: 0, where: '', gap: 0, gapAt: 0, head: 9, headAt: '', under: 9, bad: 0 }, prev = {};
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
      const v = P.skull.worldToLocal(at(P['paw' + k]).clone()), d = Math.hypot(v.x / 2.42, v.y / 2.22, v.z / 2.15);
      if (d < r.head) { r.head = d; r.headAt = `${k} ${actor.time.toFixed(2)}s`; }
      if (actor.carry === k && !actor.move && actor.sit <= 0) { const g = actor.holdPoint.clone(); if (k === 'R') g.x *= -1; const e = P.laptop.localToWorld(g).distanceTo(at(P['paw' + k])); if (e > r.gap) { r.gap = e; r.gapAt = actor.time; } }
    }
  }
  const ok = !r.bad && r.slide < 0.002 && r.gap < 0.03 && r.head > 1 && r.jump < 0.3 && r.under > 0.3 && i < 6000; if (!ok) fail++;
  console.log(ok ? 'ok  ' : 'FAIL', name.padEnd(22), `${(i / 60).toFixed(1)}s  foot slide ${r.slide.toFixed(4)}  biggest move ${r.jump.toFixed(3)} (${r.where})  laptop gap ${r.gap.toFixed(3)} @${r.gapAt.toFixed(2)}  head ${r.head.toFixed(2)} (${r.headAt})  lowest foot ${r.under.toFixed(2)} bad ${r.bad}`);
}
process.exit(fail ? 1 : 0);
