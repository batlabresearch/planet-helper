// Start screen, moving between scenes, the daily mission, and the time limit.
import './press.js';
import { go, loadTextures, buildSky, resize, where, flag } from './world.js';
import { drawPictures, PIC } from './models.js';
import { hush, loadVoice, loadMore, say, talking } from './voice.js';
import { sfx, unlock, loadSound } from './sfx.js';
import { S, save, day, earn, timeUp, grown, players, me, use } from './store.js';
import { icon } from './icons.js';
import { openParent, holdButton } from './parent.js';
import { drawList, drawForm, clear, esc } from './players.js';
import { hub, inside, toMarket, marketButton, face } from './hub.js';
import './home.js'; import './launch.js'; import './bath.js'; import './post.js'; import './workshop.js'; import './visit.js'; import './station.js'; import './album.js'; import './bedtime.js';

const $ = s => document.querySelector(s), start = $('#start'), homeB = $('#home'), stars = $('#stars');
homeB.innerHTML = icon('home'); homeB.onclick = () => { sfx.tap(); home({ quiet: true }); };
const showStars = () => { stars.innerHTML = icon('star') + `<b>${S.stars}</b>`; }; document.addEventListener('stars', showStars); showStars();
const meB = $('#me'), showMe = () => { meB.hidden = !me; if (me) meB.innerHTML = `<img src="${face(me, PIC[me.pic])}" alt=""><b>${esc(me.name)}</b>`; };
meB.onclick = () => { sfx.tap(); hush(); if (hub) toMarket(); else who(); }; marketButton(() => { unlock(); sfx.tap(); hush(); });

let shown = '';                              // the date the child is playing on
const sleep = again => { const d = day(); shown = d.date; d.asleep = true; save(); setTimeout(() => { if (S.day?.asleep) awake?.release().catch(() => { }); }, 90000); return go('bedtime', { locked: true, again }); };
async function home(o = {}) {
  const d = day(); shown = d.date; if (d.asleep) return sleep(true); if (timeUp()) return sleep(false); if (!awake || awake.released) stayOn();
  const { open } = await go('home', o);
  if (open === 'daily') return daily();
  if (open === 'station' || open === 'album') return go(open);
  if (open === 'bedtime') { await go('bedtime'); return home({ quiet: true }); }
  const r = await go(open); reward(); home({ quiet: true, show: r?.mine ? 'mine' : null });
}
function reward() { earn(1); showStars(); }

// launch -> planet says hello -> first game -> the child chooses -> prize -> station
async function daily() {
  const d = day(), next = n => { d.step = n; save(); };
  if (d.step === 0) { await go('launch', { dest: d.planet }); reward(); next(1); }
  if (d.step === 1) { await go('visit', { mode: 'hello' }); await go(d.game, { avoid: d.planet }); reward(); next(2); }
  if (d.step === 2) { const k = await go('visit', { mode: 'choose' }); await go(k, { avoid: d.planet }); reward(); next(3); }
  if (d.step === 3) { await go('visit', { mode: 'prize' }); await go('station'); }
}

// Every five seconds: count the time, tell the child before it runs out, and end the day between two games, never inside one.
let at = '', here = 0;
function tick() {
  if (document.hidden || !start.hidden || $('#parent').open) return;
  const d = day(), calm = ['home', 'station', 'album'].includes(where) && !flag.guide && !talking; here = where === at ? here + 5 : 0; at = where;
  if (d.date !== shown && (calm || where === 'bedtime')) return home();          // the app stayed open overnight: good morning
  if (where === 'bedtime') return;
  d.used += 5; save(); if (!S.limit || !calm) return; const left = S.limit * 60 - d.used;
  if (left <= 0) { if (here >= (where === 'station' ? 60 : 10)) sleep(false); }     // time to spend the new stars first
  else if (left <= 180 && d.warned !== S.limit) say('The planets are getting sleepy. You can play one more game!').then(ok => { if (ok) { d.warned = S.limit; save(); } });     // if something else was said over it, it comes again
}
setInterval(tick, 5000);

function parent() {
  if (!players.length) return; hush();
  openParent({ change: () => { showStars(); showMe(); if (start.hidden) home({ quiet: true }); else who(); }, list: who, form });
}
$('#gear').innerHTML = icon('gear'); const hint = $('#hint'); let hintT = 0;
holdButton($('#gear'), () => { hint.classList.remove('on'); parent(); }, () => { hint.classList.add('on'); clearTimeout(hintT); hintT = setTimeout(() => hint.classList.remove('on'), 3000); });

/* ---------- who is playing ---------- */
/** Has to be called by a touch: only then the browser allows sound and the full screen. */
function enter(p) {
  unlock(); sfx.yay(); use(p); if (grown()) loadMore(); clear(); showStars(); showMe(); start.hidden = true; if (!inside && $('meta[name=viewport]').content.startsWith('width=device')) document.documentElement.requestFullscreen?.({ navigationUI: 'hide' }).catch(() => { });      // not for a phone on its side, see index.html
  home();
  try { navigator.storage?.persist?.().catch(() => { }); } catch { /* a locked frame may refuse */ }      // asks Chrome not to clear the child's things on its own
}
/** On the web the market page has already asked who plays. Opened by its own address, the app waits for one touch: only then the browser allows sound. */
function wait() {
  if (!me) return toMarket(); if (inside) { addEventListener('pointerdown', unlock, { once: true, capture: true }); return enter(me); }
  hush(); go('home', { demo: true }); start.hidden = false; clear(); showMe(); start.classList.add('new');
}
/** Back to the start screen. Without an ID there is only the big button. */
function who() {
  if (hub) return wait();
  hush(); go('home', { demo: true }); start.hidden = false; clear(); showMe(); start.classList.toggle('new', !players.length);
  if (players.length) drawList(enter, () => form(null));
}
function form(p) { who(); start.classList.remove('new'); drawForm(p, q => p ? who() : enter(q), who); }

let awake; const stayOn = async () => { try { awake = await navigator.wakeLock?.request('screen'); } catch { /* fine without it */ } };
document.addEventListener('visibilitychange', () => { if (!document.hidden && start.hidden) { unlock(); if (!S.day?.asleep) stayOn(); tick(); } });
document.addEventListener('contextmenu', e => e.preventDefault());
document.addEventListener('gesturestart', e => e.preventDefault());

(async () => {
  const bar = $('#start .load i');
  try { let a = 0, v = 0, m = grown() ? 0 : 1; const step = () => { bar.style.width = a * 35 + v * 35 + m * 25 + '%'; }; const [, voice, more] = await Promise.all([loadTextures(k => { a = k; step(); }), loadVoice(k => { v = k; step(); }), m || loadMore(k => { m = k; step(); }), loadSound()]); if (!voice || !more) $('#start p').textContent = '음성 파일을 받지 못했습니다. 인터넷 연결을 확인하고 새로 고쳐 주세요.'; await document.fonts?.ready; drawPictures(); buildSky(); resize(); } catch (e) { console.error(e); $('#start p').textContent = '3D 화면을 열지 못했습니다. 크롬을 최신 버전으로 바꾼 뒤 다시 열어 주세요.'; return; }
  const b = $('#play'); b.innerHTML = icon('play'); b.onclick = () => { unlock(); if (hub) return enter(me); sfx.yay(); form(null); }; who(); start.classList.add('ready');
})();
if ('serviceWorker' in navigator && /^https?:$/.test(location.protocol) && document.querySelector('link[rel=manifest]')) navigator.serviceWorker.register('sw.js').catch(() => { });
window.planetHelper = { go, home, S, day, tick, players };
