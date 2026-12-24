// Turns mouse moves and touches anywhere on the page into "look over there" for the panda.
import * as THREE from 'three';

const HOLD = { mouse: 4000, touch: 1800 };                            // ms before the panda looks back at the visitor

export function followPointer({ canvas, camera, panda, anim }) {
  const face = new THREE.Vector3();
  let timer;
  const rest = () => { clearTimeout(timer); anim.lookAt(null); };
  const look = e => {
    const r = canvas.getBoundingClientRect();
    panda.parts.skull.getWorldPosition(face).project(camera);
    const fx = r.left + (face.x + 1) / 2 * r.width, fy = r.top + (1 - face.y) / 2 * r.height;
    const reach = Math.max(260, Math.min(innerWidth, innerHeight) * 0.55); // distance at which the look is nearly full
    anim.lookAt(Math.tanh((e.clientX - fx) / reach), Math.tanh((e.clientY - fy) / reach));
    clearTimeout(timer);
    timer = setTimeout(rest, e.pointerType === 'mouse' ? HOLD.mouse : HOLD.touch);
  };
  const leave = e => { if (!e.relatedTarget) rest(); };               // the mouse left the window
  const opts = { passive: true };
  addEventListener('pointermove', look, opts);
  addEventListener('pointerdown', look, opts);
  document.addEventListener('pointerout', leave, opts);
  return () => {
    clearTimeout(timer);
    removeEventListener('pointermove', look, opts);
    removeEventListener('pointerdown', look, opts);
    document.removeEventListener('pointerout', leave, opts);
  };
}
