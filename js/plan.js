// Rocket, stage 4 (age 6): put arrows in the right order, then watch the plan run step by step.
import { el, wait, burst, flag } from './world.js';
import { PIC } from './models.js';
import { say } from './voice.js';
import { sfx } from './sfx.js';
import { S } from './store.js';
import { icon } from './icons.js';
import { guide, mid } from './guide.js';
import { LAUNCH } from './stages.js';
import { shuffle } from './data.js';

const D = { up: [0, -1, 0], right: [1, 0, 90], down: [0, 1, 180], left: [-1, 0, 270] }, MOST = 12;
/** Shortest way around the rocks, or null. */
function way(c, r, rocks, a, z) {
  const key = (x, y) => y * c + x, from = new Map([[key(...a), null]]), q = [a];
  for (const [x, y] of q) {
    if (x === z[0] && y === z[1]) { const p = []; for (let k = key(x, y); from.get(k); k = from.get(k)[0]) p.unshift(from.get(k)[1]); return p; }
    for (const d in D) { const nx = x + D[d][0], ny = y + D[d][1], k = key(nx, ny); if (nx < 0 || ny < 0 || nx >= c || ny >= r || rocks.has(k) || from.has(k)) continue; from.set(k, [key(x, y), d]); q.push([nx, ny]); }
  }
  return null;
}
export function makeMap(hard) {
  const [c, r, n, least, bends] = hard ? [6, 4, 8, 7, 3] : [5, 3, 4, 5, 1];
  for (; ;) {
    const a = [0, Math.random() * r | 0], z = [c - 1, Math.random() * r | 0], free = Array.from({ length: c * r }, (_, i) => i).filter(i => i !== a[1] * c && i !== z[1] * c + c - 1);
    const rocks = new Set(shuffle(free).slice(0, n)), p = way(c, r, rocks, a, z); if (p && p.length >= least && p.length <= 10 && p.filter((d, i) => i && d !== p[i - 1]).length >= bends) return { c, r, a, z, rocks, p };
  }
}

export function planGame({ dest, fail, done }) {
  const G = LAUNCH[4]; let map, plan = [], round = 0, busy = false, bad = 0, help = false, over = false, idle = 0;
  const box = el(`<div class="board plan"><div class="map"></div><ol class="steps"></ol><div class="pad">${Object.keys(D).map(d => `<button class="go-${d}" data-d="${d}" aria-label="${d}">${icon('arrow')}</button>`).join('')}<button class="mini" data-u="1" aria-label="Take the last arrow away">${icon('undo')}</button><button class="done" data-g="1" aria-label="Go">${icon('play')}</button></div></div>`);
  const grid = box.querySelector('.map'), steps = box.querySelector('.steps'), pad = box.querySelector('.pad'); let ship;
  const cell = ([x, y]) => grid.children[y * map.c + x], turn = d => D[d][2];
  const put = ([x, y], deg = 45) => { ship.style.transform = `translate(${x * 100}%,${y * 100}%) rotate(${deg}deg)`; };
  function setup() {
    map = makeMap(round > 0); plan = []; help = false; bad = 0; box.style.setProperty('--cols', map.c); box.style.setProperty('--rows', map.r);
    grid.innerHTML = Array.from({ length: map.c * map.r }, (_, i) => `<div class="${map.rocks.has(i) ? 'rock' : ''}">${map.rocks.has(i) ? icon('rocky') : i === map.z[1] * map.c + map.z[0] ? `<img src="${PIC[dest]}" alt="">` : ''}</div>`).join('') + `<img class="ship" src="${PIC['rocket' + S.rocket]}" alt="">`;
    ship = grid.lastElementChild; ship.style.transition = 'none'; put(map.a); void ship.offsetWidth; ship.style.transition = ''; draw();
  }
  function draw(now = -1, wrong = -1) {
    steps.innerHTML = Array.from({ length: Math.max(plan.length, Math.min(MOST, map.p.length + 1)) }, (_, i) => `<li data-i="${i}" class="${plan[i] ? 'on' : ''}${i === now ? ' now' : ''}${i === wrong ? ' wrong' : ''}">${plan[i] ? `<span style="rotate:${turn(plan[i])}deg">${icon('arrow')}</span>` : ''}</li>`).join('');
    grid.querySelectorAll('.dot').forEach(e => e.classList.remove('dot')); if (!help) return;
    let [x, y] = map.a; for (const d of plan) { x += D[d][0]; y += D[d][1]; if (x < 0 || y < 0 || x >= map.c || y >= map.r) break; cell([x, y]).classList.add('dot'); if (map.rocks.has(y * map.c + x)) break; }
  }
  async function run() {
    if (!plan.length) return say(G.idle); busy = true; let [x, y] = map.a, end = 'short', i = 0;
    for (; i < plan.length; i++) {
      const d = plan[i], nx = x + D[d][0], ny = y + D[d][1], out = nx < 0 || ny < 0 || nx >= map.c || ny >= map.r, rock = !out && map.rocks.has(ny * map.c + nx); draw(i);
      put([x, y], turn(d)); await wait(140); if (out || rock) { put([x + D[d][0] * .42, y + D[d][1] * .42], turn(d)); sfx.jet(); await wait(240); sfx.clank(); put([x, y], turn(d) + 25); end = rock ? 'rock' : 'off'; break; }
      sfx.jet(); put([x = nx, y = ny], turn(d)); await wait(430); if (x === map.z[0] && y === map.z[1]) { end = 'good'; break; }
    }
    if (end === 'good') {
      const q = mid(cell(map.z)); sfx.yay(); burst(q.x, q.y, 24); await say(G.good); if (round++) { over = true; box.remove(); return done(); }
      await say(G.again); setup(); busy = false; idle = 0; return say(G.idle);
    }
    fail(); bad++; draw(-1, end === 'short' ? -1 : i); await say(G[end]); await wait(200); put(map.a); draw(-1, end === 'short' ? -1 : i);
    if (bad === 2) { help = true; draw(); await say(G.dots); } busy = false; idle = 0;
  }
  pad.onclick = e => {
    const b = e.target.closest('button'); if (!b || busy) return; idle = 0; const { d, u, g } = b.dataset;
    if (g) { sfx.tap(); return run(); }
    if (u) { sfx.wipe(); plan.pop(); } else if (plan.length < MOST) { sfx.snap(); plan.push(d); } else return sfx.soft(); draw();
  };
  steps.onclick = e => { const l = e.target.closest('.on'); if (!l || busy) return; idle = 0; sfx.wipe(); plan.splice(+l.dataset.i, 1); draw(); };      // a tap on an arrow takes it out of the plan
  setup();
  return {
    async teach() {
      if (over || busy) return; busy = true; const rocks = [...grid.querySelectorAll('.rock')].slice(0, 3);
      await guide(G.guide.map((say, i) => ({ say, at: [null, () => [mid(ship), mid(cell(map.z))], () => [...pad.querySelectorAll('[data-d]')].map(mid), () => rocks.map(mid), () => [mid(pad.querySelector('.done'))]][i], how: i === 1 ? 'drag' : 'tap' })));
      busy = false; idle = 0; say(G.idle);
    },
    update(dt) { if (busy || over || flag.guide) return; idle += dt; if (idle > 14) { idle = 0; say(plan.length ? G.guide[4] : G.idle); } },
    get map() { return map; },
  };
}
