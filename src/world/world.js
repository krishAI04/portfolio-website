// The live planet behind the page. mountWorld() draws on a canvas and gives back a few controls.
import * as THREE from 'three';
import { AutoQuality } from '../../mascot/src/quality.js';
import { follow, PATH_RADIUS, PATH_Z, RADIUS, SIZE, STAND, STEP, gaze, createClock } from './trip.js';
import { LISTEN } from './stops.js';
import { createPlanet, createSky, loadPlace, pause as rest, skyProbe, softPictures, TONE } from './planet.js';
import { SUN } from './light.js';
import { aimInside, FLOOR, INSIDES, loadInside } from './inside.js';
import { createLoop, createOwner } from './loop.js';

const YAW = 17 * Math.PI / 180, UP = 9 * Math.PI / 180, FOV = 27, GROW = 1.25, NEAR = 0.78, AWAY = 0.95;
const PHONE = { at: [0.45, RADIUS - 1.9, PATH_Z], fit: 12.9 }, WIDE = { at: [-4.4, RADIUS + 1.2, PATH_Z], fit: 26 };
/* The opening, in seconds: the planet swells out of the "o", the shop grows, Loop drops in. */
const SWELL = [1.1, 3.1], SHOP = 2.8, DROP = [4, 4.5];
/* Stepping in, in seconds: Loop walks to the door while the light swallows the picture; inside, the camera rolls to its place and stops. */
const DOOR = 1.05, VEIL = [0.6, 1], ROLL = 1.7, OUT = 0.45, HOME = 1, NEARBY = 0.8;
/* Before the opening starts, as much as possible is loaded: at least LEAST and at most MOST milliseconds after the page was opened. */
const LEAST = 1900, MOST = 5000, sleep = ms => new Promise(r => setTimeout(r, Math.max(0, ms)));
const ease = t => t * t * (3 - 2 * t);
const part = (t, [a, b]) => Math.min(1, Math.max(0, (t - a) / (b - a)));

/** Older phones (iPhones before 16.4) cannot open the place files: the page keeps its pictures there. */
export const canRun = () => typeof DecompressionStream === 'function';

/**
 * `stops`: see stops.js. `feet()`: how many pixels from the top Loop's feet belong on a tall screen.
 * `floor()`: the same inside a place, where the words need more room. `onVeil(0 to 1)`: how much light covers the picture.
 * `onLoad(0 to 1)`: how much is ready before the opening.
 * `opening`: { x, y, r } in pixels, the letter the planet grows out of. Leave it out to start with the finished world.
 */
