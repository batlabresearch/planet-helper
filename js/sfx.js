// Sound effects. Sounds of things that move are clips in sound/fx.mp3 (made by tools/fx.py); the little tunes are played live.
import { S } from './store.js';
import { speaker, keepSound } from './hub.js';
let ac, mix, out, fx; const clips = {}, loops = {};
export const ctx = () => ac;
export function unlock() {
  try {
    ac ??= speaker();
    if (!mix) { const c = ac.createDynamicsCompressor(); c.threshold.value = -9; c.ratio.value = 6; c.attack.value = .004; c.connect(ac.destination); mix = ac.createGain(); mix.connect(c); buses(); }
    if (ac.state !== 'running') ac.resume();
  } catch { /* the app works without sound */ }
}
keepSound(ctx, unlock);
function buses() { out = ac.createGain(); out.gain.value = .32; out.connect(mix); fx = ac.createGain(); fx.gain.value = .9; fx.connect(mix); }
document.addEventListener('visibilitychange', () => { if (ac) document.hidden ? ac.suspend() : ac.resume(); });

/** Loads the clips before the first touch, so every sound starts at once. */
export async function loadSound(o = {}) {
  try {
    const [i, r] = await Promise.all([fetch('sound/fx.json', o), fetch('sound/fx.mp3', o)]); if (!i.ok || !r.ok) return false;
    const idx = await i.json(), all = await r.arrayBuffer(), dec = new OfflineAudioContext(1, 1, 44100);
    await Promise.all(Object.entries(idx).map(async ([n, [at, len, loop]]) => { clips[n] = { b: await dec.decodeAudioData(all.slice(at, at + len)), loop }; })); return true;
  } catch { return o.cache ? false : loadSound({ cache: 'reload' }); }
}
/** While somebody talks, everything else steps back. */
export function duck(on) { if (!mix) return; const t = ac.currentTime, g = mix.gain; g.cancelScheduledValues(t); g.setTargetAtTime(on ? .38 : 1, on ? t : t + .3, on ? .04 : .2); }

function play(n, v = 1, rate = 1, at = 0) {
  if (!ac || !S.sound || !clips[n]) return; window.__fx?.push(n);
  const s = ac.createBufferSource(), g = ac.createGain(); s.fx = true; s.buffer = clips[n].b; s.playbackRate.value = rate * (.96 + Math.random() * .08); g.gain.value = v; s.connect(g).connect(fx); s.start(ac.currentTime + at);
}
/** A rubbing sound that follows the hand: louder and brighter when it moves fast, silent soon after it stops. */
function rubbing(n, v, rate) {
  const c = clips[n]; if (!ac || !S.sound || !c) return; let q = loops[n]; const t = ac.currentTime;
  if (!q) {
    window.__fx?.push(n); const s = ac.createBufferSource(), g = ac.createGain(); s.fx = true; s.buffer = c.b; s.loop = true; s.loopStart = .12; s.loopEnd = .12 + c.loop; g.gain.value = 0; s.connect(g).connect(fx); s.start(t, .12 + Math.random() * c.loop); q = loops[n] = { s, g };
  }
  const k = q.g.gain; k.cancelScheduledValues(t); k.setTargetAtTime(v, t, .025); k.setTargetAtTime(0, t + .1, .06); q.s.playbackRate.setTargetAtTime(rate, t, .06);
}
let px = 0, py = 0, pt = 0, sp = 0;
/** How fast the finger moves, 0 to 1. */
function speed(x, y) { const n = performance.now(), dt = n - pt; if (dt > 120) sp = .25; else if (dt > 3) sp += (Math.min(1, Math.hypot(x - px, y - py) / dt / 1.5) - sp) * .35; else return sp; px = x; py = y; pt = n; return sp; }

