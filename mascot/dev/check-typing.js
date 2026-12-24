// Pasted into the preview page: a filmstrip of the move to typing, plus checks for jumps and bad numbers.
() => {
  const { panda, PandaAnimator, draw, play, anim } = __panda, P = panda.parts, c = document.querySelector('canvas');
  play(false); anim.reset(); document.getElementById('t')?.remove();
  let seed = 11; const random = () => (seed = seed * 16807 % 2147483647) / 2147483647;
  const A = new PandaAnimator(panda, { random }), want = [0, 0.2, 0.45, 0.7, 0.95, 1.15, 1.35, 1.6, 2.4, 2.9, 7.4], shots = [];
  const watch = ['pawR', 'pawL', 'laptop', 'head', 'foreArmR', 'foreArmL'], jump = {}, prev = {}; let bad = 0;
  const step = () => {
    A.update(1 / 60);
    for (const k of watch) {
      const p = P[k].position, q = P[k].quaternion;
      if (![p.x, p.y, p.z, q.w].every(Number.isFinite)) bad++;
      if (prev[k]) jump[k] = [Math.max(jump[k]?.[0] || 0, p.distanceTo(prev[k].p)), Math.max(jump[k]?.[1] || 0, q.angleTo(prev[k].q))];
      prev[k] = { p: p.clone(), q: q.clone() };
    }
  };
  for (let i = 0; i < 60; i++) step();
  A.play('typing'); const t0 = A.time;
  for (const w of want) { while (A.time - t0 < w - 1e-6) step(); draw(); shots.push([w + 's', c.toDataURL()]); }
  for (let i = 0; i < 1200; i++) step();
  A.play('idle'); for (let i = 0; i < 40; i++) step(); draw(); shots.push(['going back', c.toDataURL()]);
  A.play('typing'); for (let i = 0; i < 30; i++) step(); A.play('idle'); for (let i = 0; i < 180; i++) step();
  const back = P.laptop.position.distanceTo(anim.base.laptop.p), yaw = P.body.rotation.y;
  const d = document.createElement('div'); d.id = 't';
  d.style.cssText = 'position:fixed;inset:0;display:grid;grid-template-columns:repeat(4,1fr);background:#cfe3e0;font:14px system-ui;z-index:9';
  d.innerHTML = shots.map(([l, u]) => `<div style="overflow:hidden;height:300px;position:relative"><img src="${u}" style="width:460px;position:absolute;left:-80px;top:0"><b style="position:absolute;left:8px;top:4px">${l}</b></div>`).join('');
  document.body.append(d);
  return { bad, jump, back, yaw };
}
