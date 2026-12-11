"use strict";

// ===================================
// MY STUDY Service Worker
// ===================================

const CACHE_NAME = "my-study-v59";

// アプリの基本ファイル
const APP_FILES = [
  "./",
  "./index.html",
  "./problem.html",
  "./analysis.html",
  "./manifest.json",
  "./assets/icon-192.png",
  "./assets/icon-432.png",
  "./assets/icon-512.png",
  "./assets/icons/setting.png",
  "./assets/icons/problem.png",
  "./assets/icons/material.png",
  "./assets/icons/review.png",
  "./assets/icons/analysis.png",
  "./assets/icons/routine.png",
  "./assets/icons/dictionary.png",
  "./css/style.css",
  "./css/problem.css",
  "./css/math.css",
  "./css/analysis.css",
  "./css/design-system.css",
  "./js/app.js",
  "./js/problem.js",
  "./js/math.js",
  "./js/math-data-analysis.js",
  "./js/math-counting-probability.js",
  "./js/mathA-geometry-human-activities.js",
  "./js/math-render.js",
  "./js/analysis.js",
  "./js/db.js",
  "./js/review.js"
];

// インストール時にキャッシュし、完了したら新しいWorkerを待機させず有効化
self.addEventListener("install", event => {
  event.waitUntil(
    caches.open(CACHE_NAME)
      .then(cache => cache.addAll(APP_FILES))
      .then(() => self.skipWaiting())
  );
});

// 古いキャッシュを削除し、新しいWorkerをページに適用
self.addEventListener("activate", event => {
  event.waitUntil(
    caches.keys()
      .then(cacheNames => {
        return Promise.all(
          cacheNames
            .filter(name => name !== CACHE_NAME)
            .map(name => caches.delete(name))
        );
      })
      .then(() => self.clients.claim())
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
