// The renderer, scene, glass materials and camera.
import * as THREE from 'three';
import {OrbitControls} from 'three/addons/controls/OrbitControls.js';
import {RoomEnvironment} from 'three/addons/environments/RoomEnvironment.js';
import {S, shown} from './state.js';
import {figured} from '../body.js';
import {$, mode} from './util.js';

export const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
export const canvas = $('#gl');
export function loadFailed(message) { const el = $('#loading'); el.hidden = false; el.textContent = message; }
export let renderer;
try {
  renderer = new THREE.WebGLRenderer({canvas, antialias: true, alpha: true, powerPreference: 'high-performance'});
} catch (e) {
  loadFailed('Este navegador no puede mostrar el cuerpo en 3D porque WebGL está desactivado o no está disponible.');
  throw e;
}
export const sharpRatio = () => Math.min(devicePixelRatio, 2);
renderer.setPixelRatio(sharpRatio());
renderer.toneMapping = THREE.NeutralToneMapping;
renderer.toneMappingExposure = 1.0;
export const scene = new THREE.Scene();
export function lightTheRoom() {
  const pmrem = new THREE.PMREMGenerator(renderer);
  scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
  pmrem.dispose();
}
scene.environmentIntensity = 0.75;
const key = new THREE.DirectionalLight(0xffffff, 1.5); scene.add(key);
const rim = new THREE.DirectionalLight(0xffffff, 0.6); scene.add(rim);
export const camera = new THREE.PerspectiveCamera(24, 1, 0.01, 30);
export const controls = new OrbitControls(camera, canvas);
controls.enableDamping = true; controls.dampingFactor = 0.09; controls.rotateSpeed = 0.7;
controls.minDistance = 0.18; controls.maxDistance = 9; controls.zoomSpeed = 0.9; controls.panSpeed = 0.85;
controls.minPolarAngle = 0.15; controls.maxPolarAngle = Math.PI - 0.15;

// The lamps and the room's light turn with the camera, so the back is as well lit as the front.
const KEY = new THREE.Vector3(-1.2, 2.4, 2.2), RIM = new THREE.Vector3(1.5, 1, -2), up = new THREE.Vector3(0, 1, 0);
export function aimLights() {
  const x = camera.position.x - controls.target.x, z = camera.position.z - controls.target.z, turn = Math.atan2(x, z);
  key.position.copy(KEY).applyAxisAngle(up, turn);
  rim.position.copy(RIM).applyAxisAngle(up, turn);
  scene.environmentRotation.set(0, turn, 0);
}

// Contact shadow under the feet.
const shadowTex = (() => { const c = document.createElement('canvas'); c.width = c.height = 128; const g = c.getContext('2d');
  const r = g.createRadialGradient(64, 64, 0, 64, 64, 64); r.addColorStop(0, 'rgba(0,0,0,.28)'); r.addColorStop(1, 'rgba(0,0,0,0)');
  g.fillStyle = r; g.fillRect(0, 0, 128, 128); return new THREE.CanvasTexture(c); })();
const ground = new THREE.Mesh(new THREE.PlaneGeometry(0.9, 0.5), new THREE.MeshBasicMaterial({map: shadowTex, transparent: true, depthWrite: false}));
ground.rotation.x = -Math.PI / 2; ground.position.y = 0.001; scene.add(ground);

// Glass: what everything that is not the subject becomes.
const glassVS = `${figured.glsl}varying vec3 vN; varying vec3 vV; varying vec3 vW;
void main(){ vec4 w = modelMatrix*vec4(figurePosition(position),1.); vW = w.xyz; vec4 mv = viewMatrix*w; vN = normalMatrix*figureNormal(position, normal); vV = normalize(-mv.xyz); gl_Position = projectionMatrix*mv; }`;
const glassFS = `uniform vec3 color; uniform float opacity; uniform float strength; uniform float power; uniform vec3 maskC; uniform vec3 maskR;
varying vec3 vN; varying vec3 vV; varying vec3 vW;
void main(){ float l = dot(vN, vN);  // a degenerate vertex has no normal; normalizing it would give NaN, which draws as a black fleck
  float f = l > 1e-10 ? 1. - abs(dot(vN / sqrt(l), normalize(vV))) : 0.; f = pow(clamp(f, 0., 1.), power);
  float m = 1.; if (maskR.x > 0.) { vec3 d = (vW - maskC) / maskR; m = smoothstep(.75, 1.15, length(d)); }
  gl_FragColor = vec4(color, opacity * strength * (.12 + .88 * f) * m); }`;