function tone(f, at = 0, len = .2, o = {}) {
  if (!ac || !S.sound) return;
  const t = ac.currentTime + at, w = ac.createOscillator(), g = ac.createGain();
  w.type = o.type ?? 'sine'; w.frequency.setValueAtTime(f, t);
  if (o.to) w.frequency.exponentialRampToValueAtTime(o.to, t + len);
  g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(o.v ?? .5, t + .008); g.gain.exponentialRampToValueAtTime(.001, t + len);
  w.connect(g).connect(out); w.start(t); w.stop(t + len + .02);
}
const wood = (f, at, v = .5) => { tone(f, at, .5, { v }); tone(f * 3.93, at, .13, { v: v * .3 }); tone(f * 9.2, at, .04, { v: v * .14 }); };      // a marimba bar
const tine = (f, at, v) => { tone(f, at, 1.5, { v }); tone(f * 2, at, .8, { v: v * .22 }); tone(f * 6.27, at, .16, { v: v * .2 }); };              // a music box
const C = [523, 587, 659, 698, 784, 880, 988, 1047], TOY = { balloons: 'balloon' };
export const sfx = {
  // tunes and buttons
  tap: () => play('tap'),
  soft: () => tone(300, 0, .22, { to: 240, type: 'triangle', v: .3 }),          // "not this one", never a buzzer
  ding: (at = 0) => { tone(988, at, .7); tone(1319, at + .08, .9); tone(2637, at + .08, .3, { v: .12 }); },
  step: i => wood(C[i % 8], 0),
  yay: (at = 0) => [0, 2, 4, 7].forEach((n, i) => wood(C[n], at + i * .11)),
  ring: () => play('phone', .7),
  boing: () => play('rubber'),
  bloop: (i = 0) => play('bloop', .8, 1 + i * .07),
  whoosh: () => play('fly'),
  card: () => play('paper', .9),
  // planet bath
  splat: at => play('splat', .75, 1, at),
  squish: () => play('squish'),
  scrub: (x, y, dirt, dry) => { const v = Math.sqrt(speed(x, y)); rubbing(dry ? 'rub_dust' : 'rub_mud', v * (.12 + .95 * dirt), .82 + .3 * v); rubbing('rub_foam', v * (.3 + .75 * (1 - dirt)), .88 + .24 * v); },
  bubble: () => play('soap' + (1 + Math.random() * 3 | 0), .5 + Math.random() * .5, .85 + Math.random() * .4),
  spray: v => play(Math.random() < .5 ? 'spray1' : 'spray2', v, .9 + Math.random() * .25),
  rinse: () => { play('rinse', .7); play('shiny', .9, 1, .85); },
  // rocket
  pop: () => play('pop', .75),
  steam: () => play(Math.random() < .5 ? 'steam1' : 'steam2', .9),
  blast: () => play('launch', .85),
  arrive: () => { play('arrive'); play('thruster', .8, 1, 1.15); },
  clank: () => { play('clank', .8); play('steam1', .6, 1, .05); },
  hop: () => play('hop', .9),
  jet: () => play('jet', .85),
  fuel: () => play('fuel', .85),
  fall: () => play('fall', .8),
  // planet lab
  ice: () => play('freeze', .95),
  boil: () => play('boil', .95),
  water: () => play('rinse', .7),
  // mail
  paper: (v = 1) => play('paper', v),
  mailbox: () => play('mailbox'),
  // workshop
  pour: () => play('pour'),
  brush: (x, y) => { const v = Math.sqrt(speed(x, y)); rubbing('brush', .25 + .85 * v, .85 + .3 * v); },
  stamp: () => play('stamp', .8),
  wipe: () => play('wipe'),
  snap: () => play('snap', .9),
  // station
  thud: () => play('thud', .8),
  put: () => play('putdown', .8),
  toy: id => play(TOY[id] ?? id),
  sleep: () => { // Twinkle, Twinkle, Little Star, like a music box
    const n = [0, 0, 4, 4, 5, 5, 4, -1, 3, 3, 2, 2, 1, 1, 0, -1, 4, 4, 3, 3, 2, 2, 1, -1, 4, 4, 3, 3, 2, 2, 1, -1, 0, 0, 4, 4, 5, 5, 4, -1, 3, 3, 2, 2, 1, 1, 0];
    n.forEach((k, i) => { if (k >= 0) tine(C[k], i * .46, .16); });
  },
};
/** Fades everything out when a scene closes. */
export function stopAll() {
  if (!mix) return; const old = [out, fx], q = Object.values(loops); for (const n in loops) delete loops[n];
  old.forEach(o => o.gain.setTargetAtTime(0, ac.currentTime, .05)); buses(); setTimeout(() => { old.forEach(o => o.disconnect()); q.forEach(l => l.s.stop()); }, 400);
}
