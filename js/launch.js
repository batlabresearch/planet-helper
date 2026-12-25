// Countdown launch: tap the numbers from big to small, then fly to a planet.
// Stage 2 starts between 13 and 20, stage 3 hides every number in a sum, stage 4 plans the way, stage 5 finds the right amount of fuel.
import { THREE, define, camera, fit, tween, wait, ease, el, burst, toScreen, dot, flag, W, H } from './world.js';
import { makeRocket, makePlanet, lights } from './models.js';
import { say } from './voice.js';
import { sfx } from './sfx.js';
import { S, note } from './store.js';
import { guide, helpButton, mid } from './guide.js';
import { NUM, cap, shuffle, pick, PLANETS } from './data.js';
import { LAUNCH, sum } from './stages.js';
import { planGame } from './plan.js';
import { fuelGame } from './fuel.js';

define('launch', ({ dest = pick(PLANETS).id }, { root, finish }) => {
  const st = S.stage.launch, G = LAUNCH[st], N = st === 1 ? S.level.launch : st === 2 ? 13 + (Math.random() * 8 | 0) : st === 3 ? 7 + (Math.random() * 3 | 0) : 0;
  const low = st === 2 ? N - 7 : st === 3 ? 2 : 1, count = Array.from({ length: Math.max(0, N - low + 1) }, (_, i) => N - i);      // the numbers to tap
  const two = Object.fromEntries(count.map(n => { const b = 1 + (Math.random() * (n >> 1) | 0); return [n, [n - b, b]]; })), which = n => G.ask.replace('{n}', NUM[n]);
  lights(root, { sun: 2.8, sky: 1 });
  // dusk that thins out into space
  const c = document.createElement('canvas'); c.width = 4; c.height = 512; const x = c.getContext('2d'), g = x.createLinearGradient(0, 512, 0, 0);
  [[0, '#ffd08a'], [.12, '#ff9a6b'], [.26, '#c9637a'], [.44, '#2f6f86'], [.7, 'rgba(18,52,72,.75)'], [1, 'rgba(8,20,32,0)']].forEach(([k, v]) => g.addColorStop(k, v)); x.fillStyle = g; x.fillRect(0, 0, 4, 512);
  const map = new THREE.CanvasTexture(c); map.colorSpace = THREE.SRGBColorSpace;
  const dusk = new THREE.Mesh(new THREE.PlaneGeometry(260, 86), new THREE.MeshBasicMaterial({ map, transparent: true, depthWrite: false })); dusk.position.set(0, 27, -42); root.add(dusk);
  const ground = (r, px, py, pz, col) => { const m = new THREE.Mesh(new THREE.SphereGeometry(r, 64, 40), new THREE.MeshStandardMaterial({ color: col, roughness: 1 })); m.position.set(px, py, pz); root.add(m); };
  ground(30, -22, -31, -22, 0x27606a); ground(34, 24, -35.4, -26, 0x1f525e); ground(40, 0, -40.35, -4, 0x2f7d6b);
  const pad = new THREE.Mesh(new THREE.CylinderGeometry(1.5, 1.75, .34, 48), new THREE.MeshStandardMaterial({ color: 0xfff1d6, roughness: .6 })); pad.position.y = -.42; root.add(pad);
  const ringM = new THREE.Mesh(new THREE.TorusGeometry(1.5, .08, 12, 60), new THREE.MeshStandardMaterial({ color: 0xffc62e })); ringM.rotation.x = Math.PI / 2; ringM.position.y = -.25; root.add(ringM);
  const rk = makeRocket(S.rocket); root.add(rk);
  const puffs = []; const puff = big => { const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: dot(), color: 0xfff4e4, transparent: true, opacity: .55, depthWrite: false })); s.position.set((Math.random() - .5) * .8, rk.position.y - .2, .6); s.userData = { vx: (Math.random() - .5) * (big ? 5 : 1.6), vy: big ? -.4 : .25, l: 1 }; root.add(s); puffs.push(s); };

  let camY = 1.5, shake = 0, next = N, busy = true, idle = 0, miss = 0, steam = 0;
  const cam = () => { camera.position.set((Math.random() - .5) * shake, camY + 1 + (Math.random() - .5) * shake, fit(5.6, 6.6)); camera.lookAt(0, camY, 0); };

  // number balloons on both sides of the rocket, never on top of each other
  const rows = Math.ceil(count.length / 4), spots = [];
  if (st === 3) for (let r = 0; r < 4; r++) for (const q of r % 2 ? [.29, .71] : [.13, .87]) spots.push([q + (Math.random() - .5) * .03, .2 + (r + .5) * .145 + (Math.random() - .5) * .02]);      // the sums are bigger
  else for (let r = 0; r < rows; r++) for (const q of [.12, .3, .7, .88]) spots.push([q + (Math.random() - .5) * .03, .2 + (r + .5) * .58 / rows + (Math.random() - .5) * .08 / rows]);
  const places = shuffle(spots);
  const track = el(`<ol class="track">${count.map(n => `<li data-n="${n}"></li>`).join('')}</ol>`);
  const dots = n => '<u></u>'.repeat(n), face = n => st === 3 ? `<b>${two[n].join('<i>+</i>')}</b><span><s>${dots(two[n][0])}</s><s>${dots(two[n][1])}</s></span>` : n;
  const nums = shuffle(count).map((n, i) => {
    const b = el(`<button class="num c${n % 5}${st === 3 ? ' sum' : ''}" data-n="${n}" aria-label="${st === 3 ? two[n].join(' plus ') : n}" style="left:${places[i][0] * 100}%;top:${places[i][1] * 100}%;animation-delay:${-i * .7}s">${face(n)}</button>`);
    b.onclick = () => hit(n, b); return b;
  });
  const of = n => nums.find(b => b.dataset.n == n);
  async function hit(n, b) {
    if (busy || b.classList.contains('gone')) return; idle = 0;
    if (n !== next) {
      miss++; sfx.soft(); b.classList.remove('nope'); void b.offsetWidth; b.classList.add('nope'); of(next).classList.add('hint');
      say(st === 3 ? `${G.wrong.replace('{n}', NUM[n])} ${which(next)}` : `That is ${NUM[n]}. Find ${NUM[next]}!`); return;
    }
    b.classList.remove('hint'); b.classList.add('gone'); sfx.pop(); sfx.step(N - n); sfx.steam(); steam = 1 + (N - n) / N;
    const li = track.querySelector(`[data-n="${n}"]`), a = b.getBoundingClientRect(), z = li.getBoundingClientRect();
    li.textContent = n; li.className = 'on';
    b.animate([{ transform: 'translate(-50%,-50%)' }, { transform: `translate(calc(-50% + ${z.x + z.width / 2 - a.x - a.width / 2}px),calc(-50% + ${z.y + z.height / 2 - a.y - a.height / 2}px)) scale(.4)`, opacity: .2 }], { duration: 380, easing: 'ease-in' }).onfinish = () => b.remove();
    next--; const now = st === 3 ? sum(...two[n]) : cap(NUM[n]) + '!';
    if (next >= low) { say(st === 3 ? `${now} ${which(next)}` : now); return; }
    busy = true; await say(now); if (st === 2) await say(G.rest); if (next) await together(); lift();
  }
  /** The voice counts the rest, and the child counts along. */
  async function together() {
    const big = el('<div class="bigcount" aria-hidden="true"></div>');
    while (next) { big.textContent = next; big.animate([{ transform: 'translate(-50%,-50%) scale(1.5)', opacity: 0 }, { transform: 'translate(-50%,-50%)', opacity: 1 }], { duration: 220, easing: 'ease-out' }); sfx.step(8 - next % 8); sfx.steam(); steam = 1; const t = wait(620); await say(cap(NUM[next]) + '!'); await t; next--; }
    big.remove();
  }
  async function lift() {
    say('Blast off!'); sfx.blast(); track.classList.add('off'); document.querySelector('.help')?.remove(); shake = .09; tween(500, k => rk.userData.power = k);
    const id = setInterval(() => puff(true), 45); stopPuffs = () => clearInterval(id);
    await wait(700); setTimeout(() => stopPuffs(), 1300);
    tween(3600, k => { rk.position.y = 58 * k; }, t => t * t * t); await tween(3600, k => { camY = 1.5 + 58 * k; }, t => t * t * t * .985 + t * .015); shake = .03;
    // arriving
    const p = makePlanet(dest, 2, { face: true, moon: true }); p.position.set(0, camY + 7, -26); p.scale.setScalar(.2); root.add(p); planet = p; p.userData.face.userData.s.talk = true; sfx.arrive();
    const y0 = camY, r0 = rk.position.y; tween(2600, k => { p.scale.setScalar(.2 + k * 1.3); p.position.set(0, y0 + 7 - 6.4 * k, -26 + 22 * k); }, ease.out);
    const [px, py] = W > H ? [-2.1, -.4] : [-1.15, -1.7]; await tween(2600, k => { rk.position.set(px * k, r0 + (y0 + py - r0) * k, 1.6 * k); rk.rotation.z = -.5 * k; rk.scale.setScalar(1 - .55 * k); rk.userData.power = 1 - k * .8; });
    shake = 0; sfx.yay(); burst(W / 2, H * .45, 26); await say(`We are here! {${dest}}!`); await wait(500); note('launch', miss); finish({ miss });
  }
  let planet = null, stopPuffs = () => { };
  async function teach() {
    if (board) return board.teach(); if (next < low || planet) return; busy = true; const down = count.filter(n => n < next);
    if (st > 1) {
      const at = [null, st === 2 ? () => [mid(of(next))] : () => nums.filter(b => b.isConnected).slice(0, 3).map(mid), st === 2 ? () => [next, ...down].map(n => mid(of(n))) : () => [mid(of(next))]];
      await guide(G.guide.map((say, i) => ({ say, at: at[i] }))); busy = false; idle = 0; say(st === 3 ? which(next) : G.start); return;
    }
    await guide([{ say: "Let's fly to space! We need to count down." }, { say: `First, tap the number ${NUM[next]}.`, at: () => [mid(of(next))] },
      ...(down.length ? [{ say: 'Then count down, all the way to one!', at: () => down.map(n => mid(of(n))) }] : []),
      { say: 'When you finish, the rocket goes up!', at: () => [toScreen(new THREE.Vector3(0, 1.2, 0))] }, { say: 'Your turn!' }]);
    busy = false; idle = 0; say(`Find the number ${NUM[next]}.`);
  }
  const board = st > 3 ? (st === 4 ? planGame : fuelGame)({ dest, fail: () => miss++, done: lift }) : null; if (board) track.remove();
  helpButton(() => { if (board || !busy) teach(); }); teach();
  track.querySelector('li')?.classList.add('next');

  return {
    resize: cam, dispose: () => stopPuffs(),
    tap(px, py) { if (flag.guide) return; const s = toScreen(rk); if (Math.abs(px - s.x) < 90) { sfx.clank(); tween(420, k => rk.scale.set(1 + .08 * k, 1 - .1 * k, 1 + .08 * k), ease.hop); steam = 1; } },
    update(dt, t) {
      cam(); board?.update(dt); rk.userData.tick(dt, t); planet?.userData.tick(dt, t);
      if (steam > 0) { steam -= dt; if (Math.random() < .3) puff(false); }
      for (const s of [...puffs]) { const u = s.userData; u.l -= dt * .8; s.position.x += u.vx * dt; s.position.y += u.vy * dt; s.scale.setScalar(.6 + (1 - u.l) * 2.4); s.material.opacity = Math.max(0, u.l * .5); if (u.l <= 0) { root.remove(s); s.material.dispose(); puffs.splice(puffs.indexOf(s), 1); } }
      if (!board && !busy && next >= low) {
        const li = track.querySelector(`[data-n="${next}"]`); if (!li.classList.contains('next')) { track.querySelector('.next')?.classList.remove('next'); li.classList.add('next'); }
        const was = idle; idle += dt;
        if (was < 5 && idle >= 5 && next < N) say(st === 3 ? which(next) : `${cap(NUM[next + 1])}! What comes next?`);
        if (was < 10 && idle >= 10) { say(st === 3 ? which(next) : st === 2 ? `Find ${NUM[next]}!` : `Tap ${NUM[next]}!`); of(next).classList.add('hint'); idle = 0; }
      }
    },
  };
});
