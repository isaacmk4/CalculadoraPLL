/* Calculadora PLL · funciona sin conexión.
   Cambia el número de VERSION solo si cambias los iconos o este archivo.
   El index.html siempre se pide primero a internet, así que las mejoras de la
   calculadora llegan solas en cuanto hay conexión. */
var VERSION = "pll-v04-1";
var ARCHIVOS = ["./", "index.html", "manifest.webmanifest",
  "icons/icon-192.png", "icons/icon-512.png",
  "icons/icon-maskable-192.png", "icons/icon-maskable-512.png",
  "icons/apple-touch-icon.png", "icons/favicon-32.png", "icons/favicon-48.png"];

self.addEventListener("install", function (e) {
  e.waitUntil(caches.open(VERSION).then(function (c) { return c.addAll(ARCHIVOS); }).then(function () { return self.skipWaiting(); }));
});

self.addEventListener("activate", function (e) {
  e.waitUntil(
    caches.keys().then(function (ks) {
      return Promise.all(ks.filter(function (k) { return k.indexOf("pll-") === 0 && k !== VERSION; }).map(function (k) { return caches.delete(k); }));
    }).then(function () { return self.clients.claim(); })
  );
});

self.addEventListener("fetch", function (e) {
  var r = e.request;
  if (r.method !== "GET") return;
  var u = new URL(r.url);
  if (u.origin !== location.origin) return;
  if (r.mode === "navigate") {
    // Página: primero internet (para ver las mejoras); si no hay conexión o tarda, la copia guardada
    e.respondWith(new Promise(function (res) {
      var t = setTimeout(function () { caches.match("index.html").then(function (m) { if (m) res(m); }); }, 4000);
      fetch(r).then(function (n) {
        clearTimeout(t);
        var c = n.clone();
        caches.open(VERSION).then(function (ca) { ca.put("index.html", c); });
        res(n);
      }).catch(function () {
        clearTimeout(t);
        caches.match("index.html").then(function (m) { res(m || Response.error()); });
      });
    }));
    return;
  }
  // Resto de archivos: primero la copia guardada
  e.respondWith(caches.match(r).then(function (m) {
    return m || fetch(r).then(function (n) {
      var c = n.clone();
      caches.open(VERSION).then(function (ca) { ca.put(r, c); });
      return n;
    });
  }));
});
