// Turns speech into mouth shapes. Both functions return { seconds, at(t) }, and at(t) gives
// { open: 0..1, wide: 0.6 (round, "oo") .. 1.15 (wide, "ee") }.

const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
const RATE = 100;                                                     // mouth shapes per second

/** From a recording: `samples` are numbers from -1 to 1. Loudness opens the mouth; bright sounds widen it. */
export function mouthFromSound(samples, sampleRate) {
  const step = sampleRate / RATE, n = Math.ceil(samples.length / step), half = Math.round(sampleRate * 0.0125), loud = [], bright = [];
  for (let i = 0; i < n; i++) {
    const c = Math.round((i + 0.5) * step), from = Math.max(1, c - half), to = Math.min(samples.length, c + half);
    let e = 0, d = 0;
    for (let s = from; s < to; s++) { e += samples[s] ** 2; d += (samples[s] - samples[s - 1]) ** 2; }
    loud.push(Math.sqrt(e / Math.max(1, to - from)));
    bright.push(e > 1e-9 ? Math.sqrt(d / e) * sampleRate / 16000 : 0);
  }
  const top = [...loud].sort((a, b) => a - b)[Math.floor(n * 0.93)] || 0, quiet = Math.max(0.004, top * 0.1); // room noise stays below this
  const frames = []; let open = 0, wide = 1;
  for (let i = 0; i < n; i++) {
    let want = top > 0.004 ? clamp((loud[i] - quiet) / (top - quiet), 0, 1.1) ** 0.75 : 0;
    if (bright[i] > 0.9) want *= 0.35;                                // "s" and "sh" are loud, but the teeth are nearly closed
    open += (want - open) * (want > open ? 0.5 : 0.26);               // opens faster than it closes
    wide += ((want > 0.08 ? clamp(0.62 + bright[i] * 1.1, 0.62, 1.15) : 1) - wide) * 0.2;
    frames.push([open, wide]);
  }
  return fromFrames(frames);
}

const VOWEL = { a: [1, 1], e: [0.62, 1.06], i: [0.5, 1.13], y: [0.42, 1.1], o: [0.8, 0.68], u: [0.5, 0.6] };

/** From text, for when there is no recording yet: one mouth movement per syllable, with pauses at commas and full stops. */
export function mouthFromText(text) {
  const beats = []; let t = 0.05;
  for (const [part] of text.toLowerCase().matchAll(/[aeiouy]+|\d|[.!?;:\n]+|,|\s+|[^\s]/g)) {
    if (/\d/.test(part)) { beats.push([t, ...VOWEL.a]); t += 0.24; }
    else if (VOWEL[part[0]]) { beats.push([t, ...VOWEL[part[0]]]); t += part.length > 1 ? 0.19 : 0.155; }
    else if (/[.!?;:\n]/.test(part)) t += 0.38;
    else if (part === ',') t += 0.22;
    else if (/[mbp]/.test(part)) t += 0.045;                          // lips meet
    else t += /\s/.test(part) ? 0.03 : 0.018;
  }
  const n = Math.ceil((t + 0.15) * RATE), frames = Array.from({ length: n }, () => [0, 1]);
  for (const [i, [at, o, w]] of beats.entries()) for (let f = Math.floor((at - 0.03) * RATE); f < (at + 0.19) * RATE; f++) {
    const u = (f / RATE - at + 0.03) / 0.2;
    if (f < 0 || f >= n || u <= 0 || u >= 1) continue;
    const v = o * (0.78 + 0.22 * Math.sin(i * 2.4)) * Math.sin(Math.PI * u);
    if (v > frames[f][0]) frames[f] = [v, w];
  }
  return fromFrames(frames);
}

function fromFrames(frames) {
  return {
    seconds: frames.length / RATE,
    at(t) {
      const x = t * RATE, i = Math.floor(x), a = frames[i], b = frames[i + 1] || a, u = x - i;
      return a ? { open: a[0] + (b[0] - a[0]) * u, wide: a[1] + (b[1] - a[1]) * u } : { open: 0, wide: 1 };
    },
  };
}
