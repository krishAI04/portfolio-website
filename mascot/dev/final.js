// The finished component in one file, with a speed test, for trying on a phone.
import { PandaMascot } from '../src/element.js';
import { mountPanda } from '../src/live.js';
let live, gaps = null;
PandaMascot.load = async () => ({ mountPanda: (canvas, options) => {
  live = mountPanda(canvas, options);
  const update = live.anim.update;
  live.anim.update = function (dt) { gaps?.push(dt * 1000); update.call(this, dt); };
  return live;
} });
const panda = document.querySelector('panda-mascot'), $ = s => document.querySelector(s), wait = ms => new Promise(r => setTimeout(r, ms));
$('#idle').onclick = () => { panda.mode = 'idle'; };
$('#typing').onclick = () => { panda.mode = 'typing'; };
$('#wave').onclick = () => panda.wave();
$('#test').onclick = async () => {
  const out = $('#result'), lines = [];
  if (!panda.live) { out.textContent = 'Showing the still image: animations are turned off on this device, or 3D is not available.'; return; }
  $('#test').disabled = true; panda.mode = 'idle';
  out.textContent = 'Testing, about 20 seconds. Keep the screen on.';
  await wait(3500);
  const wander = () => { const t = performance.now() / 500; dispatchEvent(new PointerEvent('pointermove', { clientX: innerWidth * (0.5 + 0.5 * Math.sin(t)), clientY: innerHeight * (0.4 + 0.4 * Math.cos(t * 1.3)), pointerType: 'touch' })); };
  for (const [name, start] of [['Following touch', () => {}], ['Happy', () => panda.celebrate()], ['Wave', () => panda.wave()], ['Typing', () => { panda.mode = 'typing'; }]]) {
    start(); gaps = [];
    const id = name === 'Following touch' ? setInterval(wander, 16) : 0;
    await wait(3800); clearInterval(id);
    const g = gaps.sort((a, b) => a - b); gaps = null;
    lines.push(g.length ? `${name}: ${Math.round(1000 * g.length / g.reduce((a, b) => a + b, 0))} fps (slowest 5%: ${Math.round(1000 / g[Math.floor(g.length * 0.95)])} fps)` : `${name}: not drawn`);
  }
  out.textContent = [...lines, `Quality step ${live.quality.level + 1} of 4`].join('\n');
  $('#test').disabled = false; panda.mode = 'idle';
};
