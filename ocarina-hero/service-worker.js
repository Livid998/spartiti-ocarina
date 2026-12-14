"use strict";

const release = "bardbound-58";
importScripts("guest-scores.js?v=" + release, "concert-scores.js?v=" + release, "instrument-looks.js?v=" + release,
  "cover-art.js?v=" + release, "bardbound-cutscenes.js?v=" + release);
const root = new URL("./", self.location.href);
const cachePrefix = "ocarina-hero-offline-";
const cacheName = cachePrefix + release;
const retainedCaches = new Set([cacheName, cachePrefix + "gruppo-29", cachePrefix + "bardbound-30"]);
// Change this version when the WAV files change. App updates can reuse the same recordings.
const waveCacheName = "ocarina-hero-wav-v1";
const previousWaveCaches = new Set([
  "parti-orchestrali-48", "arazzo-strumenti-47", "arazzo-studio-46", "arazzo-locandina-45",
].map((version) => cachePrefix + version));
const samplesPath = root.pathname + "audio/samples/";
const shell = new URL("./?v=" + release, root).href;
const contentMarker = new URL("./?content-ready=" + release, root).href;
const sceneGallery = new URL("scene.html", root).href;
const images = [
  "app-180", "app-192", "app-512", "forest", "game", "headphones", "library", "note",
  "ocarina", "pause", "play", "plus", "rain", "restart", "stop",
];
const covers = [
  "au-clair", "auld-lang-syne", "danza-dei-korogu", "estate-gerudo", "girotondo", "greensleeves", "inno", "lanterna-lago", "lucciole",
  "marcia-turca", "martino", "mattino", "minuetto-sol", "per-elisa", "pioggia", "ponte-rame",
  "primavera-korogu", "primavera-vivaldi", "rondo-all-hyruliana", "sangue-dei-gerudo", "sentiero-delle-stelle",
  "sonata-n5", "stellina", "vento-rovine",
];
const kitImages = {
  covers: [...covers, "corde-del-vento", ...OcarinaHeroConcert.songs.map(({ id }) => id)],
  feedback: ["bene", "combo", "early", "gettone", "gold", "hold", "late", "lock", "medal", "milestone", "miss", "pair", "perfect", "star", "star-empty"],
  instruments: Object.keys(OcarinaHeroLooks),
  keys: ["left", "right"].flatMap((side) => ["gold", "idle", "press"].map((state) => side + "-" + state)),
  locations: ["bosco", "lago", "deserto", "borgo", "torre", "passo", "castello", "concerto", "festa", "mondo", "notturno", "orchestra", "salotto"],
  pictograms: [
    "back", "badge-base", "badge-ensemble", "battery", "book", "check", "chevron-left", "chevron-right", "close", "diamond", "diario", "edition-lock", "external",
    "bow-cue", "bookmark", "calibration", "camera", "copy", "delete", "download", "duplicate", "filter", "game", "gear", "headphones", "image",
    "import", "info", "landscape", "lock", "map", "minus", "notes", "pause", "play",
    "plus", "portrait", "qr", "redo", "restart", "save", "search", "share", "shop", "star", "stop", "trophy", "undo", "warning", "wifi",
  ],
  scene: ["bottega"],
  studies: ["arpa-corte", "arpa-salice", "fisarmonica-cantastorie", "fisarmonica-festa", "fisarmonica-notturna", "tamburo-cornice"],
  ui: ["tessuto"],
  variants: Object.values(OcarinaHeroLooks).flatMap((options) => options.filter((look) => !look.sample).map(({ id }) => id)),
};
const recordingUrls = new Set(OcarinaHeroGuestScores.flatMap(({ recordings = [] }) =>
  recordings.map(({ src }) => new URL(src, root).href)));
