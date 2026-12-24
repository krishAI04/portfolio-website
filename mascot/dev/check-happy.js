// Filmstrip of the happy reaction from holding (rows 1-2) and from typing (row 3), plus checks for jumps and collisions.
() => {
  const { panda, PandaAnimator, draw, play, anim } = __panda, P = panda.parts, c = document.querySelector('canvas');
  play(false); anim.reset(); document.getElementById('t')?.remove();
  let seed = 5; const random = () => (seed = seed * 16807 % 2147483647) / 2147483647;
  const shots = [], jump = {}; let bad = 0, nearest = 9;
  const run = (typing, want) => {
    const A = new PandaAnimator(panda, { random }), prev = {};
    A.blinkAt = 99; A.twitchAt = 99;
    const step = () => {
      A.update(1 / 60); panda.root.updateMatrixWorld(true);
      for (const k of ['pawR', 'pawL', 'head', 'foreArmR', 'body']) {
        const p = P[k].position, q = P[k].quaternion;
        if (![p.x, p.y, p.z, q.w].every(Number.isFinite)) bad++;
        if (prev[k]) jump[k] = [Math.max(jump[k]?.[0] || 0, p.distanceTo(prev[k].p)), Math.max(jump[k]?.[1] || 0, q.angleTo(prev[k].q))];
        prev[k] = { p: p.clone(), q: q.clone() };
      }
      if (A.joy > 0.01) {                       // paw centre in hood space: 1 = touching the hood's surface
        const v = P.skull.worldToLocal(P.pawR.getWorldPosition(P.pawR.position.clone()));
        nearest = Math.min(nearest, Math.hypot(v.x / (2.12 + 0.3), v.y / (1.92 + 0.3), v.z / (1.85 + 0.3)));
      }
    };
    if (typing) A.play('typing');
    for (let i = 0; i < (typing ? 150 : 30); i++) step();
    A.happy(); const t0 = A.time;
    for (const w of want) { while (A.time - t0 < w - 1e-6) step(); draw(); shots.push([(typing ? 'typing ' : '') + w + 's', c.toDataURL()]); }
    for (let i = 0; i < 120; i++) step();
  };
  run(false, [0.13, 0.22, 0.34, 0.52, 0.6, 0.75, 1.5, 2.15]);
  run(true, [0.13, 0.34, 1.0, 2.3]);
  const d = document.createElement('div'); d.id = 't';
  d.style.cssText = 'position:fixed;inset:0;display:grid;grid-template-columns:repeat(4,1fr);background:#cfe3e0;font:14px system-ui;z-index:9';
  d.innerHTML = shots.map(([l, u]) => `<div style="overflow:hidden;height:300px;position:relative"><img src="${u}" style="width:460px;position:absolute;left:-80px;top:0"><b style="position:absolute;left:8px;top:4px">${l}</b></div>`).join('');
  document.body.append(d);
  return { bad, jump, nearest };
}
