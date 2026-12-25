// Buttons for small fingers. A browser takes only a still touch with one single finger as a click: when the finger slid a little,
// or the other hand rested on the screen, nothing happened. Here a button works when the finger that went down on it comes up near it.
const SEL = 'button,.steps .on', OWN = '.mail,#gear';      // the letter and the settings button follow the finger themselves
const PAGE = '#parent,.join', near = b => b.closest(PAGE) ? 10 : 44, live = new Map(); let last = -9999;      // PAGE: pages that scroll, where a moving finger mostly wants to scroll
const far = (b, x, y) => { const r = b.getBoundingClientRect(); return Math.hypot(Math.max(r.left - x, 0, x - r.right), Math.max(r.top - y, 0, y - r.bottom)); };
const on = (type, f, o) => addEventListener(type, f, { capture: true, ...o });

/** The button under the finger, or the closest one when the finger came down a little beside it. */
function find(t, x, y) {
  const b = t.closest(SEL); if (b) return b; const box = t.closest('.shield,.tray'); if (!box) return null;
  let best = null, d = box.matches('.shield') ? 60 : 18; for (const q of box.querySelectorAll('button')) { const f = far(q, x, y); if (f < d) { d = f; best = q; } } return best;
}
on('pointerdown', e => {
  if (e.pointerType === 'mouse' || !(e.target instanceof Element)) return; const x = e.clientX, y = e.clientY;
  let b = find(e.target, x, y); if (b && (b.matches(OWN) || b.disabled)) b = null;
  const tray = e.target.closest('.tray'), wide = tray && tray.scrollWidth > tray.clientWidth + 2; if (!b && !wide) return;
  live.set(e.pointerId, { b, t: b?.contains(e.target) ? e.target : b, x, y, tray: wide ? tray : null, left: tray?.scrollLeft, px: x, pt: e.timeStamp, v: 0 }); b?.classList.add('down');
}, { passive: true });
on('pointermove', e => {
  const q = live.get(e.pointerId); if (!q) return; const dx = e.clientX - q.x;
  if (q.tray && !q.pull && Math.abs(dx) > 30) { q.pull = true; q.x = q.px = e.clientX; q.pt = e.timeStamp; return; }
  if (q.pull) {           // a row of things that is wider than the screen follows the finger
    q.b?.classList.remove('down'); q.tray.scrollLeft = q.left - dx; const dt = e.timeStamp - q.pt; if (dt > 0) q.v = .6 * q.v + .4 * (e.clientX - q.px) / dt; q.px = e.clientX; q.pt = e.timeStamp; return;
  }
  q.b?.classList.toggle('down', far(q.b, e.clientX, e.clientY) <= near(q.b));
}, { passive: true });
on('pointerup', e => {
  const q = live.get(e.pointerId); if (!q) return; live.delete(e.pointerId); let { b, t } = q; b?.classList.remove('down');
  if (q.pull) { if (Math.abs(q.v) > .25 && e.timeStamp - q.pt < 60) q.tray.scrollBy({ left: -q.v * 260, behavior: 'smooth' }); return; }
  if (!b) return;
  if (!b.isConnected) { const c = document.elementFromPoint(q.x, q.y)?.closest(SEL); if (!c || JSON.stringify(c.dataset) !== JSON.stringify(b.dataset) || c.className.split(' ')[0] !== b.className.split(' ')[0]) return; b = t = c; }   // drawn again in between
  if (far(b, e.clientX, e.clientY) > near(b) || document.querySelector('.shield') && !b.closest('.shield,dialog,#home,#start')) return;
  last = performance.now(); (t.isConnected ? t : b).dispatchEvent(new MouseEvent('click', { bubbles: true, cancelable: true, composed: true, view: window, detail: 1, clientX: e.clientX, clientY: e.clientY }));
});
on('pointercancel', e => { live.get(e.pointerId)?.b?.classList.remove('down'); live.delete(e.pointerId); }, { passive: true });
// the browser's own click after the same touch must not press a second time, also not on something that has just appeared there
on('click', e => {
  if (!e.isTrusted || !(e.pointerType === 'touch' || e.pointerType === 'pen' || e.pointerType === undefined && performance.now() - last < 900)) return;
  if (e.target.closest?.(SEL)) { e.stopImmediatePropagation(); e.preventDefault(); }
});
