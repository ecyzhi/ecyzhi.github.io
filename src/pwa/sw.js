// Service worker for ecyzhi.com. The build (src/pwa/integration.mjs) copies
// this file to dist/sw.js and fills in VERSION and PRECACHE with every page
// and asset in the build, so the site and its tools work offline once a
// visitor has opened it once.
const VERSION = '__VERSION__';
const PRECACHE = __PRECACHE__;
const CACHE = `ecyzhi-${VERSION}`;

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches
      .open(CACHE)
      // cache: 'reload' skips the browser's HTTP cache. GitHub Pages lets
      // browsers keep pages for 10 minutes, so without it a fresh deploy could
      // precache an old page that points at scripts the deploy removed.
      .then((cache) => cache.addAll(PRECACHE.map((url) => new Request(url, { cache: 'reload' }))))
      .then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    (async () => {
      // Drop anything the old Flutter site left behind, and older versions of
      // this site except the one just before this, which pages that are still
      // open may need for their scripts. It goes at the next update.
      // Cache storage is shared by the whole origin: leave other caches alone,
      // such as Sunpaw's ('sunpaw-*', from its own worker at /sunpaw/).
      const keys = await caches.keys();
      const ours = keys.filter((key) => key.startsWith('ecyzhi-') && key !== CACHE);
      // caches.keys() lists caches in the order they were made.
      const keepPrev = ours.length ? ours[ours.length - 1] : null;
      const flutter = keys.filter((key) => key.startsWith('flutter-'));
      await Promise.all([...ours.filter((key) => key !== keepPrev), ...flutter].map((key) => caches.delete(key)));
      await self.clients.claim();
    })()
  );
});

// '/tools/collage' and '/tools/collage/index.html' are cached as '/tools/collage/'.
function pageKey(url) {
  let path = url.pathname.replace(/index\.html$/, '');
  if (!path.endsWith('/') && !/\.[a-z0-9]+$/i.test(path)) path += '/';
  return path;
}

function keep(cache, key, response) {
  if (response.ok && response.type === 'basic' && !response.redirected) {
    cache.put(key, response.clone());
  }
  return response;
}

self.addEventListener('fetch', (event) => {
  const { request } = event;
  if (request.method !== 'GET') return;
  const url = new URL(request.url);
  if (url.origin !== self.location.origin) return;

  if (request.mode === 'navigate') {
    // Pages: network first so visitors online always get the latest copy,
    // then the cached page, then the 404 page as a last resort.
    event.respondWith(
      (async () => {
        const cache = await caches.open(CACHE);
        const key = pageKey(url);
        try {
          // 'no-cache' checks with the server every time, for the same reason
          // as above: a stale page would ask for scripts that no longer exist.
          // redirect: 'manual' hands a server redirect (such as GitHub Pages'
          // /sunpaw -> /sunpaw/ for project sites) back to the browser. Following it
          // here would answer the navigation with a redirected response, which
          // the browser rejects, so the page fails to load.
          return keep(cache, key, await fetch(url.href, { cache: 'no-cache', credentials: 'same-origin', redirect: 'manual' }));
        } catch {
          return (await cache.match(key, { ignoreVary: true })) || (await cache.match('/404.html', { ignoreVary: true })) || Response.error();
        }
      })()
    );
    return;
  }

  // Assets: built files have hashed names, so the cached copy is safe to use.
  event.respondWith(
    (async () => {
      const cache = await caches.open(CACHE);
      const cached = await cache.match(request, { ignoreSearch: true, ignoreVary: true });
      if (cached) return cached;
      // A page from an older version may still be open and ask for that
      // version's files. Look in every cache before going to the network.
      const older = await caches.match(request, { ignoreSearch: true, ignoreVary: true });
      if (older) return older;
      return keep(cache, request, await fetch(request));
    })()
  );
});
