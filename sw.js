/*
  FusiMedix app: keeps the store opening when the phone is offline or the network is slow.
  Pages, prices and settings always come from the internet first, so your edits show up
  straight away. The saved copy is only used when the internet does not answer.
  You should not need to edit this file.
*/
'use strict';
var CACHE = 'fusimedix-v1';
var IMAGES = 'fusimedix-img-v1';
var FONTS = 'fusimedix-fonts-v1';
var SHELL = ['index.html', 'shop.html', 'book.html', 'cart.html', 'checkout.html', 'downloads.html',
  'contact.html', 'app.html', 'mbbs.html', 'bams-ayurveda.html', 'bds.html', 'anatomy-physiology.html',
  'surgery-clinical-medicine.html', 'pharmacology-pathology.html', 'nursing-allied.html', 'competitive-exams.html',
  'about.html', 'delivery.html', 'refunds.html', 'privacy.html', 'terms.html',
  'assets/css/style.css', 'assets/js/core.js', 'assets/js/pages.js', 'assets/js/app.js',
  'assets/img/favicon.svg', 'data/store-settings.json', 'data/books.csv'];

self.addEventListener('install', function (e) {
  e.waitUntil(caches.open(CACHE).then(function (c) {
    return Promise.all(SHELL.map(function (u) { return c.add(new Request(u, { cache: 'reload' })).catch(function () {}); }));
  }).then(function () { return self.skipWaiting(); }));
});

self.addEventListener('activate', function (e) {
  e.waitUntil(caches.keys().then(function (keys) {
    return Promise.all(keys.filter(function (k) { return k.indexOf('fusimedix-') === 0 && [CACHE, IMAGES, FONTS].indexOf(k) < 0; })
      .map(function (k) { return caches.delete(k); }));
  }).then(function () { return self.clients.claim(); }));
});

/* One saved copy per page, whatever is after the ? */
function keyFor(url) {
  var u = new URL(url);
  u.search = ''; u.hash = '';
  if (u.pathname.slice(-1) === '/') u.pathname += 'index.html';
  return u.href;
}

function networkFirst(e) {
  var req = e.request, key = keyFor(req.url);
  var net = fetch(req).then(function (r) {
    if (r.ok) {
      var copy = r.clone();
      e.waitUntil(caches.open(CACHE).then(function (c) { return c.put(key, copy); }));
    }
    return r;
  });
  var saved = function () { return caches.open(CACHE).then(function (c) { return c.match(key); }); };
  var slow = new Promise(function (ok) { setTimeout(ok, 5000); }).then(saved).then(function (r) { return r || net; });
  return Promise.race([net, slow]).catch(function () {
    return saved().then(function (r) { return r || Response.error(); });
  });
}

function cacheFirst(e, name) {
  return caches.open(name).then(function (c) {
    return c.match(e.request).then(function (hit) {
      var net = fetch(e.request).then(function (r) {
        if (r.ok) e.waitUntil(c.put(e.request, r.clone()));
        return r;
      });
      if (hit) { e.waitUntil(net.catch(function () {})); return hit; }
      return net;
    });
  });
}

self.addEventListener('fetch', function (e) {
  var req = e.request;
  if (req.method !== 'GET') return;
  var u = new URL(req.url);
  if (u.hostname === 'fonts.googleapis.com' || u.hostname === 'fonts.gstatic.com') { e.respondWith(cacheFirst(e, FONTS)); return; }
  if (u.origin !== location.origin || u.href.indexOf(self.registration.scope) !== 0) return;
  if (u.pathname.indexOf('/.netlify/') > -1) return; /* payments and paid downloads are never saved */
  if (/\.(jpe?g|png|webp|svg)$/i.test(u.pathname)) { e.respondWith(cacheFirst(e, IMAGES)); return; }
  e.respondWith(networkFirst(e));
});
