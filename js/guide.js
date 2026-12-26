// Shows how to play: a voice explains in English while a hand shows the move. Then the game starts.
import { icon } from './icons.js';
import { el, flag, wait } from './world.js';
import { say, quiet } from './voice.js';
import { sfx } from './sfx.js';
import { clearSkip } from './hub.js';

const HAND = '<svg viewBox="0 0 100 130"><path d="M38 14a11 11 0 0 1 22 0v42l4-1a9 9 0 0 1 12 5 9 9 0 0 1 13 7c4 1 7 5 7 10 0 28-9 47-36 47-20 0-28-11-36-27L9 74c-4-9 6-16 14-9l15 14Z" fill="#fff" stroke="#1D2B36" stroke-width="6" stroke-linejoin="round"/><path d="M60 56v16M76 60v14M89 68v10" stroke="#1D2B36" stroke-width="5" stroke-linecap="round"/></svg>';
export const mid = e => { const r = e.getBoundingClientRect(); return { x: r.x + r.width / 2, y: r.y + r.height / 2 }; };

function move(hand, how, pts) {
  const P = (p, s = 1) => `translate(${p.x}px,${p.y}px) scale(${s})`, k = [];
  if (how === 'tap') pts.forEach(p => k.push({ transform: P(p, 1.1) }, { transform: P(p, .82) }, { transform: P(p, 1.1) }, { transform: P(p, 1.1) }));
  else pts.forEach(p => k.push({ transform: P(p, .95) }));
  if (how === 'drag') k.unshift(k[0]), k.push(k.at(-1), k.at(-1));
  return hand.animate(k, { duration: how === 'tap' ? pts.length * 950 : how === 'rub' ? pts.length * 210 : Math.max(1700, pts.length * 800), iterations: Infinity, easing: 'ease-in-out' });
}
/** steps: {say, how: 'tap' | 'drag' | 'rub', at: () => [points], carry: html} */
export async function guide(steps) {
  if (flag.guide) return; flag.guide = true; let skip = false;
  const s = el(`<div class="shield"><div class="hand"><div class="carry"></div>${HAND}</div><button class="skip" aria-label="Skip">SKIP${icon('next')}</button></div>`), hand = s.querySelector('.hand'), carry = s.querySelector('.carry');
  let go; const out = new Promise(r => { go = r; }), b = s.querySelector('.skip');      // out: the game starts at once, also when a voice is still loading
  b.onclick = () => { skip = true; sfx.yay(); quiet(); go(); };
  s.addEventListener('pointerdown', e => { if (!b.contains(e.target)) b.animate([{ scale: 1 }, { scale: 1.22 }, { scale: 1 }], { duration: 380, easing: 'ease-out' }); });      // the rest of the screen waits: look, here
  const points = steps.flatMap(st => { try { return (st.at?.() ?? []).filter(Boolean); } catch { return []; } });
  for (const st of steps) {
    if (skip) break; clearSkip(s.querySelector('.skip'), points); const pts = st.at?.().filter(Boolean) ?? [], a = pts.length ? move(hand, st.how ?? 'tap', pts) : null;
    hand.classList.toggle('on', !!a); carry.innerHTML = st.carry ?? ''; await Promise.race([say(st.say), out]); if (!skip) await Promise.race([wait(a ? 550 : 150), out]); a?.cancel();
  }
  s.remove(); flag.guide = false;
}
export const helpButton = fn => el('<button class="round help" aria-label="How to play">?</button>', () => { if (!flag.guide) fn(); });
