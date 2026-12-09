"use strict";

const release = "arazzo";
const root = new URL("./", self.location.href);
const cachePrefix = "ocarina-hero-offline-";
const cacheName = cachePrefix + release;
const shell = new URL("./?v=" + release, root).href;
const images = [
  "app-180", "app-192", "app-512", "forest", "game", "headphones", "library", "note",
  "ocarina", "pause", "play", "plus", "rain", "restart", "stop",
];
const covers = [
  "au-clair", "auld-lang-syne", "girotondo", "greensleeves", "inno", "lanterna-lago", "lucciole",
  "marcia-turca", "martino", "mattino", "minuetto-sol", "per-elisa", "pioggia", "ponte-rame",
  "primavera-vivaldi", "sonata-n5", "stellina", "vento-rovine",
];
const assets = new Set([
  "app.webmanifest?v=" + release,
  "style.css?v=" + release,
  "score-link.js?v=due-pollici",
  "score-qr.js?v=qr-offline",
  "game.js?v=" + release,
  "vendor/qrcode-generator.js?v=2.0.4",
  "vendor/jsQR.js?v=1.4.0",
  "../midi.js?v=hero",
  "base-scores.js?v=" + release,
  "repertoire.js?v=" + release,
  "music.js?v=" + release,
  "accompaniment.js?v=" + release,
  "instrument.js?v=" + release,
  "editor.js?v=spartiti",
  "assets/ocarina-rame.png",
  "assets/instrument-serif.woff2",
  ...images.map((name) => "assets/icons/" + name + ".png"),
  ...covers.map((name) => "assets/covers/" + name + ".jpg"),
].map((asset) => new URL(asset, root).href));

async function prepareOffline() {
  const cache = await caches.open(cacheName);
  const page = await fetch(shell, { cache: "reload" });
  if (!page.ok || !(await page.clone().text()).includes('game.js?v=' + release + '"')) {
    throw new Error("La versione da salvare offline non è ancora disponibile.");
  }
  await cache.addAll([...assets].map((url) => new Request(url, { cache: "reload" })));
  await cache.put(shell, page);
  await self.skipWaiting();
}

async function activateOffline() {
  const obsolete = (await caches.keys()).filter((name) => name.startsWith(cachePrefix) && name !== cacheName);
  await Promise.all(obsolete.map((name) => caches.delete(name)));
  await self.clients.claim();
}

async function openPage(request) {
  try {
    const page = await fetch(request);
    if (page.ok) return page;
  } catch {
    // A cached copy also works when GitHub Pages is unreachable.
  }
  return (await (await caches.open(cacheName)).match(shell)) ?? Response.error();
}

async function openAsset(request) {
  const cache = await caches.open(cacheName);
  return (await cache.match(request)) ?? fetch(request);
}

self.addEventListener("install", (event) => event.waitUntil(prepareOffline()));
self.addEventListener("activate", (event) => event.waitUntil(activateOffline()));
self.addEventListener("fetch", (event) => {
  const { request } = event;
  if (request.method !== "GET") return;
  const url = new URL(request.url);
  if (url.origin !== root.origin) return;
  const isAppPage = url.pathname === root.pathname || url.pathname === root.pathname + "index.html";
  if (request.mode === "navigate" && isAppPage) event.respondWith(openPage(request));
  else if (assets.has(url.href)) event.respondWith(openAsset(request));
});
