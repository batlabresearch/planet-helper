// Everything is saved on this device only.
import { CALL_ORDER } from './data.js';
import { useLang } from './lang.js';
const BASE = 'planet-helper-v1', LIST = 'planet-helper-players';
const read = k => { try { return JSON.parse(localStorage.getItem(k)); } catch { return null; } };
const write = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); return true; } catch { return false; } };
const fresh = () => ({
  v: 1, limit: 15, sound: true,
  level: { launch: 5, bath: 3, post: 3 },                             // small steps inside stage 1
  stage: { launch: 1, bath: 1, post: 1, workshop: 1, talk: 1 },       // 1 = age 3 ... 5 = age 7, chosen by the parent
  tries: {},           // game -> mistakes in the last plays of this stage
  stars: 0, station: [], rocket: 0, rockets: [0],
  mine: [],            // planets the child made: {id, img, ring, moons, face}
  cards: {},           // planet id -> how many facts are open (1 to 3)
  visits: 0,           // finished daily missions; also decides whose turn it is
  day: null,
});
const today = () => { const d = new Date(); return `${d.getFullYear()}-${d.getMonth() + 1}-${d.getDate()}`; };

/** Everything of the child who is playing now. The object stays the same when somebody else plays; only what is in it changes. */
export const S = fresh();
function load(k) {
  const o = read(BASE + k); for (const q in S) delete S[q]; Object.assign(S, fresh());
  if (o && o.v === 1) { delete o.name; delete o.rate; Object.assign(S, o, { level: { ...S.level, ...o.level }, stage: { ...S.stage, ...o.stage }, tries: { ...o.tries } }); }
}
/** The IDs on this device: {k, name, pic}. k is the end of the key their things are saved under. The first ID has an empty k, so what was saved before there were IDs belongs to it. */
const saved = read(LIST);
export const players = (Array.isArray(saved?.list) ? saved.list : []).filter(p => typeof p?.k === 'string' && typeof p.name === 'string' && typeof p.pic === 'string');
export let me = players.find(p => p.k === saved.last) ?? players[0] ?? null;
load(me?.k ?? ''); useLang('planet', me?.k);
const keep = () => write(LIST, { list: players, last: me?.k ?? '' });
export const MOST = 8;                                                // one planet for each ID
export const peek = p => p === me ? S : read(BASE + p.k) ?? fresh();       // a look at somebody's things without changing who plays
export const before = () => !players.length && read(BASE)?.v === 1;         // was the app used before there were IDs?
export function use(p) { if (p !== me) { me = p; load(p.k); } keep(); useLang('planet', p.k); }
export function add(name, pic) { const p = { k: players.some(q => q.k === '') ? '.' + Date.now().toString(36) : '', name, pic }; players.push(p); me = null; use(p); save(); return p; }
export function rename(p, name, pic) { p.name = name; p.pic = pic; keep(); }
/** Takes an ID away together with everything that was saved for it. */
export function remove(p) { players.splice(players.indexOf(p), 1); try { localStorage.removeItem(BASE + p.k); } catch { /* nothing was saved */ } if (p === me) { me = null; load(' '); } keep(); }

export const save = () => !me || write(BASE + me.k, S);
// After eight days every planet comes back with the other game.
// step: 0 launch, 1 first game, 2 the child chooses, 3 prize, 4 finished
export function day() {
  const t = today();
  if (S.day?.date !== t) {
    S.day = { date: t, planet: CALL_ORDER[S.visits % CALL_ORDER.length], game: (S.visits + (S.visits >> 3)) % 2 ? 'post' : 'bath', step: 0, used: 0, earned: 0, asleep: false };
    save();
  }
  return S.day;
}
const DAILY_STARS = 7;
export function earn(n = 1) {
  const d = day(), k = Math.max(0, Math.min(n, DAILY_STARS - d.earned));
  d.earned += k; S.stars += k; save(); return k;
}
/** Remembers how a game went. The parent screen uses it to say when the next stage may fit; the app never changes a stage by itself. */
export function note(game, miss) { const l = S.tries[game] ??= []; l.push(miss); while (l.length > 5) l.shift(); save(); }
export const easy = game => { const l = (S.tries[game] ?? []).slice(-3); return S.stage[game] < 5 && l.length === 3 && l.every(m => m < 2); };
export function setStage(game, n) { if (S.stage[game] === n) return; S.stage[game] = n; delete S.tries[game]; save(); }
const older = o => Object.values(o.stage ?? {}).some(n => n > 1);
export const grown = () => older(S) || players.some(p => older(peek(p)));          // somebody needs the second voice file
export const timeUp = () => S.limit > 0 && day().used >= S.limit * 60;
