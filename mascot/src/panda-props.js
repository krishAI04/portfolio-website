// Things the panda can hold besides the laptop. The origin is where the paw grips.
import * as THREE from 'three';
import { COLORS } from './panda-model.js';

const plate = (w, h, r, depth, bevel = 0.03) => {
  const x = w / 2, y = h / 2, s = new THREE.Shape();
  s.moveTo(-x + r, -y); s.lineTo(x - r, -y); s.quadraticCurveTo(x, -y, x, -y + r); s.lineTo(x, y - r); s.quadraticCurveTo(x, y, x - r, y);
  s.lineTo(-x + r, y); s.quadraticCurveTo(-x, y, -x, y - r); s.lineTo(-x, -y + r); s.quadraticCurveTo(-x, -y, -x + r, -y);
  return new THREE.ExtrudeGeometry(s, { depth, bevelEnabled: true, bevelSize: bevel, bevelThickness: bevel, bevelSegments: 3, curveSegments: 10 }).translate(0, 0, -depth / 2);
};
const solid = (geo, color, roughness = 0.6) => { const m = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ color, roughness })); m.castShadow = m.receiveShadow = true; return m; };
const picture = (w, h, z, map, color = '#ffffff') => { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ map, color, transparent: !!map, toneMapped: false })); m.position.z = z; return m; };

/** Words on a board. Long text wraps and gets smaller until it fits. */
export function buildSign(text) {
  const g = new THREE.Group(), W = 2.5, H = 1.45;
  const stick = solid(new THREE.CylinderGeometry(0.07, 0.07, 1.7, 14), COLORS.marigoldDeep); stick.position.y = 0.3;
  const edge = solid(plate(W, H, 0.2, 0.1), COLORS.teal), front = solid(plate(W - 0.2, H - 0.2, 0.13, 0.04), COLORS.fur, 0.9);
  const board = new THREE.Group(); board.position.set(0, 1.62, 0.04); front.position.z = 0.09;
  const c = document.createElement('canvas'), x = c.getContext('2d'); c.width = 1100; c.height = Math.round(1100 * (H - 0.3) / (W - 0.3));
  const wrap = px => {
    x.font = `800 ${px}px "Bricolage Grotesque", "Segoe UI", system-ui, sans-serif`;
    const lines = [];
    for (const row of String(text).split('\n')) { let line = ''; for (const word of row.split(/\s+/)) { const next = line ? line + ' ' + word : word; if (line && x.measureText(next).width > c.width * 0.94) { lines.push(line); line = word; } else line = next; } lines.push(line); }
    return lines;
  };
  let px = 300, lines = wrap(px);
  while (px > 40 && (lines.length * px * 1.12 > c.height * 0.94 || lines.some(l => x.measureText(l).width > c.width * 0.96))) lines = wrap(px -= 6);
  x.fillStyle = COLORS.ink; x.textAlign = 'center'; x.textBaseline = 'middle';
  lines.forEach((l, i) => x.fillText(l, c.width / 2, c.height / 2 + (i - (lines.length - 1) / 2) * px * 1.12));
  const map = new THREE.CanvasTexture(c); map.colorSpace = THREE.SRGBColorSpace; map.anisotropy = 8;
  board.add(edge, front, picture(W - 0.3, H - 0.3, 0.145, map));
  g.add(stick, board);
  return g;
}

/** A phone with its screen to the viewer. `image` is an optional screenshot, best at 9:19. */
export function buildPhone(image) {
  const g = new THREE.Group(), W = 0.86, H = 1.72, body = new THREE.Group(); body.position.set(0, 0.94, -0.12);
  const sw = W - 0.06, sh = H - 0.06;
  body.add(solid(plate(W, H, 0.15, 0.08), COLORS.ink, 0.35));
  const c = document.createElement('canvas'), x = c.getContext('2d'); c.width = 450; c.height = Math.round(450 * sh / sw);
  const map = new THREE.CanvasTexture(c); map.colorSpace = THREE.SRGBColorSpace; map.anisotropy = 8;
  const round = () => { x.clearRect(0, 0, c.width, c.height); x.beginPath(); x.roundRect(0, 0, c.width, c.height, 58); x.clip(); };
  round();
  x.fillStyle = COLORS.mist; x.fillRect(0, 0, c.width, c.height);     // a simple app until there is a screenshot
  x.fillStyle = COLORS.teal; x.fillRect(0, 0, c.width, 190);
  x.fillStyle = COLORS.marigold; x.beginPath(); x.roundRect(40, 235, c.width - 80, 230, 28); x.fill();
  x.fillStyle = '#ffffff'; for (const y of [510, 640]) { x.beginPath(); x.roundRect(40, y, c.width - 80, 100, 24); x.fill(); }
  g.ready = !image ? Promise.resolve() : new Promise((done, fail) => {
    const img = new Image(); img.crossOrigin = 'anonymous';
    img.onload = () => { const s = Math.max(c.width / img.width, c.height / img.height), w = img.width * s; x.drawImage(img, (c.width - w) / 2, 0, w, img.height * s); map.needsUpdate = true; done(); };
    img.onerror = () => fail(new Error(`Couldn't open the phone picture ${image}`)); img.src = image;
  });
  body.add(picture(sw, sh, 0.075, map));
  g.add(body);
  return g;
}
