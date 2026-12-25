// The child's space station: spend stars on toys, drag them around, tap them.
import { THREE, define, camera, fit, tween, ease, el, burst, cast, onPlane, toScreen, free, W, H } from './world.js';
import { makeToy, makeRocket, makePlanet, TOYS, ROCKETS, PIC, lights } from './models.js';
import { say } from './voice.js';
import { sfx } from './sfx.js';
import { S, save } from './store.js';
import { NUM, pick } from './data.js';
import { icon } from './icons.js';
import { guide, helpButton, mid } from './guide.js';
let taught = false;
const R = 4.1, FLOOR = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0), RC = 2;

define('station', (_, { root }) => {
  lights(root, { sun: 2.7, sky: 1.3 });
  const std = (c, o) => new THREE.MeshStandardMaterial({ color: c, roughness: .6, ...o }), add = (g, m, y = 0) => { const q = new THREE.Mesh(g, m); q.position.y = y; root.add(q); return q; };
  add(new THREE.CylinderGeometry(R + .55, R + .3, .34, 72), std(0xfff1d6), -.18); add(new THREE.CylinderGeometry(R + .3, 1.4, 1.5, 72), std(0x1f8a83), -1.08); add(new THREE.CylinderGeometry(1.4, .5, .9, 48), std(0xff5b37), -2.25);
  add(new THREE.CylinderGeometry(R + .1, R + .1, .04, 72), std(0x9ed3c6), .002); add(new THREE.CylinderGeometry(R * .55, R * .55, .05, 60), std(0xffe0a6), .004);
  for (let i = 0; i < 12; i++) { const a = i / 12 * 6.283, b = add(new THREE.SphereGeometry(.13, 16, 12), std(0xffc62e, { emissive: 0xffa41f, emissiveIntensity: .9 }), -.18); b.position.x = Math.cos(a) * (R + .52); b.position.z = Math.sin(a) * (R + .52); }
  const near = makePlanet('earth', 9); near.position.set(-15, -4, -26); root.add(near);
  const rk = makeRocket(S.rocket); rk.scale.setScalar(.95); rk.position.set(0, .2, -2.6); root.add(rk); let ship = rk;
  const toys = S.station.map(put); let az = 0, hold = null, off = new THREE.Vector3(), moved = 0;
  function put(o) { const g = makeToy(o.id); g.scale.setScalar(.95); g.position.set(o.x, 0, o.z); g.rotation.y = -Math.atan2(o.x, 6); g.userData.o = o; root.add(g); return g; }
  const cam = () => { const d = fit(R * 2.8, R * 2.3); camera.position.set(Math.sin(az) * d * .87, d * .5 + .5, Math.cos(az) * d * .87); camera.lookAt(0, W > H ? -.75 : -.9, 0); };

  const tray = el('<div class="tray shop"></div>');
  function shop() {
    const own = new Set(S.station.map(o => o.id)), toy = TOYS.filter(t => !own.has(t.id)).sort((a, b) => a.cost - b.cost), ro = ROCKETS.map((_, i) => i).filter(i => i !== S.rocket);
    const item = (k, cost, img, free) => `<button data-k="${k}" class="${!free && cost > S.stars ? 'far' : ''}" aria-label="${k}"><img src="${img}" alt="">${free ? '' : `<span>${icon('star')}${cost}</span>`}</button>`;
    tray.innerHTML = toy.map(t => item(t.id, t.cost, PIC[t.id])).join('') + ro.map(i => item('rocket' + i, RC, PIC['rocket' + i], S.rockets.includes(i))).join('');
  }
  tray.onclick = e => {
    const b = e.target.closest('button'); if (!b) return; const k = b.dataset.k;
    if (k.startsWith('rocket')) {
      const i = +k.slice(6); if (!S.rockets.includes(i)) { if (S.stars < RC) return poor(RC, b); S.stars -= RC; S.rockets.push(i); }
      S.rocket = i; save(); free(ship); ship = makeRocket(i); ship.scale.setScalar(.95); ship.position.copy(rk.position); root.add(ship); sfx.snap(); sfx.yay(.25); say('Wow! A new rocket color!');
    } else {
      const t = TOYS.find(q => q.id === k); if (S.stars < t.cost) return poor(t.cost, b); S.stars -= t.cost;
      let x = 0, z = 1; for (let i = 0; i < 40; i++) { const a = Math.random() * 6.283, r = 1 + Math.random() * 2.4; x = Math.cos(a) * r; z = Math.sin(a) * r * .8 + .5; if (Math.hypot(x, z + 2.6) > 1.6 && Math.hypot(x, z) < R - .6 && toys.every(g => Math.hypot(g.position.x - x, g.position.z - z) > 1.35)) break; }
      const o = { id: k, x, z }; S.station.push(o); save(); const g = put(o); toys.push(g); sfx.ding(); setTimeout(sfx.thud, 480);
      tween(800, q => { g.position.y = 5 * (1 - q); }, q => q < .6 ? (q / .6) ** 2 : 1 - .12 * Math.sin((q - .6) / .4 * Math.PI)).then(() => { const s = toScreen(g); burst(s.x, s.y, 14); }); say(t.say);
    }
    shop(); document.dispatchEvent(new Event('stars'));
  };
  function poor(c, b) { sfx.soft(); b.classList.remove('nope'); void b.offsetWidth; b.classList.add('nope'); const n = c - S.stars; say(`You need ${NUM[n]} more ${n === 1 ? 'star' : 'stars'}. Help a planet!`); }
  shop();
  const teach = async () => { taught = true; await guide([{ say: 'This is your space station!' }, { say: 'Use your stars to get a toy. Just tap it!', at: () => [...tray.children].slice(0, 3).map(mid) }, { say: 'Drag a toy to move it.', how: 'drag', at: () => [{ x: W * .4, y: H * .5 }, { x: W * .6, y: H * .56 }] }, { say: 'When you finish, tap the home button.', at: () => [mid(document.getElementById('home'))] }]); say('What do you want to put here?'); };
  helpButton(teach); if (taught) say(pick(['Welcome back to your space station!', 'Hello! Your station looks great!'])); else teach();
  const top = o => { while (o && !o.userData.o) o = o.parent; return o; };
  return {
    resize: cam,
    down(x, y) { moved = 0; const h = cast(x, y, toys); hold = h ? top(h.object) : null; if (hold) { const q = onPlane(x, y, FLOOR); if (q) off.copy(hold.position).sub(q).setY(0); } },
    move(x, y, dx, dy) {
      moved += Math.hypot(dx, dy); if (!hold) { az -= dx * .005; return; } if (moved < 14) return; const q = onPlane(x, y, FLOOR); if (!q) return; q.add(off); const l = Math.hypot(q.x, q.z), m = R - .45; if (l > m) q.multiplyScalar(m / l);
      hold.position.set(q.x, .3, q.z);
    },
    up() { if (hold && moved >= 14) { const g = hold; Object.assign(g.userData.o, { x: +g.position.x.toFixed(2), z: +g.position.z.toFixed(2) }); save(); sfx.put(); tween(160, k => { g.position.y = .3 * (1 - k); }); } hold = null; },
    tap(x, y) {
      const h = cast(x, y, [...toys, ship]), g = h && top(h.object); if (!h) return; if (!g) { sfx.hop(); tween(700, k => { ship.position.y = .2 + 1.1 * k; ship.userData.power = k; }, ease.hop); say('Vroom!'); return; }
      const id = g.userData.id; sfx.toy(id); tween(560, k => { g.position.y = k * (id === 'ball' || id === 'balloons' ? 1.6 : .5); if (id === 'robot' || id === 'cat') g.rotation.z = Math.sin(k * 6) * .12; }, ease.hop); say(TOYS.find(t => t.id === id).say);
    },
    update(dt, t) { cam(); near.userData.tick(dt, t); ship.userData.tick(dt, t); },
  };
});
