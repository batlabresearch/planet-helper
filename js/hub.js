// On the web the three Helper apps share one front page, the Rabbit Market. Who plays is chosen there, once, so an app has no list of its own.
// Inside Claude there is no such page: there `hub` is false, and the app asks who is playing by itself. This file is the same in all three apps.
export const hub = /^https?:$/.test(location.protocol) && !/claude/.test(location.hostname) && !!document.querySelector('link[rel=manifest]');
/** The address of the market, seen from an app. */
const MARKET = '../YENA/';
/** The app was opened by the market page, inside of it. */
export const inside = hub && (() => { try { return parent !== window && parent.location.origin === location.origin; } catch { return false; } })();
/** The device that plays every sound. iPhone and iPad let only a touch start it, and the touch on a card of the market belongs to the market: so inside the market its device is used, which that touch has already started. */
export function speaker() {
  try { if (navigator.audioSession) navigator.audioSession.type = 'playback'; } catch { /* only newer iPhones have it: heard even when the switch at the side is on silent */ }
  try { const c = inside && parent.helperSound?.(); if (c) return c; } catch { /* a market without one */ }
  return new (window.AudioContext || window.webkitAudioContext)();
}
/** A call or a locked screen stops the sound on an iPhone: every touch that finds it stopped starts it again. ctx(): the device, or nothing yet. */
export function keepSound(ctx, wake) { for (const t of ['touchend', 'pointerup', 'click', 'keydown']) addEventListener(t, () => { const c = ctx(); if (c && c.state !== 'running') wake(); }, { capture: true, passive: true }); }
const app = { 'planet-helper': 'planet', Dino: 'dino', rainbow: 'rainbow' }[location.pathname.split('/').filter(p => p && !p.includes('.')).pop()] ?? '';
export function toMarket() { if (inside) parent.postMessage('helper-market', location.origin); else location.href = MARKET + (app && '#' + app); }
const TREE = '<svg viewBox="0 0 100 100"><path d="M43 78h14v14H43z" fill="#8a5a34"/><path d="M50 14 70 40H62L78 61H69L86 82H14L31 61H22L38 40H30Z" fill="#1f8a4c" stroke="#1f8a4c" stroke-width="5" stroke-linejoin="round"/><path d="m50 1 4.4 9 9.9 1.400-7.200 7 1.700 9.800L50 23.600 41.200 28.200 42.900 18.400 35.700 11.400 45.600 10Z" fill="#ffc62e"/><g fill="#ff5b37"><circle cx="42" cy="51" r="5"/><circle cx="66" cy="72" r="5.500"/></g><g fill="#ffc62e"><circle cx="58" cy="46" r="4.500"/><circle cx="33" cy="73" r="5.500"/></g><circle cx="50" cy="66" r="5" fill="#7ec8ff"/></svg>';
/** The picture of the child that was chosen on the market. own: the picture from this app. */
export const face = (p, own) => hub && /^[a-z]+$/.test(p?.face ?? '') ? `${MARKET}pics/face/${p.face}.webp` : own ?? '';
/** The button that leads back to the market. leave() is called first, to stop the voice. */
export function marketButton(leave) { if (!hub) return; const b = document.createElement('button'); b.id = 'market'; b.className = 'round'; b.setAttribute('aria-label', 'Rabbit Market'); b.innerHTML = TREE; b.onclick = () => { leave(); toMarket(); }; document.body.append(b); }