const assets = new Set([
  "app.webmanifest?v=" + release,
  "style.css?v=" + release,
  "music-workshop.css?v=" + release,
  "gold-phrases.css?v=" + release,
  "arazzo.css?v=" + release,
  "bardbound-editor.css?v=" + release,
  "bardbound-journey.css?v=" + release,
  "bardbound-cutscene.css?v=" + release,
  "bardbound-loading.css?v=" + release,
  "bardbound-scene-gallery.css?v=" + release,
  "arazzo-bottega.css?v=" + release,
  "arazzo-gioco.css?v=" + release,
  "ensemble-hud.css?v=" + release,
  "ensemble-cards.css?v=" + release,
  "instrument-pads.css?v=" + release,
  "pad-sprites.css?v=" + release,
  "extended-instruments.css?v=" + release,
  "group-stage.css?v=" + release,
  "family-controls.css?v=" + release,
  "instrument-decks.css?v=" + release,
  "listening-stage.css?v=" + release,
  "playing-studio.css?v=" + release,
  "polish-desktop.css?v=" + release,
  ...["core", "library", "world", "game", "pads"].map((section) => "polish-" + section + ".css?v=" + release),
  "cover-art.js?v=" + release,
  "score-link.js?v=" + release,
  "offline-audio.js?v=" + release,
  "library-index.js?v=" + release,
  "audio/offline-index.json?v=" + release,
  "score-qr.js?v=" + release,
  "game.js?v=" + release,
  "vendor/qrcode-generator.js?v=2.0.4",
  "vendor/jsQR.js?v=1.4.0",
  "../midi.js?v=" + release,
  "base-scores.js?v=" + release,
  "repertoire.js?v=" + release,
  "guest-scores.js?v=" + release,
  "concert-scores.js?v=" + release,
  "thumb-planner.js?v=" + release,
  "instrument-layouts.js?v=" + release,
  "pad-articulation.js?v=" + release,
  "music.js?v=" + release,
  "bardbound-originals.js?v=" + release,
  "bardbound-music-data.js?v=" + release,
  "bardbound-repertoire.js?v=" + release,
  "ensemble-scores.js?v=" + release,
  "ensemble-play.js?v=" + release,
  "harmonic-scores.js?v=" + release,
  "family-performances.js?v=" + release,
  "accompaniment.js?v=" + release,
  "classical-source-data.js?v=" + release,
  "classical-performances.js?v=" + release,
  "concert-performances.js?v=" + release,
  "traditional-performances.js?v=" + release,
  "group-scores.js?v=" + release,
  "group-progress.js?v=" + release,
  "acoustic-sampler.js?v=" + release,
  "instrument.js?v=" + release,
  "instrument-looks.js?v=" + release,
  "editor.js?v=" + release,
  "performance-events.js?v=" + release,
  "performance-arrangement.js?v=" + release,
  "bardbound-rewards.js?v=" + release,
  "bardbound-profile-reset.js?v=" + release,
  "player-profile.js?v=" + release,
  "profile-backup.js?v=" + release,
  "profile-transfer.js?v=" + release,
  "music-workshop.js?v=" + release,
  "gold-phrases.js?v=" + release,
  "bottega.js?v=" + release,
  "ensemble-hud.js?v=" + release,
  "ensemble-cards.js?v=" + release,
  "bardbound-campaign.js?v=" + release,
  "bardbound-cutscenes.js?v=" + release,
  "bardbound-cutscene-player.js?v=" + release,
  "bardbound-loading.js?v=" + release,
  "bardbound-scene-gallery.js?v=" + release,
  "scene.html",
  "bardbound-journey.js?v=" + release,
  ...BardboundCutscenes.assetPaths,
  "assets/story/arazzo-apertura.webp",
  "assets/percorso.webp",
  "audio/samples/crediti.html",
  "assets/instrument-serif.woff2",
  "assets/shop/bottega.webp",
  "assets/shop/gettone.webp",
  "assets/kit/alegreya-variable.ttf",
  "assets/kit/bricolage-grotesque.woff2",
  "assets/kit/brand/launcher.png",
  "assets/kit/brand/launcher-180.png",
  "assets/kit/brand/launcher-192.png",
  "assets/polish/brand/mark.webp",
  ...["tessuto", "cornice", "piano-avorio", "piano-ebano", "cembalo-avorio", "cembalo-ebano"]
    .map((name) => "assets/polish/trame/" + name + ".webp"),
  ...["palco-ascolta", "medaglia-grado", "banco-suona"].map((name) => "assets/polish/trame/" + name + ".webp"),
  ...["audio", "impostazioni", "filtri", "indietro", "riprova", "condividi", "salva", "qr", "diario"]
    .map((name) => "assets/polish/icone-aperta/" + name + ".webp"),
  ...["brani", "percorso", "suona", "bottega", "profilo", "inventario"].map((section) => "assets/polish/navigation/" + section + ".webp"),
  ...OcarinaHeroCoverArt.paths,
  ...["bosco", "lago", "deserto", "borgo", "torre", "passo", "castello"]
    .map((id) => "assets/kit/scene/bardbound-" + id + ".jpg"),
  ...Object.entries(kitImages).flatMap(([folder, names]) => names.map((name) => "assets/kit/" + folder + "/" + name + ".webp")),
  ...images.map((name) => "assets/icons/" + name + ".png"),
  ...covers.map((name) => "assets/covers/" + name + ".jpg"),
  ...OcarinaHeroConcert.songs.map(({ id }) => "assets/covers/" + id + ".webp"),
  ...Object.values(OcarinaHeroLooks).flatMap((options) => options.flatMap(({ src, shopSrc, iconSrc, padSrc }) =>
    [src, shopSrc, iconSrc, padSrc].filter(Boolean))),
  ...Object.keys(OcarinaHeroLooks).filter((family) => !OcarinaHeroLooks[family][0].shopSrc)
    .map((family) => "assets/shop/families/" + family + ".webp"),
  ...Object.values(OcarinaHeroLooks).flatMap((options) => options.filter((look) => !look.shopSrc).flatMap(({ id }) =>
    ["assets/shop/variants/" + id + ".webp", "assets/shop/objects/" + id + ".webp"])),
].map((asset) => new URL(asset, root).href));

