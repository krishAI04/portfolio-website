// A wide stage for videos: the website's lights and shadow, with room to walk and jump.
// Visible width is about 20 units at 16:9, so the panda can walk between -7 and 7.
import { createStage } from './stage.js';

export function createVideoStage(canvas, actor, options) {
  const stage = createStage(canvas, options), { camera, key, ground, renderer, scene } = stage;
  camera.position.set(0, 4.6, 24); camera.lookAt(0, 4, 0);
  key.shadow.camera.top = 8; key.shadow.camera.updateProjectionMatrix();
  scene.add(actor.panda.root);
  const size = ground.scale.clone(), from = key.position.x;
  /** Draws the current moment; the light and the shadow go with the panda. */
  const draw = () => {
    key.position.x = from + actor.x; key.target.position.x = ground.position.x = actor.x;
    ground.scale.copy(size).multiplyScalar(Math.max(0.5, 1 - 0.22 * actor.height));
    ground.material.opacity = Math.max(0.25, 1 - 0.5 * actor.height);
    renderer.render(scene, camera);
  };
  /** Any shape works: 1920 x 1080, or 1080 x 1920 for Shorts and Reels. */
  const resize = (w, h) => {
    stage.resize(w, h);
    actor.edge = Math.tan(camera.fov * Math.PI / 360) * camera.position.z * camera.aspect + 3.2; // just out of sight
  };
  return { ...stage, resize, draw };
}
