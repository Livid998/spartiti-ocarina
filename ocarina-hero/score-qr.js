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

  function wire({ getShareScore, shareAddress, getEditionLink, editionLabel, onScan, onChallenge, onEdition }) {
    let decoderLoad;
    function loadDecoder() {
      if (typeof globalThis.jsQR === "function") return Promise.resolve();
      if (!decoderLoad) decoderLoad = new Promise((resolve, reject) => {
        const script = document.createElement("script");
        script.src = "vendor/jsQR.js?v=1.4.0";
        script.onload = resolve;
        script.onerror = () => {
          decoderLoad = undefined;
          script.remove();
          reject(new Error("Lettore QR non disponibile."));
        };
        document.head.append(script);
      });
      return decoderLoad;
    }
    const $ = (id) => document.getElementById(id);
    const share = $("share-dialog");
    const frame = $("share-frame");
    const codeImage = $("share-image");
    const codeFile = $("share-download");
    const scoreFile = $("share-file");
    const copy = $("share-copy");
    const linkInput = $("share-link");
    const linkField = $("share-link-field");
    const shareStatus = $("share-status");
    let shareRun = 0;
    let scoreFileURL;

    function shareMessage(text, isError = false) {
      shareStatus.textContent = text;
      shareStatus.hidden = !text;
      shareStatus.classList.toggle("is-error", isError);
    }

    $("show-score-qr").addEventListener("click", async () => {
      const run = ++shareRun;
      const score = getShareScore();
      const edition = getEditionLink?.();
      const name = score.title.replace(/[^\p{L}\d.-]+/gu, "-").slice(0, 90) || "spartito";
      $("share-title").textContent = [score.title, edition ? editionLabel?.() : ""].filter(Boolean).join(" · ");
      frame.hidden = codeImage.hidden = codeFile.hidden = scoreFile.hidden = copy.hidden = linkField.hidden = true;
      linkInput.value = "";
      if (!edition) {
        scoreFileURL = URL.createObjectURL(new Blob([JSON.stringify(score)], { type: "application/json" }));
        scoreFile.href = scoreFileURL;
        scoreFile.download = name + ".ocarina.json";
        scoreFile.hidden = false;
      }
      shareMessage("Creo il codice…");
      share.showModal();
      try {
        const link = edition ?? await scoreLink.createLink(score, shareAddress);
        if (!share.open || run !== shareRun) return;
        linkInput.value = link;
        copy.hidden = false;
        const image = imageForLink(link);
        codeImage.src = codeFile.href = image;
        codeFile.download = name + "-QR.png";
        frame.hidden = codeImage.hidden = codeFile.hidden = false;
        shareMessage("");
      } catch (error) {
        if (!share.open || run !== shareRun) return;
        shareMessage(error instanceof Error ? error.message : "Impossibile creare il QR.", !linkInput.value);
      }
    });

    copy.addEventListener("click", async () => {
      const run = shareRun;
      const value = linkInput.value;
      if (!value) return;
      try {
        await navigator.clipboard.writeText(value);
        if (share.open && run === shareRun) shareMessage("Link copiato.");
      } catch {
        if (!share.open || run !== shareRun) return;
        linkField.hidden = false;
        linkInput.focus();
        linkInput.select();
        shareMessage("Link selezionato. Usa Copia per condividerlo.");
      }
    });

    function clearShare() {
      shareRun++;
      codeImage.removeAttribute("src");
      codeFile.removeAttribute("href");
      if (scoreFileURL) URL.revokeObjectURL(scoreFileURL);
      scoreFileURL = undefined;
      scoreFile.removeAttribute("href");
      linkInput.value = "";
    }

    share.addEventListener("close", () => { if (!share.open) clearShare(); });

    const scan = $("scan-dialog");
    const scanStatus = $("scan-status");
    const video = $("qr-video");
    const scanWindow = $("scan-window");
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
      scanWindow.hidden = video.hidden = true;
      cameraButton.disabled = false;
    }

    function message(text, isError = false) {
      scanStatus.textContent = text;
      scanStatus.hidden = !text;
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
        await loadDecoder();
        if (!scan.open || run !== scanRun || document.hidden) return;
        const stream = await navigator.mediaDevices.getUserMedia({ audio: false, video: { facingMode: { ideal: "environment" } } });
        if (!scan.open || run !== scanRun || document.hidden) {
          for (const track of stream.getTracks()) track.stop();
          if (run === scanRun) stopCamera();
          return;
        }
        video.srcObject = stream;
        scanWindow.hidden = video.hidden = false;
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
        await Promise.all([image.decode(), loadDecoder()]);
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
    return {
      close() {
        if (share.open) {
          clearShare();
          share.close();
        }
        if (scan.open) {
          stopCamera();
          scan.close();
        }
      },
    };
  }

  return { makeCode, imageForLink, readPayload, wire };
})(
  typeof module === "object" ? require("./vendor/qrcode-generator.js") : qrcode,
  typeof module === "object" ? require("./score-link.js") : OcarinaHeroScoreLink,
);

if (typeof module === "object") module.exports = OcarinaHeroScoreQR;
