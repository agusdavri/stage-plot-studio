/* Service worker di Stage Plot Studio. Generato da vite.config.ts (plugin
 * sps-offline): non modificare dist/sw.js a mano. */
const CACHE = 'sps-77f40abb2a';
const FILES = ["./","favicon.svg","manifest.webmanifest","icon-192.png","icon-512.png","assets/index-D8KplCSK.css","assets/runtime-DHVkBbOc.js","assets/fflate-BfetQMlO.js","assets/three-CDmNYbCe.js","assets/jspdf-ByHpI99x.js","assets/index-BpY61G47.js","assets/it-DI1F5VU8.js","assets/en-KLxxEyA3.js","assets/modelsChunk-DzGIj-CP.js","assets/View3D-ByPVa6wH.js","assets/PatchPage-CsXsZQJz.js","assets/MonitorPage-DGVpOHa0.js","assets/ProjectPage-nVgGxLvf.js","assets/RiderPage-B_pEMrmv.js","assets/CalcPage-evNf9gBw.js","assets/ChecksPage-XBWFzgFX.js","assets/Dialogs-CsVqxMmr.js","assets/ExportPage-BdIrTDog.js","assets/offscreen-CNGzczfl.js","assets/pdf-D0rczUMQ.js","assets/NewProjectWizard-n5vIZ1zt.js"];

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
