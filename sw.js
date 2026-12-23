const CACHE = 'seriesmap-v309';
const ART = 'seriesmap-art';     // series artwork: kept across versions, so it's on hand at once every launch
const FILES = ['./', './index.html', './manifest.json', './icon-192.png', './icon-512.png'];
self.addEventListener('install', e => { e.waitUntil(caches.open(CACHE).then(c => c.addAll(FILES))); self.skipWaiting(); });
self.addEventListener('activate', e => { e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== CACHE && k !== ART).map(k => caches.delete(k))))); self.clients.claim(); });
self.addEventListener('fetch', e => {
    const u = new URL(e.request.url);
    if (e.request.method === 'GET' && /(^|\.)(media\.trakt\.tv|mzstatic\.com|static\.tvmaze\.com|image\.tmdb\.org)$/.test(u.hostname)) {
        e.respondWith(caches.open(ART).then(c => c.match(e.request.url).then(hit => hit || fetch(e.request.url, { mode: 'cors', credentials: 'omit' })
            .then(r => { if (r.ok) c.put(e.request.url, r.clone()); return r; })
            .catch(() => fetch(e.request)))));      // no CORS from that host: the plain request, left to the browser's cache
        return;
    }
    if (e.request.method !== 'GET' || /(^|\.)(trakt\.tv|apple\.com|mzstatic\.com|api\.tvmaze\.com)$/.test(u.hostname)) return;      // Trakt and iTunes always live; artwork left to the browser's own cache
    // the app's own files: always checked with the site first (never a stale copy from the browser's cache), so an update comes straight in
    e.respondWith((u.origin === location.origin ? fetch(e.request.url, { cache: 'no-cache', credentials: 'same-origin' }) : fetch(e.request)).then(r => { if (r.ok && (u.origin === location.origin || u.hostname.includes('fonts.g'))) { const cp = r.clone(); caches.open(CACHE).then(c => c.put(e.request, cp)); } return r; })
        .catch(() => caches.match(e.request).then(r => r || caches.match('./index.html'))));
});
