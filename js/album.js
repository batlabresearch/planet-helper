// Planet cards. Each finished day opens one more fact of that planet.
import { define, camera, el } from './world.js';
import { PIC } from './models.js';
import { say } from './voice.js';
import { sfx } from './sfx.js';
import { S } from './store.js';
import { PLANETS } from './data.js';
import { icon } from './icons.js';
define('album', () => {
  camera.position.set(0, 0, 10); camera.lookAt(0, 0, 0);
  const g = el(`<div class="album">${PLANETS.map(p => { const n = S.cards[p.id] ?? 0; return `<button class="card ${n ? '' : 'dark'}" data-id="${p.id}"><div class="pic"><img src="${PIC[p.id]}" alt=""></div><b>${p.en}</b><span><i lang="ko">${p.ko}</i><i lang="zh-CN">${p.zh}</i></span><em>${[1, 2, 3].map(i => `<u class="${i <= n ? 'on' : ''}">${icon('star')}</u>`).join('')}</em></button>`; }).join('')}</div>`);
  g.onclick = e => { const b = e.target.closest('button'); if (!b) return; const p = PLANETS.find(q => q.id === b.dataset.id), n = S.cards[p.id] ?? 0; sfx.card(); g.querySelector('.now')?.classList.remove('now'); b.classList.add('now'); say(n ? `{${p.id}}! ${p.facts.slice(0, n).join(' ')}` : `{${p.id}}! Help me to get my card!`); };
  say('These are your planet cards! Tap a card.'); return {};
});
