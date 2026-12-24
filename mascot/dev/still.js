import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { buildPanda } from '../src/panda-model.js';
import { createStage } from '../src/stage.js';
const canvas = document.querySelector('canvas');
const { renderer, scene, camera } = createStage(canvas, { preserve: true });
const panda = buildPanda(); scene.add(panda.root);
const ctl = new OrbitControls(camera, canvas);
ctl.target.set(0, 3.05, 0); ctl.enablePan = false; ctl.minDistance = 9; ctl.maxDistance = 26; ctl.maxPolarAngle = 1.62;
const draw = () => renderer.render(scene, camera);
function size() {
  const w = canvas.clientWidth, h = canvas.clientHeight;
  renderer.setPixelRatio(Math.min(devicePixelRatio, 2)); renderer.setSize(w, h, false);
  camera.aspect = w / h; camera.fov = w / h < 0.95 ? 24 / (w / h) * 0.95 : 24; camera.updateProjectionMatrix(); draw();
}
function view(deg, up = 0.95) {
  const a = deg * Math.PI / 180;
  camera.position.set(Math.sin(a) * 18, 3.05 + up, Math.cos(a) * 18); ctl.update(); draw();
}
ctl.addEventListener('change', draw); addEventListener('resize', size);
document.querySelectorAll('[data-view]').forEach(b => b.onclick = () => view(+b.dataset.view));
size(); view(0);
window.__panda = { THREE, panda, view, draw, renderer, scene, camera };
