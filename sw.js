// Offline support. StudyTrack keeps copies of its own files so it opens without a connection.
// The app's own files are fetched fresh whenever the network is available (so updates show up
// right away) and served from the copy when it isn't. Fonts never change, so they come from the copy first.
const CACHE = 'studytrack-v1';
const APP_FILES = [
  './', 'index.html', 'subjects.html', 'add-subject.html', 'subject.html',
  'subject-mathematics.html', 'subject-physics.html', 'subject-chemistry.html', 'revise.html', 'preferences.html',
  'css/reset.css', 'css/tokens.css', 'css/base.css', 'css/layout.css', 'css/components.css', 'css/today.css',
  'css/subjects.css', 'css/revise.css', 'css/preferences.css', 'css/toast.css', 'css/responsive.css',
  'js/app.js', 'manifest.webmanifest', 'icons/icon.svg', 'icons/icon-192.png', 'icons/icon-512.png',
];
const FONT_HOSTS = ['fonts.googleapis.com', 'fonts.gstatic.com'];

self.addEventListener('install', e => {
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(APP_FILES)).then(() => self.skipWaiting()));
});

self.addEventListener('activate', e => {
  e.waitUntil(
    caches.keys()
      .then(keys => Promise.all(keys.filter(k => k.startsWith('studytrack-') && k !== CACHE).map(k => caches.delete(k))))
      .then(() => self.clients.claim()),
  );
});

self.addEventListener('fetch', e => {
  const req = e.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);

  if (FONT_HOSTS.includes(url.hostname)) {
    e.respondWith(caches.match(req).then(hit => hit || fetch(req).then(res => {
      if (res.ok || res.type === 'opaque') { const copy = res.clone(); caches.open(CACHE).then(c => c.put(req, copy)); }
      return res;
    })));
    return;
  }

  if (url.origin !== self.location.origin) return;
  e.respondWith(fetch(req).then(res => {
    if (res.ok) { const copy = res.clone(); caches.open(CACHE).then(c => c.put(req, copy)); }
    return res;
  }).catch(() =>
    // subject.html?id=… and ?day=… pages: fall back to the copy of the page without the query.
    caches.match(req, { ignoreSearch: true }).then(hit => hit || (req.mode === 'navigate' ? caches.match('index.html') : Response.error())),
  ));
});
