/* global __PUBLIC_FILES__, __REVISION__ */
// Filled by build-worker.js. Only cache public app files, never API responses.
const files = __PUBLIC_FILES__;
const version = 'sathi-' + __REVISION__;
self.addEventListener('install', (event) => {
  event.waitUntil(caches.open(version).then((c) => c.addAll(files)));
});
self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) =>
        Promise.all(
          keys.filter((k) => k.startsWith('sathi-') && k !== version).map((k) => caches.delete(k)),
        ),
      )
      .then(() => self.clients.claim()),
  );
});
self.addEventListener('fetch', (event) => {
  const req = event.request,
    url = new URL(req.url);
  if (
    req.method !== 'GET' ||
    url.origin !== self.location.origin ||
    url.pathname.startsWith('/api')
  )
    return;
  if (req.mode === 'navigate') {
    event.respondWith(fetch(req).catch(() => caches.match('/index.html')));
  } else if (files.includes(url.pathname)) {
    event.respondWith(caches.match(url.pathname).then((hit) => hit || fetch(req)));
  }
});
