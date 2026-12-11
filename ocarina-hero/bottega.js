"use strict";

const OcarinaHeroShop = (() => {
  const pitches = [60, 62, 64, 67, 69, 72];
  const drumPitches = [36, 38, 42, 36, 38, 42];
  const pitchLabels = ["Do", "Re", "Mi", "Sol", "La", "Do↑"];
  const drumLabels = ["Pelle", "Bordo", "Tocco"];
  const keys = ["KeyA", "KeyS", "KeyD", "KeyJ", "KeyK", "KeyL"];
  const phrase = [
    [0, 0, .24], [1, .30, .24], [2, .60, .24], [4, .90, .60],
    [5, 1.65, .60], [3, 2.40, .25], [0, 2.76, .64],
  ];

  function create({ looks, instrument, describe, buy, equip }) {
    const element = (id) => document.getElementById(id);
    const screen = element("bottega");
    const list = element("shop-list");
    const sampleList = element("shop-sample-list");
    const display = element("shop-display");
    const art = element("shop-art");
    const keyboard = element("shop-keyboard");
    const families = [...screen.querySelectorAll("[data-shop-family]")];
    const pads = [...keyboard.querySelectorAll("[data-shop-note]")];
    const markers = [...element("shop-phrase").children];
    const pressed = new Map();
    const trailingVoices = new Set();
    const selections = new Map();
    const coinText = (value) => value === 1 ? "1 gettone" : value.toLocaleString("it-IT") + " gettoni";
    let active = false;
    let family = "ocarina";
    let look;
    let version = 0;
    let audition;
    let purchasing = false;

    function status({ unlocked, owned, equipped }) {
      if (!unlocked) return "locked";
      if (equipped) return "equipped";
      return owned ? "owned" : "offer";
    }

    function message(text = "") {
      element("shop-message").textContent = text;
    }

    function choice(option, state) {
      const item = document.createElement("li");
      const button = document.createElement("button");
      const icon = document.createElement("img");
      const title = document.createElement("strong");
      const caption = document.createElement("small");
      button.type = "button";
      button.className = "bottega-choice";
      button.dataset.shopVariant = option.id;
      button.dataset.status = status(state);
      button.setAttribute("aria-pressed", String(option === look));
      icon.src = option.iconSrc ?? "assets/kit/variants/" + option.id + ".webp";
      icon.alt = "";
      icon.width = 54;
      icon.height = 54;
      icon.draggable = false;
      title.textContent = option.title;
      caption.textContent = {
        locked: "Da sbloccare", equipped: "In uso", owned: option.sample ? "Gratis" : "In collezione",
        offer: state.price && coinText(state.price),
      }[button.dataset.status];
      if (button.dataset.status === "offer" || button.dataset.status === "locked") {
        const badge = document.createElement("img");
        badge.className = "shop-coin";
        const iconName = button.dataset.status === "offer" ? "gettone" : "lock";
        badge.src = "assets/kit/feedback/" + iconName + ".webp";
        badge.alt = "";
        badge.width = badge.height = 15;
        badge.draggable = false;
        caption.prepend(badge);
      }
      button.append(icon, title, caption);
      item.append(button);
      return item;
    }

    function refresh() {
      if (!active || !look) return;
      const state = describe(family, look);
      const mode = status(state);
      const action = element("shop-action");
      const requirement = !state.unlocked
        ? state.requirement || "Sblocca lo strumento nel Percorso."
        : mode === "offer" && state.price > state.balance
          ? "Ti mancano " + coinText(state.price - state.balance) + "."
          : "";

      element("shop-balance").value = state.balance.toLocaleString("it-IT");
      element("shop-balance-unit").textContent = state.balance === 1 ? "gettone" : "gettoni";
      element("shop-item-title").textContent = look.title;
      element("shop-item-voice").textContent = look.voice;
      element("shop-item-sample").hidden = !look.sample;
      keyboard.dataset.family = family;
      keyboard.dataset.look = look.id;
      keyboard.setAttribute("aria-label", "Tasti di prova · " + look.title);
      if (look.shopSrc) keyboard.style.removeProperty("--shop-pad-atlas");
      else keyboard.style.setProperty("--shop-pad-atlas", `url("assets/pad-sprites/${look.id}.webp")`);
      for (const [index, pad] of pads.entries()) {
        const label = family === "tamburo" ? drumLabels[index % 3] : pitchLabels[index];
        pad.querySelector("span").textContent = label;
        pad.setAttribute("aria-label", label === "Do↑" ? "Do acuto" : label);
      }
      const directory = look.scene ? "assets/kit/variants/" : "assets/shop/objects/";
      const source = look.shopSrc ?? directory + look.id + ".webp";
      if (art.getAttribute("src") !== source) art.src = source;
      element("shop-price-icon").hidden = mode !== "offer";
      element("shop-action-label").textContent = purchasing && mode === "offer" ? "Acquisto in corso…" : {
        locked: "Da sbloccare", equipped: "In uso", owned: "Equipaggia", offer: "Acquista · " + coinText(state.price || 0),
      }[mode];
      action.dataset.status = mode;
      action.disabled = purchasing || mode === "locked" || mode === "equipped" || (mode === "offer" && state.price > state.balance);
      element("shop-course").hidden = mode !== "locked";
      element("shop-requirement").textContent = requirement;
      element("shop-requirement").hidden = !requirement;

      for (const button of families) button.setAttribute("aria-pressed", String(button.dataset.shopFamily === family));
      const options = looks[family].filter((option) => !option.sample).map((option) => [option, describe(family, option)]);
      const samples = looks[family].filter((option) => option.sample).map((option) => [option, describe(family, option)]);
      element("shop-owned-count").textContent = options.filter(([, entry]) => entry.owned && entry.unlocked).length + " su " + options.length + " in collezione";
      const focus = document.activeElement?.dataset.shopVariant;
      const scroll = list.scrollLeft;
      sampleList.replaceChildren(...samples.map(([option, entry]) => choice(option, entry)));
      list.replaceChildren(...options.map(([option, entry]) => choice(option, entry)));
      list.scrollLeft = scroll;
      if (focus) screen.querySelector('[data-shop-variant="' + focus + '"]')?.focus({ preventScroll: true });
    }

    function clearAudition() {
      if (audition) {
        const { timers, releases } = audition;
        audition = undefined;
        for (const timer of timers) clearTimeout(timer);
        for (const release of releases) release();
      }
      paintAudition(false);
    }

    function paintAudition(playing) {
      element("shop-audition").setAttribute("aria-pressed", String(playing));
      element("shop-audition-label").textContent = playing ? "Ferma" : "Ascolta";
      element("shop-audition-icon").src = playing ? "assets/icons/stop.png" : "assets/kit/pictograms/play.webp";
      element("shop-phrase").hidden = !playing;
      if (playing) return;
      for (const marker of markers) marker.className = "";
      for (const pad of pads) pad.classList.remove("is-previewed");
    }

    function paintKey(index, className, down) {
      const pad = pads[index];
      pad.classList.toggle(className, down);
      pad.classList.toggle("is-released", !down && !pad.matches(".is-playing, .is-previewed"));
    }

    function releaseKey(id) {
      const take = pressed.get(id);
      if (!take) return;
      take.held = false;
      pressed.delete(id);
      take.release?.();
      if (![...pressed.values()].some((value) => value.index === take.index)) paintKey(take.index, "is-playing", false);
    }

    function clearPlaying() {
      version++;
      for (const id of pressed.keys()) releaseKey(id);
      for (const voice of trailingVoices) {
        clearTimeout(voice.timer);
        voice.release();
      }
      trailingVoices.clear();
      for (const pad of pads) pad.classList.remove("is-ringing", "is-released");
    }

    function select(nextFamily, nextLook) {
      clearAudition();
      clearPlaying();
      const changingFamily = nextFamily !== family;
      family = nextFamily;
      look = nextLook || selections.get(family) || looks[family].find((candidate) => describe(family, candidate).equipped) || looks[family][0];
      selections.set(family, look);
      message();
      refresh();
      if (changingFamily) list.scrollLeft = 0;
    }

    function setKeyboard(open) {
      if (!open) clearPlaying();
      keyboard.hidden = !open;
      element("shop-try").setAttribute("aria-expanded", String(open));
    }

    async function preparePreview(option, pitches) {
      await instrument.prepare();
      if (!option.sample) return;
      const ready = await instrument.prepareSamples([option.timbre], { pitches: new Map([[option.timbre, new Set(pitches)]]) });
      if (!ready.has(option.timbre)) throw new Error("Campioni audio non disponibili");
    }

    async function listen() {
      if (audition && !audition.finished) {
        clearAudition();
        return;
      }
      clearAudition();
      clearPlaying();
      const option = look;
      const scale = family === "tamburo" ? drumPitches : pitches;
      message(option.sample ? "Caricamento dei campioni…" : "");
      const current = { timers: [], releases: [] };
      audition = current;
      paintAudition(true);
      try {
        await preparePreview(option, phrase.map(([index]) => scale[index]));
        if (audition !== current) return;
        message();
        instrument.setSampleMix?.(Boolean(option.sample));
        const start = instrument.time + .04;
        const later = (offset, action) => current.timers.push(setTimeout(action, Math.max(0, (start + offset - instrument.time) * 1000)));
        let end = 0;
        for (const [step, [index, offset, length]] of phrase.entries()) {
          const next = phrase[step + 1];
          const release = instrument.note(scale[index], start + offset, length, {
            volume: .9, channel: "shop-preview", timbre: option.timbre,
            releaseGroup: current, nextOnset: next ? next[1] - offset : undefined, phraseEnd: !next,
          });
          current.releases.push(release);
          end = Math.max(end, offset + Math.max(length, release.ringDuration ?? 0));
          later(offset, () => {
            markers[step].classList.add("is-heard", "is-current");
            paintKey(index, "is-previewed", true);
          });
          later(offset + length, () => {
            markers[step].classList.remove("is-current");
            paintKey(index, "is-previewed", false);
          });
        }
        later(end + .4, () => {
          if (audition !== current) return;
          current.finished = true;
          paintAudition(false);
        });
      } catch {
        if (audition !== current) return;
        clearAudition();
        message(option.sample ? "Campioni audio non disponibili. Riprova." : "Audio non disponibile. Riprova.");
      }
    }

    async function pressKey(id, index) {
      if (!active || keyboard.hidden || pressed.has(id)) return;
      clearAudition();
      const take = { index, held: true };
      const begun = version;
      const option = look;
      const pitch = (family === "tamburo" ? drumPitches : pitches)[index];
      pressed.set(id, take);
      paintKey(index, "is-playing", true);
      try {
        if (option.sample) message("Caricamento dei campioni…");
        await preparePreview(option, [pitch]);
        if (begun !== version) return;
        message();
        instrument.setSampleMix?.(Boolean(option.sample));
        const harp = family === "arpa";
        const release = instrument.note(pitch, instrument.time,
          harp ? undefined : family === "tamburo" ? .2 : take.held ? 6 : .18, {
          live: true, volume: .9, channel: "shop-key-" + index, timbre: option.timbre,
        });
        if (harp || family === "tamburo" || !take.held) {
          const voice = { release, index, harp };
          const tail = harp ? release.ringDuration ?? .8 : 1;
          if (harp) {
            pads[index].style.setProperty("--ring-seconds", tail + "s");
            pads[index].classList.add("is-ringing");
          }
          voice.timer = setTimeout(() => {
            trailingVoices.delete(voice);
            if (harp && ![...trailingVoices].some((entry) => entry.harp && entry.index === index)) {
              pads[index].classList.remove("is-ringing");
            }
          }, tail * 1000);
          trailingVoices.add(voice);
        } else {
          take.release = release;
        }
      } catch {
        if (begun !== version) return;
        releaseKey(id);
        message(option.sample ? "Campioni audio non disponibili. Riprova." : "Audio non disponibile. Riprova.");
      }
    }

    async function activate() {
      const item = look;
      const state = describe(family, item);
      if (!active || purchasing || !state.unlocked || state.equipped) return;
      if (state.owned) {
        if (!equip(family, item)) return;
        message(describe(family, item).equipped ? item.title + " in uso." : "Timbro ripristinato · " + item.title);
        refresh();
        return;
      }
      if (state.price > state.balance) return;
      purchasing = true;
      refresh();
      let result;
      try {
        result = await buy(item.id);
      } catch {
        result = { ok: false };
      } finally {
        purchasing = false;
        refresh();
      }
      if (!active || item !== look) return;
      if (result?.ok) message(item.title + " in collezione.");
      else if (result?.reason === "funds") message("I gettoni disponibili sono cambiati.");
      else message("Acquisto non disponibile. Riprova.");
    }

    for (const button of families) button.addEventListener("click", () => select(button.dataset.shopFamily));
    function chooseVariant(event) {
      const button = event.target.closest("[data-shop-variant]");
      if (!button) return;
      const option = looks[family].find((candidate) => candidate.id === button.dataset.shopVariant);
      if (!option || option === look) return;
      select(family, option);
      if (display.getBoundingClientRect().top < screen.getBoundingClientRect().top) display.scrollIntoView({ block: "start" });
    }
    list.addEventListener("click", chooseVariant);
    sampleList.addEventListener("click", chooseVariant);
    element("shop-action").addEventListener("click", activate);
    element("shop-audition").addEventListener("click", listen);
    element("shop-try").addEventListener("click", () => {
      setKeyboard(keyboard.hidden);
      if (!keyboard.hidden) keyboard.scrollIntoView({ block: "nearest" });
    });
    for (const [index, pad] of pads.entries()) {
      pad.addEventListener("pointerdown", (event) => {
        if (event.button !== 0) return;
        event.preventDefault();
        pad.setPointerCapture(event.pointerId);
        pressKey(event.pointerId, index);
      });
      for (const name of ["pointerup", "pointercancel", "lostpointercapture"]) {
        pad.addEventListener(name, (event) => releaseKey(event.pointerId));
      }
      pad.addEventListener("click", (event) => {
        if (event.detail !== 0) return;
        pressKey(pad, index);
        releaseKey(pad);
      });
    }
    window.addEventListener("keydown", (event) => {
      if (!active || keyboard.hidden || event.altKey || event.ctrlKey || event.metaKey ||
          event.target.closest?.("input, textarea, select, [contenteditable], dialog")) return;
      const index = keys.indexOf(event.code);
      if (index < 0) return;
      event.preventDefault();
      if (!event.repeat) pressKey(event.code, index);
    });
    window.addEventListener("keyup", (event) => releaseKey(event.code));
    function silence() {
      if (!active) return;
      clearAudition();
      clearPlaying();
    }
    window.addEventListener("blur", silence);
    document.addEventListener("visibilitychange", () => {
      if (document.hidden) silence();
    });

    return {
      enter(activeFamily) {
        if (active) return;
        active = true;
        select(look ? family : Object.hasOwn(looks, activeFamily) ? activeFamily : "ocarina");
      },
      leave() {
        if (!active) return;
        clearAudition();
        setKeyboard(false);
        active = false;
      },
      refresh,
    };
  }

  return { create };
})();