const appAssets = [...assets].filter((asset) => {
  const { pathname } = new URL(asset);
  return (/\.(?:css|js|webmanifest)$/.test(pathname) || pathname.endsWith("/audio/offline-index.json")) && !pathname.includes("bardbound-scene-gallery");
});
const required = new Set(appAssets);
const contentAssets = [...assets].filter((asset) => !required.has(asset));
let contentWork;

async function reportOffline(progress) {
  try {
    const clients = await self.clients.matchAll({ type: "window", includeUncontrolled: true });
    for (const client of clients) {
      if (client.url.startsWith(root.href)) client.postMessage({ type: "BardboundOfflineProgress", release, ...progress });
    }
  } catch {
    // Saving files still works when no window can receive progress.
  }
}

async function prepareOffline() {
  const progress = { phase: "shell", completed: 0, total: appAssets.length + 1, failed: 0 };
  await reportOffline(progress);
  const cache = await caches.open(cacheName);
  const page = await fetch(shell, { cache: "reload" });
  if (!page.ok || !(await page.clone().text()).includes('game.js?v=' + release + '"')) {
    throw new Error("La versione da salvare offline non è ancora disponibile.");
  }
  await cache.addAll(appAssets.map((url) => new Request(url, { cache: "reload" })));
  await cache.put(shell, page);
  progress.completed = progress.total;
  await reportOffline(progress);
  await self.skipWaiting();
}

async function activateOffline() {
  await self.clients.claim();
}

async function retirePreviousCaches() {
  const obsolete = (await caches.keys()).filter((name) => name.startsWith(cachePrefix) && !retainedCaches.has(name));
  for (const name of obsolete) {
    if (previousWaveCaches.has(name)) {
      try {
        await migrateWaves(name);
      } catch {
        // The older cache can still serve recordings if the device has no space for a copy.
        continue;
      }
    }
    await caches.delete(name);
  }
}

async function cacheContentFile(cache, url) {
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 12000);
  try {
    if (await cache.match(url)) return true;
    const response = await fetch(url, { cache: "reload", signal: controller.signal });
    if (!response.ok) return false;
    await cache.put(url, response);
    return true;
  } catch {
    return false;
  } finally {
    clearTimeout(timeout);
  }
}

async function prepareContent() {
  const cache = await caches.open(cacheName);
  const stored = new Set((await cache.keys()).map(({ url }) => url));
  const missing = contentAssets.filter((url) => !stored.has(url));
  const progress = { phase: "content", completed: contentAssets.length - missing.length, total: contentAssets.length, failed: 0 };
  if (missing.length) {
    await reportOffline(progress);
    let position = 0;
    await Promise.all(Array.from({ length: Math.min(4, missing.length) }, async () => {
      while (position < missing.length) {
        const url = missing[position++];
        if (await cacheContentFile(cache, url)) progress.completed++;
        else progress.failed++;
        if ((progress.completed + progress.failed) % 8 === 0) await reportOffline(progress);
      }
    }));
  }
  progress.phase = progress.failed ? "partial" : "ready";
  if (!progress.failed) await cache.put(contentMarker, new Response(""));
  await reportOffline(progress);
  if (!progress.failed) await retirePreviousCaches();
}

async function prepareOrReportContent(prepare) {
  const cache = await caches.open(cacheName);
  if (await cache.match(contentMarker)) {
    await reportOffline({ phase: "ready", completed: contentAssets.length, total: contentAssets.length, failed: 0 });
    return;
  }
  if (!prepare) return;
  if (!contentWork) {
    contentWork = prepareContent().catch(() => reportOffline({
      phase: "partial", completed: 0, total: contentAssets.length, failed: contentAssets.length,
    })).finally(() => { contentWork = undefined; });
  }
  await contentWork;
}

