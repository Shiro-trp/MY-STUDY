"use strict";

// ===================================
// MY STUDY Service Worker
// ===================================

// キャッシュ名を変更すると、新しいキャッシュを作成してアプリを更新する
const CACHE_NAME = "my-study-v117";
const CACHE_PREFIX = "my-study-";

// アプリの基本ファイル
const APP_FILES = [
  "./",
  "./index.html",
  "./todo.html",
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
  "./assets/icons/task.png",
  "./assets/icons/dictionary.png",
  "./assets/icons/notice.png",
  "./assets/icons/sound-on.png",
  "./assets/icons/sound-off.png",
  "./assets/icons/save.png",
  "./assets/icons/load.png",
  "./css/style.css",
  "./css/todo.css",
  "./css/problem.css",
  "./css/math.css",
  "./css/analysis.css",
  "./css/design-system.css",
  "./css/home-menu.css",
  "./js/app.js",
  "./js/home-menu.js",
  "./js/todo.js",
  "./js/problem.js",
  "./js/math.js",
  "./js/math2.js",
  "./js/math-data-analysis.js",
  "./js/math-counting-probability.js",
  "./js/mathA-geometry-human-activities.js",
  "./js/math-render.js",
  "./js/analysis.js",
  "./js/db.js",
  "./js/review.js"
];

// 新しいキャッシュを準備する
self.addEventListener("install", event => {
  event.waitUntil(
    caches.open(CACHE_NAME)
      .then(cache => cache.addAll(APP_FILES))
      .then(() => self.skipWaiting())
  );
});

// MY STUDY自身の古いキャッシュだけを削除する
// 同じドメイン上にある別アプリのキャッシュは削除しない
self.addEventListener("activate", event => {
  event.waitUntil(
    caches.keys()
      .then(cacheNames => Promise.all(
        cacheNames
          .filter(name => name.startsWith(CACHE_PREFIX) && name !== CACHE_NAME)
          .map(name => caches.delete(name))
      ))
      .then(() => self.clients.claim())
  );
});

// オンライン時は最新ファイルを優先し、取得できないときだけキャッシュを使う
self.addEventListener("fetch", event => {
  const request = event.request;

  if (request.method !== "GET") return;

  const requestUrl = new URL(request.url);

  // 外部サイトへの通信には介入しない
  if (requestUrl.origin !== self.location.origin) return;

  event.respondWith((async () => {
    const cache = await caches.open(CACHE_NAME);

    try {
      const networkResponse = await fetch(request);

      if (networkResponse && networkResponse.ok && networkResponse.type === "basic") {
        try {
          await cache.put(request, networkResponse.clone());
        } catch (cacheError) {
          console.warn("MY STUDY: キャッシュ保存をスキップしました。", cacheError);
        }
      }

      return networkResponse;
    } catch (networkError) {
      const cachedResponse = await cache.match(request);
      if (cachedResponse) return cachedResponse;

      // オフラインでトップページを開いた場合の最終フォールバック
      if (request.mode === "navigate") {
        const fallback = await cache.match("./index.html");
        if (fallback) return fallback;
      }

      throw networkError;
    }
  })());
});


// ===================================
// Web Push 通知の受信
// ===================================

self.addEventListener("push", event => {
  let payload = {};
  try {
    payload = event.data ? event.data.json() : {};
  } catch (error) {
    payload = { body: event.data ? event.data.text() : "" };
  }

  const title = payload.title || "今日の学習リマインダー";
  const options = {
    body: payload.body || "今日のタスクや復習予定を確認して、できることから始めましょう。",
    icon: "./assets/icon-192.png",
    badge: "./assets/icon-192.png",
    tag: payload.tag || (payload.url ? "my-study-" + payload.url : "my-study-daily-learning"),
    renotify: false,
    data: { url: payload.url || "./todo.html" }
  };

  event.waitUntil(self.registration.showNotification(title, options));
});

self.addEventListener("notificationclick", event => {
  event.notification.close();
  // アプリの配置先（GitHub Pagesのサブパスを含む）を基準にURLを解決する。
  const targetUrl = new URL(
    event.notification.data?.url || "todo.html",
    self.registration.scope
  ).href;

  event.waitUntil((async () => {
    const windows = await clients.matchAll({ type: "window", includeUncontrolled: true });
    for (const client of windows) {
      if ("focus" in client) {
        await client.navigate(targetUrl);
        return client.focus();
      }
    }
    if (clients.openWindow) return clients.openWindow(targetUrl);
  })());
});
