// Soap and water for the planet bath: foam that sticks and slides, soap bubbles that float up and pop, drops that fly off the sponge.
import { sfx } from './sfx.js';
const rnd = (a, b) => a + Math.random() * (b - a), TAU = Math.PI * 2;
const sprite = (w, draw) => { const c = document.createElement('canvas'); c.width = c.height = w; const x = c.getContext('2d'); x.translate(w / 2, w / 2); draw(x, w / 2); return c; };
let art = null;
/** The pictures are painted once and then only stamped, so many of them stay light for the tablet. */
function paint() {
  const cell = (x, a, b, r) => {      // one small bubble in the foam: a thin skin with light in it
    const g = x.createRadialGradient(a, b, r * .2, a, b, r); g.addColorStop(0, 'rgba(255,255,255,.5)'); g.addColorStop(.7, 'rgba(240,249,255,.62)'); g.addColorStop(.92, 'rgba(255,255,255,.95)'); g.addColorStop(1, 'rgba(178,214,240,.8)');
    x.fillStyle = g; x.beginPath(); x.arc(a, b, r, 0, TAU); x.fill(); x.fillStyle = '#fff'; x.beginPath(); x.ellipse(a - r * .36, b - r * .4, r * .26, r * .16, -.75, 0, TAU); x.fill();
  };
  const lump = () => sprite(160, x => {
    const g = x.createRadialGradient(0, 0, 8, 0, 0, 58); g.addColorStop(0, 'rgba(255,255,255,.95)'); g.addColorStop(.6, 'rgba(246,252,255,.85)'); g.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = g; x.beginPath(); x.ellipse(0, 0, 58, 48, 0, 0, TAU); x.fill();
    for (let i = 0; i < 30; i++) { const a = rnd(0, TAU), q = Math.sqrt(Math.random()) * 56; cell(x, Math.cos(a) * q, Math.sin(a) * q * .82, rnd(5, 12) * (1.25 - q / 110)); } for (let i = 0; i < 5; i++) cell(x, rnd(-34, 34), rnd(-26, 24), rnd(12, 20));
  });
  const ball = tint => sprite(160, (x, r) => {
    r *= .94; const g = x.createRadialGradient(0, 0, r * .55, 0, 0, r); g.addColorStop(0, 'rgba(255,255,255,.04)'); g.addColorStop(.7, 'rgba(214,240,255,.14)'); g.addColorStop(.93, 'rgba(235,248,255,.5)'); g.addColorStop(1, 'rgba(255,255,255,.85)'); x.fillStyle = g; x.beginPath(); x.arc(0, 0, r, 0, TAU); x.fill();
    x.lineCap = 'round'; tint.forEach((c, i) => { x.strokeStyle = c; x.lineWidth = r * .1; x.beginPath(); x.arc(0, 0, r * (.84 - i * .085), .25 + i * .22, 1.75 - i * .12); x.stroke(); });      // the colours of a soap skin
    x.fillStyle = 'rgba(255,255,255,.95)'; x.beginPath(); x.ellipse(-r * .42, -r * .46, r * .24, r * .13, -.75, 0, TAU); x.fill(); x.beginPath(); x.arc(-r * .62, -r * .12, r * .06, 0, TAU); x.fill();
  });
  const drop = sprite(96, (x, r) => {      // flies to the right, with its tail on the left
    const g = x.createLinearGradient(0, -r * .5, 0, r * .5); g.addColorStop(0, '#f2fbff'); g.addColorStop(.45, '#a9defc'); g.addColorStop(1, '#4fa9e6'); x.fillStyle = g; x.beginPath(); x.moveTo(-r * .95, 0); x.bezierCurveTo(-r * .3, -r * .1, -r * .1, -r * .52, r * .38, -r * .52); x.arc(r * .38, 0, r * .52, -Math.PI / 2, Math.PI / 2); x.bezierCurveTo(-r * .1, r * .52, -r * .3, r * .1, -r * .95, 0); x.fill();
    x.fillStyle = 'rgba(255,255,255,.95)'; x.beginPath(); x.ellipse(r * .5, -r * .22, r * .17, r * .1, .3, 0, TAU); x.fill();
  });
  return { lumps: [lump(), lump(), lump(), lump(), lump()], balls: [['rgba(255,150,205,.6)', 'rgba(255,226,130,.5)', 'rgba(130,240,225,.55)'], ['rgba(150,190,255,.65)', 'rgba(205,160,255,.55)', 'rgba(255,170,190,.45)']].map(ball), drop };
}

