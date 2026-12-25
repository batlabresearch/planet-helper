// The one 3D canvas, its loop, simple animation, and touch input for the current scene.
import * as THREE from './vendor/three.js';
import { sfx, stopAll } from './sfx.js';
import { hush } from './voice.js';
import { loadStars, makeSpace } from './space.js';

const cv = document.getElementById('gl');
export const layer = document.getElementById('layer');
const veil = document.getElementById('veil');
export const renderer = new THREE.WebGLRenderer({ canvas: cv, antialias: true, powerPreference: 'high-performance' });
renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
export const scene = new THREE.Scene(); scene.background = new THREE.Color(0x0a2230);
export const camera = new THREE.PerspectiveCamera(40, 1, .1, 600);
export const T = {};                                   // textures by name

export async function loadTextures(onStep) {
  const names = ['sun', 'mercury', 'venus', 'earth', 'clouds', 'moon', 'mars', 'jupiter', 'saturn', 'uranus', 'neptune', 'sky', 'ring', 'space'];
  const L = new THREE.TextureLoader(); let n = 0;
  const more = loadStars().then(s => { stars = s; });
  await Promise.all(names.map(k => new Promise(r => {
    const ok = t => { if (t) { t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; T[k] = t; } onStep(++n / names.length); r(); };
    L.load(`tex/${k}.${k === 'ring' ? 'png' : 'jpg'}`, ok, undefined, () => ok(null));
  })));
  await more;
}

/* ---------- sky ---------- */
const sky = new THREE.Group(); scene.add(sky); let space = null, stars = null;      // sky: a calm one for the games; space: the real one for the home screen
export function buildSky() {
  if (T.space && stars) scene.add(space = makeSpace(T.space, stars));
  const dome = new THREE.Mesh(new THREE.SphereGeometry(400, 32, 20), new THREE.MeshBasicMaterial({ map: T.sky, side: THREE.BackSide, color: 0xbfe0f2, depthWrite: false, transparent: true, blending: THREE.AdditiveBlending }));
  dome.rotation.set(.9, 0, .5); sky.add(dome);
  for (const [n, size, o] of [[500, 1.6, .7], [90, 3.4, .95]]) {
    const p = []; for (let i = 0; i < n; i++) { const v = new THREE.Vector3().randomDirection().multiplyScalar(300); p.push(v.x, v.y, v.z); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3));
    sky.add(new THREE.Points(g, new THREE.PointsMaterial({ map: dot(), color: 0xfff3da, size: size * 2, transparent: true, opacity: o, depthWrite: false, blending: THREE.AdditiveBlending })));
  }
}
let dotT;
export function dot() { // soft round light
  if (dotT) return dotT;
  const c = document.createElement('canvas'); c.width = c.height = 128; const x = c.getContext('2d'), g = x.createRadialGradient(64, 64, 0, 64, 64, 64);
  g.addColorStop(0, '#fff'); g.addColorStop(.25, 'rgba(255,255,255,.55)'); g.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = g; x.fillRect(0, 0, 128, 128);
  return dotT = new THREE.CanvasTexture(c);
}

/* ---------- animation ---------- */
let tweens = [];
export const ease = { io: t => t < .5 ? 2 * t * t : 1 - (2 - 2 * t) ** 2 / 2, out: t => 1 - (1 - t) ** 3, back: t => 1 + 2.7 * (t - 1) ** 3 + 1.7 * (t - 1) ** 2, line: t => t, hop: t => Math.sin(t * Math.PI) };
/** tween(ms, k => ...) belongs to the scene: when the scene closes it stops and never resolves. */
export const tween = (ms, fn, e = ease.io) => new Promise(res => tweens.push({ t: 0, ms, fn, e, res }));
export const wait = ms => tween(ms, () => { });

/* ---------- scenes ---------- */
const makers = {}; export const define = (name, fn) => { makers[name] = fn; };
let cur = null, nav = 0; export let where = '';
export const flag = { guide: false };        // true while a game is being explained
/** Opens a scene. Resolves when the scene calls finish(result); never resolves if the child leaves early. */
export function go(name, params = {}) {
  const my = ++nav; hush(); stopAll(); veil.classList.add('on');
  return new Promise(res => setTimeout(() => {
    if (my !== nav) return;
    close(); where = name; document.body.dataset.scene = name;
    const root = new THREE.Group(); scene.add(root);
    camera.up.set(0, 1, 0); camera.clearViewOffset(); sky.rotation.set(0, 0, 0);
    const real = !!space && name === 'home'; if (space) space.visible = real; sky.visible = !real; scene.background.set(real ? 0x000000 : 0x0a2230);
    cur = { root, ...makers[name](params, { root, finish: r => { if (my === nav) res(r); } }) };
    resize(); veil.classList.remove('on');
  }, 260));
}
function close() {
  hush(); flag.guide = false;              // also silences anything said while the screen was fading
  if (!cur) return; cur.dispose?.(); tweens = []; layer.replaceChildren(); scene.remove(cur.root);
  free(cur.root); cur = null;
}
/** Takes a model out of the scene and gives its memory back. Shared pictures stay. */
export function free(o) {
  o.removeFromParent(); const shared = new Set(Object.values(T).concat(dotT));
  o.traverse(q => { q.geometry?.dispose(); for (const m of [].concat(q.material ?? [])) { if (m.map && !shared.has(m.map) && !m.map.userData.keep) m.map.dispose(); m.dispose(); } });
}

