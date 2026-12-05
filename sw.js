/* Service worker di Stage Plot Studio. Generato da vite.config.ts (plugin
 * sps-offline): non modificare dist/sw.js a mano. */
const CACHE = 'sps-4d6b12192a';
const FILES = ["./","favicon.svg","manifest.webmanifest","icon-192.png","icon-512.png","assets/index-BHKGIknr.css","assets/runtime-DHVkBbOc.js","assets/fflate-IcAcIkKG.js","assets/jspdf-C4HVEyBh.js","assets/three-CA4mozSZ.js","assets/index-ZPchNgzw.js","assets/it-DGVlc9wC.js","assets/en-BxI5EVEn.js","assets/View3D-TOBKUKH1.js","assets/PatchPage-CcGC5Vto.js","assets/MonitorPage-9R3JJVnK.js","assets/ProjectPage-BCXILynu.js","assets/RiderPage-zQKMd8Zl.js","assets/CalcPage-niITwBIY.js","assets/ChecksPage-BGEcZfra.js","assets/ExportPage-IGH7TDNk.js","assets/pdf-XJOkGCS1.js","assets/offscreen-DCrzTd1u.js"];

self.addEventListener('install', (e) => {
  e.waitUntil(
    caches
      .open(CACHE)
      .then((c) => c.addAll(FILES))
      .then(() => self.skipWaiting()),
  );
});

self.addEventListener('activate', (e) => {
  e.waitUntil(
    caches
      .keys()
      .then((keys) => Promise.all(keys.filter((k) => k.startsWith('sps-') && k !== CACHE).map((k) => caches.delete(k))))
      .then(() => self.clients.claim()),
  );
});

self.addEventListener('fetch', (e) => {
  const req = e.request;
  if (req.method !== 'GET' || new URL(req.url).origin !== location.origin) return;
  // pagina: prima la rete (aggiornamenti subito), poi la copia salvata
  if (req.mode === 'navigate') {
    e.respondWith(
      fetch(req)
        .then((res) => {
          const copy = res.clone();
          caches.open(CACHE).then((c) => c.put('./', copy));
          return res;
        })
        .catch(() => caches.match('./', { ignoreVary: true })),
    );
    return;
  }
  // file con hash nel nome: prima la cache
  e.respondWith(caches.match(req, { ignoreVary: true }).then((hit) => hit || fetch(req)));
});
