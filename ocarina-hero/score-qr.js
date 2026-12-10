"use strict";

const OcarinaHeroScoreQR = ((generateCode, scoreLink) => {
  function makeCode(link) {
    // Score links use ASCII. Version 40 holds 2331 bytes at M or 2953 bytes at L.
    if (link.length > 2953) throw new Error("Lo spartito è troppo lungo per un solo QR. Puoi usare il file dello spartito.");
    const code = generateCode(0, link.length <= 2331 ? "M" : "L");
    code.addData(link, "Byte");
    code.make();
    return code;
  }

  function drawCode(code) {
    const canvas = document.createElement("canvas");
    const count = code.getModuleCount();
    const moduleSize = 8;
    const margin = 4;
    canvas.width = canvas.height = (count + margin * 2) * moduleSize;
    const context = canvas.getContext("2d");
    context.fillStyle = "#fff";
    context.fillRect(0, 0, canvas.width, canvas.height);
    context.fillStyle = "#000";
    for (let row = 0; row < count; row++) {
      for (let column = 0; column < count; column++) {
        if (code.isDark(row, column)) {
          context.fillRect((column + margin) * moduleSize, (row + margin) * moduleSize, moduleSize, moduleSize);
        }
      }
    }
    return canvas.toDataURL("image/png");
  }

  function imageForLink(link) {
    return drawCode(makeCode(link));
  }

  function readLinkHash(text) {
    try {
      const url = new URL(text);
      if (url.protocol === "https:" || url.protocol === "http:") return url.hash;
    } catch {
      // Other QR formats have no score payload.
    }
    return null;
  }

  function readPayload(text) {
    const hash = readLinkHash(text);
    return hash ? scoreLink.payloadFromHash(hash) : null;
  }

  function wire({ getShareScore, shareAddress, getEditionLink, onScan, onChallenge, onEdition }) {
    const $ = (id) => document.getElementById(id);
    const share = $("share-dialog");
    const codeImage = $("share-image");
    const codeFile = $("share-download");
    const scoreFile = $("share-file");
    const shareStatus = $("share-status");
    let shareRun = 0;
    let scoreFileURL;

    $("show-score-qr").addEventListener("click", async () => {
      const run = ++shareRun;
      const score = getShareScore();
      const name = score.title.replace(/[^\p{L}\d.-]+/gu, "-").slice(0, 90) || "spartito";
      $("share-title").textContent = score.title;
      codeImage.hidden = codeFile.hidden = scoreFile.hidden = true;
      shareStatus.classList.remove("is-error");
      shareStatus.textContent = "Creo il codice…";
      share.showModal();
      try {
        const link = getEditionLink?.() ?? await scoreLink.createLink(score, shareAddress);
        if (!share.open || run !== shareRun) return;
        const image = imageForLink(link);
        codeImage.src = codeFile.href = image;
        codeFile.download = name + "-QR.png";
        codeImage.hidden = codeFile.hidden = false;
        shareStatus.textContent = "";
      } catch (error) {
        if (!share.open || run !== shareRun) return;
        shareStatus.classList.add("is-error");
        shareStatus.textContent = error instanceof Error ? error.message : "Impossibile creare il QR.";
        scoreFileURL = URL.createObjectURL(new Blob([JSON.stringify(score)], { type: "application/json" }));
        scoreFile.href = scoreFileURL;
        scoreFile.download = name + ".ocarina.json";
        scoreFile.hidden = false;
      }
    });

    share.addEventListener("close", () => {
      shareRun++;
      codeImage.removeAttribute("src");
      codeFile.removeAttribute("href");
      if (scoreFileURL) URL.revokeObjectURL(scoreFileURL);
      scoreFileURL = undefined;
      scoreFile.removeAttribute("href");
    });

    const scan = $("scan-dialog");
    const scanStatus = $("scan-status");
    const video = $("qr-video");
    const cameraButton = $("use-camera");
    const imageInput = $("qr-image-file");
    const canvas = document.createElement("canvas");
    const context = canvas.getContext("2d", { willReadFrequently: true });
    let scanRun = 0;
    let timer = 0;

    function stopCamera() {
      scanRun++;
      clearTimeout(timer);
      for (const track of video.srcObject?.getTracks() ?? []) track.stop();
      video.srcObject = null;
      video.hidden = true;
      cameraButton.disabled = false;
    }

    function message(text, isError = false) {
      scanStatus.textContent = text;
      scanStatus.classList.toggle("is-error", isError);
    }

    function decode(source, width, height, inversionAttempts) {
      const scale = Math.min(1, 1500 / Math.max(width, height));
      const scanWidth = Math.max(1, Math.round(width * scale));
      const scanHeight = Math.max(1, Math.round(height * scale));
      if (canvas.width !== scanWidth) canvas.width = scanWidth;
      if (canvas.height !== scanHeight) canvas.height = scanHeight;
      context.drawImage(source, 0, 0, scanWidth, scanHeight);
      const { data } = context.getImageData(0, 0, scanWidth, scanHeight);
      return jsQR(data, scanWidth, scanHeight, { inversionAttempts });
    }

    function acceptCode(code) {
      stopCamera();
      const hash = readLinkHash(code.data);
      if (onEdition && hash?.startsWith("#edizione=")) {
        scan.close();
        onEdition(hash);
        return;
      }
      if (onChallenge && hash?.startsWith("#sfida=")) {
        scan.close();
        onChallenge(hash);
        return;
      }
      const payload = hash && scoreLink.payloadFromHash(hash);
      if (!payload) {
        message(onChallenge ? "Il QR non contiene uno spartito o una sfida Ocarina Hero."
          : "Il codice non contiene uno spartito Ocarina Hero.", true);
        return;
      }
      scan.close();
      onScan(payload);
    }

    function scanFrame(run) {
      if (run !== scanRun || !scan.open) return;
      try {
        if (video.readyState >= 2 && video.videoWidth && video.videoHeight) {
          const code = decode(video, video.videoWidth, video.videoHeight, "dontInvert");
          if (code) {
            acceptCode(code);
            return;
          }
        }
      } catch {
        stopCamera();
        message("La lettura dalla fotocamera si è interrotta. Puoi usare un’immagine.", true);
        return;
      }
      timer = setTimeout(() => scanFrame(run), 190);
    }

    $("scan-score-qr").addEventListener("click", () => {
      message("");
      scan.showModal();
    });
    scan.addEventListener("close", stopCamera);
    document.addEventListener("visibilitychange", () => {
      if (document.hidden && video.srcObject) {
        stopCamera();
        message("");
      }
    });
    window.addEventListener("pagehide", stopCamera);

    cameraButton.addEventListener("click", async () => {
      stopCamera();
      const run = scanRun;
      cameraButton.disabled = true;
      message("Avvio la fotocamera…");
      try {
        const stream = await navigator.mediaDevices.getUserMedia({ audio: false, video: { facingMode: { ideal: "environment" } } });
        if (!scan.open || run !== scanRun || document.hidden) {
          for (const track of stream.getTracks()) track.stop();
          if (run === scanRun) stopCamera();
          return;
        }
        video.srcObject = stream;
        video.hidden = false;
        await video.play();
        if (run !== scanRun) return;
        message("Inquadra tutto il codice QR.");
        scanFrame(run);
      } catch {
        if (run !== scanRun) return;
        stopCamera();
        message("Fotocamera non disponibile. Puoi usare un’immagine del codice.", true);
      }
    });

    $("pick-qr-image").addEventListener("click", () => imageInput.click());
    imageInput.addEventListener("change", async () => {
      const file = imageInput.files[0];
      imageInput.value = "";
      if (!file) return;
      stopCamera();
      const run = scanRun;
      message("Leggo il codice…");
      const url = URL.createObjectURL(file);
      try {
        const image = new Image();
        image.src = url;
        await image.decode();
        if (!scan.open || run !== scanRun) return;
        const code = decode(image, image.naturalWidth, image.naturalHeight, "attemptBoth");
        if (code) acceptCode(code);
        else message("Nessun QR leggibile. Scegli un’immagine in cui si veda tutto il codice.", true);
      } catch {
        if (scan.open && run === scanRun) message("Impossibile aprire l’immagine.", true);
      } finally {
        URL.revokeObjectURL(url);
      }
    });
  }

  return { makeCode, imageForLink, readPayload, wire };
})(
  typeof module === "object" ? require("./vendor/qrcode-generator.js") : qrcode,
  typeof module === "object" ? require("./score-link.js") : OcarinaHeroScoreLink,
);

if (typeof module === "object") module.exports = OcarinaHeroScoreQR;
