// The trip around the planet. The page's scroll position decides where Loop should be;
// he then walks there. Nothing here touches the page, so it can be tested on its own.
export const RADIUS = 13;
export const PATH_Z = 4.3;                                            // how far the path is in front of the middle
export const PATH_RADIUS = Math.sqrt(RADIUS ** 2 - PATH_Z ** 2);
export const STEP = 1.25;                                             // radians from one stop to the next
export const SIZE = 0.8;                                             // how big Loop is on the planet
/** Where he stands: right of the top, straight on the slope. Any other angle makes his feet slide. */
export const STAND = { x: 2.9, y: Math.sqrt(PATH_RADIUS ** 2 - 2.9 ** 2) + 0.16, z: PATH_Z, lean: -Math.asin(2.9 / PATH_RADIUS) };
const HOLD = 0.3;                                                     // part of the way on each side of a stop where nothing turns
export const JOG = 0.52;                                                     // radians a second: the fastest Loop's legs can follow
const FAR = STEP * 1.3;                                               // further than this and he drives

const clamp = (x, a, b) => Math.min(b, Math.max(a, x));
const smooth = t => t * t * (3 - 2 * t);

/** `stops` are the scroll positions of the stops, top to bottom. Returns the planet's angle for scroll position y. */
export function angleAt(y, stops) {
  let i = 0;
  while (i < stops.length - 2 && y > stops[i + 1]) i++;
  if (stops.length < 2) return 0;
  const t = clamp((y - stops[i]) / Math.max(1, stops[i + 1] - stops[i]), 0, 1);
  return (i + smooth(clamp((t - HOLD) / (1 - 2 * HOLD), 0, 1))) * STEP;
}

/** Moves `s` = { angle, speed } towards the target. He jogs to a neighbour and drives to anything further. */
export function follow(s, target, dt) {
  const gap = target - s.angle, far = Math.abs(gap) > FAR;
  const limit = far ? Math.max(JOG, Math.abs(gap) * 1.8) : Math.max(JOG, Math.abs(s.speed) - 6 * dt);
  const want = clamp(gap * 4, -limit, limit);
  s.speed += (want - s.speed) * (1 - Math.exp(-dt * 10));
  const move = s.speed * dt;
  if (Math.abs(move) >= Math.abs(gap) && move * gap >= 0) { s.angle = target; s.speed = 0; } else s.angle += move;
  if (Math.abs(target - s.angle) < 1e-4 && Math.abs(s.speed) < 1e-3) { s.angle = target; s.speed = 0; }
  return s;
}

/** Where Loop looks when the pointer is dx, dy pixels away from his face on a w by h screen: across and down, each from -1 to 1. */
export const gaze = (dx, dy, w, h) => [dx / (w * 0.42), dy / (h * 0.45)].map(v => Math.min(1, Math.max(-1, v)));

/** Counts the seconds between pictures. Gives 0 when the next picture comes too early (`least` milliseconds), and never more than 0.1. */
export function createClock() {
  let last = 0;
  return { start(now) { last = now; }, tick(now, least) { const gap = now - last; if (gap < least) return 0; last = now; return Math.min(0.1, gap / 1000); } };
}
