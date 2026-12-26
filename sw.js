// Keeps the whole app on the tablet so it opens without internet. Change V when files change.
const V = 'planet-helper-20';
const FILES = ['./', 'index.html', 'style.css', 'manifest.json', 'icon-192.png', 'icon-512.png', 'fonts/en.ttf', 'fonts/ko.ttf', 'fonts/zh.ttf', 'fonts/say-ko.woff', 'fonts/say-zh.woff', 'fonts/ui.woff', 'fonts/names.woff', 'js/vendor/three.js', 'voice/index.json', 'voice/all.mp3', 'voice/more.json', 'voice/more.mp3', 'sound/fx.json', 'sound/fx.mp3',
  ...['album', 'bath', 'bedtime', 'cards', 'data', 'foam', 'fuel', 'guide', 'home', 'hub', 'icons', 'lang', 'lab', 'launch', 'main', 'models', 'parent', 'plan', 'players', 'post', 'press', 'sfx', 'space', 'stages', 'station', 'store', 'visit', 'voice', 'workshop', 'words', 'world'].map(f => `js/${f}.js`),
  ...['sun', 'mercury', 'venus', 'earth', 'clouds', 'moon', 'mars', 'jupiter', 'saturn', 'uranus', 'neptune', 'sky', 'space'].map(f => `tex/${f}.jpg`), 'tex/ring.png', 'tex/stars.json'];
// A Korean or Chinese guide is a big file: it is kept from the first time somebody uses it, and fetched again with a new version only where it was kept.
const TALK = /\/voice\/(ko|zh)(-more)?\.(json|mp3)$/;
self.addEventListener('install', e => e.waitUntil((async () => {
  const had = new Set(); for (const n of await caches.keys()) if (n.startsWith('planet-helper-') && n !== V) for (const r of await (await caches.open(n)).keys()) if (TALK.test(new URL(r.url).pathname)) had.add(new URL(r.url).pathname);
  const c = await caches.open(V); await c.addAll(FILES.map(f => new Request(f, { cache: 'reload' }))); await Promise.all([...had].map(u => c.add(new Request(u, { cache: 'reload' })).catch(() => { }))); await self.skipWaiting();
})()));
self.addEventListener('activate', e => e.waitUntil(caches.keys().then(k => Promise.all(k.filter(n => n.startsWith('planet-helper-') && n !== V).map(n => caches.delete(n)))).then(() => self.clients.claim())));
self.addEventListener('fetch', e => {
  if (e.request.method !== 'GET' || new URL(e.request.url).origin !== location.origin) return;
  e.respondWith((async () => {
    const c = await caches.open(V), talk = TALK.test(new URL(e.request.url).pathname), again = talk && e.request.cache === 'reload', r = !again && (await c.match(e.request, { ignoreSearch: true }) ?? (talk ? null : await caches.match(e.request))); if (r) return r;
    if (!talk) return fetch(e.request); const n = await fetch(new Request(e.request.url, { cache: 'no-cache' })); if (n.ok) e.waitUntil(c.put(e.request.url, n.clone()).catch(() => { })); return n;
  })());
});
