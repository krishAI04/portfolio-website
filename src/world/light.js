// The sun and the sky. The places have this light saved into them; Loop and the ground get it live.
// Both use the numbers below, so they always match.
export const SUN = { dir: norm([-9, 6.3, 6.2]), color: lin('#ffd59a').map(c => c * 3.5) };
const FRONT = { dir: norm([6, 7, 40]), color: lin('#fff1de').map(c => c * 0.62) };
const SKY_LOW = lin('#ffe0b4'), SKY_HIGH = lin('#cfe4ea'), AIR = lin('#fff0d8').map(c => c * 0.62), EARTH = lin('#c99a6a').map(c => c * 0.62);

export function lin(hex) {
  return [1, 3, 5].map(i => { const c = parseInt(hex.slice(i, i + 2), 16) / 255; return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4; });
}
function norm(v) { const l = Math.hypot(...v); return v.map(x => x / l); }

/** Sample i of n: one spot of the soft sun and one spot of the sky. A smaller `soft` gives sharper shadows. */
export function sample(i, n, soft = 0.55) {
  const v = (i * 0.6180339) % 1, v2 = (i * 0.7548776) % 1, u2 = (i * 0.5698402) % 1;
  const j = soft * Math.sqrt(u2), a = v2 * 6.283;
  const y = 0.06 + 0.94 * v, r = Math.sqrt(1 - y * y), turn = (i + 0.5) * 2.39996;
  return {
    sun: { dir: norm([-9 + j * Math.cos(a), 6.3 + j * Math.sin(a), 6.2 + j * Math.sin(a + 1) * 0.67]), color: SUN.color },
    sky: { dir: [Math.cos(turn) * r, y, Math.sin(turn) * r], color: SKY_LOW.map((c, k) => (c + (SKY_HIGH[k] - c) * y) * 2.5) },
  };
}
/** Light that no shadow touches: a little from the front, and the glow of the air and the ground. */
export function open(n) {
  const f = Math.max(0, n[0] * FRONT.dir[0] + n[1] * FRONT.dir[1] + n[2] * FRONT.dir[2]), up = 0.5 * n[1] + 0.5;
  return [0, 1, 2].map(k => FRONT.color[k] * f + EARTH[k] + (AIR[k] - EARTH[k]) * up);
}

const basis = ([x, y, z]) => [0.282095, 0.488603 * y, 0.488603 * z, 0.488603 * x, 1.092548 * x * y, 1.092548 * y * z, 0.315392 * (3 * z * z - 1), 1.092548 * x * z, 0.546274 * (x * x - y * y)];
/** Everything except the sun, as nine colours (spherical harmonics, the form a three.js LightProbe wants). */
export function skyGlow(n = 512) {
  const sh = Array.from({ length: 9 }, () => [0, 0, 0]);
  const put = (dir, color, w) => basis(dir).forEach((b, i) => color.forEach((c, k) => { sh[i][k] += b * c * w; }));
  for (let i = 0; i < n; i++) { const { sky } = sample(i, n); put(sky.dir, sky.color, 1 / n); }
  put(FRONT.dir, FRONT.color, 1);
  // Air and ground: even light plus a change from low to high.
  const mid = AIR.map((c, k) => (c + EARTH[k]) / 2), half = AIR.map((c, k) => (c - EARTH[k]) / 2);
  for (let k = 0; k < 3; k++) { sh[0][k] += mid[k] / 0.886227; sh[1][k] += half[k] / 1.023328; }
  return sh;
}
