// Home: the whole solar system. Drag to turn, pinch to zoom, tap a planet to visit it.
import { THREE, define, camera, fit, tween, wait, ease, el, toScreen, W, H, burst } from './world.js';
import { makePlanet, ownMap, PIC } from './models.js';
import { say, hush } from './voice.js';
import { sfx } from './sfx.js';
import { S, day, me } from './store.js';
import { PLANETS, BY, shuffle } from './data.js';
import { TALK } from './stages.js';
import { icon } from './icons.js';
import { guide, mid } from './guide.js';
const taught = new Set();         // who has heard the explanation since the app was opened

define('home', ({ quiet = false, show = null, demo = false }, { root, finish }) => {
  const lamp = new THREE.PointLight(0xfff0d8, 3, 0, 0); root.add(lamp, new THREE.HemisphereLight(0xe6f0ff, 0x8f9db0, 1.5));
  const sun = makePlanet('sun', 3.6); root.add(sun); const all = [sun];
  const path = (r, o) => { const n = 160, a = []; for (let i = 0; i < n; i++) a.push(Math.cos(i / n * 6.2832) * r, 0, Math.sin(i / n * 6.2832) * r); const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(a, 3)); root.add(new THREE.LineLoop(g, new THREE.LineBasicMaterial({ color: 0xfff1d6, transparent: true, opacity: o }))); };
  PLANETS.forEach((d, i) => { const p = makePlanet(d.id, d.r, { moon: true }); Object.assign(p.userData, { orbit: d.orbit, a: i * 2.4 + .6, speed: d.speed }); path(d.orbit, .2); root.add(p); all.push(p); });
  // Planets made with a long or short year circle far from the Sun or close to it; then all of them share three paths.
  const paths = S.mine.some(m => m.year != null), ring = m => m.year === 1 ? 0 : m.year === 0 ? 2 : 1;
  S.mine.forEach((m, i) => { const p = makePlanet(m.id, 1.25 * [.75, 1, 1.25][m.size ?? 1], { own: { map: ownMap(m), ring: m.ring || null, moons: m.moons } }), k = i / 4 | 0; Object.assign(p.userData, { mine: true, orbit: 37 + k * 4, a: (i % 4) * 1.57 + k * .8 + .4, speed: .2 - k * .03 }); if (i % 4 === 0 && !paths) path(37 + k * 4, .1);
    if (paths) Object.assign(p.userData, { orbit: 36.5 + ring(m) * 3.6, a: i * 2.4 + .4, speed: [.36, .2, .1][ring(m)] }); if (m.day != null) p.userData.spin = [.05, 1.1][m.day]; if (m.lean != null) p.userData.tilt.rotation.z = -[0, .41, 1.45][m.lean];
    root.add(p); all.push(p); });
  if (paths) new Set(S.mine.map(ring)).forEach(k => path(36.5 + k * 3.6, .1));
  const far = paths ? 36 + Math.max(...S.mine.map(ring)) * 3.4 : S.mine.length ? 36 + Math.ceil(S.mine.length / 4) * 3 : 34;

  let az = .5, elv = W > H ? .62 : 1.05, zoom = 1, vaz = 0, clock = 0, run = 1, foc = null, f = 0, fact = 0, facts = [];
  const A = new THREE.Vector3(), B = new THREE.Vector3(), LA = new THREE.Vector3(), LB = new THREE.Vector3(), side = new THREE.Vector3(), up = new THREE.Vector3(0, 1, 0);
  const place = () => { for (const p of all) { const u = p.userData; if (u.orbit) { const a = u.a - clock * u.speed * .108; p.position.set(Math.cos(a) * u.orbit, 0, Math.sin(a) * u.orbit); } } };
  function cam() {
    const d = fit(far * 2.12, far * 2 * Math.sin(elv) + 9) * zoom; A.set(Math.sin(az) * Math.cos(elv), Math.sin(elv), Math.cos(az) * Math.cos(elv)).multiplyScalar(d); LA.set(0, demo ? 0 : -far * .07, 0);
    if (foc) {
      const r = foc.userData.r, s = foc.userData.id === 'saturn' ? 5 : foc.userData.ring ? 4.5 : 4; LB.copy(foc.position);
      if (foc === sun) side.copy(A).setY(0).normalize(); else side.copy(foc.position).negate().normalize().applyAxisAngle(up, .85);
      B.copy(side).multiplyScalar(fit(r * s, r * s)).add(LB); B.y += r * 1.1; LB.y -= r * .12;
    }
    camera.position.lerpVectors(A, B, foc ? f : 0); camera.lookAt(LA.lerp(LB, foc ? f : 0));
  }
  const dock = demo ? null : el(`<nav class="dock">${[['launch', 'rocket0', 'Launch'], ['bath', 'sponge', 'Planet bath'], ['post', 'mail', 'Planet mail'], ['workshop', 'paint', 'Make a planet'], ['station', 'station', 'Space station'], ['album', 'cards', 'Planet cards'], ['bedtime', 'moon', 'Good night']].map(([k, i, t]) => `<button data-k="${k}" aria-label="${t}">${PIC[i] ? `<img src="${PIC['rocket' + S.rocket]}" alt="">` : icon(i)}</button>`).join('')}</nav>`);
  if (dock) dock.onclick = e => { const b = e.target.closest('button'); if (b) { sfx.tap(); finish({ open: b.dataset.k }); } };
  const d = day(); let call = null;
  if (!demo && d.step < 4) { call = el(`<button class="call" aria-label="${BY[d.planet].en} is calling"><img src="${PIC[d.planet]}" alt=""><i>${icon('play')}</i></button>`, () => finish({ open: 'daily' })); }
  const back = el(`<button class="round back" hidden aria-label="Back">${icon('back')}</button>`, leave);

  async function focus(p) {
    if (foc) return; foc = p; fact = 0; facts = [...BY[p.userData.id]?.facts ?? []]; for (let n = 2; n <= S.stage.talk; n++) facts.unshift(...shuffle(TALK[n][p.userData.id] ?? []));      // the newest things first, then the easier ones
    run = 0; vaz = 0; dock?.classList.add('off'); call?.classList.add('off'); back.hidden = false; p.userData.setFace(true); p.userData.face.userData.s.talk = true;
    sfx.whoosh(); tween(1300, k => { f = k; }); p.userData.mine ? say('You made this planet! I love it!') : (await say(`{${p.userData.id}}!`)) && foc === p && tell();
  }
  function tell() { if (!foc) return; if (foc.userData.mine) return say('Hello! I am your planet!'); say(facts[fact++ % facts.length]); }
  function leave() { const p = foc; hush(); back.hidden = true; dock?.classList.remove('off'); call?.classList.remove('off'); tween(1000, k => { f = 1 - k; }).then(() => { p.userData.setFace(false); foc = null; run = 1; }); }

  place(); cam();
  if (show === 'mine' && S.mine.length) { const p = all.at(-1); wait(500).then(() => foc || (focus(p), burst())); }
  else if (!demo && !taught.has(me?.k)) {
    taught.add(me?.k); wait(500).then(() => { if (!foc) guide([{ say: 'Welcome to space!' }, { say: 'Drag your finger to turn the sky.', how: 'drag', at: () => [{ x: W * .35, y: H * .6 }, { x: W * .65, y: H * .6 }] }, { say: 'Tap a planet to say hello.', at: () => [all[6], all[5]].map(p => toScreen(p)) },
      ...(call ? [{ say: `Ring, ring! It is {${d.planet}}!` }, { say: 'Tap the big round button to help!', at: () => [mid(call)] }] : [{ say: 'Tap a picture to play a game!', at: () => [...dock.children].slice(0, 4).map(mid) }])]); });
  }
  else if (call && !quiet) { sfx.ring(); wait(700).then(() => { if (!foc) { sfx.ring(); say(`Ring, ring! It is {${d.planet}}! Tap the big round button to help!`); } }); }

  let ringT = 0;
  return {
    move(x, y, dx, dy) { if (foc) { foc.userData.ball.rotation.y += dx * .009; return; } vaz = -dx * .0045; az += vaz; elv = Math.max(.16, Math.min(1.45, elv + dy * .0035)); },
    pinch(k) { if (!foc) zoom = Math.max(.3, Math.min(1.25, zoom * k)); },
    tap(x, y) {
      if (demo) return; if (foc) { if (f > .95) { sfx.boing(); const p = foc; tween(420, k => p.scale.setScalar(1 + .09 * k), ease.hop); tell(); } return; }
      let best = null, bd = 58; for (const p of all) { const s = toScreen(p), e = p.userData.r * H / (2 * Math.tan(camera.fov * Math.PI / 360) * camera.position.distanceTo(p.position)), q = Math.hypot(s.x - x, s.y - y) - e; if (q < bd) { bd = q; best = p; } } if (best) focus(best);
    },
    update(dt, t) { clock += dt * run; if (!foc) { vaz *= .93; az += vaz * .6 + (demo ? dt * .05 : 0); } place(); cam(); all.forEach(p => p.userData.tick(dt, t)); if (call && !foc && (ringT += dt) > 14) { ringT = 0; sfx.ring(); } },
  };
});
