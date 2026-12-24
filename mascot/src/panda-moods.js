// Facial expressions for PandaActor. Every number is an offset from the calm face, so moods blend into each other.
// `odd` values make the two sides differ, which is what makes a face look puzzled.
export const MOODS = {
  calm: {},
  thinking: { brow: 1, browY: 0.02, browOdd: 0.13, browTilt: 0.05, lid: 0.1, gazeX: 0.4, gazeY: -0.42, roll: 0.1, yaw: 0.1, pitch: -0.05, flat: 0.55, chin: 1 },
  surprised: { brow: 1, browY: 0.17, wide: 1, pupil: 0.24, pitch: -0.07, ears: -0.24, round: 1.25, lift: 0.06 },
  confused: { brow: 1, browY: 0.04, browOdd: 0.17, browTilt: -0.12, lid: 0.1, lidOdd: 0.22, gazeX: 0.12, roll: -0.2, yaw: -0.05, ears: 0.05, earOdd: 0.22, flat: 0.85 },
  oops: { brow: 1, browY: 0.08, browTilt: 0.42, wide: 0.4, pupil: 0.1, gazeX: 0.42, gazeY: 0.12, yaw: -0.16, roll: 0.06, pitch: 0.04, ears: 0.34, flat: 1.55, lift: -0.05 },
  sad: { brow: 1, browY: 0.02, browTilt: 0.45, lid: 0.22, gazeY: 0.42, pitch: 0.2, ears: 0.42, flat: 1.75, lift: -0.09 },
};
export const MOOD_KEYS = [...new Set(Object.values(MOODS).flatMap(Object.keys))];
