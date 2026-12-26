// Voice. Every sentence is a sound file inside the app, so no voice has to be installed on the tablet.
// Sentences are read in the language of the guide; a {planet} is read in the languages that were chosen for names: English, Korean, Chinese.
import { BY } from './data.js';
import { lang, tr } from './lang.js';
import { ctx, duck } from './sfx.js';

const box = document.getElementById('say'), line = box.querySelector('p'), plate = box.querySelector('.names');
const cells = Object.fromEntries(['en', 'ko', 'zh'].map(l => [l, plate.querySelector('.' + l)]));
const clips = new Map(), ready = new Map(); let older = false;      // 's:sentence' or 'n:en-mars' -> [start, length, file]

/** On the very first visit the offline copy (sw.js) starts only after the guide was fetched, and would miss it: then it is asked for once more. */
const worker = () => { try { return navigator.serviceWorker; } catch { return null; } };
function keep(files) { const w = worker(), again = () => files.forEach(u => fetch('voice/' + u).catch(() => { })); if (w?.controller) again(); else w?.addEventListener('controllerchange', again, { once: true }); }
/** Loads one file that holds many voice clips. The .json says where each clip starts and how long it is. */
async function pull(json, mp3, onStep, pre) {
  const early = pre !== 's:' && !worker()?.controller;
  for (let k = 0; k < 3; k++) try {
    const [i, r] = await Promise.all([json, mp3].map(u => fetch('voice/' + u, k ? { cache: 'reload' } : {}))); if (!i.ok || !r.ok) continue;
    const idx = await i.json(), parts = []; let n = 0;
    for (const rd = r.body.getReader(); ;) { const { done, value } = await rd.read(); if (done) break; parts.push(value); n += value.length; onStep?.(Math.min(1, n / idx.size)); }
    if (n !== idx.size) continue; const pack = await new Blob(parts).arrayBuffer();
    for (const t in idx.lines) clips.set(pre + t, [...idx.lines[t], pack]); for (const t in idx.names ?? {}) clips.set('n:' + t, [...idx.names[t], pack]);
    if (early) keep([json, mp3]); onStep?.(1); return true;
  } catch { /* try again */ }
  onStep?.(1); return false;
}
/** The clips of a sentence are kept under its English text: 's:' English, 'ko:' Korean, 'zh:' Chinese. */
const pre = l => l === 'en' ? 's:' : l + ':', packs = new Map();
const once = (json, mp3, l, onStep) => { if (!packs.has(json)) packs.set(json, pull(json, mp3, onStep, pre(l)).then(ok => { if (!ok) packs.delete(json); return ok; })); else packs.get(json).then(() => onStep?.(1)); return packs.get(json); };
const base = (l, onStep) => l === 'en' ? once('index.json', 'all.mp3', l, onStep) : once(`${l}.json`, `${l}.mp3`, l, onStep);
/** The names in three languages and the English sentences are always there; a Korean or Chinese guide is a file of its own, loaded only when somebody chose it. */
export const loadVoice = async onStep => { const l = lang.say; if (l === 'en') return base(l, onStep); let a = 0, b = 0; const ok = await Promise.all([base('en', k => { a = k; onStep?.((a + b) / 2); }), base(l, k => { b = k; onStep?.((a + b) / 2); })]); return ok.every(Boolean); };
/** The sentences for ages 4 to 7 are files of their own too, loaded only when a stage needs them. */
export const loadMore = onStep => { older = true; const l = lang.say; return l === 'en' ? once('more.json', 'more.mp3', l, onStep) : once(`${l}-more.json`, `${l}-more.mp3`, l, onStep); };
document.addEventListener('lang', () => { loadVoice(); if (older) loadMore(); });
async function clip(at) {
  const ac = ctx(); if (!at || !ac) return null;
  if (!ready.has(at)) { ready.set(at, await ac.decodeAudioData(at[2].slice(at[0], at[0] + at[1]))); if (ready.size > 60) ready.delete(ready.keys().next().value); }
  return ready.get(at);
}

export let talking = false;        // the planets' mouths follow this
let run = 0, dead = 0, src = null, hideT = 0;
const wait = ms => new Promise(r => setTimeout(r, ms));
const seen = async () => { while (document.hidden) await new Promise(r => document.addEventListener('visibilitychange', r, { once: true })); };
const cut = () => { const s = src; src = null; talking = false; if (s) duck(false); try { s?.stop(); } catch { /* already over */ } };

