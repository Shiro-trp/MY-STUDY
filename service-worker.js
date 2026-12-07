"use strict";

// ===================================
// MY STUDY Service Worker
// ===================================

const CACHE_NAME = "my-study-v2";

// アプリの基本ファイル
const APP_FILES = [
  "./",
  "./index.html",
  "./problem.html",
  "./analysis.html",
  "./manifest.json",
  "./css/style.css",
  "./css/problem.css",
  "./css/analysis.css",
  "./js/app.js",
  "./js/problem.js",
  "./js/analysis.js",
  "./js/db.js"
];

// インストール時にキャッシュ
self.addEventListener("install", event => {
  event.waitUntil(
    caches.open(CACHE_NAME).then(cache => {
      return cache.addAll(APP_FILES);
    })
  );
});

// 古いキャッシュを削除
self.addEventListener("activate", event => {
  event.waitUntil(
    caches.keys().then(cacheNames => {
      return Promise.all(
        cacheNames
          .filter(name => name !== CACHE_NAME)
          .map(name => caches.delete(name))
      );
    })
  );
});

// キャッシュを優先して読み込む
self.addEventListener("fetch", event => {
  if (event.request.method !== "GET") return;

  event.respondWith(
    caches.match(event.request).then(cachedResponse => {
      return cachedResponse || fetch(event.request);
    })
  );
});