/* ---------- size ---------- */
export let W = 1, H = 1;
export function resize() {
  W = innerWidth; H = innerHeight; renderer.setSize(W, H, false); camera.aspect = W / H; camera.updateProjectionMatrix(); cur?.resize?.();
}
addEventListener('resize', resize);
/** Camera distance that shows a w × h area. */
export const fit = (w, h) => { const t = Math.tan(camera.fov * Math.PI / 360); return Math.max(h / 2 / t, w / 2 / (t * W / H)); };
const V = new THREE.Vector3();
export const toScreen = (o, dx = 0) => { V.copy(o.isVector3 ? o : o.getWorldPosition(V)); V.x += dx; V.project(camera); return { x: (V.x + 1) / 2 * W, y: (1 - V.y) / 2 * H, z: V.z }; };
/** How many pixels one unit covers at this point. */
export const pxPer = p => { const d = camera.position.distanceTo(p); return H / (2 * Math.tan(camera.fov * Math.PI / 360) * d); };
const ray = new THREE.Raycaster(), N = new THREE.Vector2();
export function cast(x, y, objs, deep = true) { N.set(x / W * 2 - 1, 1 - y / H * 2); ray.setFromCamera(N, camera); return ray.intersectObjects([].concat(objs), deep)[0]; }
export function onPlane(x, y, plane) { N.set(x / W * 2 - 1, 1 - y / H * 2); ray.setFromCamera(N, camera); return ray.ray.intersectPlane(plane, new THREE.Vector3()); }

/* ---------- touch ---------- */
const pts = new Map(); let gap = 0, travel = 0;
cv.addEventListener('pointerdown', e => {
  try { cv.setPointerCapture(e.pointerId); } catch { /* already lifted */ }
  pts.set(e.pointerId, { x: e.clientX, y: e.clientY }); if (pts.size === 1) travel = 0; gap = 0;
  if (pts.size === 1) cur?.down?.(e.clientX, e.clientY); else travel = 99;
});
cv.addEventListener('pointermove', e => {
  const p = pts.get(e.pointerId); if (!p) return;
  const dx = e.clientX - p.x, dy = e.clientY - p.y; p.x = e.clientX; p.y = e.clientY; travel += Math.hypot(dx, dy);
  if (pts.size === 1) cur?.move?.(p.x, p.y, dx, dy);
  else { const [a, b] = [...pts.values()], g = Math.hypot(a.x - b.x, a.y - b.y); if (gap) cur?.pinch?.(gap / g); gap = g; }
});
const lift = e => {
  if (!pts.delete(e.pointerId)) return; gap = 0;
  if (!pts.size) { cur?.up?.(e.clientX, e.clientY); if (e.type === 'pointerup' && travel < 22) cur?.tap?.(e.clientX, e.clientY); }
};
cv.addEventListener('pointerup', lift); cv.addEventListener('pointercancel', lift);
cv.addEventListener('wheel', e => cur?.pinch?.(e.deltaY > 0 ? 1.08 : .92), { passive: true });

/* ---------- loop ---------- */
let prev = 0, time = 0, slow = 0, seen = 0, sharp = renderer.getPixelRatio();
// If the tablet gets hot and slow, draw fewer pixels instead of stuttering.
function watch(ms) {
  if (ms > 200) return; seen++; if (ms > 26) slow++;
  if (seen < 90) return; if (slow > 55 && sharp > 1) { sharp = Math.max(1, sharp - .35); renderer.setPixelRatio(sharp); resize(); } seen = slow = 0;
}
renderer.setAnimationLoop(now => {
  watch(now - prev);
  const dt = Math.min(.05, (now - prev) / 1000 || 0); prev = now; time += dt;
  for (const w of [...tweens]) {
    w.t += dt * 1000; const k = Math.min(1, w.t / w.ms); w.fn(w.e(k));
    if (k >= 1) { tweens = tweens.filter(z => z !== w); w.res(); }
  }
  sky.position.copy(camera.position); sky.rotation.y += dt * .002;
  cur?.update?.(dt, time);
  renderer.render(scene, camera);
});

/* ---------- little stars that fly out ---------- */
export function burst(x = W / 2, y = H / 2, n = 18) {
  const col = ['#FFC62E', '#FF5B37', '#FFF1D6', '#5CC8B4'];
  for (let i = 0; i < n; i++) {
    const s = document.createElement('i'); s.className = 'bit'; s.style.cssText = `left:${x}px;top:${y}px;background:${col[i % 4]}`; document.body.append(s);
    const a = Math.random() * 6.28, d = 90 + Math.random() * 190;
    s.animate([{ transform: 'translate(-50%,-50%) scale(0)' }, { transform: `translate(${Math.cos(a) * d}px,${Math.sin(a) * d - 60}px) scale(1.2) rotate(200deg)`, offset: .5 }, { transform: `translate(${Math.cos(a) * d * 1.2}px,${Math.sin(a) * d + 120}px) scale(0) rotate(420deg)` }], { duration: 1100 + Math.random() * 500, easing: 'cubic-bezier(.2,.7,.4,1)' }).onfinish = () => s.remove();
  }
}
/** Makes an element in the scene's layer. */
export function el(html, on) {
  const t = document.createElement('template'); t.innerHTML = html.trim(); const n = t.content.firstElementChild;
  if (on) n.addEventListener('click', e => { sfx.tap(); on(e); });
  layer.append(n); return n;
}
export { THREE };