async function speak(key, text, l, my) {
  if (!clips.has(key)) { await base(key.startsWith('n:') ? 'en' : l); if (older && !clips.has(key) && !key.startsWith('n:')) await loadMore(); }          // still on its way, or it has to be fetched again
  if (my !== run) return;
  const at = clips.get(key) ?? clips.get('s:' + text); window.__heard?.push([l, text, clips.has(key) ? 'file' : l === 'en' || tr(text) !== text ? 'NOCLIP' : 'MISSING']);
  if (window.__fast) return wait(130);
  await seen(); let b = null; try { b = await clip(at); } catch { /* shown as text only */ }
  if (my !== run) return;
  if (!b) { console.warn('no voice file:', l, text); return wait(600 + text.length * 70); }
  const ac = ctx(); if (ac.state !== 'running') { try { await Promise.race([ac.resume(), wait(400)]); } catch { /* go on */ } }
  if (my !== run) return;
  await new Promise(res => {
    const s = src = ac.createBufferSource(), g = ac.createGain(); s.buffer = b; g.gain.value = 1; s.connect(g).connect(ac.destination);
    const t = setTimeout(end, b.duration * 1000 + 700); function end() { clearTimeout(t); if (src === s) { src = null; talking = false; duck(false); } res(); }
    s.onended = end; talking = true; duck(true); s.start();
  });
  if (document.hidden && my === run) { await seen(); if (my === run) return speak(key, text, l, my); }   // the screen went off in the middle: say it again
}

/** Cuts a text into sentences. 'I am {mars}. Hi!' gives {t: 'I am Mars.', id: 'mars'}, {t: 'Hi!'}: a name inside a sentence is recorded as one whole sentence. */
export function sentences(text) {
  const list = [];
  for (const q of text.replace(/(\{\w+\})[.!?]*\s*/g, (m, n) => `${n}${/[.!?]/.exec(m)?.[0] ?? '.'} `).split(/(?<=[.!?])\s+/)) {
    if (!q.trim()) continue; const m = q.match(/^(.*?)\s*\{(\w+)\}([.!?])$/);
    list.push(m ? { t: m[1] ? `${m[1]} ${BY[m[2]].en}${m[3]}` : '', id: m[2] } : { t: q.trim() });
  }
  return list;
}
/** A text with {names} as it is read out, for things to read on the screen. */
export const written = text => sentences(text).map(q => q.t ? tr(q.t) : BY[q.id][lang.say]).join(lang.say === 'zh' ? '' : ' ');
/** say('Look! I am {mars}.') — resolves true when finished, false at once when something newer is said. */
export function say(text) {
  const my = ++run, life = dead;
  cut(); clearTimeout(hideT);
  box.classList.add('on'); plate.hidden = true; line.textContent = '';
  return new Promise(res => {
    const quit = () => { if (life === dead) res(false); };     // a closed scene never continues
    (async () => {
      await wait(40);
      for (const { t, id } of sentences(text)) {
        if (my !== run) return quit();
        const who = BY[id]; if (t) line.textContent = tr(t);
        if (!who) { await speak(pre(lang.say) + t, t, lang.say, my); await wait(110); continue; }
        plate.hidden = false;
        for (const l in cells) { cells[l].textContent = who[l]; cells[l].hidden = !lang.words.includes(l); cells[l].classList.remove('now'); }
        const own = lang.say, order = t ? [own, ...lang.words.filter(l => l !== own)] : lang.words;      // the sentence holds the name in its own language, then come the others
        for (const l of order) {
          if (my !== run) return quit();
          cells[l].classList.add('now');
          await (l === own && t ? speak(pre(own) + t, t, own, my) : speak(`n:${l}-${id}`, who[l], l, my));
          if (my !== run) return quit();
          cells[l].classList.remove('now');
          await wait(l === order.at(-1) ? 260 : 160);
        }
      }
      if (my !== run) return quit();
      hideT = setTimeout(() => box.classList.remove('on'), 1800);
      res(true);
    })();
  });
}
/** Stops talking; whoever waits for say() goes on. */
export function quiet() { run++; cut(); clearTimeout(hideT); box.classList.remove('on'); }
/** Stops talking and makes every waiting say() stay silent for good. Used when leaving a scene. */
export function hush() { dead++; quiet(); }
/** For the parent screen: one planet name in one language. */
export const sample = l => { quiet(); return speak(`n:${l}-saturn`, BY.saturn[l], l, run); };
document.addEventListener('visibilitychange', () => { if (document.hidden) cut(); });
