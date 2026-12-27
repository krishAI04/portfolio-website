// Watches the real frame rate and lowers the drawing quality one step at a time if a device struggles.
// If a step does not help (a phone saving battery is held at 30), it goes back up and stays there.
export class AutoQuality {
  constructor({ renderer, key }, onChange = () => {}) {
    const dpr = Math.min(globalThis.devicePixelRatio || 1, 2);
    this.steps = [
      { ratio: dpr, shadows: true },
      { ratio: Math.min(dpr, 1.5), shadows: true },
      { ratio: Math.min(dpr, 1.25), shadows: false },
      { ratio: 1, shadows: false },
    ];
    Object.assign(this, { renderer, key, onChange, level: 0, sum: 0, n: 0, fps: 0, warmUp: 1.5, slow: 0, before: 0, stay: 0 });
    this.apply();
  }
  apply() {
    const s = this.steps[this.level];
    this.renderer.setPixelRatio(s.ratio);
    this.key.castShadow = s.shadows;
    this.onChange(s);
  }
  /** Call once per frame with the seconds since the last one. */
  frame(dt) {
    if (dt <= 0 || dt > 0.25) { this.sum = this.n = 0; return; }   // tab was hidden or paused: not a speed problem
    if (this.warmUp > 0) { this.warmUp -= dt; return; }              // the first second is always bumpy
    this.sum += dt; this.n++;
    if (this.sum < 1.5) return;
    this.fps = this.n / this.sum;
    this.sum = this.n = 0;
    this.slow = this.fps < 45 ? this.slow + 1 : 0;
    if (this.slow < 2 || (this.stay && this.fps > this.stay * 0.75)) return;
    this.slow = this.stay = 0;
    if (this.before && this.fps < this.before * 1.1) { this.stay = this.fps; this.before = 0; this.level--; this.apply(); }
    else if (this.level < this.steps.length - 1) { this.before = this.fps; this.level++; this.apply(); }
  }
}
