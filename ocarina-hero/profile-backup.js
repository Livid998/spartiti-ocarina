"use strict";

const OcarinaHeroBackup = ((resetState) => {
  const format = "ocarina-hero-diary";
  const version = 1;
  const maxBytes = 16 * 1024 * 1024;
  const invalidMessage = "Scegli una copia del Diario di Ocarina Hero in formato JSON.";

  function encode(data) {
    if (!data || typeof data !== "object" || Array.isArray(data)) throw new TypeError(invalidMessage);
    return JSON.stringify({ format, version, data });
  }

  function decode(text) {
    let envelope;
    try { envelope = JSON.parse(text); }
    catch { throw new TypeError(invalidMessage); }
    const data = envelope?.data;
    if (envelope?.format !== format || envelope.version !== version || !data || typeof data !== "object" || Array.isArray(data)) {
      throw new TypeError(invalidMessage);
    }
    return data;
  }

  function wireRestart(root, download) {
    const open = root.getElementById("open-profile-reset");
    const dialog = root.getElementById("profile-reset-dialog");
    if (!open || !dialog || !resetState) return;
    const backup = root.getElementById("profile-reset-backup");
    const confirm = root.getElementById("profile-reset-confirm");
    const cancel = root.getElementById("profile-reset-cancel");
    const status = root.getElementById("profile-reset-status");
    const view = root.defaultView;
    let generation;
    let busy = false;

    function show(message, error = false) {
      status.classList.toggle("is-error", error);
      status.textContent = message;
    }

    open.addEventListener("click", () => {
      if (busy || dialog.open) return;
      generation = resetState.generation();
      show("");
      dialog.showModal();
      cancel.focus({ preventScroll: true });
    });

    backup.addEventListener("click", async () => {
      backup.disabled = confirm.disabled = true;
      try { await download(show); }
      finally { if (!busy) backup.disabled = confirm.disabled = false; }
    });

    dialog.addEventListener("cancel", (event) => {
      if (busy) event.preventDefault();
    });

    confirm.addEventListener("click", async () => {
      if (busy || !dialog.open) return;
      busy = true;
      backup.disabled = confirm.disabled = cancel.disabled = true;
      show("Riavvio in corso…");
      const outcome = await resetState.reset({ expected: generation });
      if (outcome.ok || outcome.reason === "stale") {
        resetState.reloadToStart(view);
        return;
      }
      generation = resetState.generation();
      show("Impossibile completare il riavvio. Riprova.", true);
      busy = false;
      backup.disabled = confirm.disabled = cancel.disabled = false;
    });

    resetState.recover().then(({ ok, recovered }) => {
      if (recovered) resetState.reloadToStart(view);
      else if (!ok) show("Riapri il Profilo e riprova a completare il riavvio.", true);
    });
  }

  function create({ getSnapshot, applySnapshot, root = document }) {
    const panel = root.getElementById("profile-sync");
    const view = root.defaultView;
    const make = (tag, text, className) => {
      const element = root.createElement(tag);
      if (text) element.textContent = text;
      if (className) element.className = className;
      return element;
    };
    const heading = make("h2", "Salvataggi");
    heading.id = "profile-backup-title";
    heading.tabIndex = -1;
    const detail = make("p", "La copia include progressi, strumenti e spartiti.", "meta");
    const actions = make("div", "", "actions diary-backup-actions");
    const exportButton = make("button", "Scarica copia", "button primary");
    const importButton = make("button", "Carica copia", "button secondary");
    const saveIcon = make("img");
    saveIcon.src = "assets/polish/icone-aperta/salva.webp";
    saveIcon.alt = "";
    saveIcon.width = saveIcon.height = 25;
    saveIcon.draggable = false;
    exportButton.prepend(saveIcon);
    const file = make("input");
    const status = make("p", "", "notice");
    exportButton.type = importButton.type = "button";
    file.type = "file";
    file.accept = ".json,application/json";
    file.hidden = true;
    status.setAttribute("role", "status");
    actions.append(exportButton, importButton);
    panel.replaceChildren(heading, detail, actions, file, status);
    panel.classList.add("diary-backup");
    panel.hidden = false;

    function show(message, error = false) {
      status.classList.toggle("is-error", error);
      status.textContent = message;
    }

    async function download(feedback = show) {
      exportButton.disabled = true;
      try {
        const data = await getSnapshot();
        const blob = new Blob([encode(data)], { type: "application/json" });
        if (blob.size > maxBytes) {
          feedback("La copia supera il limite di 16 MB.", true);
          return;
        }
        const url = view.URL.createObjectURL(blob);
        const anchor = make("a");
        anchor.href = url;
        anchor.download = "ocarina-hero-diario-" + new Date().toISOString().slice(0, 10) + ".json";
        anchor.hidden = true;
        panel.append(anchor);
        try { anchor.click(); }
        finally {
          anchor.remove();
          view.setTimeout(() => view.URL.revokeObjectURL(url), 12000);
        }
        feedback("Copia pronta.");
      } catch {
        feedback("Impossibile creare la copia del Diario.", true);
      } finally {
        exportButton.disabled = false;
      }
    }

    async function restore(source) {
      if (!source) return false;
      if (source.size < 1 || source.size > maxBytes) {
        show(source.size > maxBytes ? "Scegli un file entro 16 MB." : invalidMessage, true);
        return false;
      }
      importButton.disabled = true;
      exportButton.disabled = true;
      try {
        const data = decode(await source.text());
        const outcome = await applySnapshot(data);
        if (outcome === false) {
          show("I dati della copia non sono riconosciuti.", true);
          return false;
        }
        show(typeof outcome === "string" ? outcome : "Copia unita al Diario di questo dispositivo.");
        return true;
      } catch (error) {
        show(error?.message === invalidMessage ? invalidMessage : "Impossibile importare la copia del Diario.", true);
        return false;
      } finally {
        importButton.disabled = false;
        exportButton.disabled = false;
      }
    }

    exportButton.addEventListener("click", () => download());
    importButton.addEventListener("click", () => file.click());
    file.addEventListener("change", () => {
      const source = file.files?.[0];
      file.value = "";
      restore(source);
    });
    wireRestart(root, download);
    return { download, restore };
  }

  return { create, encode, decode, maxBytes };
})(typeof module === "object" ? require("./bardbound-profile-reset.js") :
  typeof OcarinaHeroProfileReset === "undefined" ? null : OcarinaHeroProfileReset);

if (typeof module === "object") module.exports = OcarinaHeroBackup;
