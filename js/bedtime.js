// The end of every day looks the same: the planets fall asleep to a lullaby, and the light goes down.
import { THREE, define, camera, fit, tween, wait, ease, el, toScreen, W, H } from './world.js';
import { makePlanet } from './models.js';
import { say } from './voice.js';
import { sfx } from './sfx.js';
import { S, day } from './store.js';
import { PLANETS, OFFSCREEN } from './data.js';
import { icon } from './icons.js';
define('bedtime', ({ locked = false, again = false }, { root, finish }) => {
  const key = new THREE.DirectionalLight(0xe4ecff, 2.6); key.position.set(-5, 6, 6); const amb = new THREE.HemisphereLight(0xdbe6ff, 0x5a6580, 1); root.add(key, amb);
  const list = PLANETS.map(d => { const r = .45 + d.row * .42, p = makePlanet(d.id, r, { face: true }); p.userData.spin = 0; p.userData.nod = Math.random() * 6; root.add(p); return p; });
  const lay = () => { const wide = W > H, n = wide ? 4 : 2, gx = 3.05, gy = wide ? 2.75 : 2.5; list.forEach((p, i) => { const c = i % n, r = i / n | 0; p.userData.x = (c - (n - 1) / 2) * gx; p.userData.y = ((8 / n - 1) / 2 - r) * gy + (c % 2 ? -.18 : .12); }); camera.position.set(0, 0, fit(n * gx + .5, 8 / n * gy + (wide ? 2.2 : 3))); camera.lookAt(0, wide ? .1 : 0, 0); };
  lay(); let asleep = again; const dusk = el(`<div class="dusk${again ? ' soon' : ''}"></div>`);      // over everything: the whole screen gets dark slowly with the lullaby, never black
  const nap = () => { list.forEach((p, i) => wait(again ? 0 : i * 260).then(() => { p.userData.face.userData.s.sleep = true; })); tween(again ? 1 : 5000, k => { key.intensity = 2.6 - 1.4 * k; amb.intensity = 1 - .35 * k; }); asleep = true; dusk.offsetWidth; dusk.classList.add('on'); };
  if (!locked) el(`<button class="round wake" aria-label="Wake up">${icon('sun')}</button>`, () => finish('wake'));
  (async () => {
    if (again) { nap(); await say('Hush. The planets are sleeping. See you tomorrow!'); return; }
    await wait(600); await say(`The planets are sleepy now. Good night!`); nap(); await wait(2200); sfx.sleep(); await wait(23000);
    await say(`${OFFSCREEN[S.visits % OFFSCREEN.length]} See you tomorrow!`);
  })();
  return {
    resize: lay,
    tap(x, y) { const p = list.find(q => { const s = toScreen(q), e = toScreen(q, q.userData.r); return Math.hypot(s.x - x, s.y - y) < Math.abs(e.x - s.x) * 1.2; }); if (!p) return; sfx.soft(); const f = p.userData.face.userData.s, was = f.sleep; f.sleep = false; wait(900).then(() => { f.sleep = was || asleep; }); tween(700, k => p.scale.setScalar(1 + .07 * k), ease.hop); },
    update(dt, t) { list.forEach((p, i) => { const u = p.userData; p.position.set(u.x, u.y + Math.sin(t * .9 + u.nod) * .07, 0); p.rotation.z = asleep ? Math.sin(t * .6 + u.nod) * .05 : 0; u.tick(dt, t); if (asleep && Math.random() < dt * .16) { const s = toScreen(p), z = el(`<b class="zz" style="left:${s.x + 40}px;top:${s.y - 40}px">z</b>`); setTimeout(() => z.remove(), 3000); } }); },
  };
});
