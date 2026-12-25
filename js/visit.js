// Talking with today's planet between the missions, and the prize at the end.
import { define, camera, fit, tween, wait, ease, el, burst, W, H } from './world.js';
import { makePlanet, lights, PIC } from './models.js';
import { say } from './voice.js';
import { sfx } from './sfx.js';
import { S, save, day, earn } from './store.js';
import { BY, pick } from './data.js';
import { TALK } from './stages.js';
import { icon } from './icons.js';
const GAME = { bath: ['sponge', 'Planet bath'], post: ['mail', 'Planet mail'], workshop: ['paint', 'Make a planet'] };

define('visit', ({ mode }, { root, finish }) => {
  lights(root, { sun: 3, sky: .8 }); const d = day(), id = d.planet;
  const p = makePlanet(id, 1.5, { face: true, moon: true }); root.add(p); p.userData.face.userData.s.talk = true;
  const wide = () => W > H; let side = 0;
  const big = id === 'saturn' ? .74 : 1, cam = () => { camera.position.set(0, .2, fit(7.8, 5.6)); camera.lookAt(0, -.25, 0); p.position.x = wide() ? -2.1 * side : 0; p.position.y = wide() ? 0 : 1.1 * side; };
  const done = mode === 'hello' ? 1 : mode === 'choose' ? 2 : 3;
  el(`<div class="goal">${[1, 2, 3].map(i => `<span class="${i <= done ? 'on' : ''}">${icon('star')}</span>`).join('')}</div>`);
  p.scale.setScalar(.001); tween(700, k => p.scale.setScalar(Math.max(.001, k * big)), ease.back);
  const picks = list => { const b = el(`<div class="picks">${list.map(k => `<button data-k="${k}" aria-label="${GAME[k][1]}">${icon(GAME[k][0])}</button>`).join('')}</div>`); b.onclick = e => { const q = e.target.closest('button'); if (q) { sfx.yay(); finish(q.dataset.k); } }; tween(600, k => { side = k; }); };
  (async () => {
    await wait(700);
    if (mode === 'hello') { await say(`Hello! I am {${id}}. ${S.stage.talk > 1 ? pick(TALK[S.stage.talk][id]) : BY[id].facts[0]} ${d.game === 'bath' ? 'My friends are very dirty. Can you wash them?' : 'I have some letters. Can you bring them to my friends?'}`); picks([d.game]); say('Tap the picture to start!'); }
    if (mode === 'choose') { sfx.ding(); picks([d.game === 'bath' ? 'post' : 'bath', 'workshop']); say(`Thank you! What do you want to do next? You choose!`); }
    if (mode === 'prize') {
      sfx.yay(); burst(W / 2, H * .4, 40); const had = S.cards[id] ?? 0, n = Math.min(3, had + 1), fact = had < 3 ? BY[id].facts[n - 1] : pick(BY[id].facts); S.cards[id] = n; const got = earn(2); S.visits++; d.step = 4; save(); document.dispatchEvent(new Event('stars'));
      tween(600, k => { side = k; });
      const c = el(`<div class="prize"><div class="card big"><div class="pic"><img src="${PIC[id]}" alt=""></div><b>${BY[id].en}</b><span><i lang="ko">${BY[id].ko}</i><i lang="zh-CN">${BY[id].zh}</i></span><em>${[1, 2, 3].map(i => `<u class="${i <= n ? 'on' : ''}">${icon('star')}</u>`).join('')}</em></div><button class="done" aria-label="Go to the station">${icon('station')}</button></div>`); c.querySelector('button').onclick = () => { sfx.tap(); finish('station'); };
      await say(`You did it! Here is my card. {${id}}! ${fact}`); say(got ? 'You have new stars! Tap the button to go to your space station!' : 'Tap the button to go to your space station!');
    }
  })();
  return { resize: cam, tap() { sfx.boing(); tween(420, k => p.scale.setScalar(big * (1 + .08 * k)), ease.hop); }, move(x, y, dx) { p.userData.ball.rotation.y += dx * .009; }, update(dt, t) { cam(); p.userData.tick(dt, t); } };
});