export async function mountWorld(canvas, { stops, feet, floor, opening, onFrame, onLoad, onLost, onBack, onVeil } = {}) {
  if (!canRun()) throw new Error('This browser cannot open the places.');
  const first = loadPlace(stops[0].place);                            // the shop is on its way while the rest is set up
  first.catch(() => {});
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
  renderer.toneMapping = TONE; renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFShadowMap;
  const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(FOV, 1, 4, 140), planet = createPlanet(), sky = createSky(), globe = new THREE.Group();
  globe.add(planet); scene.add(sky, globe);

  /* Loop and his light */
  const key = new THREE.DirectionalLight(); key.color.setRGB(...SUN.color.map(c => c / 3.5)); key.intensity = 3.5;
  const loop = createLoop({ front: YAW * 0.8 }), stand = new THREE.Group();
  stand.position.set(STAND.x, STAND.y, STAND.z); stand.rotation.z = STAND.lean; stand.scale.setScalar(SIZE); stand.add(loop.panda.root);
  key.target.position.copy(stand.position).y += 2; key.position.copy(key.target.position).addScaledVector(new THREE.Vector3(...SUN.dir), 14);
  key.castShadow = true; key.shadow.mapSize.set(1024, 1024); key.shadow.radius = 7; key.shadow.normalBias = 0.05; Object.assign(key.shadow.camera, { left: -4, right: 4, top: 4, bottom: -4, near: 4, far: 24 });
  globe.add(stand); const air = skyProbe(), full = air.intensity; scene.add(key, key.target, air);
  const spot = document.createElement('canvas'); spot.width = spot.height = 64; const g = spot.getContext('2d'), f = g.createRadialGradient(32, 32, 3, 32, 32, 32);
  f.addColorStop(0, 'rgba(58,44,22,.62)'); f.addColorStop(0.5, 'rgba(58,44,22,.3)'); f.addColorStop(1, 'rgba(58,44,22,0)'); g.fillStyle = f; g.fillRect(0, 0, 64, 64);
  const dark = new THREE.CanvasTexture(spot), softShadow = () => new THREE.Mesh(new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ map: dark, transparent: true, depthWrite: false, toneMapped: false, polygonOffset: true, polygonOffsetFactor: -4 }));
  const shadow = softShadow(); shadow.position.set(STAND.x + 0.35, STAND.y - 0.02, PATH_Z - 0.1); shadow.rotation.z = STAND.lean; globe.add(shadow);

  const start = new THREE.Vector3(); let t = opening ? 0 : 9;          // seconds into the opening
  const foot = stand.position.clone(), project = v => v.clone().project(camera);
  const home = new THREE.Vector3(), eye = new THREE.PerspectiveCamera(40, 1, 0.3, 90), door = new THREE.Vector3(-0.4, RADIUS + 3.2, 0); let low = null, view = [1, 1, 0, 0];
  /** Moves the camera towards the place (0 to 1), and Loop's feet up to where the words of an inside begin (0 to 1). */
  const lens = (push, up) => {
    camera.position.lerpVectors(home, door, push); camera.updateMatrixWorld();
    if (low !== null) { const [w, h, a, b] = view, y = a + (Math.min(a, b) - a) * up; camera.setViewOffset(w, h, 0, low - y, w, h); }
  };
  const fit = () => {
    const w = canvas.clientWidth, h = canvas.clientHeight; if (!w || !h) return;
    const tall = h >= w, { at, fit } = tall ? PHONE : WIDE, a = new THREE.Vector3(...at), far = fit / w * h / 2 / Math.tan(FOV * Math.PI / 360);
    renderer.setSize(w, h, false); camera.aspect = w / h; camera.clearViewOffset();
    camera.position.set(a.x + Math.sin(YAW) * Math.cos(UP) * far, a.y + Math.sin(UP) * far, a.z + Math.cos(UP) * Math.cos(YAW) * far); camera.lookAt(a); camera.updateMatrixWorld(); camera.updateProjectionMatrix();
    home.copy(camera.position); low = tall && feet ? (1 - project(foot).y) / 2 * h : null; view = [w, h, feet?.() ?? 0, floor?.() ?? 0]; lens(0, 0);
    if (opening) {                                                     // the point behind the letter, as far away as Loop
      const p = project(a); p.x = opening.x / w * 2 - 1; p.y = 1 - opening.y / h * 2; start.copy(p.unproject(camera)); start.size = opening.r * fit / w / RADIUS;
    }
    draw();
  };

  const move = { angle: 0, speed: 0 }; const clock = createClock(); let target = 0, raf = 0, alive = true, paused = false, gone = false;
  const places = stops.map(() => null), asked = new Map(), tries = stops.map(() => 0);
  const bring = i => {                                                 // fetch a place shortly before it is needed
    if (i < 0 || i >= stops.length) return; if (asked.has(i)) return asked.get(i);
    const coming = (i ? loadPlace(stops[i].place) : first).then(async p => {
      p.rotation.z = -i * STEP;
      if (stops[i].owner) {
        const o = p.owner = createOwner(stops[i].owner === 'free'); for (let n = 0; n < 15; n++) { await rest(); for (let k = 0; k < 10; k++) o.update(1 / 60); }
        const s = new THREE.Group(), x = -2.9, y = Math.sqrt(PATH_RADIUS ** 2 - x * x) + 0.16, under = softShadow();
        s.position.set(x, y, PATH_Z); s.rotation.set(0, YAW * 0.8, -x / RADIUS * 0.35); s.add(o.panda.root); under.position.set(x + 0.25, y - 0.02, PATH_Z - 0.1); under.rotation.z = -Math.asin(x / PATH_RADIUS); p.add(s, under); p.stand = s; p.under = under;
      }
      await renderer.compileAsync(p, camera, scene); if (!alive) return; // ready to draw before it is needed, so nothing stutters
      places[i] = p; planet.add(p);
    }).catch(() => { if (++tries[i] < 3) setTimeout(() => asked.delete(i), 2000 * tries[i]); });
    asked.set(i, coming); return coming;
  };
  const tones = stops.map(s => s.sky.map(c => new THREE.Color(c)));
  /* ---------- insides ---------- */
  let room = null; const rooms = new Map(), high = new THREE.Color(), deep = new THREE.Color();
  const fetchRoom = i => {
    const name = stops[i]?.inside; if (!name) return; if (rooms.has(i)) return rooms.get(i);
    const p = loadInside(name).then(async g => { await renderer.compileAsync(g, eye, scene); if (alive) { g.visible = false; scene.add(g); } return g; });
    rooms.set(i, p); p.catch(() => setTimeout(() => rooms.delete(i), 2000)); return p;
  };
  /** Loop's own light: full day on the globe, less in the evening garden. */
  const daylight = ({ sun = [1, 1, 1], power = 1, sky = 1 } = {}) => { key.color.setRGB(...SUN.color.map((c, k) => c / 3.5 * sun[k])); key.intensity = 3.5 * power; air.intensity = full * sky; };
  /** Inside, Loop looks at the pointer: eyes first, then the head, and the body a little. After a touch he looks at the visitor again. */
  let pointer = null; const face = new THREE.Vector3();
  const watchPointer = (dt, r) => {
    if (hushed > 0) hushed -= dt; const seen = !film ? pointer : hushed > 0 ? null : film; // the video first; the visitor who disturbs him gets a look too
    if (pointer?.left > 0 && (pointer.left -= dt) <= 0) pointer = null;
    if (!r.look || r.phase !== 'stay') { loop.watch = [0, 0]; return; }
    if (seen) { loop.panda.parts.head.getWorldPosition(face).project(eye); loop.watch = gaze(seen.x - (face.x + 1) / 2 * view[0], seen.y - (1 - face.y) / 2 * view[1], view[0], view[1]); } else loop.watch = [0, 0];
    stand.rotation.y = 0.32 * loop.watching[0].x;
  };
  let film = null, turn = 0, hushed = 0;                               // the middle of the video that plays, and how long he is disturbed
  const light = () => { key.target.position.copy(stand.position).y += 2; key.position.copy(key.target.position).addScaledVector(new THREE.Vector3(...SUN.dir), 14); };
  const onGlobe = () => { stand.position.set(STAND.x, STAND.y, STAND.z); stand.rotation.set(0, 0, STAND.lean); stand.scale.setScalar(SIZE); light(); };
  /** Loop walks from a to b ([x, z]); k goes from 0 to 1. He turns his back to us on the way and looks at us again at the end. */
  const stroll = (r, a, b, k, turn, y) => {
    const e = ease(k), gap = Math.hypot(b[0] - a[0], b[1] - a[1]), x = a[0] + (b[0] - a[0]) * e, z = a[1] + (b[1] - a[1]) * e;
    loop.travel((e - r.step) * gap / SIZE); r.step = e; stand.position.set(x, y(x, z), z); stand.rotation.y = Math.atan2(a[1] - b[1], b[0] - a[0]) * turn;
  };
  const hill = (x, z) => Math.max(Math.sqrt(RADIUS ** 2 - x * x - z * z) + 0.16, FLOOR * ease(part(z, [2.6, 1.2])));
  const arrive = r => {                                                // the light covers everything: change the picture
    r.phase = 'in'; r.t = r.step = 0; globe.visible = false; if (soft) soft.visible = false; r.place.visible = true; scene.add(stand, shadow);
    daylight(r.look.day); stand.rotation.set(0, 0, 0); loop.queue.length = 0; const [x, z] = r.look.from; stand.position.set(x, FLOOR, z);
  };
  const goHome = r => {
    if (r.place) { r.place.visible = false; globe.visible = true; if (soft) soft.visible = true; globe.add(stand, shadow); shadow.position.set(STAND.x + 0.35, STAND.y - 0.02, PATH_Z - 0.1); shadow.rotation.z = STAND.lean; onGlobe(); daylight(); film = null; loop.settle(true); }
    shown = -1; r.phase = 'home'; r.t = 0; r.left();
  };
  const inRoom = dt => {                                               // one step of the visit; says whether the planet rests
    const r = room; if (!r) return false; r.clock += dt; r.place?.move(r.clock); watchPointer(dt, r); if (film && r.phase === 'stay' && !loop.busy) LISTEN[turn++ % LISTEN.length](loop); if (r.phase === 'go' && move.angle !== target) return false; r.t += Math.min(dt, 0.05);
    if (r.phase === 'go' && !r.look) { if (r.t >= NEARBY) { r.phase = 'stay'; r.shown(); } return true; }
    if (r.phase === 'go') {
      stroll(r, [STAND.x, STAND.z], [0.7, 0.4], part(r.t, [0, DOOR]), ease(part(r.t, [0, 0.4])), hill); stand.rotation.z = STAND.lean * (1 - part(r.t, [0, 0.5])); light(); onVeil?.(part(r.t, VEIL));
      if (r.t >= DOOR && r.place) arrive(r); else r.t = Math.min(r.t, DOOR);
    }
    if (r.phase === 'in') {
      stroll(r, r.look.from, r.look.stand, part(r.t, [0, 1.15]), 1 - ease(part(r.t, [0.8, 1.45])), () => FLOOR); light(); onVeil?.(1 - part(r.t, [0.05, 0.6]));
      if (r.t > 1.1) r.shown(); if (r.t >= ROLL) { r.phase = 'stay'; onVeil?.(0); }
    }
    if (r.phase === 'out') { if (r.look) onVeil?.(part(r.t, [0, OUT])); if (r.t >= (r.look ? OUT : 0)) goHome(r); }
    else if (r.phase === 'home') { if (r.look) onVeil?.(1 - part(r.t, [0.05, 0.55])); if (r.t >= HOME) { room = null; lens(0, 0); } }
    return true;
  };
  const inside = () => room?.look && (room.phase === 'in' || room.phase === 'stay' || room.phase === 'out');
  const draw = () => {
    if (!alive || gone) return;
    if (inside()) {
      const r = room, k = r.phase === 'in' ? part(r.t, [0, ROLL]) : 1; aimInside(eye, r.look, view[0], view[1], 3 * (1 - k) ** 3 + (r.phase === 'out' ? r.t * 1.2 : 0), view[3]);
      sky.high.copy(high.set(r.look.sky[0])); sky.low.copy(deep.set(r.look.sky[1])); const s = 1 - 0.28 * Math.min(1, loop.height); shadow.position.set(stand.position.x + 0.3, FLOOR + 0.03, stand.position.z - 0.1); shadow.rotation.z = 0; shadow.scale.set(3 * s, 1, 2 * s); shadow.material.opacity = 1 - 0.5 * Math.min(1, loop.height);
      renderer.render(scene, eye); return;
    }
    if (room) { const r = room, tall = view[1] >= view[0], k = r.phase === 'home' ? 1 - ease(part(r.t, [0, HOME])) : 1; if (r.look) { const g = ease(part(r.t, [0.1, DOOR + 0.15])); lens(r.phase === 'home' ? 0.22 * k : 0.5 * g, 0); } else { const g = r.phase === 'go' ? ease(part(r.t, [0, NEARBY])) : k; lens((tall ? 0.06 : 0.12) * g, g); } }
    planet.rotation.z = move.angle;
    const at = move.angle / STEP, near = Math.round(at), i = Math.min(stops.length - 2, Math.max(0, Math.floor(at))), k = Math.min(1, Math.max(0, at - i));
    if (t > 4.8) for (const n of [near, near + 1, near - 1]) bring(n); else bring(0);
    sky.high.lerpColors(tones[i][0], tones[i + 1][0], k); sky.low.lerpColors(tones[i][1], tones[i + 1][1], k);
    places.forEach((p, n) => {
      if (!p) return; p.visible = Math.abs(n * STEP - move.angle) < 1.9 && p.rise.value > 0;
      if (p.stand) { const s = Math.max(0.001, 1 - (1 - Math.min(1, p.rise.value * 1.5)) ** 3); p.stand.scale.setScalar(0.66 * s); p.under.scale.set(2.5 * s, 1, 1.8 * s); }
    });
    const car = Math.min(1, Math.max(0, loop.ride.x)), up = Math.min(1, Math.max(0, loop.height - car / 2)), s = 1 - 0.28 * up; shadow.scale.set((3.3 + 2 * car) * s, 1, (2.3 + 1.1 * car) * s); shadow.material.opacity = 1 - 0.5 * up;
    const swell = part(t, SWELL), e = swell * swell * (3 - 2 * swell), size = t < SWELL[0] - 0.1 ? 1e-4 : swell < 1 ? start.size * (1 / start.size) ** e : 1, d = part(t, DROP);
    globe.scale.setScalar(size); globe.position.copy(start).multiplyScalar(swell < 1 ? (1 - size) / (1 - start.size) : 0);
    stand.visible = shadow.visible = d > 0; stand.position.y = STAND.y + 9 * (1 - d * d); if (d < 1) shadow.material.opacity = d;
    if (soft) soft.children.forEach(c => { c.material.opacity = part(t, [1.9, 3.3]); });
    renderer.render(scene, camera);
  };
  let shown = -1, soft = null, ring = 0, loadRest = null; const there = () => t > 5 && move.angle === target; // an inside loads once he has arrived at its door
  const present = () => {                                              // on arrival he shows the place, once
    const i = Math.round(move.angle / STEP), here = move.angle === target && Math.abs(i * STEP - target) < 1e-6;
    if (here && i !== shown && !room && places[i] && t > DROP[1] && !loop.queue.length && !loop.riding) { shown = i; stops[i].act(loop); }
  };
  const quality = new AutoQuality({ renderer, key }, fit);
  const sizes = new ResizeObserver(fit); sizes.observe(canvas);
  const tick = now => {
    raf = requestAnimationFrame(tick); const dt = clock.tick(now, film && camera.aspect < 1 ? 24 : 10); if (!dt) return; // a phone draws half the pictures while it also plays the video
    if (t < 9 && (t < SHOP || places[0])) t = Math.min(9, t + Math.min(dt, 0.04)); // it waits for the shop, and a slow frame does not make it jump
    const was = move.angle; if (!inside()) follow(move, target, dt); inRoom(dt);
    if (t < DROP[1]) loop.air.x = 1;
    if (move.angle !== was) loop.travel((move.angle - was) * PATH_RADIUS / SIZE); loop.mayDrive = !room; present(); if (there()) fetchRoom(Math.round(target / STEP)); loop.update(dt);
    if (loadRest && t > 5.5) { loadRest(); loadRest = null; }
    places.forEach((p, i) => {
      if (!p) return; const gap = move.angle - i * STEP, side = gap > 0 && camera.aspect > 1 ? 0.55 : 1, far = Math.abs(gap) / side; // places grow as he comes near and sink again behind him, sooner where the words are
      if (far > AWAY) p.rise.value = Math.max(0, p.rise.value - dt / GROW * 1.6); else if (t > SHOP && far < NEAR) p.rise.value = Math.min(1, p.rise.value + dt / GROW);
      if (p.visible && p.owner) { p.owner.update(dt); if (stops[i].owner === 'worried' && (ring += dt) > 5) { ring = 0; p.owner.phoneRings(1.6); } }
    });
    if (!film) quality.frame(dt); draw(); onFrame?.(now, renderer.info.render, quality.level);
  };
  const run = () => { const go = alive && !paused && !gone && !document.hidden; if (go && !raf) { clock.start(performance.now()); raf = requestAnimationFrame(tick); } else if (!go) { cancelAnimationFrame(raf); raf = 0; } };
  const lost = e => { e.preventDefault(); gone = true; run(); onLost?.(); };
  const back = () => { gone = false; draw(); run(); onBack?.(); };
  document.addEventListener('visibilitychange', run); canvas.addEventListener('webglcontextlost', lost); canvas.addEventListener('webglcontextrestored', back);
  for (let i = 0; i < 45; i++) loop.update(1 / 60);                    // he is already standing in the first picture
  softPictures().then(p => { if (alive) scene.add(soft = p); }).catch(() => {});
  // Everything on the first screen is made and drawn once before it is shown, so the opening runs without a stutter.
  await renderer.compileAsync(scene, camera); await bring(0);
  /* The other places follow, the nearest first. During the opening nothing loads, so it stays smooth; the rest comes when Loop stands still. */
  const queue = [() => bring(1), () => fetchRoom(0), ...stops.map((_, i) => () => bring(i)).slice(2)], all = queue.length + 1; let done = 1;
  const lane = async free => { while (alive && queue.length && free()) { await Promise.resolve(queue.shift()()).catch(() => {}); onLoad?.(++done / all); } };
  loadRest = async () => { while (alive && queue.length) { await sleep(400); if (move.angle === target && !room) { let one = true; await lane(() => one && !(one = false)); } } };
  if (opening) {
    onLoad?.(done / all); let open = true; const free = () => open;
    await Promise.race([Promise.all([lane(free), lane(free), lane(free)]), sleep(MOST - performance.now())]); open = false;
    onLoad?.(1); await sleep(Math.max(450, LEAST - performance.now()));
  }
  const inner = await Promise.race([rooms.get(0), sleep(0)]).catch(() => null); // from here to draw() without a pause, or the finished world would flash up
  opening?.measure?.(); const from = t; t = 9; if (places[0]) places[0].rise.value = 1; fit(); loop.car.visible = true; loop.car.scale.setScalar(1); draw(); loop.car.visible = false; t = from;
  for (const p of [...places, inner]) if (p) p.visible = true; // drawn once, unseen: then the graphics chip already has them
  renderer.render(scene, camera); if (inner) inner.visible = false; if (opening && places[0]) places[0].rise.value = 0; draw(); run();

  const ray = new THREE.Raycaster(), touch = new THREE.Box3(), house = new THREE.Box3(new THREE.Vector3(-5.6, RADIUS, -5.4), new THREE.Vector3(5.6, RADIUS + 8.3, 1.6));
  return {
    loop, move, renderer,
    /** Where the page wants to be, from angleAt(). `now` skips the walk. */
    goTo(angle, now = false) { if (!alive) return; target = angle; bring(Math.round(angle / STEP)); if (now) { move.angle = angle; move.speed = 0; if (!raf) draw(); } },
    /** Ends the opening at once. */
    skip() { t = 9; },
    /** Steps into stop i. Settles when the words may appear; fails when the inside cannot be loaded. `now` skips the walk. */
    enter(i, now = false) {
      if (room) { if (room.phase !== 'home') { room.left(); goHome(room); } room = null; onVeil?.(0); lens(0, 0); }
      view[3] = floor?.() ?? 0; const r = room = { i, look: INSIDES[stops[i].inside], phase: 'go', t: 0, step: 0, clock: 0, place: null, left() {} }, shown2 = new Promise(done => { r.shown = done; });
      if (!r.look) { if (now) { r.phase = 'stay'; r.shown(); } return shown2; }
      const ready = fetchRoom(i).then(g => { r.place = g; if (now && room === r) { arrive(r); r.t = ROLL; if (!raf) draw(); } });
      const late = new Promise((_, no) => setTimeout(() => r.place || no(new Error('slow')), 9000));
      return Promise.race([Promise.all([shown2, ready]), late]).catch(e => { if (room === r) { room = null; onGlobe(); lens(0, 0); onVeil?.(0); } throw e; });
    },
    /** What Loop does for part n of the words. */
    act(n) { if (room && loop.queue.length < 3) stops[room.i].acts?.[n]?.(loop); },
    /** The pointer is here on the screen; `brief` for a finger. Without numbers: it is gone. */
    look(x, y, brief) { pointer = x === undefined ? null : { x, y, left: brief ? 2.6 : 0 }; },
    /** A video plays, with its middle at { x, y } on the screen; or null: it has stopped. */
    filming(at) { if (!at === !film) return; film = at; turn = hushed = 0; loop.settle(); },
    /** Someone taps him while he listens. Gives the spot beside his face for his words, or null when he is not listening. */
    hush() {
      if (!film || !inside()) return null; if (hushed <= 0) { hushed = 2.8; loop.hush(); }
      loop.panda.parts.head.getWorldPosition(face); face.x -= 1.65; face.project(eye); return { x: (face.x + 1) / 2 * view[0], y: (1 - face.y) / 2 * view[1] };
    },
    /** Back out. Settles when the globe is there again behind the light. */
    leave() { const r = room; if (!r || r.phase === 'home') return Promise.resolve(); if (r.look && !inside()) { room = null; onGlobe(); lens(0, 0); onVeil?.(0); shown = -1; return Promise.resolve(); } return new Promise(done => { r.left = done; r.phase = 'out'; r.t = 0; }); },
    /** The row where Loop's feet belong inside has moved. */
    refit() { fit(); },
    /** Did a tap hit the place he stands at? */
    hitsPlace(x, y) { ray.setFromCamera(new THREE.Vector2(x / canvas.clientWidth * 2 - 1, 1 - y / canvas.clientHeight * 2), camera); return !room && move.angle === target && ray.ray.intersectsBox(house); },
    /** Did a tap at this spot of the screen hit Loop? */
    hits(x, y) {
      const w = canvas.clientWidth, h = canvas.clientHeight; ray.setFromCamera(new THREE.Vector2(x / w * 2 - 1, 1 - y / h * 2), inside() ? eye : camera);
      return ray.ray.intersectsBox(touch.setFromObject(loop.panda.root));
    },
    pause(off) { paused = off; run(); },
    destroy() {
      alive = false; run(); sizes.disconnect(); document.removeEventListener('visibilitychange', run); canvas.removeEventListener('webglcontextlost', lost); canvas.removeEventListener('webglcontextrestored', back);
      scene.traverse(o => { o.geometry?.dispose(); o.material?.map?.dispose(); for (const u of Object.values(o.material?.uniforms ?? {})) if (u.value?.isTexture) u.value.dispose(); o.material?.dispose?.(); }); key.dispose(); renderer.dispose();
    },
  };
}
