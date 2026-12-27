import test from 'node:test';
import assert from 'node:assert/strict';
import { createClock, gaze, angleAt, follow, STEP } from './trip.js';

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

test('Loop looks towards the pointer, and never turns his head too far', () => {
  assert.deepEqual(gaze(0, 0, 400, 800), [0, 0]);
  const [across, down] = gaze(-84, 180, 400, 800); assert.ok(Math.abs(across + 0.5) < 1e-9 && Math.abs(down - 0.5) < 1e-9);
  assert.deepEqual(gaze(5000, -5000, 400, 800), [1, -1]);
});

for (const [hz, least] of [[60, 10], [120, 10], [240, 10], [60, 24], [144, 24]]) test(`the world runs as fast as a real clock, ${hz} pictures a second, at least ${least} ms apart`, () => {
  const c = createClock(); let sum = 0; c.start(0);
  for (let i = 1; i <= hz * 5; i++) sum += c.tick(i * 1000 / hz, least);
  assert.ok(Math.abs(sum - 5) < 0.05, `5 seconds became ${sum}`);
});
