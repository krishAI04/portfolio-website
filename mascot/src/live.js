// The live 3D panda on a canvas. Loaded only when it is needed (see element.js).
import * as THREE from 'three';
import { buildPanda } from './panda-model.js';
import { PandaAnimator } from './panda-animator.js';
import { AutoQuality } from './quality.js';
import { followPointer } from './follow.js';
import { createStage } from './stage.js';

const MIN_FRAME = 10.5;                                               // ms: 120 Hz screens draw at 60, which saves battery

export function mountPanda(canvas, { mode = 'idle', onFirstFrame, onLost } = {}) {
  const stage = createStage(canvas), { renderer, scene, camera, ground } = stage;
  const panda = buildPanda(), anim = new PandaAnimator(panda);
  scene.add(panda.root);
  anim.play(mode);

  const shadow = ground.scale.clone();
  const draw = () => {
    ground.scale.copy(shadow).multiplyScalar(1 - 0.22 * anim.height); // the shadow shrinks when the panda hops
    ground.material.opacity = 1 - 0.6 * anim.height;
    renderer.render(scene, camera);
  };
  const fit = () => {
    if (!canvas.clientWidth || !canvas.clientHeight) return;
    stage.resize(canvas.clientWidth, canvas.clientHeight);
    draw();
  };
  const quality = new AutoQuality(stage, fit);
  const sizes = new ResizeObserver(fit);
  sizes.observe(canvas);
  const stopFollowing = followPointer({ canvas, camera, panda, anim });

  let frame = 0, last = 0, first = true;
  const loop = now => {
    frame = requestAnimationFrame(loop);
    if (now - last < MIN_FRAME) return;
    const dt = (now - last) / 1000;
    last = now;
    anim.update(dt);
    quality.frame(dt);
    draw();
    if (first) { first = false; onFirstFrame?.(); }
  };

  const caster = new THREE.Raycaster();
  const lost = e => { e.preventDefault(); onLost?.(); };
  canvas.addEventListener('webglcontextlost', lost);

  return {
    anim, quality,
    get running() { return frame !== 0; },
    start() { if (!frame) { last = performance.now(); frame = requestAnimationFrame(loop); } },
    stop() { cancelAnimationFrame(frame); frame = 0; },
    /** Is this point of the page over the panda itself, not the empty space around it? */
    isOver(x, y) {
      const r = canvas.getBoundingClientRect();
      caster.setFromCamera(new THREE.Vector2((x - r.left) / r.width * 2 - 1, 1 - (y - r.top) / r.height * 2), camera);
      return panda.isOver(caster.ray);
    },
    destroy() {
      this.stop();
      sizes.disconnect(); stopFollowing();
      canvas.removeEventListener('webglcontextlost', lost);
      panda.dispose(); ground.geometry.dispose(); ground.material.map.dispose(); ground.material.dispose();
      renderer.dispose(); renderer.forceContextLoss();
    },
  };
}
