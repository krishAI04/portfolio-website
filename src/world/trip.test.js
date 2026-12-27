import test from 'node:test';
import assert from 'node:assert/strict';
import { angleAt, follow, STEP } from './trip.js';

const stops = [0, 1000, 2000, 3000];

test('each stop is exactly in front when its text is in the middle', () => {
  stops.forEach((y, i) => assert.equal(angleAt(y, stops), i * STEP));
});
test('the planet holds still around a stop', () => {
  assert.equal(angleAt(1250, stops), STEP);
  assert.equal(angleAt(750, stops), STEP);
});
test('scrolling down never turns the planet back, and the ends are safe', () => {
  let last = -1;
  for (let y = -500; y < 3500; y += 7) { const a = angleAt(y, stops); assert.ok(a >= last); last = a; }
  assert.equal(angleAt(-500, stops), 0);
  assert.equal(angleAt(9999, stops), 3 * STEP);
});
test('one stop or none does not break it', () => {
  assert.equal(angleAt(50, [0]), 0);
  assert.equal(angleAt(50, []), 0);
});
const run = (target, fps, from = 0) => {
  const s = { angle: from, speed: 0 }; let t = 0, top = 0, past = 0;
  while (s.angle !== target && t < 20) { follow(s, target, 1 / fps); t += 1 / fps; top = Math.max(top, Math.abs(s.speed)); past = Math.max(past, Math.sign(target - from) * (s.angle - target)); }
  return { t, top, past };
};
for (const fps of [20, 30, 60, 120]) test(`he jogs to a neighbour and stops there, ${fps} frames a second`, () => {
  for (const [to, from] of [[STEP, 0], [0, STEP]]) {
    const r = run(to, fps, from);
    assert.ok(r.top <= 0.53, `too fast: ${r.top}`); assert.ok(r.t < 5, `took ${r.t}`); assert.ok(r.past < 1e-9, `went past by ${r.past}`);
  }
});
test('a far jump is quick', () => assert.ok(run(7 * STEP, 60).t < 6));
