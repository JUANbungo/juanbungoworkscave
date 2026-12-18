var CACHE = 'itscc-v25';
var CORE = [
  './',
  './command-center.html',
  './style.css',
  './dist/bundle.js',
  './manifest.json',
  './icons/icon-crest.png',
  './icons/icon-64.png',
  './assets/holograms/emblem-skull.png',
  './icons/icon-192.png',
  './icons/icon-512.png',
  './backgrounds/purple-matrix-bg-1920x1080.png',
  './os-data.js',
  './tools-data.js',
  './intro-city.js',
  './holo-engine.js',
  './tools-holo.js',
  './assets/holograms/logo-windows.svg',
  './assets/holograms/holo-girl-hologram.png',
  './vendor/three.min.js',
  './holo-avatars-data.js',
  './holo-girl-3d.js',
  './holo-glue.js',
  './terminal-init.js',
  './chat-commands.js',
  './progress-dashboard.js',
  './command-palette.js',
  './model.obj',
  './ai-warning.mp3',
  './ai-shutdown.mp3'
];

self.addEventListener('install', function (e) {
  e.waitUntil(
    caches.open(CACHE).then(function (cache) {
      return cache.addAll(CORE).catch(function () {});
    }).then(function () {
      return caches.open(CACHE).then(function (cache) {
        return cache.add('https://cdn.tailwindcss.com').catch(function () {});
      });
    }).then(function () { return self.skipWaiting(); })
  );
});

self.addEventListener('activate', function (e) {
  e.waitUntil(
    caches.keys().then(function (keys) {
      return Promise.all(keys.filter(function (k) { return k !== CACHE; }).map(function (k) { return caches.delete(k); }));
    }).then(function () { return self.clients.claim(); })
  );
});

self.addEventListener('fetch', function (e) {
  var req = e.request;
  if (req.method !== 'GET') return;
  var url = new URL(req.url);

  if (req.mode === 'navigate' || req.destination === 'document') {
    e.respondWith(
      fetch(req).then(function (res) {
        var copy = res.clone();
        caches.open(CACHE).then(function (c) { c.put('./command-center.html', copy); });
        return res;
      }).catch(function () {
        return caches.match('./command-center.html').then(function (hit) { return hit || caches.match('./'); });
      })
    );
    return;
  }

  if (url.origin === self.location.origin) {
    e.respondWith(
      caches.match(req).then(function (hit) {
        if (hit) return hit;
        return fetch(req).then(function (res) {
          if (res.ok) {
            var copy = res.clone();
            caches.open(CACHE).then(function (c) { c.put(req, copy); });
          }
          return res;
        });
      })
    );
  }
});
