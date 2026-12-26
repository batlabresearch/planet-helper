// Keeps the whole app on the tablet so it opens without internet. Change V when files change.
const V = 'planet-helper-16';
const FILES = ['./', 'index.html', 'style.css', 'manifest.json', 'icon-192.png', 'icon-512.png', 'fonts/en.ttf', 'fonts/ko.ttf', 'fonts/zh.ttf', 'fonts/ui.woff', 'fonts/names.woff', 'js/vendor/three.js', 'voice/index.json', 'voice/all.mp3', 'voice/more.json', 'voice/more.mp3', 'sound/fx.json', 'sound/fx.mp3',
  ...['album', 'bath', 'bedtime', 'cards', 'data', 'foam', 'fuel', 'guide', 'home', 'hub', 'icons', 'lab', 'launch', 'main', 'models', 'parent', 'plan', 'players', 'post', 'press', 'sfx', 'space', 'stages', 'station', 'store', 'visit', 'voice', 'workshop', 'world'].map(f => `js/${f}.js`),
  ...['sun', 'mercury', 'venus', 'earth', 'clouds', 'moon', 'mars', 'jupiter', 'saturn', 'uranus', 'neptune', 'sky', 'space'].map(f => `tex/${f}.jpg`), 'tex/ring.png', 'tex/stars.json'];
self.addEventListener('install', e => e.waitUntil(caches.open(V).then(c => c.addAll(FILES.map(f => new Request(f, { cache: 'reload' })))).then(() => self.skipWaiting())));
self.addEventListener('activate', e => e.waitUntil(caches.keys().then(k => Promise.all(k.filter(n => n.startsWith('planet-helper-') && n !== V).map(n => caches.delete(n)))).then(() => self.clients.claim())));
self.addEventListener('fetch', e => { if (e.request.method === 'GET' && new URL(e.request.url).origin === location.origin) e.respondWith(caches.match(e.request, { ignoreSearch: true }).then(r => r ?? fetch(e.request))); });
