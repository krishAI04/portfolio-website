// The panda, built entirely from code (no model file to download).
// 1 unit is about one paw-width x 3; the ground is y = 0; the panda faces +z.
// Named groups in `parts` are the pivots that animations move.
import * as THREE from 'three';

export const COLORS = {
  marigold: '#f0b02c', marigoldDeep: '#c98a17', teal: '#1f7f80', tealDeep: '#1c5f63',
  pants: '#2b6f72', pantsDeep: '#1f5558', ink: '#17282d', mist: '#cfe3e0', fur: '#fbf8f0', blush: '#f3a58c', laptop: '#dfe9e6', laptopEdge: '#b4c8c4',
};

const V = (x, y, z) => new THREE.Vector3(x, y, z);
const DOWN = V(0, -1, 0), FRONT = V(0, 0, 1);

/**
 * Panda in its still pose.
 * `full: true` adds what videos need: fingers that move one by one, thumbs and eyebrows. Websites leave it off to stay light.
 * Returns { isOver, root, parts, rest, feet, setHand, setFoot, dispose }. */
export function buildPanda({ full = false } = {}) {
  const mat = (color, roughness = 0.78, extra) => new THREE.MeshStandardMaterial({ color, roughness, ...extra });
  const M = {
    hoodie: mat(COLORS.marigold, 0.88), hoodieDeep: mat(COLORS.marigoldDeep, 0.9),
    pants: mat(COLORS.pants, 0.9), pantsDeep: mat(COLORS.pantsDeep, 0.9),
    fur: mat(COLORS.fur, 0.9), ink: mat('#21383e', 0.7), blush: mat(COLORS.blush, 0.95),
    glasses: mat(COLORS.teal, 0.28), shell: mat(COLORS.laptop, 0.42), shellEdge: mat(COLORS.laptopEdge, 0.45),
    mark: mat(COLORS.tealDeep, 0.5), white: mat('#ffffff', 0.35), pupil: mat('#0f1c20', 0.18),
    glint: new THREE.MeshBasicMaterial({ color: '#ffffff' }),
    screen: new THREE.MeshBasicMaterial({ color: '#244a50' }),
  };
  const parts = {};
  const mesh = (geo, m, parent, pos, scale) => {
    const o = new THREE.Mesh(geo, m);
    if (pos) o.position.copy(pos);
    if (scale) o.scale.set(...scale);
    o.castShadow = o.receiveShadow = true;
    parent.add(o);
    return o;
  };
  const group = (name, parent, pos) => {
    const g = new THREE.Group();
    g.name = name; parts[name] = g;
    if (pos) g.position.copy(pos);
    parent.add(g);
    return g;
  };
  const ball = (r, w = 26, h = 18) => new THREE.SphereGeometry(r, w, h);
  const tube = (pts, r, seg = 24, closed = false) => new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts, closed), seg, r, 10, closed);

  const root = new THREE.Group();
  root.name = 'panda';
  const body = group('body', root);

  /* ---------- body ---------- */
  const profile = new THREE.SplineCurve([[0.01, 0.1], [1.0, 0.12], [1.34, 0.42], [1.4, 0.9], [1.28, 1.5], [1.06, 2.05], [0.8, 2.5], [0.4, 2.75]]
    .map(([x, y]) => new THREE.Vector2(x, y))).getPoints(36);
  const chest = group('chest', body);                 // everything that swells with a breath
  const torso = mesh(new THREE.LatheGeometry(profile, 40), M.hoodie, chest, null, [1, 1, 0.92]);
  torso.name = 'torso';
  mesh(ball(0.3), M.fur, body, V(0, 0.55, -1.32)); // tail
  const radiusAt = y => { const i = profile.findIndex(q => q.y >= y), a = profile[i - 1], b = profile[i]; return a.x + (b.x - a.x) * (y - a.y) / (b.y - a.y); };
  const onTorso = (x, y, lift = 0) => V(x, y, Math.sqrt(Math.max(0, radiusAt(y) ** 2 - x * x)) * 0.92 + lift);
  const seam = [[-0.42, 1.4], [0.42, 1.4], [0.52, 1.3], [0.78, 0.86], [0.76, 0.68], [0.66, 0.62], [-0.66, 0.62], [-0.76, 0.68], [-0.78, 0.86], [-0.52, 1.3]];
  const hem = 0.4, under = profile.filter(q => q.y < hem);              // below the hem the pants show
  mesh(new THREE.LatheGeometry([...under, new THREE.Vector2(radiusAt(hem), hem)].map(q => new THREE.Vector2(q.x + 0.012, q.y - 0.012)), 40), M.pants, chest, null, [1, 1, 0.92]);
  mesh(new THREE.TorusGeometry(radiusAt(hem) - 0.02, 0.06, 10, 48).rotateX(Math.PI / 2), M.hoodieDeep, chest, V(0, hem, 0), [1, 1, 0.92]);
  mesh(tube(seam.map(([x, y]) => onTorso(x, y, 0.005)), 0.026, 60, true), M.hoodieDeep, chest); // front pocket

  const LEG = 1.12, feet = {};
  /** Put a foot at `foot` with the leg starting at `hip` (body space). `turn` is the direction the sole faces. */
  function setFoot(side, { hip, foot, turn }) {
    const d = foot.clone().sub(hip), leg = parts['leg' + side], f = parts['foot' + side];
    leg.position.copy(hip);
    leg.scale.y = d.length() / LEG;
    leg.quaternion.setFromUnitVectors(DOWN, d.normalize());
    f.position.copy(foot);
    f.quaternion.copy(turn);
  }
  for (const s of [-1, 1]) {
    const side = s < 0 ? 'R' : 'L', hip = V(s * 0.72, 0.5, 0.55), dir = V(s * 0.74, -0.02, 0.8).normalize();
    const leg = group('leg' + side, body);
    mesh(new THREE.CapsuleGeometry(0.46, 0.75, 6, 20), M.ink, leg, V(0, -0.5, 0));
    mesh(new THREE.CylinderGeometry(0.53, 0.5, 0.84, 24).translate(0, -0.42, 0), M.pants, leg);   // loose jogger leg
    mesh(ball(0.53), M.pants, leg);
    mesh(new THREE.TorusGeometry(0.46, 0.09, 12, 32).rotateX(Math.PI / 2), M.pantsDeep, leg, V(0, -0.84, 0));
    const foot = group('foot' + side, body);
    feet[side] = { hip, foot: hip.clone().addScaledVector(dir, LEG), turn: new THREE.Quaternion().setFromUnitVectors(FRONT, V(s * 0.42, 0.16, 0.9).normalize()) };
    mesh(ball(1), M.ink, foot, V(0, 0.08, 0), [0.52, 0.58, 0.34]);
    mesh(ball(1, 20, 14), M.blush, foot, V(0, -0.06, 0.29), [0.23, 0.19, 0.08]);
    for (const [x, y] of [[-0.24, 0.24], [0, 0.34], [0.24, 0.24]]) mesh(ball(1, 14, 10), M.blush, foot, V(x, y, 0.25), [0.085, 0.095, 0.06]);
  }

  for (const k of ['R', 'L']) setFoot(k, feet[k]);

  /* ---------- head ---------- */
  const head = group('head', body, V(0, 2.35, 0));   // pivot at the neck
  const skull = group('skull', head, V(0, 1.7, 0));

  // Face: an ellipsoid with a soft muzzle bump. surf() is that same surface, so features sit exactly on it.
  const FR = [1.93, 1.75, 1.62];
  const muzzle = (x, y) => 0.17 * Math.exp(-((x / 0.62) ** 2) - (((y + 0.68) / 0.42) ** 2));
  const surf = (x, y) => FR[2] * Math.sqrt(Math.max(0, 1 - (x / FR[0]) ** 2 - (y / FR[1]) ** 2)) + muzzle(x, y);
  const on = (x, y, lift = 0) => V(x, y, surf(x, y) + lift);
  const normal = (x, y) => V(surf(x - 0.01, y) - surf(x + 0.01, y), surf(x, y - 0.01) - surf(x, y + 0.01), 0.02).normalize();
  const faceGeo = ball(1, 52, 38);
  faceGeo.scale(...FR);
  const fp = faceGeo.attributes.position;
  for (let i = 0; i < fp.count; i++) if (fp.getZ(i) > 0) fp.setZ(i, fp.getZ(i) + muzzle(fp.getX(i), fp.getY(i)));
  faceGeo.computeVertexNormals();
  mesh(faceGeo, M.fur, skull);

  // A soft oval pad that follows the curve of the face.
  const pad = (cx, cy, rx, ry, rot, lift, m, base = -0.012, top = 1) => {
    const R = 7, S = 32, pos = [], idx = [];
    for (let r = 0; r <= R; r++) for (let s = 0; s <= S; s++) {
      const q = r / R, a = s / S * Math.PI * 2, u = Math.cos(a) * rx * q, v = Math.sin(a) * ry * q * (Math.sin(a) > 0 ? top : 1);
      const x = cx + u * Math.cos(rot) - v * Math.sin(rot), y = cy + u * Math.sin(rot) + v * Math.cos(rot);
      pos.push(x, y, surf(x, y) + base + lift * Math.sqrt(Math.max(0, 1 - q ** 4)));
      if (r < R && s < S) { const i = r * (S + 1) + s, j = i + S + 1; idx.push(i, j, i + 1, i + 1, j, j + 1); }
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    g.setIndex(idx); g.computeVertexNormals();
    const o = mesh(g, m, skull); o.castShadow = false;
    return o;
  };

  for (const s of [-1, 1]) {
    const side = s < 0 ? 'R' : 'L';
    /* ear: pivot at its base, for twitches */
    const ear = group('ear' + side, skull, V(s * 1.36, 1.28, -0.1));
    ear.rotation.z = -s * 0.76;                       // local +y now points outward
    mesh(ball(1), M.ink, ear, V(0, 0.45, 0), [0.6, 0.6, 0.36]);

    /* eye patch, eyeball, eyelid */
    pad(s * 0.74, 0.02, 0.5, 0.6, s * -0.36, 0.05, M.ink);
    const ex = s * 0.7, ey = 0.05, n = normal(ex, ey).lerp(FRONT, 0.55).normalize();
    const socket = group('eye' + side, skull, on(ex, ey, -0.1));
    socket.quaternion.setFromUnitVectors(FRONT, n);
    mesh(ball(0.35), M.white, socket).castShadow = false;
    const gaze = group('gaze' + side, socket);        // turn this to look around
    const cap = (r, a) => new THREE.SphereGeometry(r, 28, 10, 0, Math.PI * 2, 0, a).rotateX(Math.PI / 2);
    mesh(cap(0.357, 0.66), M.pupil, gaze).castShadow = false;
    const glint = mesh(cap(0.366, 0.21), M.glint, gaze); glint.rotation.set(-0.3, 0.3, 0); glint.castShadow = false;
    const small = mesh(cap(0.364, 0.09), M.glint, gaze); small.rotation.set(0.28, -0.26, 0); small.castShadow = false;
    const lid = group('lid' + side, socket);          // rotation.x: LID_OPEN .. 0 (closed)
    mesh(cap(0.378, Math.PI / 2), M.ink, lid).castShadow = false;
    const lash = Array.from({ length: 9 }, (_, i) => {   // pale line that shows only when the eye is shut
      const u = (i / 8 - 0.5) * 1.35;
      return V(Math.sin(u), -0.34 + 0.55 * u * u, 1).normalize().multiplyScalar(0.374);
    });
    mesh(tube(lash, 0.034, 20), M.fur, lid).castShadow = false;
    lid.rotation.x = LID_OPEN;

    pad(s * 1.2, -0.72, 0.2, 0.12, s * 0.2, 0.01, M.blush, 0.012);

    if (full) {                                       // eyebrows show only with an expression
      const brow = group('brow' + side, skull, on(s * 0.72, 0.9, 0.07));
      brow.quaternion.setFromUnitVectors(FRONT, normal(s * 0.72, 0.9));
      mesh(tube([V(-0.27, -0.03, 0), V(0, 0.05, 0.03), V(0.27, -0.03, 0)], 0.066, 16), M.ink, brow);
      for (const x of [-0.27, 0.27]) mesh(ball(0.066, 12, 8), M.ink, brow, V(x, -0.03, 0));
    }
  }

  /* glasses */
  const glasses = group('glasses', skull);
  for (const s of [-1, 1]) {
    const n = normal(s * 0.74, 0.02).lerp(FRONT, 0.6).normalize();
    const lens = new THREE.Group();
    lens.position.copy(on(s * 0.74, 0.03, 0.2));
    lens.quaternion.setFromUnitVectors(FRONT, n);
    glasses.add(lens);
    mesh(new THREE.TorusGeometry(0.62, 0.062, 10, 44), M.glasses, lens);
    if (full) {                                       // dark lenses that hinge down over the glasses; hidden until they are needed
      const shade = group('shade' + (s < 0 ? 'R' : 'L'), glasses, V(0, 0.6, 0.05).applyQuaternion(lens.quaternion).add(lens.position));
      shade.quaternion.copy(lens.quaternion);
      mesh(new THREE.CylinderGeometry(0.67, 0.67, 0.05, 44).rotateX(Math.PI / 2), M.pupil, shade, V(0, -0.6, 0.03));
      mesh(new THREE.CapsuleGeometry(0.035, 0.34, 4, 10), M.shell, shade, V(-0.24, -0.4, 0.06)).rotation.z = -0.7; // shine
    }
    const end = V(s * 0.62, 0.08, 0).applyQuaternion(lens.quaternion).add(lens.position);
    mesh(tube([end, V(s * 1.6, 0.14, 1.12), V(s * 1.76, 0.14, 0.72), V(s * 1.92, 0.14, 0.2), V(s * 1.92, 0.02, -0.3), V(s * 1.84, -0.2, -0.5)], 0.05, 30), M.glasses, glasses);
  }
  const bz = on(0.13, 0.05, 0.2).z;
  mesh(tube([V(-0.15, 0.08, bz), V(0, 0.15, bz + 0.05), V(0.15, 0.08, bz)], 0.055, 12), M.glasses, glasses);

  /* nose and mouth */
  mesh(ball(1), M.pupil, skull, on(0, -0.5, 0.02), [0.2, 0.135, 0.12]);
  const smile = [[-0.3, -0.84], [-0.24, -0.92], [-0.13, -0.95], [-0.03, -0.89], [0, -0.83], [0.04, -0.89], [0.15, -0.95], [0.28, -0.91], [0.36, -0.79]];
  const mouth = group('mouth', skull);
  mesh(tube(smile.map(([x, y]) => on(x, y, 0.005)), 0.033, 40), M.ink, mouth).castShadow = false;
  for (const p of [smile[0], smile.at(-1)]) mesh(ball(0.033, 10, 8), M.ink, mouth, on(...p, 0.005));

  if (full) {                                         // the same mouth turned down, for sad moments
    const frown = group('frown', skull), down = [[-0.32, -0.97], [-0.2, -0.88], [0, -0.835], [0.2, -0.87], [0.33, -0.95]];
    mesh(tube(down.map(([x, y]) => on(x, y, 0.012)), 0.034, 40), M.ink, frown).castShadow = false;
    for (const p of [down[0], down.at(-1)]) mesh(ball(0.034, 10, 8), M.ink, frown, on(...p, 0.012));
  }

  // Open, happy mouth. It hangs under the middle of the smile and stays hidden until an animation opens it.
  const openMouth = group('openMouth', skull, on(0.01, -0.9));
  root.updateMatrixWorld(true);
  openMouth.attach(pad(0.01, -0.93, 0.19, 0.23, 0, 0.012, M.ink, 0.004, 0.15));
  openMouth.attach(pad(0.01, -1.07, 0.11, 0.075, 0, 0.01, M.blush, 0.018));

  /* the hood, down: a collar around the neck and a soft bag hanging on the back, which can swing. */
  const hood = group('hood', chest, V(0, 2.5, -0.9)), local = (x, y, z) => V(x, y - 2.5, z + 0.9);
  const collar = [[0, 2.16, 1.12], [0.52, 2.27, 1.0], [1.02, 2.44, 0.55], [1.26, 2.56, -0.1], [1.2, 2.62, -0.85], [0.82, 2.6, -1.55], [0, 2.54, -1.86]];
  const ring = [...collar, ...collar.slice(1, -1).reverse().map(([x, y, z]) => [-x, y, z])].map(p => V(...p));
  mesh(tube(ring, 0.2, 80, true), M.hoodie, chest);
  const bag = new THREE.SphereGeometry(1, 36, 18, 0, Math.PI * 2, Math.PI * 0.42, Math.PI * 0.58);
  const bp = bag.attributes.position;
  for (let i = 0; i < bp.count; i++) {                 // narrower towards the bottom, like cloth pulled down by its own weight
    const down = Math.max(0, -bp.getY(i));
    bp.setX(i, bp.getX(i) * (1 - 0.25 * down * down));
  }
  bag.scale(1.24, 1.32, 0.98); bag.computeVertexNormals();
  mesh(bag, M.hoodie, hood, local(0, 2.5, -0.92));
  mesh(ball(1), M.hoodieDeep, hood, local(0, 2.42, -0.92), [1.14, 0.2, 0.9]);   // the shaded inside
  mesh(tube([V(0, 2.4, -1.9), V(0, 1.95, -1.82), V(0, 1.55, -1.56)].map(p => local(p.x, p.y, p.z)), 0.03, 16), M.hoodieDeep, hood); // seam

  /* hoodie strings, one longer than the other */
  for (const [name, x, len] of [['stringR', -0.32, 0.5], ['stringL', 0.32, 0.72]]) {
    const g = group(name, chest, V(x, 2.22, 0.98));
    const end = V(Math.sign(x) * 0.05, -len, 0.3);
    mesh(tube([V(0, 0.1, -0.1), V(0, -0.12, 0.1), end], 0.042, 12), M.fur, g);
    mesh(new THREE.CapsuleGeometry(0.062, 0.12, 4, 12), M.glasses, g, end);
  }

  /* ---------- arms: give a hand position, the elbow works itself out ---------- */
  const UP = 0.95, FORE = 0.92, arms = {};
  for (const s of [-1, 1]) {
    const side = s < 0 ? 'R' : 'L';
    const upper = group('upperArm' + side, body, V(s * 0.92, 1.95, 0.1));
    mesh(new THREE.CapsuleGeometry(0.34, UP, 6, 20), M.hoodie, upper, V(0, -UP / 2, 0));
    const fore = group('foreArm' + side, body);
    mesh(new THREE.CapsuleGeometry(0.33, FORE - 0.22, 6, 20), M.hoodie, fore, V(0, -(FORE - 0.22) / 2, 0));
    mesh(new THREE.TorusGeometry(0.29, 0.085, 12, 32), M.hoodieDeep, fore, V(0, -FORE + 0.1, 0)).rotation.x = Math.PI / 2;
    const paw = group('paw' + side, body);
    mesh(ball(1), M.ink, paw, null, [0.34, 0.33, 0.33]);
    // fingers.rotation aims them; set.position.z is 0 for a loose paw and GRIP when wrapped around the laptop
    const fingers = group('fingers' + side, body), set = group('fingerSet' + side, fingers);
    const index = -s * 0.24, base = V(index, 0.1, 0.1);  // the pointing finger is the one nearest the body
    const own = full ? { [index]: group('pointer' + side, set, base), 0: group('middle' + side, set, V(0, 0.1, 0.1)), [-index]: group('outer' + side, set, V(-index, 0.1, 0.1)) } : {};
    if (full) {                                       // the thumb points away from the fingers, on the pointing finger's side
      const thumb = group('thumb' + side, set, V(index * 0.6, 0.12, 0.04));
      mesh(new THREE.CapsuleGeometry(0.135, 0.4, 6, 16), M.ink, thumb, V(-s * 0.36, 0, 0)).rotation.z = Math.PI / 2;
    }
    for (const x of [-0.24, 0, 0.24]) {
      const at = V(x, 0.3 - Math.abs(x) * 0.12, 0.1), owner = own[x] || set;
      mesh(new THREE.CapsuleGeometry(0.115, 0.26, 5, 14), M.ink, owner, full ? at.sub(owner.position) : at).rotation.x = 0.12;
    }
    mesh(ball(1), M.ink, set, V(0, 0.08, -0.14), [0.35, 0.24, 0.34]);
    const pads = full ? group('pads' + side, set) : set; // pink pads; hidden on the paw that grips the laptop
    if (full || s < 0) {
      mesh(ball(1, 18, 12), M.blush, pads, V(0, -0.03, 0.29), [0.17, 0.14, 0.07]);
      for (const x of [-0.24, 0, 0.24]) mesh(ball(1, 12, 8), M.blush, pads, V(x, 0.42 - Math.abs(x) * 0.12, 0.2), [0.065, 0.075, 0.04]);
    }
    arms[side] = { s, upper, fore, paw, fingers };
  }
  /** Put a paw at `target` (body space). `hint` is roughly where the elbow points. */
  function setHand(side, target, hint) {
    const { s, upper, fore, paw, fingers } = arms[side], a = upper.position;
    const d = target.clone().sub(a), len = THREE.MathUtils.clamp(d.length(), 0.3, UP + FORE - 0.02);
    d.normalize();
    const pole = (hint ? hint.clone() : V(s, -0.6, -0.3));
    pole.addScaledVector(d, -pole.dot(d)).normalize();
    const c = (UP * UP + len * len - FORE * FORE) / (2 * UP * len);
    const elbow = a.clone().addScaledVector(d, UP * c).addScaledVector(pole, UP * Math.sqrt(Math.max(0, 1 - c * c)));
    const hand = a.clone().addScaledVector(d, len);
    upper.quaternion.setFromUnitVectors(DOWN, elbow.clone().sub(a).normalize());
    fore.position.copy(elbow);
    fore.quaternion.setFromUnitVectors(DOWN, hand.clone().sub(elbow).normalize());
    paw.position.copy(hand);
    fingers.position.copy(hand);
  }

  /* ---------- laptop: origin is the middle of the hinge ---------- */
  const laptop = group('laptop', body);
  const slab = (w, h, r, t) => {
    const x = w / 2, y = h / 2, p = new THREE.Shape();
    p.moveTo(-x + r, -y); p.lineTo(x - r, -y); p.quadraticCurveTo(x, -y, x, -y + r); p.lineTo(x, y - r); p.quadraticCurveTo(x, y, x - r, y);
    p.lineTo(-x + r, y); p.quadraticCurveTo(-x, y, -x, y - r); p.lineTo(-x, -y + r); p.quadraticCurveTo(-x, -y, -x + r, -y);
    return new THREE.ExtrudeGeometry(p, { depth: t, bevelEnabled: true, bevelSize: 0.025, bevelThickness: 0.025, bevelSegments: 3, curveSegments: 8 }).translate(0, 0, -t / 2);
  };
  const LW = 1.7, LD = 1.08;
  mesh(slab(LW, LD, 0.13, 0.05), M.shellEdge, laptop, V(0, 0, -LD / 2)).rotation.x = Math.PI / 2;
  mesh(slab(LW - 0.24, 0.5, 0.05, 0.01), M.mark, laptop, V(0, 0.035, -0.42)).rotation.x = Math.PI / 2; // keyboard
  const lid = group('laptopLid', laptop, V(0, 0.03, 0));
  lid.rotation.x = 0.2;
  mesh(slab(LW, 1.12, 0.13, 0.04), M.shell, lid, V(0, 0.57, 0));
  mesh(slab(LW - 0.2, 0.92, 0.07, 0.002), M.screen, lid, V(0, 0.58, -0.028));
  for (const s of [-1, 1]) {
    const pts = [V(s * 0.17, 0.78, 0.05), V(s * 0.38, 0.58, 0.05), V(s * 0.17, 0.38, 0.05)];
    for (let i = 0; i < 2; i++) mesh(new THREE.TubeGeometry(new THREE.LineCurve3(pts[i], pts[i + 1]), 1, 0.045, 10), M.mark, lid);
    for (const p of pts) mesh(ball(0.045, 12, 8), M.mark, lid, p);
  }

  /* ---------- still pose ---------- */
  const rest = {
    R: { hand: V(-0.92, 1.12, 1.36), hint: V(-1, -0.25, -0.3) },   // free paw rests on the lap
    L: { hand: V(1.5, 1.42, 1.55), hint: V(1, -0.7, -0.3) },       // this paw carries the laptop
  };
  for (const k of ['R', 'L']) setHand(k, rest[k].hand, rest[k].hint);
  laptop.position.set(1.52, 1.74, 1.98);
  laptop.rotation.set(0.04, 0.3, -0.05);
  parts.fingersL.rotation.set(0, 0.3, 0);                   // curled over the front edge, so the grip is visible
  parts.fingerSetL.position.z = GRIP;
  parts.fingersR.rotation.set(1.5, 0.35, 0);                // relaxed, pointing forward
  head.rotation.set(0.02, 0.06, 0.045);                     // a small, friendly tilt

  const shared = mergeParts(root, parts);
  parts.openMouth.scale.setScalar(0.001);
  parts.openMouth.visible = false;
  if (full) parts.frown.visible = false;
  if (full) for (const k of ['R', 'L']) parts['brow' + k].visible = parts['thumb' + k].visible = parts['shade' + k].visible = false;

  /** Is this THREE.Ray (world space) over the panda? Two round shapes, so it is cheap on every mouse move. */
  const zones = [[parts.skull, 2.15], [parts.chest, 1.75]], ball3 = new THREE.Sphere();
  const isOver = ray => zones.some(([o, r]) => {
    o.getWorldPosition(ball3.center);
    const size = root.getWorldScale(new THREE.Vector3()).x;
    if (o === parts.chest) ball3.center.y += 1.3 * size;
    ball3.radius = r * size;
    return ray.intersectsSphere(ball3);
  });

  return {
    isOver,
    root, parts, rest, feet, setFoot, setHand,
    dispose() { root.traverse(o => o.geometry?.dispose()); [...Object.values(M), ...shared].forEach(m => m.dispose()); },
  };
}
export const LID_OPEN = -2.45, GRIP = 0.4;

