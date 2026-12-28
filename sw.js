// AzTourism Guide — service worker (offline paket)
// "Səfəri yüklə" ilə yüklənən fayllar azt-offline-v1 keşindədir.
// Xəritə plitələri: yalnız istifadəçinin baxdığı plitələr azt-tiles-v1-də saxlanılır (OSM qaydası).
const OFFLINE = 'azt-offline-v1', TILES = 'azt-tiles-v1';
self.addEventListener('install', e => self.skipWaiting());
self.addEventListener('activate', e => e.waitUntil(self.clients.claim()));
self.addEventListener('fetch', e => {
  const req = e.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  // Hava və API sorğuları: həmişə şəbəkədən
  if (url.hostname.includes('open-meteo.com') || url.pathname.includes('/v1/')) return;
  // Xəritə plitələri: şəbəkə, alınmasa keş; baxılan plitələr yadda saxlanılır
  if (/tile|\/\d+\/\d+\/\d+\.(png|jpg|webp|pbf)$/.test(url.pathname + url.hostname)) {
    e.respondWith(fetch(req).then(r => { if (r.ok) { const c = r.clone(); caches.open(TILES).then(ca => ca.put(req, c)); } return r; })
      .catch(() => caches.match(req)));
    return;
  }
  // Qalan hər şey: şəbəkə, internet yoxdursa offline keş
  e.respondWith(fetch(req).catch(async () => {
    const hit = await caches.match(req, { ignoreSearch: true });
    if (hit) return hit;
    if (req.mode === 'navigate') return caches.match('index.html');
    return Response.error();
  }));
});
