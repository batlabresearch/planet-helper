// Planet bath: rub the goo off, then find out who it is.
// After the bath: stage 2 reads a word, stage 3 finds the reason, stage 4 reads sentences, stage 5 reads a table.
import { THREE, define, camera, fit, tween, wait, ease, el, burst, toScreen, pxPer, free, flag, W, H } from './world.js';
import { makePlanet, lights } from './models.js';
import { say, talking } from './voice.js';
import { sfx } from './sfx.js';
import { S, note } from './store.js';
import { guide, helpButton, mid } from './guide.js';
import { PLANETS, BY, shuffle, pick } from './data.js';
import { BATH, WORDS, WHY, giant, trueFalse, askTable, isRight } from './stages.js';
import { rich, ear, table, readAll, nope } from './cards.js';
import { icon } from './icons.js';
import { makeFoam } from './foam.js';

const GOO = [['#7b5236', '#a9764c', 'Oh no, mud!'], ['#3f8f4f', '#6fc46a', 'Yuck, green slime!'], ['#c94f82', '#f08bb0', 'Look, sticky strawberry jam!'], ['#4a4f5c', '#7d8494', 'Achoo! So much dust!']];
let lastGoo = -1, recent = []; const told = {};
const plate = o => `<b>${BY[o].en}</b><span><i lang="ko">${BY[o].ko}</i><i lang="zh-CN">${BY[o].zh}</i></span>`;

