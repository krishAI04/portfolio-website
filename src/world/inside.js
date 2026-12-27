// An inside: a place of its own that opens when a visitor steps in. The camera stands still in it, and only the air moves.
import * as THREE from 'three';
import { RADIUS } from './trip.js';
import { loadPlace } from './planet.js';

export const FLOOR = RADIUS + 0.47;
/** Where the camera, Loop and the sky are. `half` is half the angle the picture is wide, in degrees. */
const ROOM = { sky: ['#8ecbd2', '#fff0c9'], eye: [0.3, 2.7, 10], look: [0.3, 2.5, -4], half: { tall: 20, wide: 31 }, from: [0.7, 4.4], stand: [2.05, -1.5], beams: true };
export const INSIDES = {
  'shop-inside': ROOM,
  'nursery-inside': { ...ROOM, butterflies: true },
  // Evening: the lanterns are lit, and fireflies are out. `day` is how much sun and sky are left on Loop.
  'garden-inside': { ...ROOM, sky: ['#1f5a6b', '#e59a6c'], beams: false, fireflies: true, day: { sun: [1, 0.72, 0.5], power: 0.75, sky: 0.62 }, lamps: [[-4.6, -1], [4.9, -0.6], [-4.4, -7.4], [2.6, -8.6], [-3.3, 3], [4, 3.4]] },
  'office-inside': ROOM,
  'workshop-inside': ROOM,
  'trophies-inside': ROOM,
};
const YAW = Math.PI / 180;
/** Points `camera` into the place. `back` is how far it still has to roll in. `floor` is the row of pixels where Loop's feet belong. */
export function aimInside(camera, { eye, look, half, stand }, w, h, back, floor) {
  const tall = h >= w;
  // On a short screen the picture gets a little wider, so Loop's ears stay below the buttons.
  const fits = tall ? Math.min(0.75, 5.7 * w / (2 * (eye[2] - stand[1]) * Math.max(80, floor - 66))) : h < 520 ? 0.78 : 0, side = Math.max(fits, Math.tan((tall ? half.tall : half.wide) * YAW));
  camera.fov = 2 * Math.atan(side * h / w) / YAW; camera.aspect = w / h; camera.clearViewOffset();
  camera.position.set(eye[0], FLOOR + eye[1] + back * 0.08, eye[2] + back); camera.lookAt(look[0], FLOOR + look[1], look[2]); camera.updateMatrixWorld();
  if (!tall) return camera.setViewOffset(w, h, -w * 0.15, 0, w, h);
  camera.updateProjectionMatrix(); const feet = new THREE.Vector3(stand[0], FLOOR, stand[1]); camera.position.z -= back; camera.updateMatrixWorld();
  const y = (1 - feet.project(camera).y) / 2 * h; camera.position.z += back; camera.updateMatrixWorld(); camera.setViewOffset(w, h, 0, y - floor, w, h);
}

