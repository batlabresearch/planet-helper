// The planet lab: a planet picture for ice, water or steam, and the air around it.
import { THREE } from './world.js';

const LOOK = { dry: ['#8a6a4c', '#a88460', '#6f5239'], ice: ['#cfeaf6', '#ffffff', '#a9d6ea'], water: ['#1f6fc4', '#4aa35a', '#c8a76a'], steam: ['#9a5b32', '#c27a45', '#6d3d22'] };
const seed = Math.random() * 1000;
/** Smooth random hills that fit together at the left and right edge of the picture. */
function hill(u, v) {
  const a = u * 6.2832, x = Math.cos(a) * Math.sin(v * 3.1416), y = Math.cos(v * 3.1416), z = Math.sin(a) * Math.sin(v * 3.1416); let s = 0, k = 1.7, w = 1;
  for (let i = 0; i < 5; i++) { const q = seed + i * 7.3; s += w * Math.sin(x * k + q) * Math.sin(y * k * 1.13 + q * 1.7) + w * .8 * Math.sin(z * k * 1.07 + q * 2.3) * Math.cos(x * k * .9 - q); k *= 1.95; w *= .58; } return s;
}
const mix = (a, b, k) => a.map((n, i) => n + (b[i] - n) * k), rgb = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16)), step = (a, b, x) => { const t = Math.max(0, Math.min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
export function land(w, h, kind) {
  const c = document.createElement('canvas'), sw = 256, sh = 128; c.width = sw; c.height = sh; const x = c.getContext('2d'), im = x.createImageData(sw, sh), [A, B, C] = LOOK[kind].map(rgb);
  for (let j = 0; j < sh; j++) for (let i = 0; i < sw; i++) {
    const u = i / sw, v = (j + .5) / sh, e = hill(u, v); let q = mix(A, B, step(.05, .18, e)); q = mix(q, C, step(.55, 1, e) * .8);
    if (kind === 'water') { q = mix(q, [250, 252, 255], step(.86, .97, Math.abs(v - .5) * 2)); q = mix(q, [255, 255, 255], .75 * step(.5, .85, hill(u + .31, v * .97 + .02) * .8 + .12 * Math.sin(v * 21))); }
    if (kind === 'ice') q = mix(q, [120, 180, 214], .8 * step(.045, .0, Math.abs(hill(u + .13, v) % .5 - .1)));
    if (kind === 'steam') q = mix(q, [246, 240, 232], .8 * step(.1, .7, hill(u + .6, v * .9 + .05) + .35 * Math.sin(v * 26 + e * 2)));
    const n = (j * sw + i) * 4; im.data[n] = q[0]; im.data[n + 1] = q[1]; im.data[n + 2] = q[2]; im.data[n + 3] = 255;
  }
  x.putImageData(im, 0, 0); const o = document.createElement('canvas'); o.width = w; o.height = h; const y = o.getContext('2d'); y.imageSmoothingQuality = 'high'; y.drawImage(c, 0, 0, w, h); return o;
}
/** Air as a soft blue shell. set(0) a little, set(1) like at home, set(2) thick. */
export function halo(r) {
  const g = new THREE.Group(), s = [1.05, 1.11, 1.18, 1.26].map(k => { const m = new THREE.Mesh(new THREE.SphereGeometry(r * k, 48, 30), new THREE.MeshBasicMaterial({ color: 0x9fd8ff, transparent: true, opacity: .1, depthWrite: false })); g.add(m); return m; });
  g.userData.set = n => { s.forEach((m, i) => { m.visible = i <= [0, 1, 3][n]; m.material.opacity = [.08, .1, .15][n]; }); }; return g;
}
