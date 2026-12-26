// Which languages this child hears. One language guides (all sentences), and names are read in one, two or three languages.
// The same in all four apps. On the web the choice belongs to the ID of the Rabbit Market, so it holds for every app; inside Claude it belongs to the ID of the app.
import WORDS from './words.js';
import { hub } from './hub.js';
export const LANGS = ['en', 'ko', 'zh'], HTML = { en: 'en', ko: 'ko', zh: 'zh-CN' };
/** The languages the guide speaks so far. Chinese ('zh') joins when all of its sentences are recorded; then also in YENA/js/kids.js. */
export const GUIDES = ['en', 'ko'];
const KEY = 'helper-lang', read = k => { try { return JSON.parse(localStorage.getItem(k)); } catch { return null; } };
/** say: the language of the sentences. words: the languages of the names, always in the order English, Korean, Chinese. */
export const lang = { say: 'en', words: [...LANGS] };
const tidy = o => { const w = LANGS.filter(l => o?.words?.includes?.(l)); return { say: GUIDES.includes(o?.say) ? o.say : 'en', words: w.length ? w : [...LANGS] }; };
let id = null;
const put = o => { Object.assign(lang, tidy(o)); document.documentElement.dataset.say = lang.say; document.documentElement.dataset.words = lang.words.length; document.dispatchEvent(new Event('lang')); };
/** Called whenever another ID starts to play. k: the key of the player in this app. */
export function useLang(app, k) {
  const kid = hub && k !== undefined ? (read('helper-kids')?.list ?? []).find?.(q => q?.app?.[app] === k) : null;
  id = k === undefined ? null : kid ? kid.id : `${app}:${k}`; put(id === null ? null : read(KEY)?.[id]);
}
export function setLang(o) { put({ ...lang, ...o }); if (id === null) return; try { localStorage.setItem(KEY, JSON.stringify({ ...read(KEY), [id]: { say: lang.say, words: lang.words } })); } catch { /* kept until the app closes */ } }
/** An English sentence, or a word of a table, in the language of the sentences. */
export const tr = (t, l = lang.say) => l === 'en' ? t : WORDS[t]?.[l === 'ko' ? 0 : 1] ?? t;
/** 'Rock!' as the word on a card. */
export const word = t => { const s = tr(t).replace(/[!.！。]$/, ''); return lang.say === 'en' ? s.toLowerCase() : s; };
/** A name on a card: the first chosen language is big, the others stand below. */
export const plate = o => { const [a, ...r] = lang.words; return `<b lang="${HTML[a]}">${o[a]}</b><span>${r.map(l => `<i lang="${HTML[l]}">${o[l]}</i>`).join('')}</span>`; };
/** A name in a line of text. not: a language that is there already. */
export const names = (o, not) => lang.words.filter(l => l !== not).map((l, i) => i || not ? `<i lang="${HTML[l]}">${o[l]}</i>` : `<b lang="${HTML[l]}">${o[l]}</b>`).join(' ');

/* ---------- the parent screen ---------- */
const NAME = { en: '영어', ko: '한국어', zh: '중국어' }, row = (t, k, on, group, list = LANGS) => `<div class="row"><span>${t}</span><div class="seg" role="group" aria-label="${t}">${list.map(l => `<button type="button" data-${k}="${l}" aria-pressed="${on(l)}">${NAME[l]}</button>`).join('')}</div></div>${group ?? ''}`;
/** what: '행성 이름' and so on. */
export const langRows = what => `${row('설명 언어', 'say', l => l === lang.say, '<p>놀이 방법과 이야기를 들려주는 언어입니다. 하나만 고릅니다. 한국어를 처음 고르면 음성을 내려받으므로 인터넷이 필요합니다.</p>', GUIDES)}${row('단어 읽기', 'word', l => lang.words.includes(l), `<p>${what} 읽어 줄 언어입니다. 여러 개를 고르면 영어, 한국어, 중국어 순서로 읽습니다. 적어도 하나는 켜져 있어야 합니다.${hub ? ' 두 설정은 이 아이디로 노는 네 앱에 모두 적용됩니다.' : ''}</p>`)}`;
/** True when the button b was one of the language buttons. */
export function langTap(b) {
  const { say, word: w } = b.dataset; if (say) { setLang({ say }); return true; } if (!w) return false;
  const l = LANGS.filter(q => lang.words.includes(q) !== (q === w)); if (l.length) setLang({ words: l }); return true;
}