/* ---------- letters stay whole, and SKIP covers nothing ---------- */
const layer = document.getElementById('layer'), GROUP = '.paper:not(.one),.whys,.side,.order', TEXT = '.line>span:not(.ear):not(.art):not(.swatch):not(.numeral),.why>span,.truth>span:not(.ear),.truth>.tap';
/** The sentences of one group get one size of letters, small enough that each stands on one line. Where that would be too small to read they keep their size and break into even lines. */
function oneLine(g) {
  const t = [...g.querySelectorAll(TEXT)]; if (!t.length) return; const least = innerWidth < 600 || innerHeight < 480 ? 14 : 18; let k = 1;
  g.classList.add('one-line'); t.forEach(e => { e.style.fontSize = ''; }); const size = t.map(e => parseFloat(getComputedStyle(e).fontSize)), r = document.createRange();
  for (const e of t) { const p = e.parentElement, s = getComputedStyle(p), q = p.getBoundingClientRect(), z = q.width / p.offsetWidth || 1; r.selectNodeContents(e); const w = r.getBoundingClientRect(), left = p.matches('.why') ? q.left + parseFloat(s.paddingLeft) * z : w.left; if (w.width) k = Math.min(k, (q.right - parseFloat(s.paddingRight) * z - left) / w.width); }
  if (k >= 1) return; if (Math.min(...size) * k < least) return g.classList.remove('one-line'); t.forEach((e, i) => { e.style.fontSize = (size[i] * k * .99).toFixed(2) + 'px'; });
}
/** A long name is written smaller, never cut. */
function whole(b) { b.style.fontSize = ''; const w = b.clientWidth; if (w && b.scrollWidth > w) b.style.fontSize = Math.max(10, parseFloat(getComputedStyle(b).fontSize) * w / b.scrollWidth - .3).toFixed(1) + 'px'; }
if (layer) {
  new MutationObserver(l => { const all = new Set(); for (const m of l) { const a = m.target.closest?.(GROUP); if (a) all.add(a); m.addedNodes.forEach(n => { if (n.matches?.(GROUP)) all.add(n); }); } all.forEach(oneLine); }).observe(layer, { childList: true, subtree: true });
  addEventListener('resize', () => layer.querySelectorAll(GROUP).forEach(oneLine));
  // a long name in three languages takes two rows on an upright screen, so that it stays between the round buttons
  const talk = document.getElementById('say'); if (talk) new MutationObserver(() => { const n = talk.querySelector('.names'); if (!n || n.classList.contains('two')) return; const home = document.querySelector('.round.help,#home')?.getBoundingClientRect(); if (innerHeight > innerWidth && n.offsetWidth > innerWidth - 2 * ((home?.right || 84) + 8)) n.classList.add('two'); }).observe(talk, { childList: true, subtree: true });
  const me = document.getElementById('me'), ro = new ResizeObserver(l => l.forEach(x => whole(x.target))); if (me) new MutationObserver(() => { ro.disconnect(); const b = me.querySelector('b'); if (b) ro.observe(b); }).observe(me, { childList: true });
}
/** SKIP stays at the right edge, as low as it can be without covering a button, a table, or a place that the hand shows. */
export function clearSkip(b, points = []) {
  b.style.bottom = ''; const m = 10, w = b.offsetWidth, h = b.offsetHeight + 8, s = getComputedStyle(b), right = innerWidth - parseFloat(s.right), left = right - w, first = innerHeight - parseFloat(s.bottom) - b.offsetHeight;
  const seen = [...layer.querySelectorAll('button,.nums,.paper,.order,.ten,.pile,.nametag,.choose,.track li,.steps li')].filter(e => !e.closest('.shield') && getComputedStyle(e).visibility !== 'hidden' && getComputedStyle(e).opacity > .05).map(e => e.getBoundingClientRect()).filter(r => r.width && r.top < innerHeight);
  const lowest = list => { let top = first; for (let i = 0; i < 40; i++) { const hit = list.find(r => r.left < right + m && r.right > left - m && r.top < top + h + m && r.bottom > top - m); if (!hit) return top > innerHeight * .14 ? top : null; top = hit.top - m - h - 1; } return null; };
  const top = lowest([...seen, ...points.map(p => ({ left: p.x - 60, right: p.x + 60, top: p.y - 60, bottom: p.y + 60 }))]) ?? lowest(seen) ?? first; if (top !== first) b.style.bottom = innerHeight - top - b.offsetHeight + 'px';
}
