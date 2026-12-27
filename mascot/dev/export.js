// Renders the transparent images. window.exportAll() returns { fileName: dataURL }.
import * as THREE from 'three';
import { buildPanda, COLORS } from '../src/panda-model.js';
import { createStage, ASPECT } from '../src/stage.js';

const canvas = document.createElement('canvas');
const stage = createStage(canvas, { preserve: true }), { renderer, scene, camera, ground, key } = stage;
key.shadow.mapSize.set(4096, 4096);
const panda = buildPanda(); scene.add(panda.root);
const P = panda.parts;

const shoot = (w, h) => {
  renderer.setPixelRatio(1); stage.resize(w, h); renderer.render(scene, camera);
  const c = document.createElement('canvas'); c.width = w; c.height = h;
  c.getContext('2d').drawImage(canvas, 0, 0);
  return c;
};
// Cut away empty space; optionally centre on a square. pad is a share of the longest side.
function trim(c, pad = 0.03, square = false) {
  const { width: w, height: h } = c, d = c.getContext('2d').getImageData(0, 0, w, h).data;
  let x0 = w, y0 = h, x1 = 0, y1 = 0;
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) if (d[(y * w + x) * 4 + 3] > 8) { x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y); }
  const bw = x1 - x0 + 1, bh = y1 - y0 + 1, p = Math.round(Math.max(bw, bh) * pad);
  const ow = (square ? Math.max(bw, bh) : bw) + 2 * p, oh = (square ? Math.max(bw, bh) : bh) + 2 * p;
  const o = document.createElement('canvas'); o.width = ow; o.height = oh;
  o.getContext('2d').drawImage(c, x0, y0, bw, bh, (ow - bw) / 2, (oh - bh) / 2, bw, bh);
  return o;
}
// Shrink by halves, which keeps small icons crisp.
function shrink(c, w) {
  const h = Math.round(c.height * w / c.width);
  while (c.width > w * 2) { const n = document.createElement('canvas'); n.width = c.width >> 1; n.height = c.height >> 1; const g = n.getContext('2d'); g.imageSmoothingQuality = 'high'; g.drawImage(c, 0, 0, n.width, n.height); c = n; }
  const o = document.createElement('canvas'); o.width = w; o.height = h;
  const g = o.getContext('2d'); g.imageSmoothingQuality = 'high'; g.drawImage(c, 0, 0, w, h);
  return o;
}

window.exportAll = () => {
  const out = {};
  // The still image for the website: same framing as the live panda, with its ground shadow.
  out['panda-still.webp'] = shrink(shoot(Math.round(2400 * ASPECT), 2400), 860).toDataURL('image/webp', 0.9);
  ground.visible = false;
  out['panda-full-body.png'] = shrink(trim(shoot(3440, 4000)), 1600).toDataURL();
  // Head only
  for (const o of P.body.children) o.visible = o === P.head;
  const head = trim(shoot(4000, 4000), 0.03);
  out['panda-head.png'] = shrink(head, 1600).toDataURL();
  // Icon: straight on, bigger glasses and eyes, so it still reads at 32 pixels.
  P.head.rotation.set(0, 0, 0);
  P.glasses.scale.set(1.02, 1.07, 1.02);
  for (const k of ['R', 'L']) P['eye' + k].scale.setScalar(1.16);
  const face = trim(shoot(4000, 4000), 0, true), icon = document.createElement('canvas'), size = icon.width = icon.height = 2048, g = icon.getContext('2d');
  g.fillStyle = COLORS.marigold; g.beginPath(); g.arc(size / 2, size / 2, size / 2, 0, 7); g.fill();   // the white head needs a colour behind it
  g.imageSmoothingQuality = 'high'; g.drawImage(face, size * 0.1, size * 0.09, size * 0.8, size * 0.8);
  for (const w of [512, 192, 64, 32]) out[`panda-icon-${w}.png`] = shrink(icon, w).toDataURL();
  return out;
};
