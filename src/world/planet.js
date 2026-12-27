// The planet: ground, path, sky, and the finished places that stand on it.
import * as THREE from 'three';
import { PATH_RADIUS, PATH_Z, RADIUS, STEP } from './trip.js';
import { lin, skyGlow, SUN } from './light.js';

/* The warm film look, used for everything that is drawn. */
THREE.ShaderChunk.tonemapping_pars_fragment = THREE.ShaderChunk.tonemapping_pars_fragment.replace(
  'vec3 CustomToneMapping( vec3 color ) { return color; }',
  `vec3 CustomToneMapping(vec3 c){c*=.98;float L=dot(c,vec3(.2126,.7152,.0722));c=max(mix(vec3(L),c,1.06),0.);
   c=c*(1.+c*.12)/(1.+c*.62)*1.28;c=pow(c,vec3(1.03));return clamp(c*mix(vec3(.97,1.,1.03),vec3(1.035,1.,.94),smoothstep(.02,.6,L)),0.,1.);}`);
export const TONE = THREE.CustomToneMapping;
const END = '\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n';

const SKY = skyGlow();
/** The same sky, for Loop. */
export function skyProbe() { const p = new THREE.LightProbe(); SKY.forEach((c, i) => p.sh.coefficients[i].set(...c)); return p; }

/* Ground and path: lit live, so the light stays still while the planet turns. `shade` holds the saved shadows. */
const white = new THREE.DataTexture(new Uint8Array([255, 255, 255, 255]), 1, 1); white.needsUpdate = true;
const groundMaterial = (color, shade = white, path = false, rise = { value: 1 }) => new THREE.ShaderMaterial({
  uniforms: { color: { value: new THREE.Vector3(...lin(color)) }, shade: { value: shade }, sh: { value: SKY.map(c => new THREE.Vector3(...c)) }, sun: { value: new THREE.Vector3(...SUN.dir) }, sunColor: { value: new THREE.Vector3(...SUN.color) }, rise },
  vertexShader: `varying vec3 p,n;varying vec2 u;varying float across;void main(){u=uv;across=position.z;p=(modelMatrix*vec4(position,1.)).xyz;n=normalize(mat3(modelMatrix)*normal);gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);}`,
  fragmentShader: `varying vec3 p,n;varying vec2 u;varying float across;uniform vec3 color,sun,sunColor,sh[9];uniform sampler2D shade;uniform float rise;
    void main(){vec3 m=normalize(n);
    vec3 e=.886227*sh[0]+1.023328*(sh[1]*m.y+sh[2]*m.z+sh[3]*m.x)+.858086*(sh[4]*m.x*m.y+sh[5]*m.y*m.z+sh[7]*m.x*m.z)+sh[6]*(.743125*m.z*m.z-.247708)+.429043*sh[8]*(m.x*m.x-m.y*m.y);
    e=max(e,0.)+sunColor*max(dot(m,sun),0.);
    ${path ? '' : `float s=abs(across-${PATH_Z.toFixed(2)});e*=1.-.22*smoothstep(1.5,.95,s);`}
    gl_FragColor=vec4(color*e*mix(vec3(1.),texture2D(shade,u).rgb,smoothstep(.2,1.,rise))/3.14159,1.);${END}}`,
});

export function createPlanet() {
  const root = new THREE.Group();
  root.add(new THREE.Mesh(new THREE.SphereGeometry(RADIUS - 0.03, 96, 64), groundMaterial('#7db560')));
  const path = new THREE.Mesh(new THREE.TorusGeometry(PATH_RADIUS - 0.45, 0.62, 16, 180), groundMaterial('#e3cfa6', white, true));
  path.position.z = PATH_Z - 0.05; path.scale.z = 1.6; root.add(path);
  return root;
}