/** inside(x, y): is this point on the planet? */
export function makeFoam(inside) {
  art ??= paint(); let foam = [], balls = [], drops = [], rings = [], way = 0, last = 0, heard = 0, popped = 0;
  const lump = (x, y, r = rnd(19, 42)) => { if (foam.length > 64) foam.shift(); foam.push({ x, y, r, s: art.lumps[Math.random() * 5 | 0], a: rnd(-.5, .5), v: rnd(5, 20), t: 0, end: rnd(1.5, 2.7) }); };
  const ball = (x, y, r = rnd(9, 30)) => { if (balls.length < 26) balls.push({ x, y, r, s: art.balls[Math.random() * 2 | 0], v: rnd(45, 115), w: rnd(0, TAU), t: 0, end: rnd(1.1, 2.8) }); };
  const spray = (x, y, dir, v, r = 4 + 11 * Math.random() ** 1.6) => { if (drops.length < 150) drops.push({ x, y, r, vx: Math.cos(dir) * v, vy: Math.sin(dir) * v, t: 0, end: rnd(.9, 1.5) }); };
  return {
    get count() { return [foam.length, balls.length, drops.length]; },
    /** The wet sponge is pressed on. */
    press(x, y) { if (!inside(x, y)) return; for (let i = 0; i < 12; i++) spray(x, y + 10, rnd(-Math.PI, 0), rnd(160, 480)); for (let i = 0; i < 4; i++) { lump(x + rnd(-45, 45), y + rnd(-22, 34)); if (i < 3) ball(x + rnd(-40, 40), y + rnd(-30, 10)); } sfx.spray(.8); },
    /** The sponge moved by (dx, dy). The faster it goes, the farther the water flies. */
    rub(x, y, dx, dy) {
      const now = performance.now(), d = Math.hypot(dx, dy), v = Math.min(3, d / Math.max(6, now - last)); last = now; if (!d || !inside(x, y)) return; const dir = Math.atan2(dy, dx);
      for (way += Math.min(d, 220); way > 13; way -= 13) {
        const k = Math.random(), a = x - dx * k, b = y - dy * k;
        if (Math.random() < .5) lump(a + rnd(-46, 46), b + rnd(-30, 34));
        if (Math.random() < .17) ball(a + rnd(-52, 52), b + rnd(-44, 20));
        if (Math.random() < .3 + v * .5) spray(x + Math.cos(dir) * 42 + rnd(-14, 14), y + Math.sin(dir) * 30 + rnd(-14, 14), dir + rnd(-.95, .95) - .25 * Math.sign(Math.cos(dir)), rnd(140, 330) + 240 * v);
      }
      if (v > .35 && now - heard > 210) { heard = now + rnd(0, 130); sfx.spray(.35 + .4 * Math.min(1, v)); }
    },
    /** A bucket of clean water: it takes all the foam along. */
    rinse(cx, cy, R) {
      for (const f of foam) { f.v = rnd(260, 620); f.end = f.t + rnd(.5, .95); }
      for (let i = 0; i < 100; i++) { const a = rnd(0, TAU), q = Math.sqrt(Math.random()) * R * 1.05; spray(cx + Math.cos(a) * q, cy - R * .5 + Math.sin(a) * q * .55, rnd(-Math.PI, 0), rnd(20, 190), rnd(6, 16)); } for (let i = 0; i < 10; i++) ball(cx + rnd(-R, R) * .9, cy + rnd(-R, R) * .6);
    },
    /** Moves and draws everything. k = canvas pixels per CSS pixel. */
    draw(c, dt, k, W, H) {
      const put = (s, x, y, w, h, a, al) => { c.globalAlpha = al; const p = Math.cos(a) * k, q = Math.sin(a) * k; c.setTransform(p, q, -q, p, x * k, y * k); c.drawImage(s, -w / 2, -h / 2, w, h); };
      for (const f of foam) { f.t += dt; f.y += f.v * dt; const q = Math.min(1, f.t / .13), z = Math.min(1, (f.end - f.t) / .45); if (z <= 0) continue; const w = f.r * 2.5 * (q < 1 ? .3 + .85 * q : 1.15 - .15 * Math.min(1, (f.t - .13) / .12)) * (.55 + .45 * z); put(f.s, f.x, f.y, w, w, f.a, .95 * Math.min(1, z * 1.6)); }
      for (const b of balls) { b.t += dt; b.y -= b.v * dt; b.x += Math.sin(b.t * 3 + b.w) * 24 * dt; if (b.t >= b.end) { rings.push({ x: b.x, y: b.y, r: b.r, t: 0 }); const now = performance.now(); if (now - popped > 170) { popped = now; sfx.bubble(); } continue; } const q = Math.min(1, b.t / .18), j = 1 + .05 * Math.sin(b.t * 9 + b.w), w = b.r * 2 * q; put(b.s, b.x, b.y, w * j, w / j, 0, 1); }
      for (const d of drops) { d.t += dt; d.vy += 1250 * dt; d.x += d.vx * dt; d.y += d.vy * dt; const v = Math.hypot(d.vx, d.vy), l = 1 + Math.min(.7, v / 1100); put(art.drop, d.x, d.y, d.r * 2 * l, d.r * 2 / Math.sqrt(l), Math.atan2(d.vy, d.vx), Math.max(0, Math.min(1, (d.end - d.t) * 4))); }
      c.setTransform(k, 0, 0, k, 0, 0); c.strokeStyle = '#fff'; c.lineCap = 'round';
      for (const r of rings) { r.t += dt / .2; if (r.t >= 1) continue; c.globalAlpha = 1 - r.t; c.lineWidth = 3 * (1 - r.t) + .5; for (let i = 0; i < 8; i++) { const a = i / 8 * TAU + r.r, p = r.r * (1 + .25 * r.t), q = r.r * (1.08 + .75 * r.t); c.beginPath(); c.moveTo(r.x + Math.cos(a) * p, r.y + Math.sin(a) * p); c.lineTo(r.x + Math.cos(a) * q, r.y + Math.sin(a) * q); c.stroke(); } }
      c.globalAlpha = 1; foam = foam.filter(f => f.t < f.end); balls = balls.filter(b => b.t < b.end); drops = drops.filter(d => d.t < d.end && d.y < H + 40); rings = rings.filter(r => r.t < 1);
    },
  };
}