function glass(opacity, power) {
  return new THREE.ShaderMaterial({vertexShader: glassVS, fragmentShader: glassFS, transparent: true, depthWrite: false,
    uniforms: {...figured.uniforms, color: {value: new THREE.Color()}, opacity: {value: opacity}, strength: {value: 1}, power: {value: power}, maskC: {value: new THREE.Vector3()}, maskR: {value: new THREE.Vector3()}}});
}
export const ghostMat = glass(0.16, 2.6);
// How much of each layer stays as context while something else is the subject.
const ghosts = {};
export function ghostFor(sys, selSys) {
  let op = sys === 'skeletal' ? 0.16 : sys === 'muscular' ? (selSys === 'muscular' ? 0.07 : 0) : 0.11;
  if (!op) return null;
  if (!ghosts[op]) { ghosts[op] = glass(op, 2.4); ghosts[op].uniforms.color = ghostMat.uniforms.color; ghosts[op].uniforms.strength = ghostMat.uniforms.strength; }
  return ghosts[op];
}
export const skinMat = glass(0.42, 3.2);
skinMat.userData.order = 10;  // over every other glass
skinMat.side = THREE.FrontSide;

// What changed since the last frame was drawn.
export const view = {dirty: true, anim: null, refit: true, fitDir: null, moving: false};  // refit: still the untouched whole-body view, seen from fitDir
export const redraw = () => { view.dirty = true; };
export let insets = {l: 0, r: 0, b: 0, t: 0};

