import { buildPanda } from '../src/panda-model.js';
import { PandaActor } from '../src/panda-actor.js';
import { createVideoStage } from '../src/video-stage.js';
const canvas = document.querySelector('canvas'), $ = s => document.querySelector(s);
const make = options => new PandaActor(buildPanda({ full: true }), options);
const actor = make(), stage = createVideoStage(canvas, actor, { preserve: true });
stage.renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
const size = () => { stage.resize(canvas.clientWidth, canvas.clientHeight); stage.draw(); };
addEventListener('resize', size); size();
const numbers = v => (v === undefined ? [] : [isNaN(v) ? v : +v]);
document.querySelectorAll('[data-do]').forEach(b => b.onclick = () => actor[b.dataset.do](...numbers(b.dataset.arg)));
$('#demo').onclick = () => actor.sayHello().standUp().walkTo(-4).pointAt('right', 1.6).swapLaptop().pointAt('up right', 1.6).putLaptopAway().walkTo(3)
  .pointAt('left', 1.6).pointAt('camera', 1.2).jump(2).walkTo(0).feel('thinking').wait(1.5).feel('surprised').wait(1).feel('calm').present('left').count(3).thumbsUp().showSign('Your project name').say('Hello! This is my project.').finishTalking().putPropAway().takeLaptopOut().celebrate().typeFor(3);
const names = { standUp: 'Standing up', sitDown: 'Sitting down', walkTo: 'Walking', jump: 'Jumping', pointAt: 'Pointing', swapLaptop: 'Swapping laptop hand', putLaptopAway: 'Putting the laptop away', takeLaptopOut: 'Taking the laptop out', sayHello: 'Waving', celebrate: 'Happy', typeFor: 'Typing', present: 'Presenting', count: 'Counting', thumbsUp: 'Thumbs up', nod: 'Nodding', shakeHead: 'Shaking its head', leanIn: 'Leaning in', showProp: 'Holding something', putPropAway: 'Putting it away', enterFrom: 'Walking in', leaveTo: 'Walking off' };
const start = actor.start; actor.start = function (a) { $('#now').textContent = names[a.name] || ''; return start.call(this, a); };
let last = performance.now(), running = true;
const loop = now => { if (!running) return; actor.update((now - last) / 1000); last = now; if (!actor.busy) $('#now').textContent = ''; stage.draw(); requestAnimationFrame(loop); };
requestAnimationFrame(loop);
/** Filmstrip for checks: plays `script` from the start and returns a picture sheet of the wanted moments. */
window.__sheet = (script, times, cols = 4, close = 17, y = 4.4) => {
  running = false; stage.scene.remove(actor.panda.root);
  let seed = 7; const a = make({ random: () => (seed = seed * 16807 % 2147483647) / 2147483647 }); script(a);
  stage.scene.add(a.panda.root);
  const w = 480, h = 330, sheet = document.createElement('canvas'), g = sheet.getContext('2d'), rows = Math.ceil(times.length / cols);
  sheet.width = w * cols; sheet.height = h * rows; g.fillStyle = '#cfe3e0'; g.fillRect(0, 0, sheet.width, sheet.height); g.fillStyle = '#17282d'; g.font = '600 18px system-ui';
  stage.renderer.setPixelRatio(1); stage.resize(960, 660); let i = 0; const cam = stage.camera.position.clone(); stage.camera.position.set(0, y, close);
  for (const t of times) { while (a.time < t - 1e-6) a.update(1 / 60); actor.x = a.x; actor.height = a.height; stage.camera.position.x = a.x; stage.draw(); const x = i % cols * w, y = Math.floor(i / cols) * h; g.drawImage(canvas, x, y, w, h); g.fillText(t.toFixed(2) + 's', x + 10, y + 24); i++; }
  stage.camera.position.copy(cam); stage.scene.remove(a.panda.root); document.body.style.display = 'block'; document.body.replaceChildren(sheet); sheet.style.cssText = 'width:100%;aspect-ratio:auto;max-height:none;display:block'; return a.busy;
};
