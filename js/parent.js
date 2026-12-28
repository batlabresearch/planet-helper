// Parent screen (Korean, never read aloud). Opens by holding the gear.
import { S, save, day, timeUp, setStage, easy, grown, players, me, peek, use, remove, MOST } from './store.js';
import { PIC } from './models.js';
import { esc } from './players.js';
import { AGES, ABOUT } from './stages.js';
import { sample, loadMore } from './voice.js';
import { unlock } from './sfx.js';
import { hub, toMarket, face } from './hub.js';
import { icon } from './icons.js';
import { langRows, langTap } from './lang.js';
const dlg = document.getElementById('parent');
const seg = (id, list, val) => `<div class="seg" id="${id}" role="group">${list.map(([v, t]) => `<button type="button" data-v="${v}" aria-pressed="${v === val}">${t}</button>`).join('')}</div>`;
const FINE = { launch: ['카운트다운 시작 수', [5, 7, 10]], bath: ['보기 수', [2, 3, 4]], post: ['행성 수', [3, 4, 6]] };       // small steps inside age 3
/** on: change() after closing, form(player or null) to make or change an ID, list() to choose who plays. */
export function openParent(on) {
  let next = null;
  const draw = () => {
    const d = day(), all = AGES.findIndex((_, i) => Object.keys(ABOUT).every(k => S.stage[k] === i + 1)) + 1;
    dlg.innerHTML = `<div class="sheet"><header><h2>부모 화면</h2><button type="button" id="p-close" aria-label="닫기">닫기</button></header>
    <section><h3>아이디</h3>${hub ? `<div class="ids"><div class="id on"><img src="${face(me, PIC[me.pic])}" alt=""><b>${esc(me.name)}</b><small>별 ${S.stars}개</small><span><button type="button" id="p-market">아이디 바꾸기</button></span></div></div><p>아이디는 Rabbit Market에서 한 번에 만들고 고칩니다. 공룡, 행성, 무지개 앱이 같은 아이디를 씁니다. <strong>아래 설정은 이 아이디에만 적용됩니다.</strong></p>` : `<div class="ids">${players.map((p, i) => `<div class="id ${p === me ? 'on' : ''}"><img src="${PIC[p.pic] ?? ''}" alt=""><b>${esc(p.name)}</b><small>별 ${peek(p).stars}개</small><span>${p === me ? '<em>사용 중</em>' : `<button type="button" data-id="${i}" data-do="use">바꾸기</button>`}<button type="button" data-id="${i}" data-do="edit">고치기</button><button type="button" data-id="${i}" data-do="cut">지우기</button></span></div>`).join('')}</div>
    ${players.length < MOST ? '<button type="button" id="p-new">새 아이디 만들기</button>' : ''}<p>별, 카드, 정거장, 만든 행성, 단계, 사용 시간이 아이디마다 따로 저장됩니다. 이 기기에만 저장되고 다른 기기로 옮겨지지 않습니다. <strong>아래 설정은 사용 중인 아이디에만 적용됩니다.</strong></p>`}</section>
    <section><h3>하루 사용 시간</h3>${seg('p-limit', [[10, '10분'], [15, '15분'], [20, '20분'], [30, '30분'], [0, '제한 없음']], S.limit)}<p>오늘 ${Math.round(d.used / 60)}분 썼습니다. 시간이 되어도 하던 놀이와 하루 미션은 마친 뒤 행성들이 잠듭니다. 잠든 뒤에 시간을 늘리면 이어서 놀 수 있습니다.</p></section>
    <section><h3>나이별 단계</h3>${seg('p-age', AGES.map((t, i) => [i + 1, t]), all)}<p>나이를 누르면 놀이가 모두 그 단계로 바뀝니다. 놀이마다 따로 고를 수도 있습니다. 단계를 바꿔도 별, 카드, 정거장은 그대로 남습니다.</p>
    ${Object.entries(ABOUT).map(([k, [name, list]]) => `<div class="game"><div class="row"><span>${name}</span>${seg('s-' + k, list.map((_, i) => [i + 1, `${i + 3}세`]), S.stage[k])}</div><p>${list[S.stage[k] - 1]}</p>${easy(k) ? `<p class="up">최근 세 번을 거의 틀리지 않았습니다. 만 ${S.stage[k] + 3}세 단계로 올려 볼 만합니다.</p>` : ''}${FINE[k] && S.stage[k] === 1 ? `<div class="row fine"><span>${FINE[k][0]}</span>${seg('p-' + k, FINE[k][1].map(n => [n, n]), S.level[k])}</div>` : ''}</div>`).join('')}</section>
    <section><h3>언어</h3>${langRows('행성 이름을')}</section>
    <section><h3>음성</h3>${[['en', '영어'], ['ko', '한국어'], ['zh', '중국어']].map(([l, t]) => `<div class="row"><span>${t}</span><button type="button" class="hear" data-l="${l}">들어 보기</button></div>`).join('')}
    <div class="row"><span>효과음</span>${seg('p-sound', [[true, '켜기'], [false, '끄기']], S.sound)}</div></section>
    <section><h3>만든 행성 <small>12개까지 남고, 넘으면 오래된 것부터 사라집니다</small></h3><div class="mine">${S.mine.map((m, i) => `<button type="button" data-i="${i}" aria-label="${i + 1}번째 행성 지우기"><img src="${m.img}" alt=""><i>지우기</i></button>`).join('') || '<p>아직 없습니다.</p>'}</div></section>
    <section><h3>오늘 다시 하기</h3><p>사용 시간과 하루 미션을 처음으로 돌립니다. 별, 카드, 정거장은 그대로 남습니다.</p><button type="button" id="p-reset">오늘 다시 하기</button></section>
    <footer>행성 사진과 별 지도: Solar System Scope (CC BY 4.0), 크기를 줄이거나 다시 그려 사용. 글꼴: Quicksand, Jua, LXGW WenKai TC, ZCOOL KuaiLe, Noto Sans KR (OFL). 3D: three.js (MIT). 음성: Qwen3-TTS (영어·한국어와 중국어 설명, Apache 2.0), Matcha-TTS와 Baker 음성 자료 (중국어 이름, 비상업용)로 만든 합성 음성. 행성의 크기와 거리는 화면에 맞게 줄였습니다.</footer></div>`;
  };
  draw(); dlg.showModal();
  dlg.onclick = e => {
    const b = e.target.closest('button'); if (!b) return; const g = b.parentElement.id, v = b.dataset.v;
    if (b.id === 'p-close') return dlg.close();
    if (b.id === 'p-market') { next = toMarket; return dlg.close(); }
    if (b.id === 'p-new') { next = () => on.form(null); return dlg.close(); }
    if (b.dataset.do) {
      const p = players[+b.dataset.id], y = dlg.scrollTop;
      if (b.dataset.do === 'edit') { next = () => on.form(p); return dlg.close(); }
      if (b.dataset.do === 'use') use(p);
      else { if (!b.classList.contains('sure')) { b.classList.add('sure'); b.textContent = '모두 지워집니다. 한 번 더'; return; } remove(p); if (!me) { next = on.list; return dlg.close(); } }
      if (grown()) loadMore(); draw(); dlg.scrollTop = y; return;
    }
    if (langTap(b)) { const y = dlg.scrollTop; draw(); dlg.scrollTop = y; return; }
    if (b.dataset.l) { unlock(); return sample(b.dataset.l); }
    if (b.dataset.i) { if (!b.classList.contains('sure')) { b.classList.add('sure'); b.querySelector('i').textContent = '한 번 더'; return; } S.mine.splice(+b.dataset.i, 1); }
    else if (b.id === 'p-reset') { S.day = null; day(); b.textContent = '돌렸습니다'; save(); return; }
    else if (g === 'p-limit') { S.limit = +v; if (!timeUp()) day().asleep = false; } else if (g === 'p-sound') S.sound = v === 'true'; else if (/^p-(launch|bath|post)$/.test(g)) S.level[g.slice(2)] = +v;
    else if (g === 'p-age') { for (const k in ABOUT) setStage(k, +v); } else if (g.startsWith('s-')) setStage(g.slice(2), +v); else return;
    if (grown()) loadMore();
    const y = dlg.scrollTop; save(); draw(); dlg.scrollTop = y;
  };
  dlg.onclose = () => { dlg.innerHTML = ''; (next ?? on.change)(); };
}
/** A button for parents: keep the finger on it for 1.5 seconds. The ring starts at once and fills fast, then slowly, so that even a short tap shows that one has to go on pressing.
 *  short(): the finger was lifted too early. The ring itself is drawn by common.css, from --fill. */
