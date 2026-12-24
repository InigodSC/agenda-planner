// Guarda la app para abrirla sin conexión. Red primero: los cambios publicados llegan solos.
const CACHE = 'rueda-v10';
const ARCHIVOS = [
  './', './manifest.webmanifest', './config.js', './index.html',
  './css/cristal.css', './css/estilos.css', './js/dominio/temas.js', './js/ui/temas.js', './icons/icon-180.png', './icons/icon-192.png', './icons/icon-512.png', './icons/icon-maskable-512.png', './icons/icon.svg', './js/datos/almacen.js', './js/datos/demo.js', './js/datos/firebase.js', './js/datos/firestore.js', './js/dominio/appearance.js', './js/dominio/backup.js', './js/dominio/blocks.js', './js/dominio/copy.js', './js/dominio/geometry.js', './js/dominio/ids.js', './js/dominio/key.js', './js/dominio/labels.js', './js/dominio/ops.js', './js/dominio/time.js', './js/dominio/types.js', './js/dominio/validate.js', './js/principal.js', './js/ui/app.js', './js/ui/calendario.js', './js/ui/dialogos.js', './js/ui/dom.js', './js/ui/rueda.js', './vendor/anime.esm.min.js', './vendor/firebase-app.js', './vendor/firebase-firestore.js',
];
self.addEventListener('install', (e) => {
  e.waitUntil(caches.open(CACHE).then((c) => c.addAll(ARCHIVOS)).then(() => self.skipWaiting()));
});
self.addEventListener('activate', (e) => {
  e.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(keys.filter((k) => k !== CACHE).map((k) => caches.delete(k))))
      .then(() => self.clients.claim()),
  );
});
self.addEventListener('fetch', (e) => {
  const url = new URL(e.request.url);
  if (e.request.method !== 'GET' || url.origin !== location.origin) return;
  e.respondWith(
    fetch(e.request)
      .then((r) => {
        if (r.ok) {
          const copy = r.clone();
          caches.open(CACHE).then((c) => c.put(e.request, copy));
        }
        return r;
      })
      .catch(() => caches.match(e.request, { ignoreSearch: true })),
  );
});
