// Service worker: zet alle bestanden van de app klaar op je gsm, zodat ze zonder internet werkt.
// VERSIE en BESTANDEN worden bij het bouwen ingevuld (zie vite.config.js).
const VERSIE = '__VERSIE__', BESTANDEN = __BESTANDEN__;
const NAAM = 'budgetkok-' + VERSIE;

self.addEventListener('install', (e) => {
  e.waitUntil(caches.open(NAAM).then((c) => c.addAll(BESTANDEN.map((u) => new Request(u, { cache: 'reload' })))));
});

self.addEventListener('activate', (e) => {
  e.waitUntil((async () => {
    for (const n of await caches.keys()) if (n.startsWith('budgetkok-') && n !== NAAM) await caches.delete(n);
    await self.clients.claim();
  })());
});

// De nieuwe versie neemt pas over als jij op "Vernieuw" tikt, nooit midden in het koken.
self.addEventListener('message', (e) => { if (e.data === 'neem-over') self.skipWaiting(); });

self.addEventListener('fetch', (e) => {
  const u = new URL(e.request.url);
  if (e.request.method !== 'GET' || u.origin !== location.origin || !u.href.startsWith(self.registration.scope)) return;
  e.respondWith((async () => {
    const c = await caches.open(NAAM);
    const bewaard = await c.match(e.request.mode === 'navigate' ? './' : e.request, { ignoreSearch: true, ignoreVary: true });
    return bewaard ?? fetch(e.request);
  })());
});
