"use strict";

const BardboundOfflineAudio = (() => {
  const release = document.querySelector('meta[name="ocarina-build"]').dataset.version;
  const desktop = location.hostname === "bardbound.example";
  const details = document.getElementById("offline-edition");
  const status = document.getElementById("offline-edition-status");
  const action = document.getElementById("offline-edition-save");
  const recordings = document.getElementById("offline-edition-recordings");
  const waves = "ocarina-hero-wav-v1";
  const shell = "ocarina-hero-offline-" + release;
  const jobs = new Map();
  let selection, indexRequest, revision = 0;
  const amount = new Intl.NumberFormat("it-IT", { maximumFractionDigits: 1 });
  const megabytes = (bytes) => amount.format(bytes / 1048576) + " MiB";

  function index() {
    if (!indexRequest) {
      indexRequest = fetch("audio/offline-index.json?v=" + release).then((response) => {
        if (!response.ok) throw Error();
        return response.json();
      }).catch((error) => { indexRequest = null; throw error; });
    }
    return indexRequest;
  }

  async function plan() {
    const chosen = selection;
    const includeRecordings = recordings.checked;
    const data = await index();
    const paths = new Set(chosen.banks().flatMap((bank) => data.banks[bank] ?? []));
    if (includeRecordings) for (const { src } of chosen.recordings) paths.add(src);
    return [...paths].sort().map((path) => {
      if (!Object.hasOwn(data.files, path)) throw Error("File audio sconosciuto");
      const url = new URL(path.split("/").map(encodeURIComponent).join("/"), document.baseURI);
      if (path.endsWith("manifest.json")) url.searchParams.set("v", release);
      return { url: url.href, size: data.files[path], cache: path.endsWith(".wav") ? waves : shell };
    });
  }

  async function show(save = false) {
    const ticket = ++revision;
    if (!selection || !details.open) return;
    action.hidden = true;
    if (desktop) { status.textContent = "Audio pronto. Campioni e registrazioni sono inclusi nella versione Windows."; return; }
    if (!navigator.serviceWorker?.controller || !window.caches) {
      status.textContent = "Preparazione del catalogo offline. Riapri la scheda quando è pronto.";
      return;
    }
    status.textContent = "Verifica dell’audio su questo dispositivo…";
    try {
      const files = await plan();
      if (revision !== ticket) return;
      const key = JSON.stringify(files.map((file) => file.url));
      const stores = new Map(await Promise.all([...new Set(files.map((file) => file.cache))].map(async name => [name, await caches.open(name)])));
      const missing = [];
      for (const file of files) {
        if (!(await stores.get(file.cache).match(file.url))) missing.push(file);
      }
      if (revision !== ticket) return;
      if (!missing.length) {
        status.textContent = files.length ? "Audio pronto su questo dispositivo." : "Audio pronto. Questa edizione usa suoni incorporati.";
        return;
      }
      if (jobs.has(key)) {
        status.textContent = "Download dell’audio in corso…";
        await jobs.get(key);
        if (revision === ticket) void show();
        return;
      }
      const bytes = missing.reduce((total, file) => total + file.size, 0);
      if (!save) {
        status.textContent = "Da scaricare · " + megabytes(bytes);
        action.hidden = false;
        return;
      }
      const job = (async () => {
        let saved = 0;
        for (const file of missing) {
          if (revision === ticket) status.textContent = "Scaricamento · " + megabytes(saved) + " di " + megabytes(bytes);
          const response = await fetch(file.url, { headers: { "X-Bardbound-Cache-Fill": "1" } });
          if (response.status !== 200) throw Error();
          await stores.get(file.cache).put(file.url, response);
          saved += file.size;
        }
      })();
      jobs.set(key, job);
      try { await job; } finally { jobs.delete(key); }
      if (revision === ticket) void show();
    } catch {
      if (ticket !== revision) return;
      status.textContent = "Audio incompleto. Verifica spazio e connessione. I file già salvati si possono riusare.";
      action.hidden = false;
    }
  }

  details.addEventListener("toggle", () => { void show(); });
  action.addEventListener("click", () => { void show(true); });
  recordings.addEventListener("change", () => { void show(); });
  navigator.serviceWorker?.addEventListener("controllerchange", () => { void show(); });
  return {
    desktop,
    shareBase: desktop ? "https://livid998.github.io/spartiti-ocarina/ocarina-hero/" : location.href,
    select(next) {
      selection = next;
      recordings.parentElement.hidden = !next.recordings.length || desktop;
      void show();
    },
  };
})();
