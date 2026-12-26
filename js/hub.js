// On the web the three Helper apps share one front page, the Helper Market. Who plays is chosen there, once, so an app has no list of its own.
// Inside Claude there is no such page: there `hub` is false, and the app asks who is playing by itself. This file is the same in all three apps.
export const hub = /^https?:$/.test(location.protocol) && !/claude/.test(location.hostname) && !!document.querySelector('link[rel=manifest]');
/** The address of the market, seen from an app. */
const MARKET = '../YENA/';
/** The app was opened by the market page, inside of it. */
export const inside = hub && (() => { try { return parent !== window && parent.location.origin === location.origin; } catch { return false; } })();
const app = { 'planet-helper': 'planet', Dino: 'dino', rainbow: 'rainbow' }[location.pathname.split('/').filter(p => p && !p.includes('.')).pop()] ?? '';
export function toMarket() { if (inside) parent.postMessage('helper-market', location.origin); else location.href = MARKET + (app && '#' + app); }
const TREE = '<svg viewBox="0 0 100 100"><path d="M43 78h14v14H43z" fill="#8a5a34"/><path d="M50 14 70 40H62L78 61H69L86 82H14L31 61H22L38 40H30Z" fill="#1f8a4c" stroke="#1f8a4c" stroke-width="5" stroke-linejoin="round"/><path d="m50 1 4.4 9 9.9 1.400-7.200 7 1.700 9.800L50 23.600 41.200 28.200 42.900 18.400 35.700 11.400 45.600 10Z" fill="#ffc62e"/><g fill="#ff5b37"><circle cx="42" cy="51" r="5"/><circle cx="66" cy="72" r="5.500"/></g><g fill="#ffc62e"><circle cx="58" cy="46" r="4.500"/><circle cx="33" cy="73" r="5.500"/></g><circle cx="50" cy="66" r="5" fill="#7ec8ff"/></svg>';
/** The picture of the child that was chosen on the market. own: the picture from this app. */
export const face = (p, own) => hub && /^[a-z]+$/.test(p?.face ?? '') ? `${MARKET}pics/face/${p.face}.webp` : own ?? '';
/** The button that leads back to the market. leave() is called first, to stop the voice. */
export function marketButton(leave) { if (!hub) return; const b = document.createElement('button'); b.id = 'market'; b.className = 'round'; b.setAttribute('aria-label', 'Helper Market'); b.innerHTML = TREE; b.onclick = () => { leave(); toMarket(); }; document.body.append(b); }
