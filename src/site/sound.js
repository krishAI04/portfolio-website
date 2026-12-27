// Small sounds, Loop's steps, his car and soft music. Silent until the visitor says yes; nothing is loaded before that either.
const NAMES = ['page', 'tick', 'pop', 'enter', 'yes', 'steps', 'car'], KEY = 'sound';
const MUSIC = 0.09, ENGINE = 0.16, STEP = 0.28, EFFECT = 0.5, REPEAT = 44.30769, HUM = 1.26604; // how loud; and the seconds after which the song and the car repeat themselves
let on = false, out = null, bytes = null, clips = null, music = null, engine = null, film = false, step = 0, tell = () => {};
const foot = { R: 1, L: 1 };

/** What the visitor said last time: 'on', 'off', or null if nobody asked yet. */
export function saved() { try { const v = localStorage.getItem(KEY); return v === 'on' || v === 'off' ? v : null; } catch { return null; } }

const get = name => fetch(`/sounds/${name}.mp3`).then(r => r.ok ? r.arrayBuffer() : null).catch(() => null);
const level = (node, value, time) => node.gain.setTargetAtTime(value, out.currentTime, time);
const volume = (value, to) => { const g = out.createGain(); g.gain.value = value; g.connect(to); return g; };
const repeat = (buffer, from, length, to) => { const src = out.createBufferSource(); src.buffer = buffer; src.loop = true; src.loopStart = from; src.loopEnd = from + length; src.connect(to); src.start(); return src; };
/** Nobody hears a page that is out of sight, or one whose sound is off. */
const awake = () => { if (!out) return; if (on && !globalThis.document?.hidden) { if (out.state !== 'running') out.resume(); } else out.suspend(); };

/** `fn(true or false)`: can the visitor really hear something now? */
export function onPlaying(fn) { tell = fn; changed(); return () => { tell = () => {}; }; }
const changed = () => { const plays = out?.state === 'running'; if (plays && on && !clips) load(); tell(plays); };

/** Most browsers only allow sound after a tap. So this runs at once, and again on every tap until it plays. The speaker button does its own work. */
function wake(e) {
  if (!on || e?.target?.closest?.('.sound')) return; if (out) return awake();
  try { out = new AudioContext(); out.onstatechange = changed; awake(); changed(); } catch { on = false; /* no sound on this device: the page works without it */ }
}
function load() {
  try {
    music = volume(0, out.destination);
    clips = bytes.map(b => b.then(d => d && out.decodeAudioData(d)).catch(() => null));
    get('music').then(d => d && out.decodeAudioData(d)).then(tune => {
      if (!tune) return; repeat(tune, 0.1, REPEAT, music); level(music, film ? 0 : MUSIC, 1.5);
    }).catch(() => {});
    const loud = volume(0, out.destination); engine = { loud, on: false, src: null }; // the car hums along unheard while he walks
    clips[NAMES.indexOf('car')].then(hum => { if (hum) engine.src = repeat(hum, 0.05, HUM, loud); }).catch(() => {});
  } catch { on = false; }
}

export function setSound(value) {
  on = value === 'on'; try { localStorage.setItem(KEY, value); } catch { /* private mode: asked again next time */ }
  if (on && !bytes) { bytes = NAMES.map(get); if (globalThis.document) { for (const e of ['pointerup', 'click', 'keydown']) addEventListener(e, wake); document.addEventListener('visibilitychange', awake); } }
  if (on) wake(); else awake();
}

/** Call it from a tap. A sound that comes too late is left out. */
export async function play(name, loud = EFFECT, pitch = 1, part = []) {
  if (!on) return; const asked = Date.now(); wake();
  const clip = await clips?.[NAMES.indexOf(name)]; if (!clip || !on || Date.now() - asked > 600) return;
  const src = out.createBufferSource(); src.buffer = clip; src.playbackRate.value = pitch; src.connect(volume(loud, out.destination)); src.start(0, ...part);
}

/** Called for every picture with Loop: a step each time a foot comes down, and the engine while he drives. Null when he is gone. */
export function hear(loop) {
  if (!on || out?.state !== 'running' || !engine) return;
  for (const k of ['R', 'L']) { const t = loop?.steps[k].t ?? 1; if (loop && t >= 1 && foot[k] < 1 && !loop.riding && loop.speed > 0.5) play('steps', STEP, 0.96 + 0.03 * (step % 4), [0.5 * (step++ % 6), 0.42]); foot[k] = t; }
  const drives = !!loop?.riding; if (drives) engine.src?.playbackRate.setTargetAtTime(0.9 + 0.45 * Math.min(1, Math.abs(loop.v) / 40), out.currentTime, 0.12); // faster sounds higher
  if (drives !== engine.on) { engine.on = drives; level(engine.loud, drives ? ENGINE : 0, drives ? 0.08 : 0.16); }
}

/** The music makes room for the voice in the video. */
export function filmPlays(yes) { film = yes; if (music) level(music, yes ? 0 : MUSIC, yes ? 0.15 : 0.9); }