define('bath', ({ avoid, rounds = 2 }, { root, finish }) => {
  lights(root, { sun: 3, sky: .8 });
  const cv = el('<canvas class="goo"></canvas>'), x = cv.getContext('2d'), tiny = document.createElement('canvas'); tiny.width = tiny.height = 48; const tx = tiny.getContext('2d', { willReadFrequently: true });
  const sponge = el('<div class="sponge"><svg viewBox="0 0 120 90"><path d="M16 26Q14 12 30 12H92Q107 12 106 28L104 64Q102 78 88 78H30Q17 78 16 64Z" fill="#FFC62E"/><path d="M16 60Q40 66 60 61T105 58L104 64Q102 78 88 78H30Q17 78 16 64Z" fill="#EE9A1C"/><g fill="#EE9A1C"><ellipse cx="38" cy="32" rx="8" ry="6"/><ellipse cx="66" cy="28" rx="5" ry="4"/><ellipse cx="84" cy="42" rx="9" ry="6"/><ellipse cx="54" cy="47" rx="6" ry="4"/></g><g fill="#fff" stroke="#cfe6f7" stroke-width="1.5"><circle cx="24" cy="74" r="8"/><circle cx="98" cy="73" r="9"/><circle cx="38" cy="79" r="9"/><circle cx="84" cy="79" r="8"/><circle cx="54" cy="77" r="10"/><circle cx="70" cy="80" r="9"/></g></svg></div>');
  const queue = shuffle(PLANETS.filter(p => p.id !== avoid && !recent.includes(p.id)).map(p => p.id)).slice(0, rounds); recent = [...queue];
  let p = null, id = '', muddy = false, clean = true, cx = 0, cy = 0, R = 0, chk = 0, lastX, lastY, idle = 0, goo = GOO[0], ak = 0, dirt = 1, read = null;
  const foam = makeFoam((a, b) => Math.hypot(a - cx, b - cy) < R * 1.12);
  const st = S.stage.bath, G = BATH[st]; let miss = 0;
  // room for the cards: under the planet, or beside it when there is a lot to read
  const cam = () => { const side = st > 3 && W > H, a = side ? 0 : ak * (st > 3 ? 2.6 : st === 3 ? 1.7 : 1), dx = side ? ak * 2.35 : 0; camera.position.set(dx, 0, fit(5.4, 4.6 + 1.5 * a + (side ? ak * 1.1 : 0))); camera.lookAt(dx, -.1 - (st === 1 ? .3 : .42) * a, 0); camera.updateMatrixWorld(); };
  function measure() { cam(); const s = toScreen(new THREE.Vector3()); cx = s.x; cy = s.y; R = pxPer(new THREE.Vector3()) * 1.42; }

  function paint() {
    const k = Math.min(devicePixelRatio, 1.5); cv.width = W * k; cv.height = H * k; x.setTransform(k, 0, 0, k, 0, 0); x.globalCompositeOperation = 'source-over';
    const r = R * 1.15, g = x.createRadialGradient(cx - r * .35, cy - r * .4, r * .1, cx, cy, r * 1.1); g.addColorStop(0, goo[1]); g.addColorStop(1, goo[0]);
    x.fillStyle = g; x.beginPath(); for (let i = 0; i <= 80; i++) { const a = i / 80 * 6.2832, q = r * (1 + .035 * Math.sin(a * 7) + .025 * Math.sin(a * 11 + 2)); x.lineTo(cx + Math.cos(a) * q, cy + Math.sin(a) * q); } x.fill();
    for (let i = 0; i < 4; i++) { const a = .7 + i * .55, w = r * .1, l = r * (.12 + Math.random() * .22), bx = cx + Math.cos(a) * r * .93, by = cy + Math.sin(a) * r * .93; x.beginPath(); x.roundRect(bx - w / 2, by - w, w, l + w, w / 2); x.fill(); }
    for (let i = 0; i < 26; i++) { const a = Math.random() * 6.28, q = Math.sqrt(Math.random()) * r * .88, s = r * (.03 + Math.random() * .08); x.fillStyle = i % 2 ? goo[0] : goo[1]; x.globalAlpha = .55; x.beginPath(); x.ellipse(cx + Math.cos(a) * q, cy + Math.sin(a) * q, s * 1.3, s, a, 0, 7); x.fill(); }
    x.globalAlpha = .35; x.fillStyle = '#fff'; x.beginPath(); x.ellipse(cx - r * .42, cy - r * .5, r * .2, r * .1, -.7, 0, 7); x.fill(); x.globalAlpha = 1;
  }
  async function start() {
    ak = 0; id = queue.shift(); let k; do k = Math.random() * GOO.length | 0; while (k === lastGoo); lastGoo = k; goo = GOO[k];
    if (p) { const old = p; sfx.whoosh(); await tween(700, q => old.position.x = 9 * q, ease.io); free(old); }
    p = makePlanet(id, 1.42, { face: true }); p.userData.face.visible = false; p.userData.spin = .1; if (p.userData.ring) p.userData.ring.scale.setScalar(.001);
    if (id === 'earth') p.userData.ball.rotation.y = 2.4;
    root.add(p); measure(); cv.style.opacity = 1; muddy = true; dirt = 1; paint(); sfx.splat(.42);
    const w = W; cv.animate([{ transform: `translateX(${-w}px)` }, { transform: 'none' }], { duration: 800, easing: 'cubic-bezier(.2,.8,.3,1)' }); p.position.x = -30;
    await wait(820); p.position.x = 0; if (first) { first = false; await teach(); }
    clean = false; idle = 0; say(`${goo[2]} Rub, rub, rub!`);
  }
  let first = true;
  const zig = () => [[-.7, -.6], [.7, -.45], [-.75, -.1], [.75, .05], [-.7, .35], [.6, .55], [-.7, -.6]].map(([a, b]) => ({ x: cx + a * R, y: cy + b * R }));
  const teach = () => st > 1 ? guide(G.guide.map((say, i) => ({ say, ...(i ? {} : { how: 'rub', at: zig, carry: sponge.innerHTML }) }))) : guide([{ say: 'This planet is all dirty!' }, { say: 'Put your finger on it, and rub, rub, rub!', how: 'rub', at: zig, carry: sponge.innerHTML }, { say: 'When it is clean, look at the planet. Who is it?', at: () => [{ x: cx, y: cy }] }, { say: 'Then tap the right name.', at: () => [{ x: W / 2, y: H * .72 }], carry: `<div class="tags">${['mars', 'earth', 'saturn'].map(o => `<div class="tag">${plate(o)}</div>`).join('')}</div>` }, { say: 'Your turn!' }]);
  helpButton(async () => {
    if (st > 1 && clean) { if (read && !flag.guide) { idle = 0; read(); } return; }
    const names = document.querySelector('.plates'); if (names?.querySelector('.yes')) return; if (names) return guide([{ say: 'Look at the planet. Who is it?', at: () => [{ x: cx, y: cy }] }, { say: 'Tap the right name.', at: () => [...names.children].map(mid) }, { say: 'Your turn!' }]);
    if (!clean) { await teach(); idle = 0; }
  });
  function rub(px, py) {
    sponge.style.transform = `translate(${px}px,${py}px) translate(-50%,-60%)`;
    if (clean) return; idle = 0; const dx = px - (lastX ?? px), dy = py - (lastY ?? py);
    x.globalCompositeOperation = 'destination-out'; x.lineCap = 'round'; x.lineWidth = Math.max(84, R * .56); x.beginPath(); x.moveTo(lastX ?? px, lastY ?? py); x.lineTo(px + .1, py); x.stroke(); lastX = px; lastY = py;
    if (Math.hypot(px - cx, py - cy) < R * 1.1) { sfx.scrub(px, py, dirt, goo === GOO[3]); foam.rub(px, py, dx, dy); }
    if (++chk % 9 === 0) {
      const k = cv.width / W; tx.clearRect(0, 0, 48, 48); tx.drawImage(cv, (cx - R) * k, (cy - R) * k, 2 * R * k, 2 * R * k, 0, 0, 48, 48);
      const d = tx.getImageData(0, 0, 48, 48).data; let left = 0, all = 0;
      for (let i = 0; i < 48; i++) for (let j = 0; j < 48; j++) if (Math.hypot(i - 23.5, j - 23.5) < 23) { all++; if (d[(j * 48 + i) * 4 + 3] > 50) left++; }
      dirt = left / all; if (dirt < .16) shine();
    }
  }
  async function shine() {
    clean = true; muddy = false; sponge.classList.remove('on'); cv.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 400 }); cv.style.opacity = 0; sfx.rinse(); sfx.ding(1.35); foam.rinse(cx, cy, R);      // a bucket of clean water runs down the planet
    if (p.userData.ring) tween(700, k => p.userData.ring.scale.setScalar(Math.max(.001, k)), ease.back);
    tween(700, k => p.scale.setScalar(1 + .1 * k), ease.hop); await wait(1300); burst(cx, cy, 22); await say('All clean! So shiny!'); st === 1 ? ask() : quiz();
  }
  /** The planet tells two things about itself. Both lines stay on the screen, and the one being read lights up. Next time it is another pair. */
  async function tell() {
    const n = told[id] = ((told[id] ?? Math.random() * 3 | 0) + 1) % 3, two = BY[id].facts.filter((_, i) => i !== n);
    const box = el(`<div class="facts on${st > 3 ? ' beside' : ''}">${two.map(t => `<p>${t}</p>`).join('')}</div>`); await readAll(two.map((t, i) => [box.children[i], t]));
    box.classList.remove('on'); await say('Thank you!'); box.remove();
  }
  function ask() {
    if (!ak) tween(500, k => { ak = k; }); const others = shuffle(PLANETS.filter(o => o.id !== id).map(o => o.id)).slice(0, S.level.bath - 1);
    const box = el(`<div class="plates n${S.level.bath}">${shuffle([id, ...others]).map(o => `<button data-id="${o}">${plate(o)}</button>`).join('')}</div>`);
    let done = false;
    box.onclick = async e => {
      const b = e.target.closest('button'); if (!b || done) return; idle = 0; box.querySelector('.now')?.classList.remove('now');
      if (b.dataset.id !== id) { miss++; sfx.soft(); b.classList.remove('nope'); void b.offsetWidth; b.classList.add('nope'); await say(`This one says {${b.dataset.id}}. Try another one!`); return; }
      done = true; read = null; b.classList.add('yes'); sfx.yay(); burst(cx, cy, 30); p.userData.setFace(true); p.userData.face.userData.s.talk = true; tween(600, k => p.position.y = .25 * k, ease.hop);
      if (st > 1) { await say(`Yes! I am {${id}}.`); box.remove(); return named(); }
      await say(`Yes! I am {${id}}.`); box.remove(); await tell(); next();
    };
    // The child cannot read yet: the voice says every name while its plate lights up. A tap stops it.
    read = async () => {
      if (!await say('Who is this?')) return;
      for (const b of box.children) { b.classList.add('now'); const go = await say(`{${b.dataset.id}}!`); b.classList.remove('now'); if (!go) return; }
      say('Tap the name!');
    }; idle = 0; read();
  }
  const next = () => { if (queue.length) return start(); note('bath', miss); finish(); };
  let named;
  /** Shows cards and waits for the right one. wrong(card) says why it is not that one. */
  const choose = (box, right, wrong, tell) => new Promise(res => {
    let done = false, bad = 0;
    box.addEventListener('click', async e => {
      const b = e.target.closest('[data-n]'); if (!b || done) return; idle = 0;
      if (e.target.closest('.ear')) return readAll([[b, b.dataset.t]]);
      if (!right(b)) { miss++; bad++; nope(b); await wrong(b, bad); return; }
      done = true; read = null; b.classList.add('yes'); sfx.yay(); burst(mid(b).x, mid(b).y, 24); tween(600, k => p.position.y = .25 * k, ease.hop); res(b);
    }); read = tell; idle = 0; tell();
  });
  async function quiz() {
    const face = () => { p.userData.setFace(true); p.userData.face.userData.s.talk = true; }; let box;
    if (st === 2) { await new Promise(r => { named = r; ask(); }); measure(); }
    else { face(); await tween(500, k => { ak = k; }); measure(); await say(`I am {${id}}.`); }
    if (st === 2) {
      const [yes, no] = WORDS[id], good = pick(yes); box = el(`<div class="words">${shuffle([good, ...shuffle(no).slice(0, 2)]).map(w => `<button class="word" data-n="${w}">${w.slice(0, -1).toLowerCase()}</button>`).join('')}</div>`);
      const b = await choose(box, b => b.dataset.n === good, async b => { if (await say(b.dataset.n)) say(G.no); }, () => say(G.ask)); await say(`Yes! ${b.dataset.n}`); box.remove();
    } else if (st === 3) {
      const [q, yes, ...no] = WHY[id], card = ([k, t]) => `<button class="why" data-n="${k}" data-t="${t}">${icon(k)}<span>${t}</span></button>`;
      box = el(`<div class="whys">${shuffle([yes, ...no]).map(card).join('')}</div>`); let list = [...box.children];
      await choose(box, b => b.dataset.n === yes[0], b => say(`${b.dataset.t} ${G.no}`), async () => { if (await say(q)) readAll(list.map(b => [b, b.dataset.t])); }); await say(G.why); box.remove();
      box = el(`<div class="whys two">${[['rocky', 'rocky planet'], ['giant', 'giant planet']].map(card).join('')}</div>`); const kind = giant(id) ? 'giant' : 'rocky';
      await choose(box, b => b.dataset.n === kind, () => say(G.no), () => say(G.kind)); await say(G[kind]); box.remove();
    } else if (st === 4) {
      box = el(`<div class="side">${trueFalse(id).map(([t, ok]) => `<button class="truth" data-n="${ok}" data-t="${t}">${ear}<span>${rich(t)}</span></button>`).join('')}</div>`);
      await choose(box, b => b.dataset.n === '1', () => say(G.no), () => say(G.ask)); await say(G.yes); box.remove();
    } else {
      const ids = PLANETS.map(o => o.id), list = [id, ...shuffle(ids.filter(o => o !== id)).slice(0, 3)].sort((a, b) => ids.indexOf(a) - ids.indexOf(b));
      box = el(`<div class="side">${table(list).replaceAll('<td ', '<td data-n="1" ')}</div>`); box.querySelector(`[data-r=${id}]`).classList.add('me');
      for (const me of [1, undefined]) {
        const q = askTable(list, me), cells = k => box.querySelectorAll(`[data-c=${k}],[data-k=${k}]`);
        const part = box.cloneNode(true); box.replaceWith(part); box = part;        // a fresh table without the old answers
        await choose(box, b => b.dataset.k === q.k && isRight(q, list, id, b.dataset.id), (b, n) => { if (n > 1) cells(q.k).forEach(c => c.classList.add('look')); return say(G.no); }, () => say(q.t));
        await say(me ? 'Yes!' : G.yes); box.querySelectorAll('.look,.yes').forEach(c => c.classList.remove('look', 'yes'));
      } box.remove();
    }
    measure(); await tell(); next();
  }
  start();
  const fx = el('<canvas class="goo"></canvas>'), f = fx.getContext('2d'); let fw = 0;
  return {
    resize() { if (!p) return; measure(); if (muddy) paint(); },
    down(a, b) { lastX = lastY = undefined; if (!clean) { sponge.classList.add('on'); sfx.squish(); foam.press(a, b); } rub(a, b); }, move(a, b) { rub(a, b); }, up() { sponge.classList.remove('on'); lastX = lastY = undefined; },
    tap(a, b) { if (clean && p && Math.hypot(a - cx, b - cy) < R) { sfx.boing(); tween(400, k => p.scale.setScalar(1 + .08 * k), ease.hop); } },
    update(dt, t) {
      cam(); p?.userData.tick(dt, t); if (p) p.rotation.z = clean ? 0 : Math.sin(t * 2) * .03;
      if (!clean && !flag.guide) { idle += dt; if (idle > 8) { idle = 0; say('Rub with your finger! Make it clean!'); } }
      if (read && !flag.guide && !talking) { idle += dt; if (idle > (st > 3 ? 18 : 10)) { idle = 0; read(); } }
      const k = Math.min(devicePixelRatio, 1.5); if (fw !== W + H) { fw = W + H; fx.width = W * k; fx.height = H * k; } else { f.setTransform(1, 0, 0, 1, 0, 0); f.clearRect(0, 0, fx.width, fx.height); }
      foam.draw(f, dt, k, W, H);
    },
  };
});
