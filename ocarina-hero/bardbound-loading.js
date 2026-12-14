"use strict";

window.BardboundLoading = (() => {
  const startup = document.getElementById("bardbound-startup");
  const shell = document.querySelector(".app-shell");
  const offline = document.getElementById("bardbound-offline-progress");
  const offlineReady = document.getElementById("offline-ready");
  const offlineMeter = document.getElementById("bardbound-offline-meter");
  const offlineMessage = document.getElementById("bardbound-offline-status");
  const offlineNumber = document.getElementById("bardbound-offline-number");
  const release = document.querySelector('meta[name="ocarina-build"]')?.dataset.version;
  const worker = location.hostname === "bardbound.example" ? null : navigator.serviceWorker;
  const transitions = new WeakMap();
  const minimumOpening = 1000;
  let bootPending = Boolean(startup);
  let firstVisibleFrame;
  let firstFrameRequest;
  let ready = false;
  let finishTimer;
  let startupDeadline;
  let shellWasInert;
  let cleanupStartup;
  let resolveStartup;
  const startupDone = startup ? new Promise((resolve) => { resolveStartup = resolve; }) : Promise.resolve();

  function finishStartup() {
    if (!bootPending) return;
    bootPending = false;
    cancelAnimationFrame(firstFrameRequest);
    clearTimeout(finishTimer);
    clearTimeout(startupDeadline);
    cleanupStartup?.();
    startup.hidden = true;
    if (shell && shellWasInert !== undefined) shell.inert = shellWasInert;
    resolveStartup();
  }

  function scheduleFinish() {
    if (!ready || firstVisibleFrame === undefined) return;
    const remaining = minimumOpening - (performance.now() - firstVisibleFrame);
    if (remaining <= 0) finishStartup();
    else finishTimer = setTimeout(finishStartup, remaining);
  }

  function appReady() {
    if (bootPending && !ready) {
      ready = true;
      const meter = document.getElementById("bardbound-startup-progress");
      meter.value = meter.max;
      scheduleFinish();
    }
    return startupDone;
  }

  function progressMeter(meter, completed, total) {
    meter.max = total;
    meter.value = Math.min(total, completed);
  }

  function showOfflineProgress({ data }) {
    if (!offline || data?.type !== "BardboundOfflineProgress" || data.release !== release) return;
    const { phase, completed, total, failed } = data;
    if (!Number.isInteger(total) || total < 1 || !Number.isInteger(completed) || completed < 0) return;
    if (phase === "ready") {
      offline.hidden = true;
      if (offlineReady) offlineReady.hidden = false;
      return;
    }
    if (phase !== "content" && phase !== "partial") return;
    if (offlineReady) offlineReady.hidden = true;
    const message = failed && phase === "partial" ? "Alcuni contenuti richiedono una connessione" : "Preparazione dei contenuti offline";
    if (offlineMessage.textContent !== message) offlineMessage.textContent = message;
    progressMeter(offlineMeter, completed, total);
    offlineNumber.textContent = completed + " / " + total;
    offline.hidden = false;
  }

  function requestOffline() {
    if (!worker || !release) return;
    const prepare = navigator.onLine !== false && !navigator.connection?.saveData;
    startupDone.then(() => worker.controller?.postMessage({ type: "BardboundOfflinePrepare", release, prepare }));
  }

  function watchStartupModules() {
    const modules = [...document.scripts].filter(({ src, defer }) => src && defer);
    if (!modules.length) return;
    const meter = document.getElementById("bardbound-startup-progress");
    const counted = new Set();
    const abort = new AbortController();
    const done = ({ currentTarget }) => {
      if (!bootPending || ready || counted.has(currentTarget)) return;
      counted.add(currentTarget);
      progressMeter(meter, counted.size, modules.length);
      if (counted.size === modules.length) abort.abort();
    };
    for (const script of modules) {
      script.addEventListener("load", done, { once: true, signal: abort.signal });
      script.addEventListener("error", done, { once: true, signal: abort.signal });
    }
    return () => abort.abort();
  }

  function begin({ label = "Caricamento…", target, delay = 170 } = {}) {
    const host = target instanceof Element ? target : document.body;
    transitions.get(host)?.();
    let indicator;
    let deadline;
    const reveal = setTimeout(() => {
      if (!host.isConnected || (host.closest("dialog") && !host.closest("dialog").open)) return;
      indicator = document.createElement("div");
      indicator.className = "bardbound-loading-transition";
      indicator.setAttribute("role", "status");
      indicator.toggleAttribute("data-floating", host === document.body);
      host.append(indicator);
      indicator.textContent = label;
    }, Math.max(0, delay));

    function finish() {
      clearTimeout(reveal);
      clearTimeout(deadline);
      indicator?.remove();
      if (transitions.get(host) === finish) transitions.delete(host);
    }

    // A disconnected or stalled transfer must leave the interface usable.
    deadline = setTimeout(finish, 5500);
    transitions.set(host, finish);
    return finish;
  }

  if (startup) {
    startup.hidden = false;
    if (shell) {
      shellWasInert = shell.inert;
      shell.inert = true;
    }
    const art = startup.querySelector(".bardbound-startup-art");
    const showCover = () => startup.setAttribute("data-art", "");
    if (art.complete && art.naturalWidth) showCover();
    else art.addEventListener("load", showCover, { once: true });
    cleanupStartup = watchStartupModules();
    firstFrameRequest = requestAnimationFrame(() => {
      firstFrameRequest = requestAnimationFrame(() => {
        firstVisibleFrame = performance.now();
        scheduleFinish();
      });
    });
    startupDeadline = setTimeout(finishStartup, 4500);
    window.addEventListener("DOMContentLoaded", appReady, { once: true });
    if (document.readyState === "complete") appReady();
  }
  if (worker && offline) {
    worker.addEventListener("message", showOfflineProgress);
    worker.addEventListener("controllerchange", requestOffline);
    worker.ready.then(requestOffline).catch(() => undefined);
    window.addEventListener("online", requestOffline);
  }

  return { appReady, begin };
})();