/* ---------- saved places ---------- */
const unpack = (bytes, n, size, step, Out) => {
  const out = new Out(n);
  for (let i = 0; i < n; i++) {
    let v = 0; for (let b = 0; b < size; b++) v += bytes[b * n + i] * 2 ** (8 * b);
    if (size > 1) v = v % 2 ? -(v + 1) / 2 : v / 2;
    out[i] = v + (i < step ? 0 : out[i - step]);                      // small numbers wrap round by themselves
  }
  return out;
};
/* A place grows out of the ground when Loop comes near: `rise` goes from 0 to 1, the middle first, with a small bounce. */
const GROW = `uniform float rise;vec3 grow(vec3 q){float l=length(q),t=clamp(rise*1.7-abs(atan(q.x,q.y))*.95,0.,1.),b=1.-t,k=1.-b*b*b*cos(t*7.);return q*((${RADIUS.toFixed(1)}+(l-${RADIUS.toFixed(1)})*k-b*.3)/l);}`;
const thingMaterial = (rise, min, scale) => new THREE.ShaderMaterial({
  uniforms: { bright: { value: 2 }, haze: { value: 0.2 }, rise, min: { value: new THREE.Vector3(...min) }, scale: { value: scale } },
  vertexShader: `${GROW}uniform vec3 min;uniform float scale;attribute vec3 tint;varying vec3 c;varying float back;void main(){c=tint;vec3 q=position*scale+min;back=smoothstep(2.5,-7.,q.z);gl_Position=projectionMatrix*modelViewMatrix*vec4(grow(q),1.);}`,
  fragmentShader: `varying vec3 c;varying float back;uniform float bright,haze;void main(){vec3 k=c*c*bright;gl_FragColor=vec4(mix(k,vec3(.86,.78,.58),haze*back)+k*.12,1.);${END}}`,
});
const plateMaterial = (rise, map) => new THREE.ShaderMaterial({
  uniforms: { map: { value: map }, rise }, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2,
  vertexShader: `${GROW}attribute vec3 tint;varying vec3 c;varying vec2 u;void main(){c=tint;u=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(grow(position),1.);}`,
  fragmentShader: `varying vec3 c;varying vec2 u;uniform sampler2D map;void main(){vec4 t=texture2D(map,u);gl_FragColor=vec4(t.rgb*c,t.a);${END}}`,
});

