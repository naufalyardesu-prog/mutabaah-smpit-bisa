// Service worker Mutaba'ah: simpan tampilan biar cepat dibuka. Data selalu diambil dari server.
const CACHE = 'mutabaah-v11';
const SHELL = ['/', '/config.js', '/manifest.json', '/icons/icon-192.png'];

// Simpan file satu per satu; kalau ada yang gagal, service worker tetap terpasang (penting untuk notifikasi).
self.addEventListener('install', (e) => {
  e.waitUntil(caches.open(CACHE)
    .then((c) => Promise.all(SHELL.map((u) => c.add(u).catch(() => null))))
    .then(() => self.skipWaiting()));
});

self.addEventListener('activate', (e) => {
  e.waitUntil(
    caches.keys().then((keys) => Promise.all(keys.filter((k) => k !== CACHE).map((k) => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', (e) => {
  const req = e.request;
  if (req.method !== 'GET') return;                     // panggilan data (POST) tidak pernah di-cache
  const url = new URL(req.url);
  if (url.origin !== self.location.origin) return;      // CDN & Google dibiarkan lewat browser
  if (url.pathname.startsWith('/api/')) return;          // fungsi Vercel selalu langsung ke server

  // Halaman & config: coba internet dulu (biar update langsung kebagian), kalau offline pakai cache.
  if (req.mode === 'navigate' || url.pathname === '/config.js') {
    e.respondWith(
      fetch(req).then((res) => {
        const copy = res.clone();
        caches.open(CACHE).then((c) => c.put(req.mode === 'navigate' ? '/' : req, copy));
        return res;
      }).catch(() => caches.match(req.mode === 'navigate' ? '/' : req))
    );
    return;
  }
  // Ikon & file statis lain: cache dulu.
  e.respondWith(caches.match(req).then((hit) => hit || fetch(req).then((res) => {
    const copy = res.clone();
    caches.open(CACHE).then((c) => c.put(req, copy));
    return res;
  })));
});

// ---------- Pengingat (web push) ----------
self.addEventListener('push', (e) => {
  let d = {};
  try { d = e.data ? e.data.json() : {}; } catch (_) { d = { body: e.data && e.data.text() }; }
  e.waitUntil(self.registration.showNotification(d.title || "Mutaba'ah Harian", {
    body: d.body || "Sudahkah kamu melengkapi mutaba'ah hari ini?",
    icon: '/icons/icon-192.png',
    badge: '/icons/badge-96.png',
    tag: d.tag || 'mutabaah-pengingat',
    renotify: true,
    vibrate: [120, 60, 120],
    data: { url: d.url || '/' }
  }));
});

self.addEventListener('notificationclick', (e) => {
  e.notification.close();
  const target = (e.notification.data && e.notification.data.url) || '/';
  e.waitUntil(self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then((list) => {
    for (const w of list) { if ('focus' in w) { w.navigate && w.navigate(target); return w.focus(); } }
    return self.clients.openWindow(target);
  }));
});
