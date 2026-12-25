// Planet mail: listen to the clue and bring the letter to the right planet.
// Stage 2 has two clues, stage 3 needs thinking, in stage 4 the child reads the letter, in stage 5 the letter is compared with a table.
import { THREE, define, camera, fit, tween, wait, ease, el, burst, toScreen, free, flag, W, H } from './world.js';
import { makePlanet, lights } from './models.js';
import { say } from './voice.js';
import { sfx } from './sfx.js';
import { S, note } from './store.js';
import { PLANETS, BY, shuffle, pick } from './data.js';
import { guide, helpButton, mid } from './guide.js';
import { POST, twoClues, logicClues, wroteIt, tableClues } from './stages.js';
import { rich, ear, table, readAll } from './cards.js';
let recent = [];

define('post', ({ avoid, rounds = 3 }, { root, finish }) => {
  const sunL = new THREE.PointLight(0xffe2b0, 2.2, 0, 0); root.add(sunL); lights(root, { sun: 1.7, sky: .8 });
  const sun = makePlanet('sun', 3); root.add(sun);
  const bag = shuffle(PLANETS.filter(p => p.id !== avoid && !recent.includes(p.id)).map(p => p.id)).slice(0, rounds); recent = [...bag];
  const st = S.stage.post, G = POST[st], read = st > 3; let total = 0, facts = [], paper = null, grid = null;
  const need = S.level.post; let list = [], width = 10, target = '', clue = null, busy = true, miss = 0, idle = 0, near = null;
  const mail = el('<button class="mail" aria-label="Letter"><svg viewBox="0 0 200 140"><rect x="6" y="10" width="188" height="122" rx="16" fill="#FFF1D6"/><path d="M10 122 80 66M190 122 120 66" stroke="#E3C89B" stroke-width="6" stroke-linecap="round"/><path d="M8 24Q8 10 24 10H176Q192 10 192 24L112 84Q100 92 88 84Z" fill="#FFE0A6"/><circle cx="100" cy="80" r="19" fill="#FF5B37"/><path d="m100 69 3.6 7.4 8 1.1-5.9 5.6 1.5 8-7.2-3.9-7.2 3.9 1.5-8-5.9-5.6 8-1.1Z" fill="#FFF1D6"/></svg></button>');
  let side = 1.4;
  const cam = () => { const h = (W > H ? 7.2 : 9) + (st > 1 ? 1.6 : 0), y = st === 1 ? -.75 : W > H ? -1.2 : st < 5 ? -2.6 : -4.4; camera.position.set(0, y + 1.95, fit(width + side, h)); camera.lookAt(0, y, 0); camera.updateMatrixWorld(); };
  // a phone held upright: the letter with the clues sits right above the table, and the planets stay above the envelope instead of behind it
  const place = () => { side = 1.4; camera.clearViewOffset(); if (paper && grid) paper.style.bottom = W > H ? '' : `${H - grid.getBoundingClientRect().top + 16}px`;
    if (!(paper && W < 600 && W < H)) return cam();
    const top = paper.getBoundingClientRect().top - mail.offsetHeight * 1.12, low = top < 270, to = low ? Math.max(118, top - 42) : (top + 96) / 2; if (low) side = 3; cam();   // a low row also leaves room for the ? button
    const at = (1 - new THREE.Vector3(0, .1, 0).project(camera).y) / 2 * H; camera.setViewOffset(W, H, low ? -.8 * W / (width + side) : 0, at - to, W, H); };

  async function round() {
    busy = true; miss = 0; near = null; list.forEach(free); target = bag.shift(); let ids; if (st > 1) { const q = [null, null, twoClues, logicClues, wroteIt, tableClues][st](target); ids = q.list; facts = q.clues; write(ids); }
    else { clue = pick(BY[target].clues); const others = shuffle(PLANETS.filter(p => p.id !== target && !clue.no?.includes(p.id)).map(p => p.id)).slice(0, need - 1); ids = PLANETS.map(p => p.id).filter(i => i === target || others.includes(i)); }   // always in order from the Sun
    const span = i => BY[i].row * (i === 'saturn' ? 2.1 : 1.12) + .35; let x = 2.1;
    list = ids.map(i => { const p = makePlanet(i, BY[i].row, { face: true }); p.userData.face.userData.s.talk = false; x += span(i); p.position.set(x, .1, 0); x += span(i); root.add(p); return p; });
    width = x; list.forEach(p => { p.position.x -= x / 2; p.userData.home = p.position.x; }); sun.position.set(-x / 2 - 1.5, .1, -.5); sunL.position.set(-x / 2, .6, 2.5); place();
    list.forEach((p, i) => { p.scale.setScalar(.001); setTimeout(() => sfx.bloop(i), 200 + i * 160); wait(200 + i * 160).then(() => tween(500, k => p.scale.setScalar(Math.max(.001, k)), ease.back)); });
    reset(); mail.classList.add('on'); await wait(500 + ids.length * 160); if (first) { first = false; await teach(); }
    busy = false; idle = 0; tell(true);
  }
  // the letter as text: a tap on a line reads it aloud
  function write(ids) {
    paper?.remove(); paper = el(`<div class="paper${st === 5 ? ' half' : ''}">${facts.map((c, i) => `<button class="line" data-i="${i}">${ear}<span>${rich(c.t)}</span></button>`).join('')}</div>`);
    paper.onclick = e => { const b = e.target.closest('.line'); if (!b || busy) return; idle = 0; readAll([[b, facts[b.dataset.i].t]]); };
    grid?.remove(); if (st === 5) { const g = grid = el(`<div class="grid">${table(ids)}</div>`); new ResizeObserver(() => { if (g.isConnected && !drag) { place(); reset(); } }).observe(g); }
  }
  async function tell(start) {
    if (st === 1) return say(`This letter is for ${clue.t}.`);
    if (read && start) return say(G.ask);
    if (await readAll(facts.map((c, i) => [paper.children[i], c.t]))) say(G.ask);
  }
  let first = true;
  const lines = () => [...paper.children].map(mid), fly = { how: 'drag', at: () => { const a = mid(mail); return list.flatMap(p => [a, toScreen(p)]); }, carry: mail.innerHTML };
  const show = [, , [{}, { at: lines }, fly], [{}, { at: lines }, fly], [{ at: () => [mid(mail)] }, { at: lines }, fly, { at: lines }], [{ at: () => [mid(mail)] }, { at: () => [...lines(), mid(grid)] }, fly, { at: lines }]][st];
  const teach = () => st > 1 ? guide(G.guide.map((say, i) => ({ say, ...show[i] }))) : guide([{ say: 'You are the mail carrier!' }, { say: 'Listen to the clue. It tells you who the letter is for.', at: () => [mid(mail)] },
    { say: 'Then find the planet, and drag the letter to it.', how: 'drag', at: () => { const a = mid(mail); return list.flatMap(p => [a, toScreen(p)]); }, carry: mail.innerHTML }, { say: 'Your turn!' }]);
  helpButton(async () => { if (busy) return; busy = true; await teach(); busy = false; idle = 0; tell(true); });
  let mx = 0, my = 0, drag = null;
  const rest = () => { if (st === 1) return [W / 2, H - Math.min(120, H * .16)]; const q = paper?.getBoundingClientRect(); return !q ? [W / 2, H * .7] : W > H && st < 5 ? [(q.right + W) / 2, q.top + q.height / 2] : [q.left + q.width / 2, q.top - mail.offsetHeight * .56]; };
  const put = (x, y) => { mx = x; my = y; mail.style.transform = `translate(${x}px,${y}px) translate(-50%,-50%)`; };
  const reset = () => { mail.style.transition = 'transform .35s cubic-bezier(.3,1.5,.5,1),opacity .2s'; put(...rest()); };
  const hitOf = (x, y, pad) => { let best = null, bd = 1e9; for (const p of list) { const s = toScreen(p), e = toScreen(p, p.userData.r), d = Math.hypot(s.x - x, s.y - y) - Math.abs(e.x - s.x); if (d < pad && d < bd) { bd = d; best = p; } } return best; };
  mail.onpointerdown = e => { if (busy) return; mail.setPointerCapture(e.pointerId); mail.style.transition = 'none'; drag = { x: e.clientX, y: e.clientY, far: 0 }; sfx.paper(); };
  mail.onpointermove = e => { if (!drag) return; drag.far = Math.max(drag.far, Math.hypot(e.clientX - drag.x, e.clientY - drag.y)); idle = 0; put(e.clientX, e.clientY - 26); near = hitOf(mx, my, 60); };
  mail.onpointerup = mail.onpointercancel = () => { if (!drag) return; const d = drag; drag = null; near = null; if (d.far < 14) { reset(); tell(); return; } const p = hitOf(mx, my, 80); p ? give(p) : (reset(), sfx.paper(.6)); };

  async function give(p) {
    if (busy) return; busy = true; idle = 0; const id = p.userData.id, s = toScreen(p), f = p.userData.face.userData.s;
    mail.style.transition = 'transform .3s ease-in'; put(s.x, s.y); await wait(300); f.talk = true;
    if (id !== target) {
      miss++; total++; sfx.soft(); sfx.paper(.7); reset(); tween(500, k => p.rotation.z = Math.sin(k * 18) * .12 * (1 - k), ease.line);
      if (st === 1) { await say(`I am {${id}}. This is not for me.`); f.talk = false; busy = false; say(clue.h); return; }
      const no = facts.findIndex(c => !c.f(id)), l = paper.children[no]; if (st === 5) l.classList.add('look');       // the line that does not fit this planet
      await say(read ? `I am {${id}}. ${G.again}` : `I am {${id}}. This is not for me.`); f.talk = false; busy = false; idle = 0;
      if (st === 2) { if (await say(G.again)) tell(); return; }
      if (st === 4) return;
      l.classList.add('look'); wait(6000).then(() => l.classList.remove('look'));
      if (st === 3 && await say(G.again)) readAll([[l, facts[no].t]]); return;
    }
    mail.classList.remove('on'); sfx.mailbox(); sfx.yay(.6); burst(s.x, s.y, 26); tween(900, k => { p.position.y = .1 + .4 * Math.abs(Math.sin(k * 6.28)); }, ease.line);
    await say(`Yes! I am {${id}}. Thank you for my letter!`); f.talk = false; await wait(200); if (bag.length) round(); else { note('post', total); finish(); }
  }
  round();
  return {
    resize() { place(); if (!drag) reset(); },
    tap(x, y) { if (busy) return; const p = hitOf(x, y, 40); if (p) give(p); },      // tapping works as well as dragging
    update(dt, t) {
      cam(); sun.userData.tick(dt, t);
      for (const p of list) { p.userData.tick(dt, t); const hot = p === near || (miss > 1 && !busy && p.userData.id === target && Math.sin(t * 5) > 0); const g = hot ? 1.14 : 1; if (!busy) p.scale.setScalar(p.scale.x + (g - p.scale.x) * Math.min(1, dt * 9)); }
      if (!busy && !drag) { idle += dt; if (idle > (st > 3 ? 20 : st > 1 ? 14 : 9)) { idle = 0; st === 1 ? say(`This letter is for ${clue.t}. ${clue.h}`) : tell(read); } }
    },
  };
});
