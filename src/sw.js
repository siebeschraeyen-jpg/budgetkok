// Service worker: zet alle bestanden van de app klaar op je gsm, zodat ze zonder internet werkt.
// VERSIE en BESTANDEN worden bij het bouwen ingevuld (zie vite.config.js).
const VERSIE = '__VERSIE__', BESTANDEN = __BESTANDEN__;
const NAAM = 'smartplate-' + VERSIE;

self.addEventListener('install', (e) => {
  e.waitUntil((async () => {
    await (await caches.open(NAAM)).addAll(BESTANDEN.map((u) => new Request(u, { cache: 'reload' })));
    // BudgetKok toonde "Vernieuw" niet aan wie de startvragen nog niet had ingevuld. Die versies vervangen we daarom vanzelf.
    if ((await caches.keys()).some((n) => n.startsWith('budgetkok-'))) await self.skipWaiting();
  })());
});

self.addEventListener('activate', (e) => {
  e.waitUntil((async () => {
    for (const n of await caches.keys()) if (/^(budgetkok|smartplate)-/.test(n) && n !== NAAM) await caches.delete(n);
    await self.clients.claim();
  })());
});

// Een latere versie neemt pas over als je op "Vernieuw" tikt of de app opnieuw opent, nooit midden in het koken.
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