function isWave(url) {
  return url.origin === root.origin && url.pathname.startsWith(samplesPath) && url.pathname.endsWith(".wav");
}

async function migrateWaves(name) {
  const previous = await caches.open(name);
  const waves = (await previous.keys()).filter(({ url }) => isWave(new URL(url)));
  if (!waves.length) return;
  const cache = await caches.open(waveCacheName);
  for (const request of waves) {
    if (await cache.match(request)) continue;
    const saved = await previous.match(request);
    if (saved?.status === 200) await cache.put(request, saved);
  }
}

async function openPage(request, cachedPage = shell) {
  try {
    const page = await fetch(request);
    if (page.ok) return page;
  } catch {
    // A cached copy also works when GitHub Pages is unreachable.
  }
  return (await (await caches.open(cacheName)).match(cachedPage)) ?? Response.error();
}

async function openAsset(request) {
  const cache = await caches.open(cacheName);
  const saved = await cache.match(request);
  if (saved) return saved;
  let online;
  try {
    online = await fetch(request);
    if (online.ok) {
      await cache.put(request, online.clone()).catch(() => {});
      return online;
    }
  } catch {
    // Keep serving previously downloaded illustrations during an update.
  }
  const previous = !required.has(request.url) && await caches.match(request);
  return previous || online || Response.error();
}

async function openSample(request, wave) {
  const cache = await caches.open(wave ? waveCacheName : cacheName);
  const saved = await cache.match(request);
  if (saved) return { response: saved };
  if (wave) {
    for (const name of previousWaveCaches) {
      const previous = await caches.match(request, { cacheName: name });
      if (previous?.status === 200) return { response: previous };
    }
  }
  const response = await fetch(request);
  const writing = response.status === 200 ? cache.put(request, response.clone()).catch(() => {}) : undefined;
  return { response, writing };
}

async function openRecording(request) {
  const cache = await caches.open(cacheName);
  let response = await cache.match(request.url);
  if (!response) {
    response = await fetch(request.url);
    if (!response.ok) return response;
    await cache.put(request.url, response.clone()).catch(() => {});
  }
  const range = request.headers.get("Range");
  return range ? recordingRange(response, range) : response;
}

async function recordingRange(cached, range) {
  const body = await cached.arrayBuffer();
  const length = body.byteLength;
  const match = /^bytes=(\d*)-(\d*)$/.exec(range.trim());
  const unsatisfied = () => new Response(null, {
    status: 416, headers: { "Content-Range": "bytes */" + length },
  });
  if (!match || (!match[1] && !match[2])) return unsatisfied();
  const start = match[1] ? Number(match[1]) : Math.max(0, length - Number(match[2]));
  const end = match[1] && match[2] ? Math.min(Number(match[2]), length - 1) : length - 1;
  if (!Number.isSafeInteger(start) || !Number.isSafeInteger(end) || start >= length || end < start) return unsatisfied();
  return new Response(body.slice(start, end + 1), {
    status: 206,
    headers: {
      "Content-Type": "audio/mpeg",
      "Accept-Ranges": "bytes",
      "Content-Length": String(end - start + 1),
      "Content-Range": `bytes ${start}-${end}/${length}`,
    },
  });
}

self.addEventListener("install", (event) => event.waitUntil(prepareOffline()));
self.addEventListener("activate", (event) => event.waitUntil(activateOffline()));
self.addEventListener("message", (event) => {
  if (event.data?.type !== "BardboundOfflinePrepare" || event.data.release !== release) return;
  event.waitUntil(prepareOrReportContent(event.data.prepare !== false));
});
self.addEventListener("fetch", (event) => {
  const { request } = event;
  if (request.method !== "GET" || request.headers.has("X-Bardbound-Cache-Fill")) return;
  const url = new URL(request.url);
  if (url.origin !== root.origin) return;
  const isAppPage = url.pathname === root.pathname || url.pathname === root.pathname + "index.html";
  if (request.mode === "navigate" && isAppPage) event.respondWith(openPage(request));
  else if (request.mode === "navigate" && url.pathname === new URL(sceneGallery).pathname) event.respondWith(openPage(request, sceneGallery));
  else if (recordingUrls.has(url.href)) event.respondWith(openRecording(request));
  else if (assets.has(url.href)) event.respondWith(openAsset(request));
  else if (url.pathname.startsWith(samplesPath) && /\/(?:manifest\.json|[^/]+\.wav)$/.test(url.pathname)) {
    const sample = openSample(request, isWave(url));
    event.respondWith(sample.then(({ response }) => response));
    event.waitUntil(sample.then(({ writing }) => writing).catch(() => {}));
  }
});
