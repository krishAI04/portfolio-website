// Lights, camera and a soft ground shadow for the panda. The background stays transparent.
import * as THREE from 'three';

export const ASPECT = 0.86;                                           // width / height that fits the panda exactly

export function createStage(canvas, { shadows = true, preserve = false } = {}) {
  const renderer = new THREE.WebGLRenderer({ canvas, alpha: true, antialias: true, preserveDrawingBuffer: preserve });
  renderer.toneMapping = THREE.NeutralToneMapping;
  renderer.toneMappingExposure = 1.05;
  renderer.shadowMap.enabled = shadows;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  const scene = new THREE.Scene();
  const hemi = new THREE.HemisphereLight('#ffffff', '#b9c9c4', 2.1); scene.add(hemi);
  const key = new THREE.DirectionalLight('#fff3df', 2.3);
  key.position.set(-4, 9, 8); key.target.position.set(0, 2.6, 0);
  key.castShadow = shadows;
  key.shadow.mapSize.set(1024, 1024); key.shadow.radius = 2; key.shadow.normalBias = 0.05;
  Object.assign(key.shadow.camera, { left: -4, right: 4, top: 5, bottom: -5, near: 2, far: 22 });
  const back = new THREE.DirectionalLight('#dff4f2', 1.6);
  back.position.set(5, 5, -6);
  scene.add(key, key.target, back);

  const c = document.createElement('canvas'); c.width = c.height = 128;
  const g = c.getContext('2d'), grad = g.createRadialGradient(64, 64, 8, 64, 64, 64);
  grad.addColorStop(0, 'rgba(16,40,44,.42)'); grad.addColorStop(0.55, 'rgba(16,40,44,.2)'); grad.addColorStop(1, 'rgba(16,40,44,0)');
  g.fillStyle = grad; g.fillRect(0, 0, 128, 128);
  const ground = new THREE.Mesh(new THREE.PlaneGeometry(6.6, 4.6), new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(c), transparent: true, depthWrite: false }));
  ground.rotation.x = -Math.PI / 2; ground.position.set(0, 0.0, 0.5);
  scene.add(ground);

  const camera = new THREE.PerspectiveCamera(26.5, 1, 1, 60);
  camera.position.set(0, 4.2, 18); camera.lookAt(0, 3.3, 0);          // headroom for the hop
  /** Fit the whole panda into any canvas shape. */
  const resize = (w, h) => {
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    const half = Math.tan(26.5 * Math.PI / 360) * Math.max(1, ASPECT / camera.aspect);
    camera.fov = Math.atan(half) * 360 / Math.PI;
    camera.updateProjectionMatrix();
  };
  return { resize, renderer, scene, camera, ground, key, hemi, back };
}
