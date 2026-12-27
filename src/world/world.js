// The live planet behind the page. mountWorld() draws on a canvas and gives back a few controls.
import * as THREE from 'three';
import { AutoQuality } from '../../mascot/src/quality.js';
import { follow, PATH_RADIUS, PATH_Z, RADIUS, STEP } from './trip.js';
import { createPlanet, createSky, loadPlace, skyProbe, softPictures, TONE } from './planet.js';
import { SUN } from './light.js';
import { createLoop } from './loop.js';

const LOOP_X = 2.9, SIZE = 0.8, YAW = 17 * Math.PI / 180, UP = 9 * Math.PI / 180, FOV = 27;
const PHONE = { at: [0.45, RADIUS - 1.9, PATH_Z], fit: 12.9 }, WIDE = { at: [-4.4, RADIUS + 1.2, PATH_Z], fit: 26 };

/** `places` is a list of names, in the order of the stops. `still` shows places without any movement. */
export async function mountWorld(canvas, { places, still = false, onFrame, onLost } = {}) {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
  renderer.toneMapping = TONE; renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFShadowMap;
  const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(FOV, 1, 4, 140), planet = createPlanet();
  scene.add(createSky(), planet);

  /* Loop and his light */
  const key = new THREE.DirectionalLight(); key.color.setRGB(...SUN.color.map(c => c / 3.5)); key.intensity = 3.5;
  const loop = createLoop(), stand = new THREE.Group();
  stand.position.set(LOOP_X, Math.sqrt(PATH_RADIUS ** 2 - LOOP_X ** 2) + 0.16, PATH_Z);
  stand.rotation.set(0, YAW * 0.8, -LOOP_X / RADIUS * 0.35); stand.scale.setScalar(SIZE); stand.add(loop.panda.root);
  key.target.position.copy(stand.position).y += 2; key.position.copy(key.target.position).addScaledVector(new THREE.Vector3(...SUN.dir), 14);
  key.castShadow = true; key.shadow.mapSize.set(1024, 1024); key.shadow.radius = 7; key.shadow.normalBias = 0.05; Object.assign(key.shadow.camera, { left: -4, right: 4, top: 4, bottom: -4, near: 4, far: 24 });
  scene.add(stand, key, key.target, skyProbe());
  const spot = document.createElement('canvas'); spot.width = spot.height = 64; const g = spot.getContext('2d'), f = g.createRadialGradient(32, 32, 3, 32, 32, 32);
  f.addColorStop(0, 'rgba(58,44,22,.62)'); f.addColorStop(0.5, 'rgba(58,44,22,.3)'); f.addColorStop(1, 'rgba(58,44,22,0)'); g.fillStyle = f; g.fillRect(0, 0, 64, 64);
  const shadow = new THREE.Mesh(new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(spot), transparent: true, depthWrite: false, toneMapped: false, polygonOffset: true, polygonOffsetFactor: -4 }));
  shadow.position.set(stand.position.x + 0.35, stand.position.y - 0.02, PATH_Z - 0.1); shadow.rotation.z = -LOOP_X / PATH_RADIUS; scene.add(shadow);

  const fit = () => {
    const w = canvas.clientWidth, h = canvas.clientHeight; if (!w || !h) return;
    const { at, fit } = w > h ? WIDE : PHONE, a = new THREE.Vector3(...at), far = fit / w * h / 2 / Math.tan(FOV * Math.PI / 360);
    renderer.setSize(w, h, false); camera.aspect = w / h; camera.updateProjectionMatrix();
    camera.position.set(a.x + Math.sin(YAW) * Math.cos(UP) * far, a.y + Math.sin(UP) * far, a.z + Math.cos(UP) * Math.cos(YAW) * far); camera.lookAt(a);
    draw();
  };
  const move = { angle: 0, speed: 0 }; let target = 0, last = 0, raf = 0, alive = true, on = true;
  const stops = places.map(() => null), asked = new Set();
  const bring = i => {                                                // fetch a place shortly before it is needed
    if (i < 0 || i >= places.length || asked.has(i)) return; asked.add(i);
    loadPlace(places[i]).then(p => { if (!alive) return; p.rotation.z = -i * STEP; stops[i] = p; planet.add(p); if (!raf) draw(); }).catch(() => asked.delete(i));
  };
  const draw = () => {
    planet.rotation.z = move.angle;
    const near = Math.round(move.angle / STEP); for (const i of [near, near + 1, near - 1]) bring(i);
    stops.forEach((p, i) => { if (p) p.visible = Math.abs(i * STEP - move.angle) < 1.9; });
    const s = 1 - 0.28 * Math.min(1, loop.height); shadow.scale.set(3.3 * s, 1, 2.3 * s); shadow.material.opacity = 1 - 0.5 * Math.min(1, loop.height);
    renderer.render(scene, camera);
  };
  let shown = -1;
  const present = () => {                                             // on arrival he shows the place, once
    const i = Math.round(move.angle / STEP), there = move.angle === target && Math.abs(i * STEP - target) < 1e-6;
    if (there && i !== shown && stops[i] && !loop.queue.length) { shown = i; loop.present('left', 2.6); }
  };
  const quality = new AutoQuality({ renderer, key }, fit);
  const sizes = new ResizeObserver(fit); sizes.observe(canvas);
  const tick = now => {
    raf = requestAnimationFrame(tick); const dt = Math.min(0.1, (now - last) / 1000); if (now - last < 10) return; last = now;
    const was = move.angle; follow(move, target, dt);
    loop.travel((move.angle - was) * PATH_RADIUS / SIZE); present(); loop.update(dt);
    quality.frame(dt); draw(); onFrame?.(now, renderer.info.render, quality.level);
  };
  const run = () => { const go = alive && on && !still && !document.hidden; if (go && !raf) { last = performance.now(); raf = requestAnimationFrame(tick); } else if (!go) { cancelAnimationFrame(raf); raf = 0; } };
  const lost = e => { e.preventDefault(); on = false; run(); onLost?.(); };
  document.addEventListener('visibilitychange', run); canvas.addEventListener('webglcontextlost', lost);
  loop.update(1 / 60); fit(); softPictures().then(p => { if (alive) { scene.add(p); if (!raf) draw(); } }).catch(() => {}); run();

  return {
    loop, move, renderer,
    /** Where the page wants to be, from angleAt(). `now` skips the walk. */
    goTo(angle, now = still) { target = angle; if (now) { move.angle = angle; move.speed = 0; if (!raf) draw(); } },
    pause(off) { on = !off; run(); },
    destroy() {
      alive = false; run(); sizes.disconnect(); document.removeEventListener('visibilitychange', run); canvas.removeEventListener('webglcontextlost', lost);
      scene.traverse(o => { o.geometry?.dispose(); o.material?.map?.dispose(); o.material?.dispose?.(); }); renderer.dispose();
    },
  };
}