export function measureInsets() {
  const m = mode();
  if (m === 'phone') {
    const card = $('#card'), rail = $('#rail');
    const sheet = !card.hidden ? card.offsetHeight : rail.offsetHeight;
    insets = {l: 0, r: 0, b: sheet, t: 56};
  } else if (m === 'mid') insets = {l: 340, r: 0, b: 64, t: 0};
  else insets = {l: 316, r: $('#card').hidden ? 0 : 412, b: 64, t: 0};
}
let lastMode = mode();
export function resize() {
  const w = innerWidth, h = innerHeight;
  if (mode() !== lastMode) { lastMode = mode(); $('#rail').hidden = !!S.sel && mode() !== 'wide'; }
  if (!view.moving) renderer.setPixelRatio(sharpRatio());
  renderer.setSize(w, h, false); camera.aspect = w / h; measureInsets(); setOffset(); view.dirty = true;
  showShift();
}
export const showShift = () => document.documentElement.style.setProperty('--shift', `${(insets.l - insets.r) / 2}px`);
export function setOffset() {
  const w = innerWidth, h = innerHeight;
  const ox = -(insets.l - insets.r) / 2, oy = (insets.b - insets.t) / 2;
  camera.setViewOffset(w, h, ox, oy, w, h);
  camera.updateProjectionMatrix();
}
// Changing figure grows one into the other.
export function morphTo(to) {
  const from = figured.uniforms.morph.value, start = performance.now(), dur = reduced ? 0 : 700;
  view.morph = (now) => {
    const k = dur ? Math.min(1, (now - start) / dur) : 1;
    figured.uniforms.morph.value = from + (to - from) * k * k * (3 - 2 * k);
    if (k >= 1) view.morph = null;
    redraw();
  };
}
export const DIRS = {front: new THREE.Vector3(0, 0.08, 1), side: new THREE.Vector3(1, 0.08, 0), back: new THREE.Vector3(0, 0.08, -1)};
export function frameBox(box, dir, ms = 900, pad = 1.9) {
  const c = box.getCenter(new THREE.Vector3()), s = box.getSize(new THREE.Vector3());
  const availH = (innerHeight - insets.b - insets.t) / innerHeight, availW = (innerWidth - insets.l - insets.r) / innerWidth;
  const vf = THREE.MathUtils.degToRad(camera.fov) / 2;
  const hf = Math.atan(Math.tan(vf) * camera.aspect);
  const rH = Math.max(s.y, 0.04) / 2, rW = Math.max(s.x, s.z, 0.04) / 2;
  const dist = Math.max(rH / Math.tan(vf) / availH, rW / Math.tan(hf) / availW) * pad + Math.max(s.z, s.x) / 2;
  const d = (dir ? dir.clone() : camera.position.clone().sub(controls.target)).normalize();
  tween(c, c.clone().addScaledVector(d, Math.min(Math.max(dist, 0.3), 8)), ms);
}
export function tween(t1, p1, ms) {
  const t0 = controls.target.clone(), p0 = camera.position.clone(), st = performance.now();
  const dur = reduced ? 0 : ms;
  view.anim = (now) => {
    let k = dur ? Math.min(1, (now - st) / dur) : 1; k = k < .5 ? 4 * k * k * k : 1 - (-2 * k + 2) ** 3 / 2;
    controls.target.lerpVectors(t0, t1, k); camera.position.lerpVectors(p0, p1, k);
    if (k >= 1) view.anim = null; view.dirty = true;
  };
}
// Fly in from the side with least in the way: the kidneys from the back, the outer arm from the side.
export function bestDir(ids) {
  const b = boxOf(ids), c = b.getCenter(new THREE.Vector3()), area = (a) => Math.max(1e-4, a);
  const selSys = S.byId.get([...ids][0])?.sys;
  const cands = [['front', DIRS.front, 2], ['back', DIRS.back, 2]];
  if (Math.abs(c.x) > 0.13) cands.push(['out', new THREE.Vector3(Math.sign(c.x), 0.08, 0), 0]);
  let best = null;
  for (const [name, d, ax] of cands) {
    const sgn = name === 'out' ? Math.sign(c.x) : name === 'back' ? -1 : 1, u = ax === 2 ? [0, 1] : [1, 2];
    const selA = area((b.max.getComponent(u[0]) - b.min.getComponent(u[0])) * (b.max.getComponent(u[1]) - b.min.getComponent(u[1])));
    let cost = 0;
    for (const q of S.parts) {
      if (!q.mesh || q.sys === 'skin' || ids.has(q.id) || !shown(q) || !ghostFor(q.sys, selSys)) continue;
      if ((q.centroid[ax] - c.getComponent(ax)) * sgn <= 0.005) continue;
      const ov = u.map((k) => Math.max(0, Math.min(q.max[k], b.max.getComponent(k)) - Math.max(q.min[k], b.min.getComponent(k))));
      // Thin things (vessels, nerves) barely hide anything, however big their bounding box.
      const thin = Math.min(1, Math.min(q.max[0] - q.min[0], q.max[1] - q.min[1], q.max[2] - q.min[2]) / 0.03);
      cost += Math.min(1, (ov[0] * ov[1]) / selA) * (q.kind ? 0.25 * thin : 1);
    }
    if (name !== 'front') cost = cost * 1.5 + 1;   // only leave the front for a clear gain
    if (!best || cost < best[0]) best = [cost, d];
  }
  return best[1];
}
export function boxOf(ids) {
  const b = new THREE.Box3();
  for (const id of ids) { const p = S.byId.get(id); if (p) b.union(new THREE.Box3(new THREE.Vector3(...p.min), new THREE.Vector3(...p.max))); }
  return b;
}
export function fitAll(animate = true, dir) {
  const b = new THREE.Box3(new THREE.Vector3(-0.42, 0, -0.15), new THREE.Vector3(0.42, S.H, 0.15));
  measureInsets(); setOffset(); view.refit = true; if (dir) view.fitDir = dir;
  if (!animate) { const c = b.getCenter(new THREE.Vector3()); controls.target.copy(c); camera.position.copy(c).add(new THREE.Vector3(0, 0.08, 1)); }
  frameBox(b, dir || (animate ? null : view.fitDir || DIRS.front), animate ? 900 : 0, 1.1);
  if (!animate) view.anim(performance.now() + 1);
}
export function zoomBy(factor) {
  const offset = camera.position.clone().sub(controls.target);
  if (offset.lengthSq() === 0) return;
  view.refit = false; view.fitDir = null;
  const next = THREE.MathUtils.clamp(offset.length() * factor, controls.minDistance, controls.maxDistance);
  offset.setLength(next);
  tween(controls.target.clone(), controls.target.clone().add(offset), 200);
}
export function orbitBy(dAzimuth, dPolar) {
  const offset = camera.position.clone().sub(controls.target);
  if (offset.lengthSq() === 0) return;
  view.refit = false; view.fitDir = null;
  const sph = new THREE.Spherical().setFromVector3(offset);
  sph.theta += dAzimuth;
  sph.phi = THREE.MathUtils.clamp(sph.phi + dPolar, controls.minPolarAngle, controls.maxPolarAngle);
  offset.setFromSpherical(sph);
  tween(controls.target.clone(), controls.target.clone().add(offset), 180);
}
export function panBy(dx, dy) {
  const dist = camera.position.distanceTo(controls.target);
  if (dist === 0) return;
  view.refit = false; view.fitDir = null;
  camera.updateMatrix();
  const step = dist * 0.12;
  const right = new THREE.Vector3().setFromMatrixColumn(camera.matrix, 0);
  const camUp = new THREE.Vector3().setFromMatrixColumn(camera.matrix, 1);
  const delta = right.multiplyScalar(dx * step).addScaledVector(camUp, dy * step);
  tween(controls.target.clone().add(delta), camera.position.clone().add(delta), 180);
}
