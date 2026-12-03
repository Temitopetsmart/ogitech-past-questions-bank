"use strict";

var CACHE_NAME = "ogitech-pqb-shell-v2";
var APP_SHELL = [
  "./",
  "./index.html",
  "./browse.html",
  "./question-details.html",
  "./about.html",
  "./academic-calendar.html",
  "./committee.html",
  "./request-question.html",
  "./offline.html",
  "./manifest.webmanifest",
  "./pwa-icon.php?size=192",
  "./pwa-icon.php?size=512",
  "./assets/css/style.css",
  "./assets/css/pages.css",
  "./assets/js/store.js",
  "./assets/js/validation.js",
  "./assets/js/app.js",
  "./assets/js/browse.js",
  "./assets/js/details.js",
  "./assets/js/calendars.js",
  "./assets/js/committee.js",
  "./assets/js/request.js",
  "./assets/js/pwa.js",
  "./assets/images/logo.png"
];

self.addEventListener("install", function (event) {
  event.waitUntil(
    caches.open(CACHE_NAME).then(function (cache) {
      return cache.addAll(APP_SHELL);
    }).then(function () {
      return self.skipWaiting();
    })
  );
});

self.addEventListener("activate", function (event) {
  event.waitUntil(
    caches.keys().then(function (keys) {
      return Promise.all(keys.map(function (key) {
        if (key !== CACHE_NAME) return caches.delete(key);
      }));
    }).then(function () {
      return self.clients.claim();
    })
  );
});

self.addEventListener("fetch", function (event) {
  var request = event.request;
  var url = new URL(request.url);

  if (request.method !== "GET" || url.origin !== self.location.origin) return;

  // API responses and uploaded question PDFs must always use the live server.
  if (url.pathname.indexOf("/api/") !== -1 || /\/file(?:\?|$)/.test(url.pathname)) return;

  if (request.mode === "navigate") {
    event.respondWith(
      fetch(request).then(function (response) {
        if (response && response.ok) {
          var copy = response.clone();
          caches.open(CACHE_NAME).then(function (cache) {
            cache.put(request, copy);
          });
        }
        return response;
      }).catch(function () {
        return caches.match(request).then(function (cached) {
          return cached || caches.match("./offline.html");
        });
      })
    );
    return;
  }

  event.respondWith(
    caches.match(request).then(function (cached) {
      if (cached) return cached;
      return fetch(request).then(function (response) {
        if (response && response.ok && response.type === "basic") {
          var copy = response.clone();
          caches.open(CACHE_NAME).then(function (cache) {
            cache.put(request, copy);
          });
        }
        return response;
      });
    })
  );
});
