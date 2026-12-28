// 点さがし:圏外でもアプリと保存済みの地図を開けるようにする
const VER = 'tensagashi-v13', TILES = 'gsi-tiles-v1';
const FILES = ['./', './index.html', './leaflet.js', './leaflet.css', './manifest.json', './icon-192.png', './icon-512.png'];
self.addEventListener('install', e => {
  e.waitUntil(caches.open(VER).then(c => c.addAll(FILES)).then(() => self.skipWaiting()));
});
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== VER && k !== TILES).map(k => caches.delete(k)))).then(() => self.clients.claim()));
});
self.addEventListener('fetch', e => {
  const req = e.request, u = new URL(req.url);
  if (req.method !== 'GET') return;
  if (u.hostname === 'cyberjapandata.gsi.go.jp') {
    // 地図:保存済みがあればそれ、無ければネットから取って保存
    e.respondWith(caches.open(TILES).then(async c => (await c.match(req.url)) ||
      fetch(req).then(r => { if (r.ok || r.type === 'opaque') c.put(req.url, r.clone()); return r; })));
    return;
  }
  if (u.origin === location.origin) {
    // アプリ本体:手元の保存分をすぐ使い、電波があれば裏で最新に入れ替える
    e.respondWith(caches.open(VER).then(async c => {
      const hit = await c.match(req, { ignoreSearch: true }) || (req.mode === 'navigate' ? await c.match('./index.html') : null);
      const net = fetch(req).then(r => { if (r.ok) c.put(req, r.clone()); return r; }).catch(() => null);
      return hit || (await net) || new Response('オフラインです', { status: 503, headers: { 'Content-Type': 'text/plain; charset=utf-8' } });
    }));
  }
});
