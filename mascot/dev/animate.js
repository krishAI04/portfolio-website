import * as THREE from 'three';
import { buildPanda } from '../src/panda-model.js';
import { PandaAnimator } from '../src/panda-animator.js';
import { followPointer } from '../src/follow.js';
import { AutoQuality } from '../src/quality.js';
import { createStage } from '../src/stage.js';
const canvas = document.querySelector('canvas'), $ = s => document.querySelector(s);
const stage = createStage(canvas, { preserve: true }), { renderer, scene, camera } = stage;
const panda = buildPanda(); scene.add(panda.root);
const anim = new PandaAnimator(panda);
const ground = stage.ground.scale.clone();
const draw = () => {
  stage.ground.scale.copy(ground).multiplyScalar(1 - 0.22 * anim.height);   // the shadow shrinks as the panda leaves the ground
  stage.ground.material.opacity = 1 - 0.6 * anim.height;
  renderer.render(scene, camera);
};
const size = () => {
  stage.resize(canvas.clientWidth, canvas.clientHeight); draw();
};
const quality = new AutoQuality(stage, size);
addEventListener('resize', size);
const calm = matchMedia('(prefers-reduced-motion: reduce)');
let playing = false, last = 0, gaps = null;
const loop = now => {
  if (!playing) return;
  const dt = (now - last) / 1000; last = now;
  gaps?.push(dt * 1000);
  anim.update(dt); quality.frame(dt); draw();
  $('#speed').textContent = quality.fps ? `${Math.round(quality.fps)} frames a second, quality step ${quality.level + 1} of 4` : 'Measuring speed';
  requestAnimationFrame(loop);
};
const play = on => { if (on === playing) return; playing = on; $('#play').textContent = on ? 'Pause' : 'Play'; if (on) { last = performance.now(); requestAnimationFrame(loop); } };
$('#play').onclick = () => play(!playing);
document.querySelectorAll('[data-mode]').forEach(b => b.onclick = () => {
  anim.play(b.dataset.mode); play(true);
  document.querySelectorAll('[data-mode]').forEach(o => o.setAttribute('aria-pressed', o === b));
});
const caster = new THREE.Raycaster();
const over = e => {
  const r = canvas.getBoundingClientRect();
  caster.setFromCamera(new THREE.Vector2((e.clientX - r.left) / r.width * 2 - 1, 1 - (e.clientY - r.top) / r.height * 2), camera);
  return panda.isOver(caster.ray);
};
const cheer = () => { play(true); anim.happy(); };
canvas.addEventListener('pointermove', e => { canvas.style.cursor = over(e) ? 'pointer' : ''; });
canvas.addEventListener('click', e => { if (over(e)) cheer(); });
followPointer({ canvas, camera, panda, anim });
$('#happy').onclick = cheer;
$('#wave').onclick = () => { play(true); anim.wave(); };
// Runs each animation for 5 seconds and shows the real frame rate, to be read off a phone.
$('#test').onclick = async () => {
  const out = $('#result'), wait = ms => new Promise(r => setTimeout(r, ms)), lines = [];
  $('#test').disabled = true; out.hidden = false; size(); play(true); anim.play('idle');
  out.textContent = 'Testing, about 20 seconds.\nKeep the screen on.';
  await wait(3000);
  for (const [name, start] of [['Idle', () => {}], ['Typing', () => anim.play('typing')], ['Wave', () => { anim.play('idle'); anim.wave(); }]]) {
    start(); gaps = []; await wait(5000);
    const g = gaps.sort((a, b) => a - b); gaps = null;
    lines.push(`${name}: ${Math.round(1000 * g.length / g.reduce((a, b) => a + b, 0))} fps (slowest 5%: ${Math.round(1000 / g[Math.floor(g.length * 0.95)])} fps)`);
  }
  out.textContent = [...lines, `Quality step ${quality.level + 1} of 4, ${canvas.width} x ${canvas.height}`].join('\n');
  $('#test').disabled = false; size();
};
calm.addEventListener('change', () => play(!calm.matches));
play(!calm.matches);
window.__panda = { panda, anim, draw, play, renderer, quality, stage, PandaAnimator };
