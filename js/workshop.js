// Planet workshop: mix a color, draw with a finger, add rings and moons, then send it to the sky.
// Stages 2 to 4 bring an order to fill; stage 4 has to be read. Stage 5 is a lab: guess, test, and change one thing until water stays water.
import { tr } from './lang.js';
import { THREE, define, camera, fit, tween, wait, ease, el, burst, cast, toScreen, pxPer, free, W, H } from './world.js';
import { makePlanet, lights } from './models.js';
import { say } from './voice.js';
import { sfx } from './sfx.js';
import { S, save, note } from './store.js';
import { icon } from './icons.js';
import { guide, helpButton, mid } from './guide.js';
import { SHOP, order, waterIs, degrees } from './stages.js';
import { rich, ear, readAll } from './cards.js';
import { land, halo } from './lab.js';

const POTS = [['r', '#E8362B', 'Red'], ['y', '#FFD21F', 'Yellow'], ['b', '#2166D8', 'Blue'], ['w', '#FFFFFF', 'White']];
const NAMES = { r: 'Red', y: 'Yellow', b: 'Blue', ry: 'Red and yellow make orange!', yb: 'Yellow and blue make green!', rb: 'Red and blue make purple!', ryb: 'Wow! Now it is brown!' };
const PENS = ['#E8362B', '#FF8A1F', '#FFD21F', '#45B65A', '#2AA7B8', '#2166D8', '#8A4FC4', '#F27BA8', '#FFFFFF', '#2B2F3A'];
const RINGS = ['', '#FFC62E', '#F27BA8', '#5CC8B4', '#FFF1D6'];
// paint-like mixing: corners of a red-yellow-blue cube
const CUBE = { '000': [250, 246, 236], '100': [232, 54, 43], '010': [255, 210, 31], '001': [33, 102, 216], '110': [255, 128, 24], '011': [58, 170, 82], '101': [130, 66, 184], '111': [112, 72, 46] };
function mix({ r, y, b, w }) {
  const m = Math.max(r, y, b, 1), v = [r / m, y / m, b / m], c = [0, 0, 0];
  for (const k in CUBE) { const q = [...k].reduce((a, d, i) => a * (d === '1' ? v[i] : 1 - v[i]), 1); CUBE[k].forEach((n, i) => c[i] += n * q); }
  const l = w / (r + y + b + w || 1) * .8; return c.map(n => Math.round(n + (255 - n) * l));
}