export const pause = () => new Promise(r => setTimeout(r));              // lets the phone answer a finger between two pieces of work
const ready = new Map();                                              // each file is fetched and opened once
const load = name => { if (!ready.has(name)) { const p = open(name); ready.set(name, p); p.catch(() => ready.delete(name)); } return ready.get(name); };
async function open(name) {
  const file = await fetch(`${import.meta.env?.BASE_URL ?? '/'}world/${name}.place`);
  if (!file.ok) throw new Error(`${name}: ${file.status}`);
  const data = await new Response(file.body.pipeThrough(new DecompressionStream('gzip'))).arrayBuffer();
  const long = new DataView(data).getUint32(0, true), head = JSON.parse(new TextDecoder().decode(new Uint8Array(data, 4, long)));
  let at = 4 + long + (4 - long % 4) % 4; const take = n => new Uint8Array(data, (at += n) - n, n);
  const { verts, index, min, scale, ground: G } = head;
  const P = unpack(take(verts * 12), verts * 3, 4, 3, Uint16Array); await pause(); const I = unpack(take(index * 4), index, 4, 1, verts > 65535 ? Uint32Array : Uint16Array);
  await pause(); const C = unpack(take(verts * 3), verts * 3, 1, 3, Uint8Array); await pause(); const S = unpack(take(G.w * G.h * 4), G.w * G.h * 4, 1, 4, Uint8Array);
  const things = new THREE.BufferGeometry();
  things.setAttribute('position', new THREE.BufferAttribute(P, 3, true)); things.setAttribute('tint', new THREE.BufferAttribute(C, 3, true)); things.setIndex(new THREE.BufferAttribute(I, 1));
  things.boundingSphere = new THREE.Sphere(new THREE.Vector3(0.5, 0.5, 0.5), 0.9);
  const shade = new THREE.DataTexture(S, G.w, G.h); shade.minFilter = shade.magFilter = THREE.LinearFilter; shade.needsUpdate = true;
  const patch = new THREE.PlaneGeometry(1, 1, 24, 48), v = patch.attributes.position, n = patch.attributes.normal, uv = patch.attributes.uv;
  for (let i = 0; i < v.count; i++) {
    const a = (uv.getX(i) - 0.5) * STEP, t = G.from + (G.to - G.from) * uv.getY(i), q = [Math.sin(a) * Math.cos(t), Math.cos(a) * Math.cos(t), Math.sin(t)];
    n.setXYZ(i, ...q); v.setXYZ(i, ...q.map(x => x * RADIUS));
  }
  patch.computeBoundingSphere();
  let signs = null; const { image, pos, uv: at2, tint, index: order } = head.plates;
  if (image) {
    const map = await new THREE.TextureLoader().loadAsync(image); map.colorSpace = THREE.SRGBColorSpace; map.anisotropy = 4;
    signs = { map, shape: new THREE.BufferGeometry() }; for (const [k, a, n] of [['position', pos, 3], ['uv', at2, 2], ['tint', tint, 3]]) signs.shape.setAttribute(k, new THREE.Float32BufferAttribute(a, n)); signs.shape.setIndex(order);
  }
  return { things, min, scale, patch, shade, signs };
}
/** A finished place as a group; turn it to where it belongs on the planet. `rise` (0 to 1) is how far it has grown. */
export async function loadPlace(name) {
  const { things, min, scale, patch, shade, signs } = await load(name), g = new THREE.Group(), rise = g.rise = { value: 0 };
  g.add(new THREE.Mesh(things, thingMaterial(rise, min, scale)), new THREE.Mesh(patch, groundMaterial('#7db560', shade, false, rise)));
  if (signs) { const m = new THREE.Mesh(signs.shape, plateMaterial(rise, signs.map)); m.renderOrder = 1; g.add(m); }
  for (const m of g.children) m.frustumCulled = false;                // world.js hides places that are far away
  return g;
}

/* ---------- sky ---------- */
export function createSky() {
  const u = { high: { value: new THREE.Color('#86bfd6') }, low: { value: new THREE.Color('#ffe9c8') } };
  const o = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.ShaderMaterial({
    depthWrite: false, depthTest: false, uniforms: u,
    vertexShader: 'varying vec2 u;void main(){u=uv;gl_Position=vec4(position.xy,1.,1.);}',
    fragmentShader: `varying vec2 u;uniform vec3 high,low;void main(){vec2 d=(u-vec2(.2,.75))*vec2(.8,1.);gl_FragColor=vec4(mix(low,high,smoothstep(.35,1.,u.y))+vec3(1.,.75,.4)*.28*exp(-6.*dot(d,d)),1.);${END}}`,
  }));
  o.frustumCulled = false; o.renderOrder = -10; o.high = u.high.value; o.low = u.low.value;
  return o;
}
/** Things far out of focus: small soft pictures. [x, y, z, width] */
export async function softPictures() {
  const get = n => new THREE.TextureLoader().loadAsync(`${import.meta.env?.BASE_URL ?? '/'}world/${n}.webp`), [cloud, leaves] = await Promise.all([get('cloud'), get('leaves')]), g = new THREE.Group();
  const put = (map, list, front) => { map.colorSpace = THREE.SRGBColorSpace; for (const [x, y, z, w] of list) { const s = new THREE.Sprite(new THREE.SpriteMaterial({ map, transparent: true, depthWrite: false, depthTest: !front, toneMapped: false })); s.position.set(x, y, z); s.scale.set(w, w * map.image.height / map.image.width, 1); s.renderOrder = front ? 10 : -5; g.add(s); } };
  put(cloud, [[-15, 7, -48, 13], [13, 12, -55, 16], [-9, 20, -60, 11], [20, 2, -45, 12], [-27, 14, -60, 16], [31, 16, -60, 15]]);
  put(leaves, [[-5.6, 3.2, 15, 5.4], [8.6, 2.4, 15, 6]], true);
  return g;
}
