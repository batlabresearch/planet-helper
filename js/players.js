// Who is playing: planets to tap on the start screen, and the form that makes or changes an ID. The form is for the parent, so it is in Korean.
import { S, players, me, peek, before, add, rename, setStage, MOST } from './store.js';
import { PLANETS, BY } from './data.js';
import { AGES } from './stages.js';
import { PIC } from './models.js';
import { say, loadMore } from './voice.js';
import { sfx, unlock } from './sfx.js';
import { icon } from './icons.js';
import { holdButton } from './parent.js';

const box = document.getElementById('players');
export const esc = t => t.replace(/[&<>"']/g, c => `&#${c.charCodeAt()};`);
export const clear = () => { box.replaceChildren(); };

/** enter(player): somebody wants to play. more(): the parent held the plus sign. */
export function drawList(enter, more) {
  const n = players.length, all = n + (n < MOST);
  box.innerHTML = `<div class="wholist ${all > 3 ? 'many' : ''}" style="--n:${all > 5 ? Math.ceil(all / 2) : all}">${players.map((p, i) => `<button class="who ${p === me ? 'last' : ''}" data-i="${i}"><span><img src="${PIC[p.pic] ?? ''}" alt=""><i>${icon('play')}</i></span><b>${esc(p.name)}</b><small>${icon('star')}${peek(p).stars}</small></button>`).join('')}${n < MOST ? `<button class="who plus" aria-label="새 아이디 만들기. 1.5초 동안 누르세요"><span>${icon('plus')}</span><b>새 아이디</b><small>꾹 누르기</small></button>` : ''}</div>`;
  box.querySelectorAll('[data-i]').forEach(b => { b.onclick = () => enter(players[+b.dataset.i]); });
  const plus = box.querySelector('.plus'); if (plus) holdButton(plus, more);
}

/** player: the ID to change, or null for a new one. done(player), cancel(). */
export function drawForm(player, done, cancel) {
  const taken = new Set(players.filter(p => p !== player).map(p => p.pic)), old = !player && before(), now = [...new Set(Object.values(S.stage))]; let pic = player?.pic ?? '', age = old ? (now.length === 1 ? now[0] : 0) : 1;
  box.innerHTML = `<div class="join" lang="ko"><h2>${player ? '아이디 고치기' : '아이디 만들기'}</h2>
    <input id="j-name" maxlength="10" placeholder="이름이나 별명 (10자까지)" aria-label="아이디" autocomplete="off" autocapitalize="off" spellcheck="false" enterkeyhint="done">
    <h3>내 행성 고르기</h3><div class="pics">${PLANETS.map(p => `<button type="button" data-p="${p.id}" aria-label="${BY[p.id].ko}" ${taken.has(p.id) ? 'disabled' : ''}><img src="${PIC[p.id]}" alt=""></button>`).join('')}</div>
    ${player ? '' : `<h3>나이</h3><div class="ages">${AGES.map((t, i) => `<button type="button" data-a="${i + 1}">${t}</button>`).join('')}</div><p>나이에 맞는 놀이가 나옵니다. 부모 화면에서 언제든 바꿀 수 있습니다.${old ? ` <strong>지금까지 모은 별 ${S.stars}개와 카드, 정거장은 이 아이디로 이어집니다.</strong>` : ''}</p>`}
    <p class="no" role="alert"></p><footer>${player || players.length ? '<button type="button" class="stop">취소</button>' : ''}<button type="button" class="go">${player ? '저장' : '시작하기'}</button></footer></div>`;
  const f = box.firstElementChild, name = f.querySelector('#j-name'), no = f.querySelector('.no'); name.value = player?.name ?? '';
  const mark = () => { f.querySelectorAll('[data-p]').forEach(b => b.setAttribute('aria-pressed', b.dataset.p === pic)); f.querySelectorAll('[data-a]').forEach(b => b.setAttribute('aria-pressed', +b.dataset.a === age)); };
  const stop = t => { no.textContent = t; sfx.soft(); no.scrollIntoView({ block: 'nearest' }); };
  function ok() {
    const n = name.value.replace(/\s+/g, ' ').trim(); if (!n) { stop('아이디를 써 주세요.'); return name.focus(); }
    if (players.some(p => p !== player && p.name.toLowerCase() === n.toLowerCase())) { stop('이미 있는 아이디입니다. 다른 이름을 써 주세요.'); return name.focus(); }
    if (!pic) return stop('행성을 하나 골라 주세요.');
    if (player) { rename(player, n, pic); return done(player); }
    const p = add(n, pic); if (age) for (const k in S.stage) setStage(k, age); done(p);
  }
  f.onclick = e => {
    const b = e.target.closest('button'); if (!b) return; unlock(); no.textContent = '';
    if (b.dataset.p) { pic = b.dataset.p; mark(); sfx.tap(); say(`{${pic}}!`); } else if (b.dataset.a) { age = +b.dataset.a; if (age > 1) loadMore(); mark(); sfx.tap(); } else if (b.className === 'stop') cancel(); else ok();
  };
  name.onkeydown = e => { if (e.key === 'Enter' && !e.isComposing) name.blur(); }; name.oninput = () => { no.textContent = ''; }; mark();
}
