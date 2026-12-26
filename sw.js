// Каждая сборка кладёт свои файлы в отдельный кэш целиком, поэтому старая и новая версии не смешиваются. Список и версию подставляет tools/build.js.
const CACHE = 'leoski-4f8e28ecd91d', FILES = ["./","app.bin","index.html","lock.js","manifest.webmanifest","icon-192.png","icon-180.png","icon-512.png","photos/canillo.webp","photos/tarter-tsd4.webp","photos/font-negre.webp","photos/gondola.webp","photos/chair-6.webp","photos/chair-4.webp","photos/chair-fixed.webp","photos/platter.webp"];
self.addEventListener('install', e => e.waitUntil(caches.open(CACHE).then(c => c.addAll(FILES.map(f => new Request(f, { cache: 'reload' })))).then(() => self.skipWaiting())));
self.addEventListener('activate', e => e.waitUntil(caches.keys().then(k => Promise.all(k.filter(x => x.startsWith('leoski-') && x !== CACHE).map(x => caches.delete(x)))).then(() => self.clients.claim())));
self.addEventListener('fetch', e => {
  if (e.request.method !== 'GET' || new URL(e.request.url).origin !== location.origin) return;
  e.respondWith(caches.open(CACHE).then(async c => (await c.match(e.request, { ignoreSearch: true })) || fetch(e.request)));
});
