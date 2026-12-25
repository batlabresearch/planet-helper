// Rocket, stage 5 (age 7): guess how much fuel is needed, try it, read the list of tries, and find the answer.
import { el, wait, burst, flag } from './world.js';
import { PIC } from './models.js';
import { say } from './voice.js';
import { sfx } from './sfx.js';
import { S } from './store.js';
import { icon } from './icons.js';
import { guide, mid } from './guide.js';
import { LAUNCH } from './stages.js';
import { name3 } from './cards.js';
import { pick } from './data.js';

const TOP = 40, MOST = 20;
// Lifting something costs as much energy as the pull is strong: 0.4 on Mars, 1 on Earth. So the same tank lifts the rocket 5 steps on Mars and 2 steps on Earth.
const PLACE = { mars: { up: 5, goals: [15, 20, 25, 30], end: 'weak' }, earth: { up: 2, goals: [16, 18, 20, 22, 24, 26, 28, 30], end: 'strong' } };

export function fuelGame({ fail, done }) {
  const G = LAUNCH[5]; let id = 'mars', goal = 0, tanks = 1, tries = [], busy = false, over = false, idle = 0;
  const box = el(`<div class="board fuel"><div class="sky"><div class="marks">${Array.from({ length: TOP / 5 + 1 }, (_, i) => `<i style="bottom:${i * 12.5}%">${i * 5}</i>`).join('')}</div><div class="goalring"><b></b></div><img class="land" alt=""><img class="ship" src="${PIC['rocket' + S.rocket]}" alt=""></div>
    <div class="desk"><p class="n3 where"></p><div class="choose"><button class="mini" data-a="-1" aria-label="Less fuel">${icon('minus')}</button><span class="much">${icon('tank')}<b></b></span><button class="mini" data-a="1" aria-label="More fuel">${icon('plus')}</button><button class="done" data-g="1" aria-label="Go">${icon('play')}</button></div><ol class="tries"></ol></div></div>`);
  const $ = q => box.querySelector(q), ship = $('.ship'), up = h => { ship.style.bottom = `${h / TOP * 100}%`; };
  const draw = () => { $('.much b').textContent = tanks; $('.tries').innerHTML = tries.map(([t, h], i) => `<li class="${h === goal ? 'good' : ''}${i === tries.length - 1 ? ' last' : ''}">${icon('tank')}<b>${t}</b><span>${icon('arrow')}</span><b>${h > TOP ? TOP + '+' : h}</b><em><i style="width:${Math.min(100, h / TOP * 100)}%"></i><u style="left:${goal / TOP * 100}%"></u></em></li>`).join(''); };
  function setup(where) {
    id = where; goal = pick(PLACE[id].goals); tanks = 1; tries = []; $('.where').innerHTML = name3(id); $('.land').src = PIC[id]; $('.goalring').style.bottom = `${goal / TOP * 100}%`; $('.goalring b').textContent = goal;
    ship.style.transition = 'none'; up(0); draw();
  }
  async function go() {
    busy = true; const h = tanks * PLACE[id].up, high = Math.min(h, TOP * 1.25); sfx.fuel(); await wait(700); sfx.hop();
    ship.classList.add('fire'); ship.style.transition = `bottom ${900 + high * 22}ms cubic-bezier(.2,.6,.3,1)`; up(high); await wait(950 + high * 22); ship.classList.remove('fire'); tries.push([tanks, h]); if (tries.length > 5) tries.shift(); draw();
    if (h === goal) {
      const q = mid($('.goalring')); sfx.yay(); burst(q.x, q.y, 26); await say(`${G.good} ${G[PLACE[id].end]}`);
      if (id === 'mars') { await say(G.next); setup('earth'); busy = false; idle = 0; return say(`${G.where.earth} ${G.idle}`); }
      over = true; box.remove(); return done();
    }
    if (tries.length > 3) fail(); sfx.fall(); ship.style.transition = 'bottom 1000ms cubic-bezier(.5,0,.9,.5)'; up(0); say(h < goal ? G.low : G.high); await wait(1000); sfx.thud(); busy = false; idle = 0;
    if (tries.length > 2 && tries.length % 2) { await wait(1500); if (!busy) say(G.list); }
  }
  box.onclick = e => { const b = e.target.closest('button'); if (!b || busy) return; idle = 0; if (b.dataset.g) { sfx.tap(); return go(); } const n = Math.max(1, Math.min(MOST, tanks + +b.dataset.a)); if (n === tanks) return sfx.soft(); tanks = n; sfx.snap(); draw(); };
  setup('mars');
  return {
    async teach() {
      if (over || busy) return; busy = true; const at = [() => [mid(ship), mid($('.goalring'))], () => [mid($('.much'))], () => [...box.querySelectorAll('.mini')].map(mid), () => [mid($('.done'))], () => [mid($('.tries'))]];
      await guide(G.guide.map((say, i) => ({ say, at: at[i], how: i ? 'tap' : 'drag' }))); busy = false; idle = 0; say(`${G.where[id]} ${G.idle}`);
    },
    update(dt) { if (busy || over || flag.guide) return; idle += dt; if (idle > 15) { idle = 0; say(tries.length > 1 ? G.list : G.idle); } },
    get answer() { return goal / PLACE[id].up; },
  };
}