export function holdButton(b, fn, short) {
  const MS = 1500, full = t => .55 * (1 - Math.exp(-12 * t)) + .45 * t; let timer = 0, from = 0, now = 0, turn = 0;
  const show = v => { now = v; b.style.setProperty('--fill', `${(v * 100).toFixed(1)}%`); b.classList.toggle('gauge', v > 0); };
  const fill = () => { if (!timer) return; show(Math.min(1, full((performance.now() - from) / MS))); turn = requestAnimationFrame(fill); };
  const drain = () => { cancelAnimationFrame(turn); const t0 = performance.now(), v = now, down = () => { if (timer) return; const k = Math.min(1, (performance.now() - t0) / 420); show(v * (1 - k * k)); if (k < 1) turn = requestAnimationFrame(down); }; down(); };
  // The page that opens lies under the finger that is still down: the click that comes when it is lifted belongs to the button, not to the new page (a click beside a dialog closes it).
  const lifted = () => { const eat = e => { e.stopPropagation(); e.preventDefault(); }, up = () => setTimeout(() => removeEventListener('click', eat, true), 80); addEventListener('click', eat, { capture: true, once: true }); for (const t of ['pointerup', 'pointercancel']) addEventListener(t, up, { capture: true, once: true }); };
  const stop = () => { const early = !!timer; clearTimeout(timer); timer = 0; b.classList.remove('held'); return early; };
  b.onpointerdown = () => { stop(); cancelAnimationFrame(turn); b.classList.add('held'); from = performance.now(); timer = setTimeout(() => { stop(); cancelAnimationFrame(turn); show(0); lifted(); fn(); }, MS); show(.06); fill(); };
  b.onpointerup = b.onpointerleave = b.onpointercancel = () => { if (stop()) { drain(); short?.(); } };
  b.onkeydown = e => { if (e.key === 'Enter') fn(); };
}