const badge = w => w.c ? `<i class="swatch" style="background:${{ orange: '#FF8018', green: '#3AAA52', purple: '#8242B8', pink: '#F59AA8', sky: '#8FB6F2' }[w.k]}"></i>` : icon({ m1: 'moon1', m2: 'moon2', m3: 'moon3', ring: 'ringed', dayS: 'spin1', dayL: 'spin0', yearS: 'orb1', yearL: 'orb0', water: 'water', weak: 'size0', same: 'size1', strong: 'size2' }[w.k]);
define('workshop', (_, { root, finish }) => {
  lights(root, { sun: 2.9, sky: .9 });
  const cw = 1024, ch = 512, cv = document.createElement('canvas'); cv.width = cw; cv.height = ch; const x = cv.getContext('2d', { willReadFrequently: true });
  const map = new THREE.CanvasTexture(cv); map.colorSpace = THREE.SRGBColorSpace; map.anisotropy = 4; map.userData.keep = true;
  const st = S.stage.workshop, G = SHOP[st], wants = st > 1 ? order(st) : [], zone = Math.random() * 3 | 0; let lab = st === 5, tries = 0, miss = 0, busy = false;
  const look = { ring: '', moons: 0, day: null, year: null, lean: null, air: 0, size: 1 }, LEAN = [0, .41, 1.45], SIZE = [.72, 1, 1.28]; let p, base = [250, 246, 236], amt = { r: 0, y: 0, b: 0, w: 0 }, drew = false;
  const fill = c => { x.fillStyle = `rgb(${c.map(Math.round)})`; x.fillRect(0, 0, cw, ch); map.needsUpdate = true; }; fill(base);
  function build() { const old = p; p = makePlanet('mine', 1.5, { face: true, own: { map, ...look, ring: look.ring || null } }); p.userData.spin = 0; if (old) { p.userData.ball.rotation.copy(old.userData.ball.rotation); free(old); } p.userData.tilt.rotation.set(.12, 0, -.2); p.userData.face.visible = tab !== 'draw'; root.add(p); shape(); }
  /** Spin, lean, size and air of the planet, as chosen. */
  function shape() {
    const u = p.userData; u.spin = look.day === null || tab === 'draw' ? 0 : [.14, 1.7][look.day]; if (look.lean !== null) u.tilt.rotation.z = -LEAN[look.lean]; if (st === 5) p.scale.setScalar(SIZE[look.size]);
    if (st === 4 && !u.rod) { u.rod = new THREE.Mesh(new THREE.CylinderGeometry(.035, .035, 4.1, 12), new THREE.MeshBasicMaterial({ color: 0xffc62e })); u.tilt.add(u.rod); } if (u.rod) u.rod.visible = tab === 'lean';
    if (lab) { if (!u.air) p.add(u.air = halo(1.5)); u.air.userData.set(look.air); } else if (u.air) u.air.visible = false;
  }
  let far = 1;
  const cam = () => { const wide = W > H; camera.position.set(wide && paper ? .55 : 0, .3, fit(wide ? 7.6 : 5.6 * far, wide && paper ? 6.8 : 6.1)); camera.lookAt(wide && paper ? .55 : 0, wide ? -.62 : paper ? -1.3 : -.8, 0); camera.updateMatrixWorld(); };

  let tab = 'mix', pen = PENS[0], tool = 'brush', undo = [];
  const tabs = el(`<div class="tabs">${[['mix', 'drops', 'Mix'], ['draw', 'brush', 'Draw'], ['dress', 'ringed', 'Rings'], ...(st === 3 || st === 4 ? [['clock', 'clock', 'Day and year']] : []), ...(st === 4 ? [['lean', 'lean', 'Lean']] : [])].filter(q => st < 5 || q[0] !== 'mix').map(([k, i, t]) => `<button data-k="${k}" aria-label="${t}">${icon(i)}</button>`).join('')}</div>`);
  const tray = el('<div class="tray"></div>');
  const ok = el(`<button class="done" aria-label="Done">${icon('check')}</button>`, () => lab ? test() : send());
  const inset = el('<div class="inset" hidden></div>');       // the way around the Sun, the seasons, the thermometer
  const paper = wants.length ? el(`<div class="order${st === 4 ? ' text' : ''}">${wants.map(w => `<button class="line" data-k="${w.k}">${st === 4 ? ear : badge(w)}<span>${rich(w.t)}</span></button>`).join('')}</div>`) : null;
  // a phone held upright: the tools stand in a row right above the order, and the planet gets the room that is left
  const place = () => { const row = !!paper && st < 5 && W < 600 && W < H, y = row ? (tab === 'draw' ? tray : paper).getBoundingClientRect().top - 66 : 0; tabs.classList.toggle('low', row); tabs.style.top = row ? `${y}px` : ''; far = row ? Math.max(1, W * 3.4 / 5.6 / (y - 96)) : 1; camera.clearViewOffset(); cam();
    if (row) camera.setViewOffset(W, H, 0, (1 - new THREE.Vector3().project(camera).y) / 2 * H - (y + 92) / 2, W, H); };
  if (paper) new ResizeObserver(() => { if (paper.isConnected) place(); }).observe(paper);
  const readOrder = () => readAll(wants.map((w, i) => [paper.children[i], w.t]));
  if (paper) paper.onclick = e => { const b = e.target.closest('.line'); if (b && !busy) readAll([[b, wants.find(w => w.k === b.dataset.k).t]]); };
  const met = w => { const has = ['r', 'y', 'b'].filter(k => amt[k]).join(''); return w.c ? (w.c.endsWith('w') ? has === w.c[0] && amt.w > 0 : has === w.c) : w.m !== undefined ? look.moons === w.m : w.r !== undefined ? !!look.ring === !!w.r : w.d !== undefined ? look.day === w.d : w.y !== undefined ? look.year === w.y : w.s !== undefined ? look.lean === w.s : w.p !== undefined ? look.size === w.p : false; };
  const tick = () => { if (paper && st < 4) wants.forEach((w, i) => paper.children[i].classList.toggle('met', met(w))); };
  const spot = w => w.c ? ['mix', [...w.c].map(c => `[data-c=${c}]`).join()] : w.m !== undefined ? ['dress', `[data-m="${w.m}"]`] : w.r !== undefined ? ['dress', w.r ? '[data-r^="#"]' : '[data-r=""]'] : w.d !== undefined ? ['clock', `[data-day="${w.d}"]`] : w.y !== undefined ? ['clock', `[data-year="${w.y}"]`] : ['lean', `[data-lean="${w.s}"]`];
  let clue = null; const showClue = () => { layerOf().forEach(b => b.classList.remove('hint')); if (!clue) return; const [t, q] = spot(clue); tab === t ? tray.querySelectorAll(q).forEach(b => b.classList.add('hint')) : tabOf(t).classList.add('hint'); };
  const layerOf = () => [...tabs.children, ...tray.querySelectorAll('.hint')];
  tabs.onclick = e => { const b = e.target.closest('button'); if (b) { sfx.tap(); open(b.dataset.k); } };
  function open(k, silent) {
    tab = k; [...tabs.children].forEach(b => b.classList.toggle('on', b.dataset.k === k)); p.userData.face.visible = k !== 'draw';
    if (k === 'mix') { tray.innerHTML = POTS.map(([c, h, n]) => `<button class="pot" data-c="${c}" aria-label="${n}" style="--c:${h}"><svg viewBox="0 0 100 110"><path d="M14 34H86L80 96Q79 106 68 106H32Q21 106 20 96Z" fill="#FFF1D6"/><path d="M17 56H83L80 96Q79 106 68 106H32Q21 106 20 96Z" fill="var(--c)"/><ellipse cx="50" cy="32" rx="40" ry="14" fill="#E3C89B"/><ellipse cx="50" cy="32" rx="33" ry="10" fill="var(--c)"/></svg></button>`).join('') + `<button class="mini" data-c="0" aria-label="Start again">${icon('undo')}</button>`; if (!silent) say('Mix the paint! Which color do you like?'); }
    if (k === 'draw') { drawTray(); say('Pick a color. Now draw on the planet with your finger!'); }
    if (k === 'dress') { dressTray(); if (!silent) say('Tap a ring. Tap some moons!'); }
    if (k === 'clock' || k === 'lean') pickTray(); inset.hidden = !(k === 'clock' && look.year !== null || k === 'lean' && look.lean !== null); drawInset(); shape(); showClue(); if (paper) place();
  }
  const drawTray = () => { tray.innerHTML = [['brush', 'brush'], ['spot', 'spot'], ['stripe', 'stripe'], ['swirl', 'swirl'], ['star', 'star']].map(([t, i]) => `<button class="tool ${t === tool ? 'on' : ''}" data-t="${t}" aria-label="${t}">${icon(i)}</button>`).join('') + '<hr>' + PENS.map(c => `<button class="ink ${c === pen ? 'on' : ''}" data-p="${c}" aria-label="color" style="--c:${c}"></button>`).join('') + `<button class="mini" data-u="1" aria-label="Undo">${icon('undo')}</button>`; more(); };
  const more = () => tray.querySelector('[data-u]')?.classList.toggle('none', !undo.length);      // pale when there is nothing to take back
  const dressTray = () => { tray.innerHTML = RINGS.map(c => `<button class="tool ${c === look.ring ? 'on' : ''}" data-r="${c}" aria-label="${c ? 'ring' : 'no ring'}"><svg viewBox="0 0 100 100"><rect width="100" height="100" rx="26" fill="#12303f"/><circle cx="50" cy="50" r="22" fill="#9FB4BF"/>${c ? `<path d="M31 57Q10 70 16 75T63 61 84 27 69 42" fill="none" stroke="${c}" stroke-width="9" stroke-linecap="round" stroke-linejoin="round"/>` : ''}</svg></button>`).join('') + '<hr>' + [0, 1, 2, 3].map(n => `<button class="tool ${n === look.moons ? 'on' : ''}" data-m="${n}" aria-label="${n} moons"><svg viewBox="0 0 100 100"><rect width="100" height="100" rx="26" fill="#12303f"/><circle cx="50" cy="50" r="20" fill="#9FB4BF"/>${[[82, 26], [18, 34], [70, 86]].slice(0, n).map(([a, b]) => `<circle cx="${a}" cy="${b}" r="10" fill="#FFF1D6"/>`).join('')}</svg></button>`).join(''); };

  const TRAYS = { clock: [['day', ['spin0', 'spin1']], ['year', ['orb0', 'orb1']]], lean: [['lean', ['lean0', 'lean1', 'lean2']]], lab: [['air', ['air0', 'air1', 'air2']], ['size', ['size0', 'size1', 'size2']]] };
  const pickTray = () => { tray.innerHTML = TRAYS[lab ? 'lab' : tab].map(([n, l]) => l.map((i, v) => `<button class="tool wide ${look[n] === v ? 'on' : ''}" data-${n}="${v}" aria-label="${(SHOP[n === 'day' ? 'spin' : n === 'year' ? 'orbit' : n === 'lean' ? 'tilt' : n])[v]}">${icon(i)}</button>`).join('')).join('<hr>'); };
  function drawInset() {
    if (lab) { inset.className = 'inset orbit lab'; inset.innerHTML = `<b></b>${[0, 1, 2].map(z => `<u class="z${z}${z === zone ? ' on' : ''}"></u>`).join('')}`; }
    else if (tab === 'clock') { inset.className = 'inset orbit ' + (look.year ? 'fast' : 'slow'); inset.innerHTML = '<b></b><u class="on"></u>'; }
    else if (tab === 'lean') { inset.className = 'inset seasons s' + look.lean; inset.innerHTML = [['sun'], ['flower', 'sun', 'leaf', 'snow'], ['sun', 'snow']][look.lean ?? 0].map(i => `<i>${icon(i)}</i>`).join(''); }
  }
  tray.onclick = e => {
    const b = e.target.closest('button'); if (!b || busy) return; const d = b.dataset; if (clue) wait(0).then(() => { if (clue && met(clue)) clue = null; showClue(); }); wait(0).then(tick);
    if (d.c) pour(d.c, b);
    else if (d.t) { tool = d.t; sfx.tap(); drawTray(); }
    else if (d.p) { pen = d.p; sfx.tap(); drawTray(); }
    else if (d.u) back();
    else if (d.r !== undefined) { look.ring = d.r; build(); d.r ? sfx.snap() : sfx.wipe(); dressTray(); if (d.r) say('A beautiful ring!'); }
    else if (d.m) { look.moons = +d.m; build(); look.moons ? sfx.snap() : sfx.wipe(); dressTray(); say(['No moons.', 'One moon!', 'Two moons!', 'Three moons!'][d.m]); }
    else for (const [n, words] of [['day', 'spin'], ['year', 'orbit'], ['lean', 'tilt'], ['air', 'air'], ['size', 'size']]) if (d[n] !== undefined) {
      const was = look[n]; look[n] = +d[n]; pickTray(); if (n === 'year' || n === 'lean') { inset.hidden = false; drawInset(); }
      if (n === 'air') sfx.steam(); else sfx.whoosh();
      if (n === 'lean') { const u = p.userData.tilt.rotation, a = u.z, z = -LEAN[look.lean]; tween(700, k => u.z = a + (z - a) * k); } else if (n === 'size') { const a = SIZE[was], z = SIZE[look.size]; tween(450, k => p.scale.setScalar(a + (z - a) * k), ease.back); } else shape();
      say(SHOP[words][look[n]]);
    }
  };
  let mixing = 0, mixes = 0; const settle = () => { if (mixing) { mixing = 0; fill(base); } };
  function pour(c, b) {
    settle(); if (drew) keep();                       // mixing covers the drawing, but undo brings it back
    if (c === '0') amt = { r: 0, y: 0, b: 0, w: 0 }; else if (amt[c] < 4) amt[c]++;
    const from = base, to = mix(amt); base = to; drew = false; c === '0' ? sfx.wipe() : sfx.pour();
    if (c !== '0') { const q = b.getBoundingClientRect(), s = toScreen(p), n = el(`<i class="blob" style="left:${q.x + q.width / 2}px;top:${q.y}px;background:${POTS.find(o => o[0] === c)[1]}"></i>`); n.animate([{ transform: 'translate(-50%,-50%) scale(.4)' }, { transform: `translate(-50%,-50%) translate(${(s.x - q.x - q.width / 2) / 2}px,${(s.y - q.y) - 130}px) scale(1)`, offset: .55 }, { transform: `translate(-50%,-50%) translate(${s.x - q.x - q.width / 2}px,${s.y - q.y}px) scale(1.7)`, opacity: .3 }], { duration: 480, easing: 'ease-in-out' }).onfinish = () => n.remove(); }
    const my = mixing = ++mixes; wait(380).then(() => { if (mixing !== my) return; tween(500, k => { if (mixing === my) fill(from.map((n, i) => n + (to[i] - n) * k)); }).then(() => { if (mixing === my) mixing = 0; }); tween(500, k => p.scale.setScalar(1 + .07 * k), ease.hop); });
    const has = ['r', 'y', 'b'].filter(k => amt[k]).join(''); say(c === '0' ? 'A new start!' : c === 'w' ? (has ? 'White makes it lighter!' : 'White!') : has.length > 1 ? NAMES[has] : NAMES[c] + '!');
  }
  const keep = () => { undo.push([x.getImageData(0, 0, cw, ch), base, { ...amt }, drew]); if (undo.length > 30) undo.shift(); more(); };      // 2 MB each
  function back() { settle(); const u = undo.pop(); more(); if (!u) return sfx.soft(); sfx.wipe(); x.putImageData(u[0], 0, 0); base = u[1]; amt = u[2]; drew = u[3]; map.needsUpdate = true; }

  /* finger painting; the line follows the finger softly so it always looks smooth */
  let last = null, turning = false, sx = 0, sy = 0;
  const stretch = v => Math.min(4, 1 / Math.max(.2, Math.cos((v - .5) * Math.PI)));
  function stamp(u, v, f) { for (const o of [-1, 0, 1]) { x.save(); x.translate((u + o) * cw, (1 - v) * ch); x.scale(stretch(v), 1); f(); x.restore(); } }
  function mark(uv) {
    const { x: u, y: v } = uv; x.fillStyle = x.strokeStyle = pen; x.lineCap = x.lineJoin = 'round';
    if (tool === 'brush') {
      const a = last ?? uv; let du = u - a.x; if (du > .5) du -= 1; if (du < -.5) du += 1; const n = Math.max(1, Math.ceil(Math.hypot(du * cw, (v - a.y) * ch) / 3));
      for (let i = 1; i <= n; i++) stamp(a.x + du * i / n, a.y + (v - a.y) * i / n, () => { x.beginPath(); x.arc(0, 0, 8.5, 0, 7); x.fill(); }); last = uv.clone(); sfx.brush(sx, sy);
    } else if (tool === 'stripe') { x.beginPath(); const y0 = (1 - v) * ch; for (let i = 0; i <= 64; i++) x.lineTo(i / 64 * cw, y0 - 17 + Math.sin(i / 64 * 6.283 * 4) * 5); for (let i = 64; i >= 0; i--) x.lineTo(i / 64 * cw, y0 + 17 + Math.sin(i / 64 * 6.283 * 3) * 5); x.fill(); }
    else if (tool === 'spot') stamp(u, v, () => { x.beginPath(); x.arc(0, 0, 40, 0, 7); x.fill(); x.globalAlpha = .22; x.fillStyle = '#000'; x.beginPath(); x.arc(4, 4, 29, 0, 7); x.fill(); x.globalAlpha = 1; });
    else if (tool === 'swirl') stamp(u, v, () => { x.lineWidth = 9; x.beginPath(); for (let i = 0; i < 60; i++) { const a = i * .24, r = 3 + i * .8; x.lineTo(Math.cos(a) * r * 1.2, Math.sin(a) * r * .8); } x.stroke(); });
    else stamp(u, v, () => { x.lineWidth = 8; x.beginPath(); for (let i = 0; i < 10; i++) { const a = i * Math.PI / 5 - Math.PI / 2, r = i % 2 ? 19 : 40; x.lineTo(Math.cos(a) * r, Math.sin(a) * r); } x.closePath(); x.fill(); x.stroke(); });
    if (tool === 'stripe') sfx.wipe(); else if (tool !== 'brush') sfx.stamp(); map.needsUpdate = true; drew = true;
  }
  const uvAt = (a, b) => cast(a, b, p.userData.ball, false)?.uv;

  /** The lab: guess first, then see what the water really does. */
  async function test() {
    if (busy) return; busy = true; const real = waterIs(zone, look.air), box = el(`<div class="whys guess">${['ice', 'water', 'steam'].map(k => `<button class="why" data-g="${k}">${icon(k)}<span>${tr(k)}</span></button>`).join('')}</div>`); tray.classList.add('away'); say(SHOP.guess);
    const g = await new Promise(res => { box.onclick = e => { const b = e.target.closest('button'); if (b) { sfx.tap(); res(b.dataset.g); } }; }); box.remove();
    document.querySelector('.thermo')?.remove(); const deg = degrees(zone, look.air), t = el(`<div class="thermo"><i></i><b>0</b></div>`), goal = land(cw, ch, real); ({ ice: sfx.ice, water: sfx.water, steam: sfx.boil })[real]();
    let done = 0; await tween(1700, k => { const a = (k - done) / Math.max(.001, 1 - done); done = k; x.globalAlpha = Math.min(1, Math.max(0, a)); x.drawImage(goal, 0, 0); x.globalAlpha = 1; map.needsUpdate = true; t.querySelector('b').textContent = Math.round(deg * k) + '°'; t.style.setProperty('--t', Math.max(4, Math.min(100, (deg * k + 70) / 2.8)) + '%'); }, ease.line);
    if (g === real) { sfx.yay(); burst(W / 2, H * .4, 20); } await say(`${g === real ? SHOP.right : SHOP.look} ${SHOP[real]}`); const w = wants[1];
    if (real === 'water') paper.children[0].classList.add('met'); paper.children[1].classList.toggle('met', met(w));
    if (real === 'water' && met(w)) {
      sfx.yay(); burst(W / 2, H * .4, 30); await say(SHOP.perfect); t.remove(); lab = busy = false; paper.remove(); inset.hidden = true; tray.classList.remove('away'); tabs.hidden = false; drew = true; note('workshop', miss); open('draw'); return;
    }
    miss++; tray.classList.remove('away'); busy = false;
    if (real !== 'water') say(SHOP.change); else if (await say(SHOP.check)) readAll([[paper.children[1], w.t]]);
  }
  let sent = false;
  async function send() {
    if (sent || busy) return; const no = st < 5 && wants.find(w => !met(w));
    if (no && tries < 4) { tries++; miss++; sfx.soft(); const l = paper.querySelector(`[data-k=${no.k}]`); l.classList.add('look'); wait(5000).then(() => l.classList.remove('look')); if (tries > 1) clue = no; showClue(); if (await say(SHOP.check)) readAll([[l, no.t]]); return; }
    sent = true; settle(); clue = null; if (wants.length && st < 5) { note('workshop', miss); paper.remove(); if (!no) { sfx.yay(); burst(W / 2, H * .4, 24); await say(SHOP.perfect); } } inset.remove();
    if (p.userData.rod) p.userData.rod.visible = false; tabs.remove(); tray.remove(); ok.remove(); helpB.remove(); p.userData.setFace(true); p.userData.face.userData.s.talk = true;
    const small = document.createElement('canvas'); small.width = 512; small.height = 256; small.getContext('2d').drawImage(cv, 0, 0, 512, 256);
    S.mine.push({ id: 'm' + Date.now(), img: small.toDataURL('image/jpeg', .82), ring: look.ring, moons: look.moons, ...(st > 2 ? { day: look.day, year: look.year, lean: look.lean } : {}), ...(st === 5 ? { size: look.size } : {}) }); while (S.mine.length > 12) S.mine.shift(); while (!save() && S.mine.length > 1) S.mine.shift();
    sfx.yay(); burst(W / 2, H * .4, 34); p.userData.spin = .8; await say('Wow! You made a new planet!'); sfx.arrive();
    say('Off it goes, into your sky!'); await tween(1700, k => { p.position.set(5 * k, 3.4 * k, -26 * k); }, t => t * t); await wait(900); finish({ mine: true });
  }
  const tabOf = k => tabs.querySelector(`[data-k=${k}]`);
  async function teach() {
    if (busy || sent) return;
    if (st > 1 && (st < 5 || lab)) {
      if (st < 5) open('mix', true); const o = () => [mid(paper)], pots = () => [...tray.querySelectorAll('.pot')].slice(0, 3).map(mid), d = () => [mid(ok)];
      const at = [, , [o, () => [...paper.children].map(mid), pots, d], [o, pots, () => [mid(tabOf('clock'))], d], [o, () => [...paper.children].map(mid), () => [mid(tabOf('lean'))], o], [null, o, () => [...tray.querySelectorAll('.tool')].map(mid), d]][st];
      await guide(G.guide.map((say, i) => ({ say, at: at[i] }))); if (lab && !await say([SHOP.near, SHOP.middle, SHOP.away][zone])) return; if (st !== 4) readOrder(); return;
    }
    if (st === 5) return open(tab); open('mix', true);
    await guide([{ say: "Let's make your own planet!" }, { say: 'First, tap the paint to mix colors.', at: () => [...tray.querySelectorAll('.pot')].slice(0, 3).map(mid) }, { say: 'Next, tap the brush, and draw with your finger.', at: () => [mid(tabOf('draw'))] },
      { say: 'Then tap this one, to add rings and moons.', at: () => [mid(tabOf('dress'))] }, { say: 'When you finish, tap the red button.', at: () => [mid(ok)] }, { say: 'Your turn!' }]);
    say('Mix the paint! Which color do you like?');
  }
  build(); place(); if (lab) { tab = 'lab'; tabs.hidden = true; inset.hidden = false; drawInset(); pickTray(); x.drawImage(land(cw, ch, 'dry'), 0, 0); map.needsUpdate = true; } teach(); const helpB = helpButton(teach);
  return {
    resize: place,
    down(a, b) { last = null; sx = a; sy = b; const uv = tab === 'draw' && uvAt(a, b); turning = !uv; if (uv) { settle(); keep(); mark(uv); } },
    move(a, b, dx, dy) { if (turning) { const r = p.userData.ball.rotation, k = 1 / (pxPer(p.position) * 1.5); r.y += dx * k; r.x = Math.max(-.9, Math.min(.9, r.x + dy * k)); return; } if (tool !== 'brush') return; sx += (a - sx) * .55; sy += (b - sy) * .55; const uv = uvAt(sx, sy); if (uv) mark(uv); else last = null; },
    up() { last = null; }, update(dt, t) { cam(); p.userData.tick(dt, t); },
    dispose() { map.dispose(); },
  };
});
