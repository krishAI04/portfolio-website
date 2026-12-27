// Do Loop's feet stay where they are put on the turning planet, as the visitor sees it?
import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import { AutoQuality } from '../../mascot/src/quality.js';
import { createLoop } from './loop.js';
import { follow, PATH_RADIUS, SIZE, STAND, STEP } from './trip.js';

for (const fps of [30, 60, 120]) for (const way of [1, -1]) test(`planted feet stay put, ${fps} frames a second, ${way > 0 ? 'forward' : 'back'}`, () => {
  const loop = createLoop({ random: () => 0.5, front: 0.24 }), stand = new THREE.Group(), s = { angle: 0, speed: 0 }, put = {}, axis = new THREE.Vector3(0, 0, 1);
  stand.position.set(STAND.x, STAND.y, STAND.z); stand.rotation.z = STAND.lean; stand.scale.setScalar(SIZE); stand.add(loop.panda.root);
  let worst = 0, planted = 0;
  for (let i = 0; i < fps * 6; i++) {
    const was = s.angle; follow(s, way * STEP, 1 / fps); loop.travel((s.angle - was) * PATH_RADIUS / SIZE); loop.update(1 / fps); stand.updateMatrixWorld(true);
    for (const k of ['R', 'L']) {
      const p = loop.panda.parts['foot' + k].getWorldPosition(new THREE.Vector3()).applyAxisAngle(axis, -s.angle);
      if (loop.steps[k].t < 1 || loop.height > 0.02) put[k] = null; else if (!put[k]) put[k] = p; else { planted++; worst = Math.max(worst, p.distanceTo(put[k])); }
    }
  }
  assert.ok(planted > fps); assert.ok(worst < 0.09, `drifts ${worst.toFixed(3)}`);
});

const watch = speed => { const renderer = { setPixelRatio() {} }, q = new AutoQuality({ renderer, key: {} }); for (let t = 0; t < 60;) { const dt = 1 / speed(q.level); t += dt; q.frame(dt); } return q.level; };
test('a phone held at 30 frames to save battery keeps the best picture', () => assert.equal(watch(() => 30), 0));
test('a slow phone goes down to the step that runs well', () => assert.equal(watch(level => [25, 34, 52, 60][level]), 2));
test('a very slow phone goes all the way down', () => assert.equal(watch(level => [10, 14, 20, 28][level]), 3));