const picture = (w, h, paint) => { const c = document.createElement('canvas'); c.width = w; c.height = h; paint(c.getContext('2d')); return new THREE.CanvasTexture(c); };
/** The finished inside, with what moves in its air: sunbeams, dust, butterflies or fireflies. `move(t)` keeps the air alive. */
export async function loadInside(name) {
  const cfg = INSIDES[name], g = await loadPlace(name), at = new THREE.Vector3(0, FLOOR, 0); g.rise.value = 1; g.children[0].material.uniforms.haze.value = 0.05; g.children[1].visible = false;
  const glow = { transparent: true, depthWrite: false, toneMapped: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide };
  const beam = picture(64, 128, c => { const f = c.createLinearGradient(0, 0, 64, 0); f.addColorStop(0, '#0000'); f.addColorStop(0.5, '#ffe2a8'); f.addColorStop(1, '#0000'); c.fillStyle = f; c.fillRect(0, 0, 64, 128); const d = c.createLinearGradient(0, 0, 0, 128); d.addColorStop(0, '#000a'); d.addColorStop(0.35, '#0000'); d.addColorStop(1, '#000'); c.fillStyle = d; c.fillRect(0, 0, 64, 128); });
  const beams = (cfg.beams ? [[-1.6, -8, 2.2], [0.8, -6.5, 1.5], [2.6, -2.6, 2.4], [-2.4, -2, 1.7]] : []).map(([x, z, w]) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, 11), new THREE.MeshBasicMaterial({ ...glow, map: beam, opacity: 0.17 })); m.position.set(x, FLOOR + 4.4, z); m.rotation.z = -0.72; m.renderOrder = 5; g.add(m); return m; });
  const dot = picture(32, 32, c => { const f = c.createRadialGradient(16, 16, 0, 16, 16, 16); f.addColorStop(0, '#fff'); f.addColorStop(1, '#0000'); c.fillStyle = f; c.fillRect(0, 0, 32, 32); });
  const n = 60, spots = new Float32Array(n * 3), home = Array.from({ length: n }, (_, i) => [((i * 0.618) % 1 - 0.5) * 9, ((i * 0.755) % 1) * 6 + 0.4, ((i * 0.57) % 1) * -11 + 4]);
  const dust = new THREE.Points(new THREE.BufferGeometry().setAttribute('position', new THREE.BufferAttribute(spots, 3)), new THREE.PointsMaterial({ ...glow, map: dot, color: cfg.fireflies ? '#ffd35c' : '#ffe9bd', size: cfg.fireflies ? 0.2 : 0.085, opacity: 0.75 })); dust.position.copy(at); dust.frustumCulled = false; dust.renderOrder = 6; g.add(dust);
  const wing = new THREE.CircleGeometry(0.17, 14).translate(0.15, 0, 0), flies = (cfg.butterflies ? ['#f0b02c', '#e2714f'] : []).map(c => { const f = new THREE.Group(), m = new THREE.MeshBasicMaterial({ color: c, side: THREE.DoubleSide, toneMapped: false }); f.wings = [1, -1].map(s => { const h = new THREE.Group(), a = new THREE.Mesh(wing, m), b = new THREE.Mesh(wing, m); a.rotation.x = b.rotation.x = -1.1; a.position.z = -0.09; b.position.z = 0.1; b.scale.setScalar(0.72); h.add(a, b); h.side = s; if (s < 0) h.scale.x = -1; f.add(h); return h; }); g.add(f); return f; });
  if (cfg.lamps) { const halo = new THREE.Points(new THREE.BufferGeometry().setAttribute('position', new THREE.Float32BufferAttribute(cfg.lamps.flatMap(([x, z]) => [x, 2.4, z]), 3)), new THREE.PointsMaterial({ ...glow, map: dot, color: '#ff9d3c', size: 3.4, opacity: 0.42 })); halo.position.copy(at); halo.renderOrder = 4; g.add(halo); }
  g.move = t => {
    for (let i = 0; i < n; i++) { const [x, y, z] = home[i]; spots[i * 3] = x + Math.sin(t * 0.21 + i) * 0.5; spots[i * 3 + 1] = (y + t * 0.06) % 6.4 + 0.2; spots[i * 3 + 2] = z + Math.cos(t * 0.17 + i * 2) * 0.4; }
    dust.geometry.attributes.position.needsUpdate = true; if (cfg.fireflies) dust.material.opacity = 0.6 + 0.3 * Math.sin(t * 1.3); beams.forEach((b, i) => { b.material.opacity = 0.15 + 0.04 * Math.sin(t * 0.5 + i * 1.7); });
    flies.forEach((f, i) => { const a = t * (0.33 + i * 0.09) + i * 3; f.position.set(3.4 + Math.sin(a) * 0.9 - i * 6.4, FLOOR + 4.3 - i * 1.7 + Math.sin(a * 2.3) * 0.4, -3 + Math.cos(a) * 1.2); f.rotation.set(0.35, a + 1.6, 0); for (const w of f.wings) w.rotation.z = w.side * (0.35 + 0.75 * Math.sin(t * 13 + i)); });
  };
  g.move(0); return g;
}
