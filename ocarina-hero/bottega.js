"use strict";

const OcarinaHeroShop = (() => {
  const pitches = [60, 62, 64, 67, 69, 72];
  const pitchLabels = ["Do", "Re", "Mi", "Sol", "La", "Do↑"];
  const ocarinaControls = pitches.map((pitch, id) => ({ id, pitch, label: pitchLabels[id], key: "ASDJKL"[id], kind: "hole", column: id }));
  const layouts = {};
  const phrase = [
    [0, 0, .24], [1, .30, .24], [2, .60, .24], [4, .90, .60],
    [5, 1.65, .60], [3, 2.40, .25], [0, 2.76, .64],
  ];
  const motifs = {
    arpa: [0, 1, 2, 4, 6, 3, 0], tamburo: [0, 1, 1, 0, 1, 1, 0], violoncello: [0, 1, 2, 3, 2, 1, 0],
    fisarmonica: [0, 3, 1, 4, 2, 5, 3], pianoforte: [0, 1, 2, 9, 5, 4, 0], clavicembalo: [0, 7, 1, 4, 5, 9, 0],
  };

  function controls(family) {
    if (family === "ocarina") return ocarinaControls;
    return (layouts[family] ??= OcarinaHeroLayouts.forFamily(family)).lanes;
  }

  function voices(family, { id, pitch }) {
    return family === "fisarmonica" ? OcarinaHeroFamilyPerformances.freeNotes(id, pitch) : [pitch];
  }

  function create({ looks, instrument, describe, buy }) {
    const element = (id) => document.getElementById(id);
    const screen = element("bottega");
    const list = element("shop-list");
    const sampleList = element("shop-sample-list");
    const display = element("shop-display");
    const art = element("shop-art");
    const keyboard = element("shop-keyboard");
    const familyPicker = element("shop-family-picker");
    const familyToggle = element("shop-family-toggle");
    const families = [...familyPicker.querySelectorAll("[data-shop-family]")];
    const shelves = [...element("shop-tabs").querySelectorAll("[data-shop-shelf]")];
    const pads = Array.from({ length: 12 }, (_, lane) => {
      const pad = document.createElement("button");
      pad.type = "button";
      pad.dataset.shopNote = lane;
      OcarinaHeroPadArticulation.mount(pad);
      return pad;
    });
    keyboard.replaceChildren(...pads);
    const markers = [...element("shop-phrase").children];
    const pressed = new Map();
    const plucks = new Map();
    const trailingVoices = new Set();
    const selections = new Map();
    const pinnedComparisons = new Map();
    const coinText = (value) => value === 1 ? "1 gettone" : value.toLocaleString("it-IT") + " gettoni";
    let active = false;
    let family = "ocarina";
    let look;
    let version = 0;
    let audition;
    let purchasing = false;

    function showShelf(name) {
      for (const button of shelves) {
        const selected = button.dataset.shopShelf === name;
        button.setAttribute("aria-pressed", String(selected));
        element(button.getAttribute("aria-controls")).hidden = !selected;
      }
      if (name === "strumenti") return;
      clearAudition();
      setKeyboard(false);
    }

    function status({ unlocked, owned, equipped }) {
      if (!unlocked) return "locked";
      if (equipped) return "equipped";
      return owned ? "owned" : "offer";
    }

    function message(text = "") {
      element("shop-message").textContent = text;
    }

    function comparisonA() {
      return pinnedComparisons.get(family) ?? looks[family].find((option) => describe(family, option).equipped) ?? looks[family][0];
    }

    function paintComparison(playing = Boolean(audition && !audition.finished)) {
      if (!look) return;
      const first = comparisonA();
      for (const [slot, option] of [["a", first], ["b", look]]) {
        const control = element("shop-compare-" + slot);
        const isPlaying = playing && audition.slot === slot;
        const label = (isPlaying ? "Ferma " : "Ascolta ") + slot.toUpperCase() + " · " + option.title;
        control.setAttribute("aria-label", label);
        control.setAttribute("aria-pressed", String(isPlaying));
        element("shop-compare-name-" + slot).textContent = option.title;
      }
      const same = first === look;
      element("shop-compare-b").disabled = same;
      element("shop-compare-pin").disabled = same;
      element("shop-compare").hidden = looks[family].length < 2;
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
      icon.width = 88;
      icon.height = 76;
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
      display.dataset.family = family;
      keyboard.dataset.family = family;
      keyboard.dataset.look = look.id;
      const rack = layouts[family] ??= OcarinaHeroLayouts.forFamily(family);
      if (family === "ocarina") delete keyboard.dataset.layout;
      else keyboard.dataset.layout = rack.id;
      keyboard.toggleAttribute("data-compact-manual", Boolean(rack.compact));
      keyboard.toggleAttribute("data-split", family === "fisarmonica");
      keyboard.setAttribute("aria-label", "Tasti di prova · " + look.title);
      const padSource = look.padSrc ?? (look.shopSrc ? "" : `assets/pad-sprites/${look.id}.webp`);
      keyboard.toggleAttribute("data-pad-atlas", Boolean(padSource));
      keyboard.toggleAttribute("data-custom-atlas", padSource.startsWith("assets/polish/"));
      if (padSource) keyboard.style.setProperty("--shop-pad-atlas", `url("${padSource}")`);
      else keyboard.style.removeProperty("--shop-pad-atlas");
      for (const [index, pad] of pads.entries()) {
        const lane = controls(family).find(({ id }) => id === index);
        pad.hidden = !lane;
        OcarinaHeroPadArticulation.setCello(pad, Boolean(lane) && family === "violoncello");
        if (!lane) continue;
        const { label, key, kind, column } = lane;
        pad.dataset.keyKind = kind;
        pad.style.setProperty("--key-column", column);
        pad.setAttribute("aria-label", label === "Do↑" ? "Do acuto" : label);
        pad.setAttribute("aria-keyshortcuts", key);
        pad.title = label + " · " + key;
      }
      const source = look.portraitSrc;
      if (art.getAttribute("src") !== source) art.src = source;
      element("shop-seal").hidden = mode !== "equipped";
      element("shop-action-label").textContent = purchasing ? "Acquisto in corso…" : "Acquista · " + coinText(state.price || 0);
      action.dataset.status = mode;
      action.hidden = mode !== "offer";
      action.disabled = purchasing || state.price > state.balance;
      element("shop-inventory-link").hidden = mode !== "equipped" && mode !== "owned";
      const course = element("shop-course");
      course.hidden = mode !== "locked";
      course.href = state.trial?.href ?? "#percorso";
      course.querySelector("span").textContent = state.trial
        ? state.trial.available ? "Vai alla prova" : "Come si sblocca"
        : "Vai al Percorso";
      element("shop-requirement").textContent = requirement;
      element("shop-requirement").hidden = !requirement;

      for (const button of families) {
        const selected = button.dataset.shopFamily === family;
        button.setAttribute("aria-pressed", String(selected));
        if (selected) {
          element("shop-family-icon").src = button.querySelector("img").src;
          element("shop-family-label").textContent = button.querySelector("span").textContent;
        }
      }
      const options = looks[family].filter((option) => !option.sample).map((option) => [option, describe(family, option)]);
      const samples = looks[family].filter((option) => option.sample).map((option) => [option, describe(family, option)]);
      element("shop-owned-count").textContent = options.filter(([, entry]) => entry.owned && entry.unlocked).length + " su " + options.length + " in collezione";
      const focus = document.activeElement?.dataset.shopVariant;
      const scroll = list.scrollLeft;
      const sampleScroll = sampleList.scrollLeft;
      sampleList.replaceChildren(...samples.map(([option, entry]) => choice(option, entry)));
      list.replaceChildren(...options.map(([option, entry]) => choice(option, entry)));
      list.scrollLeft = scroll;
      sampleList.scrollLeft = sampleScroll;
      if (focus) screen.querySelector('[data-shop-variant="' + focus + '"]')?.focus({ preventScroll: true });
      paintComparison();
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
      const mainPlaying = playing && !audition.slot;
      element("shop-audition").setAttribute("aria-pressed", String(mainPlaying));
      element("shop-audition-label").textContent = mainPlaying ? "Ferma" : "Ascolta";
      element("shop-audition-icon").src = mainPlaying ? "assets/kit/pictograms/stop.webp" : "assets/kit/pictograms/play.webp";
      element("shop-phrase").hidden = !playing;
      paintComparison(playing);
      if (playing) return;
      for (const marker of markers) marker.className = "";
      for (const pad of pads) {
        pad.classList.remove("is-previewed");
        OcarinaHeroPadArticulation.setHeld(pad, pad.classList.contains("is-playing"));
      }
      paintBellows();
    }

    function paintBellows() {
      if (family !== "fisarmonica") return;
      const activeTreble = keyboard.querySelector('[data-key-kind="treble"]:is(.is-playing, .is-previewed)');
      if (activeTreble) keyboard.dataset.bellows = "held";
      else if (keyboard.dataset.bellows === "held") keyboard.dataset.bellows = "closing";
    }

    function paintKey(index, className, down) {
      const pad = pads[index];
      pad.classList.toggle(className, down);
      pad.classList.toggle("is-released", !down && !pad.matches(".is-playing, .is-previewed"));
      OcarinaHeroPadArticulation.setHeld(pad, pad.matches(".is-playing, .is-previewed"));
      if (down && family === "arpa") OcarinaHeroPadArticulation.pluck(pad);
      if (pad.dataset.keyKind === "treble") paintBellows();
    }

    function releaseKey(id) {
      const take = pressed.get(id);
      if (!take) return;
      take.held = false;
      pressed.delete(id);
      take.release?.();
      if (![...pressed.values()].some((value) => value.index === take.index)) {
        paintKey(take.index, "is-playing", false);
        OcarinaHeroPadArticulation.clearBow(pads[take.index]);
      }
    }

    function clearPlaying() {
      version++;
      plucks.clear();
      for (const id of pressed.keys()) releaseKey(id);
      for (const voice of trailingVoices) {
        clearTimeout(voice.timer);
        voice.release();
      }
      trailingVoices.clear();
      for (const pad of pads) {
        pad.classList.remove("is-ringing", "is-released");
        OcarinaHeroPadArticulation.clear(pad);
      }
      delete keyboard.dataset.bellows;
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
      if (changingFamily) {
        list.scrollLeft = 0;
        sampleList.scrollLeft = 0;
      }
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

    async function listen(option = look, slot) {
      if (!option) return;
      if (audition && !audition.finished && audition.slot === slot) {
        clearAudition();
        return;
      }
      clearAudition();
      clearPlaying();
      const scale = controls(family);
      const motif = phrase.map(([index, offset, length], step) => ({
        lane: scale.find(({ id }) => id === (motifs[family]?.[step] ?? index)) ?? scale[0], offset, length,
      }));
      message(option.sample ? "Caricamento dei campioni…" : "");
      const current = { timers: [], releases: [], slot };
      audition = current;
      paintAudition(true);
      try {
        await preparePreview(option, motif.flatMap(({ lane }) => voices(family, lane)));
        if (audition !== current) return;
        message();
        instrument.setSampleMix?.(Boolean(option.sample));
        const start = instrument.time + .04;
        const later = (offset, action) => current.timers.push(setTimeout(action, Math.max(0, (start + offset - instrument.time) * 1000)));
        let end = 0;
        for (const [step, { lane, offset, length }] of motif.entries()) {
          const next = motif[step + 1];
          const tones = voices(family, lane);
          const pulse = lane.kind === "bass";
          for (const [voice, pitch] of tones.entries()) {
            const release = instrument.note(pitch, start + offset, length, {
              volume: .9 / Math.sqrt(tones.length), channel: pulse ? "shop-preview-bass-" + voice : "shop-preview",
              timbre: option.timbre, pulse, releaseGroup: current,
              nextOnset: next ? next.offset - offset : undefined, phraseEnd: !next,
            });
            current.releases.push(release);
            end = Math.max(end, offset + Math.max(length, release.ringDuration ?? 0));
          }
          later(offset, () => {
            markers[step].classList.add("is-heard", "is-current");
            paintKey(lane.id, "is-previewed", true);
          });
          later(offset + length, () => {
            markers[step].classList.remove("is-current");
            paintKey(lane.id, "is-previewed", false);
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

    async function pressKey(id, index, delay = 0) {
      const lane = controls(family).find(({ id }) => id === index);
      if (!active || keyboard.hidden || pressed.has(id) || !lane) return;
      clearAudition();
      const take = { index, held: true };
      const begun = version;
      const option = look;
      const tones = voices(family, lane);
      pressed.set(id, take);
      paintKey(index, "is-playing", true);
      try {
        if (option.sample) message("Caricamento dei campioni…");
        await preparePreview(option, tones);
        if (begun !== version) return;
        message();
        instrument.setSampleMix?.(Boolean(option.sample));
        const harp = family === "arpa";
        const pulse = lane.kind === "bass";
        const duration = harp ? undefined : family === "tamburo" || pulse ? .22 : take.held ? undefined : .18;
        const when = instrument.time + delay;
        const voiceReleases = tones.map((pitch, voice) => instrument.note(pitch, when, duration, {
          live: true, volume: .9 / Math.sqrt(tones.length), channel: "shop-key-" + index + "-" + voice,
          timbre: option.timbre, pulse, releaseGroup: keyboard,
        }));
        const release = options => voiceReleases.forEach(end => end(options));
        if (harp || pulse || family === "tamburo" || !take.held) {
          const voice = { release, index, harp };
          const tail = harp ? voiceReleases[0].ringDuration ?? .8 : 1;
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
          take.release = options => release(options ?? { natural: true });
          if (family === "violoncello") {
            take.expression = amount => voiceReleases.forEach(voice => voice.expression?.(amount));
            if (take.pressure !== undefined) take.expression(take.pressure);
          }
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
      if (!active || purchasing || status(state) !== "offer" || state.price > state.balance) return;
      const restoreFocus = document.activeElement === element("shop-action");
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
      if (result?.ok) {
        message(item.title + " aggiunto all’Inventario.");
        if (restoreFocus) element("shop-inventory-link").focus({ preventScroll: true });
      }
      else if (result?.reason === "funds") message("I gettoni disponibili sono cambiati.");
      else message("Acquisto non disponibile. Riprova.");
    }

    for (const button of shelves) button.addEventListener("click", () => showShelf(button.dataset.shopShelf));
    familyToggle.addEventListener("click", () => {
      familyPicker.showModal();
      familyToggle.setAttribute("aria-expanded", "true");
      familyPicker.querySelector('[aria-pressed="true"]')?.focus({ preventScroll: true });
    });
    familyPicker.addEventListener("close", () => familyToggle.setAttribute("aria-expanded", "false"));
    for (const button of families) button.addEventListener("click", () => {
      familyPicker.close();
      select(button.dataset.shopFamily);
      familyToggle.focus({ preventScroll: true });
    });
    function chooseVariant(event) {
      const button = event.target.closest("[data-shop-variant]");
      if (!button) return;
      const option = looks[family].find((candidate) => candidate.id === button.dataset.shopVariant);
      if (!option || option === look) return;
      select(family, option);
      if (display.getBoundingClientRect().top < screen.getBoundingClientRect().top) {
        focusInShop(display, element("shop-item-title"));
      }
    }
    function focusInShop(section, heading) {
      screen.scrollTop += section.getBoundingClientRect().top - screen.getBoundingClientRect().top - 6;
      heading.focus({ preventScroll: true });
    }
    element("shop-see-variants").addEventListener("click", () =>
      focusInShop(element("shop-catalogue"), element("shop-catalogue-title")));
    list.addEventListener("click", chooseVariant);
    sampleList.addEventListener("click", chooseVariant);
    element("shop-action").addEventListener("click", activate);
    element("shop-audition").addEventListener("click", () => listen());
    element("shop-compare-a").addEventListener("click", () => listen(comparisonA(), "a"));
    element("shop-compare-b").addEventListener("click", () => listen(look, "b"));
    element("shop-compare-pin").addEventListener("click", () => {
      clearAudition();
      pinnedComparisons.set(family, look);
      paintComparison();
    });
    element("shop-compare").addEventListener("toggle", (event) => {
      if (!event.currentTarget.open && audition?.slot) clearAudition();
    });
    element("shop-try").addEventListener("click", () => {
      setKeyboard(keyboard.hidden);
      if (!keyboard.hidden) keyboard.scrollIntoView({ block: "nearest" });
    });
    for (const [index, pad] of pads.entries()) {
      pad.addEventListener("pointerdown", (event) => {
        if (event.button !== 0) return;
        event.preventDefault();
        pad.setPointerCapture(event.pointerId);
        if (family === "arpa") plucks.set(event.pointerId, { lane: index, x: event.clientX });
        pressKey(event.pointerId, index);
        const take = pressed.get(event.pointerId);
        if (take && family === "violoncello") {
          take.bow = { origin: event.clientX, last: event.clientX, width: Math.max(1, pad.offsetWidth) };
        }
      });
      for (const name of ["pointerup", "pointercancel", "lostpointercapture"]) {
        pad.addEventListener(name, (event) => {
          plucks.delete(event.pointerId);
          releaseKey(event.pointerId);
        });
      }
      pad.addEventListener("click", (event) => {
        if (event.detail !== 0) return;
        pressKey(pad, index);
        releaseKey(pad);
      });
    }
    keyboard.addEventListener("pointermove", (event) => {
      const take = pressed.get(event.pointerId);
      if (take?.bow) {
        const { origin, last, width } = take.bow;
        const distance = (event.clientX - origin) / width;
        take.pressure = Math.max(.12, Math.min(1, .55 + distance));
        take.expression?.(take.pressure);
        OcarinaHeroPadArticulation.bow(pads[take.index], take.pressure, distance, event.clientX - last);
        take.bow.last = event.clientX;
        return;
      }
      const touch = plucks.get(event.pointerId);
      if (!touch) return;
      const dx = event.clientX - touch.x;
      if (!dx) return;
      const crossed = pads.flatMap((pad, index) => {
        if (pad.hidden) return [];
        const rect = pad.getBoundingClientRect();
        const progress = (rect.left + rect.width / 2 - touch.x) / dx;
        return progress > 0 && progress <= 1 && event.clientY >= rect.top && event.clientY <= rect.bottom
          ? [{ index, progress }] : [];
      }).sort((a, b) => a.progress - b.progress);
      touch.x = event.clientX;
      for (const [step, { index }] of crossed.entries()) {
        if (index === touch.lane) continue;
        releaseKey(event.pointerId);
        touch.lane = index;
        pressKey(event.pointerId, index, Math.min(.075, step * .012));
      }
    });
    keyboard.addEventListener("contextmenu", (event) => event.preventDefault());
    window.addEventListener("keydown", (event) => {
      if (!active || keyboard.hidden || event.altKey || event.ctrlKey || event.metaKey ||
          event.target.closest?.("input, textarea, select, [contenteditable], dialog")) return;
      const index = controls(family).find(({ key }) => key === event.key.toUpperCase())?.id;
      if (index === undefined) return;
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
        if (familyPicker.open) familyPicker.close();
        clearAudition();
        setKeyboard(false);
        active = false;
      },
      refresh,
    };
  }

  return { create };
})();
