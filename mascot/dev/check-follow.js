// Looks in every direction with real mouse events, then checks smoothness while everything else runs.
async () => {
  const { panda, PandaAnimator, draw, anim, play } = __panda, P = panda.parts, c = document.querySelector('canvas');
  const wait = ms => new Promise(r => setTimeout(r, ms)), shots = [], got = {};
  document.getElementById('t')?.remove(); play(false); anim.reset(); anim.play('idle');
  const run = n => { for (let i = 0; i < n; i++) anim.update(1 / 60); };
  const move = (x, y, type = 'pointermove', pointerType = 'mouse') => dispatchEvent(new PointerEvent(type, { clientX: x * innerWidth, clientY: y * innerHeight, pointerType }));
  const snap = l => { anim.blinkAt = anim.time + 9; anim.twitchAt = anim.time + 99; run(1); draw(); shots.push([l, c.toDataURL()]); };
  for (const [l, x, y] of [['up left', 0, 0], ['up', 0.5, 0], ['up right', 1, 0], ['left', 0, 0.36], ['on the face', 0.5, 0.36], ['right', 1, 0.36], ['down left', 0, 1], ['down', 0.5, 1], ['down right', 1, 1]]) {
    move(x, y); run(120); got[l] = [P.head.rotation.y, P.head.rotation.x, P.gazeR.rotation.y, P.gazeR.rotation.x].map(v => +v.toFixed(2)); snap(l);
  }
  move(1, 0.36); run(120); move(0, 0.36); run(8); snap('quick turn, 0.13s'); run(10); snap('quick turn, 0.3s');
  move(0, 0.1, 'pointerdown', 'touch'); await wait(2000); const returned = anim.target.x === 0; run(150); snap('after a touch');
  // stress: mouse everywhere while typing, waving and celebrating
  let seed = 9; const random = () => (seed = seed * 16807 % 2147483647) / 2147483647, A = new PandaAnimator(panda, { random });
  let bad = 0, nearest = 9; const jump = {}, prev = {};
  for (let i = 0; i < 3600; i++) {
    if (random() < 0.05) A.lookAt(random() * 2 - 1, random() * 2 - 1);
    if (random() < 0.006) A.wave(); if (random() < 0.008) A.happy(); if (i % 500 === 0) A.play(i % 1000 ? 'typing' : 'idle');
    A.update(1 / 60); panda.root.updateMatrixWorld(true);
    for (const k of ['head', 'gazeR', 'body', 'pawR']) {
      const q = P[k].quaternion, p = P[k].position; if (!Number.isFinite(q.w + p.x)) bad++;
      if (prev[k]) jump[k] = Math.max(jump[k] || 0, k === 'pawR' ? p.distanceTo(prev[k].p) : q.angleTo(prev[k].q));
      prev[k] = { q: q.clone(), p: p.clone() };
    }
    if (A.waving || A.joy > 0.1) {
      const v = P.skull.worldToLocal(P.pawR.getWorldPosition(P.pawR.position.clone()));
      nearest = Math.min(nearest, Math.hypot(v.x / 2.42, v.y / 2.22, v.z / 2.15));
    }
  }
  const d = document.createElement('div'); d.id = 't';
  d.style.cssText = 'position:fixed;inset:0;display:grid;grid-template-columns:repeat(4,1fr);background:#cfe3e0;font:14px system-ui;z-index:9';
  d.innerHTML = shots.map(([l, u]) => `<div style="overflow:hidden;height:300px;position:relative"><img src="${u}" style="width:480px;position:absolute;left:-90px;top:-10px"><b style="position:absolute;left:8px;top:4px">${l}</b></div>`).join('');
  document.body.append(d);
  return { got, returned, bad, jump, nearest };
}
