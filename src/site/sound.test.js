import test from 'node:test';
import assert from 'node:assert/strict';

const started = [], loops = [], loaded = [], store = {}; let device;
const knob = () => ({ value: 0, setTargetAtTime(v) { this.value = v; } }), node = more => ({ connect: x => x, start() {}, frequency: knob(), playbackRate: knob(), gain: knob(), ...more });
globalThis.localStorage = { getItem: k => store[k] ?? null, setItem: (k, v) => { store[k] = v; } };
globalThis.fetch = async url => { loaded.push(url); return { ok: !url.includes('pop'), arrayBuffer: async () => url }; };
globalThis.AudioContext = class {
  constructor() { device = this; this.gains = []; }
  state = 'running'; currentTime = 0; destination = {}; resume() { this.state = 'running'; } suspend() { this.state = 'suspended'; } decodeAudioData = async d => d;
  createGain() { const g = node(); this.gains.push(g); return g; } createOscillator() { return node(); } createBiquadFilter() { return node(); }
  createBufferSource() { return node({ start() { (this.loop ? loops : started).push(this.buffer); } }); }
};
const { filmPlays, hear, onPlaying, play, saved, setSound } = await import('./sound.js');

test('silent, and nothing loaded, before the visitor says yes', async () => {
  assert.equal(saved(), null); await play('page'); assert.deepEqual([started, loaded], [[], []]);
});
test('plays after yes and remembers the answer', async () => {
  setSound('on'); await play('page'); assert.deepEqual(started, ['/sounds/page.mp3']); assert.equal(saved(), 'on');
});
test('a sound that did not load is skipped quietly', async () => { await play('pop'); assert.equal(started.length, 1); });
test('silent again after no', async () => { setSound('off'); await play('page'); assert.equal(started.length, 1); assert.equal(saved(), 'off'); });

const loop = (R, L, riding = false, speed = 3) => ({ steps: { R: { t: R }, L: { t: L } }, riding, speed, v: speed }), soon = () => new Promise(r => setTimeout(r, 5));
test('one step for each foot that comes down, none while he stands or drives', async () => {
  setSound('on'); await soon(); const n = started.length;
  hear(loop(0.5, 1)); hear(loop(1, 0.2)); hear(loop(1, 1)); hear(loop(1, 1)); await soon(); assert.equal(started.length - n, 2);
  hear(loop(0.5, 1, false, 0.2)); hear(loop(1, 1, false, 0.2)); hear(loop(0.5, 1, true)); hear(loop(1, 1, true)); await soon(); assert.equal(started.length - n, 2);
});
test('the engine runs only while he drives', () => {
  const engine = device.gains[1].gain; hear(loop(1, 1, true)); assert.ok(engine.value > 0); hear(loop(1, 1)); assert.equal(engine.value, 0); hear(loop(1, 1, true)); hear(null); assert.equal(engine.value, 0);
});
test('only the quiet song and the car repeat, and the song makes room for the video', () => {
  const music = device.gains[0].gain; assert.deepEqual([...loops].sort(), ['/sounds/car.mp3', '/sounds/music.mp3']); assert.ok(music.value > 0 && music.value < 0.2);
  filmPlays(true); assert.equal(music.value, 0); filmPlays(false); assert.ok(music.value > 0);
});
test('no stops the music too', () => { setSound('off'); assert.equal(device.state, 'suspended'); setSound('on'); assert.equal(device.state, 'running'); });
test('says it plays only when the browser lets it', () => {
  const heard = [], stop = onPlaying(v => heard.push(v)); device.state = 'suspended'; device.onstatechange(); device.resume(); device.onstatechange(); stop(); assert.deepEqual(heard, [true, false, true]);
});