/**
 * Joins all the meshes of each moving part into one or two meshes, with the colours stored per point.
 * Phones slow down mostly from the number of separate things to draw, so this matters more than polygon count.
 */
export function mergeParts(root, parts) {
  const matte = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.82 });
  const glossy = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.28 });
  const owners = new Set(Object.values(parts));
  root.updateMatrixWorld(true);
  const buckets = new Map();
  root.traverse(o => {
    if (!o.isMesh || !o.material.isMeshStandardMaterial || o.material.map) return;
    let owner = o.parent;
    while (!owners.has(owner)) owner = owner.parent;
    const material = o.material.roughness < 0.4 ? glossy : matte;
    const key = `${owner.id}|${material.id}|${o.castShadow}`;
    if (!buckets.has(key)) buckets.set(key, { owner, material, cast: o.castShadow, meshes: [] });
    buckets.get(key).meshes.push(o);
  });
  const m = new THREE.Matrix4();
  for (const { owner, material, cast, meshes } of buckets.values()) {
    const pos = [], nor = [], col = [], idx = [];
    for (const o of meshes) {
      const g = o.geometry.clone().applyMatrix4(m.copy(owner.matrixWorld).invert().multiply(o.matrixWorld));
      const start = pos.length / 3, p = g.attributes.position, c = o.material.color;
      for (const v of p.array) pos.push(v);
      for (const v of g.attributes.normal.array) nor.push(v);
      for (let i = 0; i < p.count; i++) col.push(c.r, c.g, c.b);
      if (g.index) for (const i of g.index.array) idx.push(start + i);
      else for (let i = 0; i < p.count; i++) idx.push(start + i);
      g.dispose(); o.geometry.dispose(); o.removeFromParent();
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
    g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
    g.setIndex(idx);
    const mesh = new THREE.Mesh(g, material);
    mesh.castShadow = cast; mesh.receiveShadow = true;
    owner.add(mesh);
  }
  return [matte, glossy];
}
