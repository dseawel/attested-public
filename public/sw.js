// Attested service worker: makes the app installable and readable offline.
// - The app shell (index.html) is network-first, so new deploys show up right away.
// - Built assets have content-hashed names, so they are cache-first.
// - Chapter data is stale-while-revalidate: instant from cache, refreshed in the background.
const CACHE = 'attested-v1';
const SHELL = ['./', './index.html', './favicon.svg', './manifest.webmanifest', './data/witnesses.json'];

self.addEventListener('install', (e) => {
  e.waitUntil(caches.open(CACHE).then((c) => c.addAll(SHELL)).then(() => self.skipWaiting()));
});

self.addEventListener('activate', (e) => {
  e.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(keys.filter((k) => k !== CACHE).map((k) => caches.delete(k))))
      // Clear any page kept by mistake as a data file (see isPage), so it's fetched fresh.
      .then(() => caches.open(CACHE)).then((c) => c.keys().then((reqs) => Promise.all(reqs.map((r) => c.match(r)
        .then((res) => res && isPage(r, res) && c.delete(r))))))
      .then(() => self.clients.claim()),
  );
});

self.addEventListener('fetch', (e) => {
  const url = new URL(e.request.url);
  if (e.request.method !== 'GET' || url.origin !== location.origin) return;

  if (e.request.mode === 'navigate') {
    e.respondWith(fetch(e.request).then((r) => put(e.request, r)).catch(() => caches.match('./index.html')));
  } else if (url.pathname.includes('/assets/')) {
    e.respondWith(caches.match(e.request).then((hit) => hit ?? fetch(e.request).then((r) => put(e.request, r))));
  } else if (url.pathname.includes('/data/')) {
    e.respondWith(caches.match(e.request).then((hit) => {
      const fresh = fetch(e.request).then((r) => put(e.request, r));
      return hit ?? fresh;
    }));
  }
});

// A data file that isn't there yet comes back as the app's page (the host's fallback), with a 200: never keep that, or
// a newly added file (a voice's timings) stays "missing" from the cache until the next visit.
const isPage = (req, res) => new URL(req.url).pathname.includes('/data/') && (res.headers.get('content-type') ?? '').includes('text/html');

function put(req, res) {
  if (res.ok && !isPage(req, res)) {
    const copy = res.clone();
    caches.open(CACHE).then((c) => c.put(req, copy));
  }
  return res;
}
