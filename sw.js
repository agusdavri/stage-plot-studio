/* Service worker di Stage Plot Studio. Generato da vite.config.ts (plugin
 * sps-offline): non modificare dist/sw.js a mano. */
const CACHE = 'sps-82325a8216';
const FILES = ["./","favicon.svg","manifest.webmanifest","icon-192.png","icon-512.png","assets/index-CmBrf52g.css","assets/runtime-DHVkBbOc.js","assets/fflate-BfetQMlO.js","assets/three-D6R7rB-n.js","assets/jspdf-ByHpI99x.js","assets/index-_xYIYLjL.js","assets/it-C7Egr18y.js","assets/en-GjskBJvr.js","assets/modelsChunk-BjpfHcEq.js","assets/LineCheckPage-BiIa27R-.js","assets/View3D-DaELScj3.js","assets/PatchPage-CBaWQT6Q.js","assets/MonitorPage-Dbnm9i2v.js","assets/ProjectPage-BkS4NN37.js","assets/RiderPage-hO60mA8h.js","assets/CalcPage-BQ9SH_rs.js","assets/ChecksPage-CGj2bhp2.js","assets/Dialogs-Dep0DVBu.js","assets/ExportPage-CsTXr05Y.js","assets/offscreen-CPEdG4qq.js","assets/pdf-CeIW8C0e.js","assets/labels-Bz_uJmzS.js","assets/text-DV9RaYTs.js","assets/NewProjectWizard-DunPWzx_.js"];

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
