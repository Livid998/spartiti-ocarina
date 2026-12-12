"use strict";

const OcarinaHeroWorkshop = (() => {
  const keys = ["A", "S", "D", "J", "K", "L"];
  const pitches = [60, 62, 64, 67, 69, 72];
  const names = ["Do", "Re", "Mi", "Sol", "La", "Do↑"];
  const ocarinaControls = pitches.map((pitch, lane) => ({ pitch, key: keys[lane], label: names[lane] }));
  const liraControls = OcarinaHeroLayouts.forFamily("arpa").lanes;
  const controlsFor = (family) => family === "arpa" ? liraControls : ocarinaControls;
  const patterns = {
    guided: [[0, 2, 3], [3, 2, 0], [1, 3, 2], [4, 3, 2]],
    ear: [[0, 2, 3, 2], [2, 4, 3, 0], [3, 1, 4, 5], [4, 2, 3, 1]],
    expert: [[3, 1, 2, 4, 3], [5, 3, 4, 2, 0], [2, 3, 1, 3, 5], [0, 4, 2, 1, 3]],
  };
  const loopCharts = {
    arpa: [0, 4, 5, 3, 2, 0, 4, 1, 6, 0, 2, 4],
    ocarina: [2, 3, null, 4, 3, 2, 1, 3, 1, 0, null, 0],
  };
  const beat = 60 / 104;
  const barBeats = 3;
  const bars = 4;
  const beats = barBeats * bars;
  const takeLength = beats * beat;
  const noteLength = beat * .68;
  const timingWindow = .23;

  function create({ instrument, getTimbre = (family) => family, getPadArt = () => "", onComplete = () => {} }) {
    const dialog = document.createElement("dialog");
    dialog.className = "music-workshop";
    dialog.setAttribute("aria-labelledby", "music-workshop-title");
    dialog.innerHTML = `
      <header class="workshop-heading">
        <img data-workshop="emblem" alt="" width="32" height="32" draggable="false">
        <h2 id="music-workshop-title"></h2>
        <button type="button" class="icon-button secondary icon-plain" data-workshop="close" aria-label="Chiudi il laboratorio">
          <img src="assets/kit/pictograms/close.webp" alt="" width="22" height="22" draggable="false">
        </button>
      </header>
      <div class="workshop-toolbar">
        <fieldset class="workshop-level" data-workshop="ear-level" hidden>
          <legend>Difficoltà</legend>
          <div class="workshop-level-options">
            <label><input type="radio" name="workshop-level" value="guided" checked><span><strong>Guidata</strong><small>3 note</small></span></label>
            <label><input type="radio" name="workshop-level" value="ear"><span><strong>4 note</strong><small>A orecchio</small></span></label>
            <label><input type="radio" name="workshop-level" value="expert"><span><strong>5 note</strong><small>A orecchio</small></span></label>
          </div>
        </fieldset>
        <div class="workshop-loop-step" data-workshop="loop-step" hidden></div>
      </div>
      <p class="workshop-status" data-workshop="status" role="status" aria-atomic="true"></p>
      <div class="workshop-memory" data-workshop="memory" aria-label="Risposta" hidden></div>
      <div class="workshop-score" data-workshop="score" aria-label="Quattro battute da suonare" hidden></div>
      <div class="workshop-keys" data-workshop="keys" role="group" aria-label="Sei tasti musicali"></div>
      <div class="workshop-actions">
        <button type="button" class="button primary" data-workshop="action"><img src="assets/kit/pictograms/play.webp" alt="" width="22" height="22" draggable="false"><span></span></button>
        <button type="button" class="button secondary" data-workshop="repeat" hidden></button>
      </div>`;
    document.body.append(dialog);
    const node = (name) => dialog.querySelector(`[data-workshop="${name}"]`);
    const status = node("status");
    const action = node("action");
    const repeat = node("repeat");
    const level = node("ear-level");
    const actionLabel = action.querySelector("span");
    const actionIcon = action.querySelector("img");
    const memory = node("memory");
    const score = node("score");
    const stepLabel = node("loop-step");
    const keyboard = node("keys");
    const buttons = liraControls.map((_, lane) => {
      const button = document.createElement("button");
      button.type = "button";
      button.className = "workshop-key";
      button.dataset.lane = lane;
      OcarinaHeroPadArticulation.mount(button);
      button.addEventListener("click", (event) => {
        if (!event.detail) strike(lane);
      });
      keyboard.append(button);
      return button;
    });

    let mode;
    let phase;
    let generation = 0;
    let animation = 0;
    let focusBefore;
    let previousPattern = -1;
    let phrase;
    let answers = [];
    let cells = [];
    let take;
    let takes = {};
    let rehearsal;
    let readyMessage;
    let activeControls = ocarinaControls;
    const glides = new Map();

    function say(text) {
      if (status.textContent !== text) status.textContent = text;
    }

    function allowKeys(allowed) {
      for (const button of buttons) button.disabled = !allowed || button.hidden;
      const focused = document.activeElement;
      if (allowed && (!dialog.contains(focused) || focused.hidden)) buttons[0].focus({ preventScroll: true });
    }

    function showKeys(family) {
      activeControls = controlsFor(family);
      keyboard.dataset.family = family;
      const art = getPadArt(family);
      keyboard.toggleAttribute("data-pad-art", Boolean(art));
      if (art) keyboard.style.setProperty("--workshop-pad", `url("${art}")`);
      keyboard.setAttribute("aria-label", family === "arpa" ? "Sette corde della Lira" : "Sei tasti dell’ocarina");
      for (const [lane, button] of buttons.entries()) {
        const control = activeControls[lane];
        button.hidden = !control;
        if (!control) continue;
        const { label, key } = control;
        button.setAttribute("aria-label", (label === "Do↑" ? "Do acuto" : label) + ", tasto " + key);
        button.setAttribute("aria-keyshortcuts", key);
        button.title = label + " · " + key;
      }
    }

    function light(lane) {
      for (let index = 0; index < buttons.length; index++) {
        const lit = index === lane;
        if (buttons[index].hasAttribute("data-lit") !== lit) {
          buttons[index].toggleAttribute("data-lit", lit);
          if (lit && keyboard.dataset.family === "arpa") OcarinaHeroPadArticulation.pluck(buttons[index]);
        }
      }
    }

    function stopAudio() {
      generation++;
      cancelAnimationFrame(animation);
      stopGlides();
      instrument.stop();
      instrument.setSampleMix(false);
      light(-1);
    }

    function stopGlides() {
      for (const id of glides.keys()) {
        if (keyboard.hasPointerCapture(id)) keyboard.releasePointerCapture(id);
      }
      glides.clear();
    }

    function watch(draw) {
      const token = generation;
      function frame() {
        if (token !== generation || !dialog.open) return;
        if (draw()) animation = requestAnimationFrame(frame);
      }
      animation = requestAnimationFrame(frame);
    }

    function ready() {
      phase = "ready";
      allowKeys(false);
      action.disabled = false;
      applyButtons();
      say(readyMessage);
    }

    async function prepare(run) {
      const byTimbre = new Map();
      const warm = (family, lanes = controlsFor(family).keys()) => {
        const timbre = getTimbre(family);
        if (!instrument.isSampleTimbre(timbre)) return;
        const usedPitches = byTimbre.get(timbre) ?? new Set();
        for (const lane of lanes) usedPitches.add(controlsFor(family)[lane].pitch);
        if (usedPitches.size) byTimbre.set(timbre, usedPitches);
      };
      const usedLanes = (family) => (takes[family]?.events ?? []).map(({ lane }) => lane);
      if (mode === "ear") warm("ocarina");
      else if (phase === "done") {
        warm("arpa", usedLanes("arpa"));
        warm("ocarina", usedLanes("ocarina"));
      } else {
        warm(rehearsal);
        if (rehearsal === "ocarina") warm("arpa", usedLanes("arpa"));
      }
      stopAudio();
      const token = generation;
      phase = "loading";
      allowKeys(false);
      applyButtons();
      say("Preparazione dell’audio…");
      try {
        await instrument.prepare();
        if (byTimbre.size) {
          const ready = await instrument.prepareSamples(byTimbre.keys(), { pitches: byTimbre });
          if (ready.size !== byTimbre.size) throw new Error("Campioni non disponibili.");
        }
        if (token === generation && dialog.open) {
          instrument.setSampleMix(byTimbre.size > 0);
          run();
        }
      } catch {
        if (token !== generation || !dialog.open) return;
        stopAudio();
        ready();
        say("Audio non disponibile. Riprova.");
      }
    }

    function sound(lane, family, when, { volume = 1, duration = noteLength, channel = family } = {}) {
      const { pitch } = controlsFor(family)[lane];
      instrument.note(pitch, when, duration, { timbre: getTimbre(family), volume, channel: "workshop-" + channel });
    }

    function applyButtons() {
      const busy = ["loading", "listen", "count", "play", "replay"].includes(phase);
      dialog.dataset.phase = phase;
      action.hidden = !["ready", "done", "answer"].includes(phase);
      action.disabled = busy;
      repeat.hidden = true;
      repeat.disabled = busy;
      level.disabled = busy;
      if (mode === "ear") {
        actionLabel.textContent = phase === "done" ? "Nuova frase" : phase === "answer" ? "Riascolta" : "Ascolta la frase";
        actionIcon.src = phase === "answer" ? "assets/polish/icone-aperta/riprova.webp" : "assets/kit/pictograms/play.webp";
        if (phase === "done") {
          repeat.hidden = false;
          repeat.textContent = "Riprova la frase";
        }
      } else {
        actionLabel.textContent = phase === "done" ? "Riascolta insieme" : rehearsal === "arpa" ? "Registra la Lira" : "Entra con l’ocarina";
        actionIcon.src = phase === "done" ? "assets/polish/icone-aperta/audio.webp" : "assets/kit/pictograms/notes.webp";
        if (phase === "done" || rehearsal === "ocarina" && phase === "ready") {
          repeat.hidden = false;
          repeat.textContent = "Registra di nuovo";
        }
      }
    }

    function pickPhrase() {
      const available = patterns[level.querySelector("input:checked").value];
      const draw = Math.floor(Math.random() * (available.length - (previousPattern >= 0 ? 1 : 0)));
      previousPattern = draw >= previousPattern && previousPattern >= 0 ? draw + 1 : draw;
      phrase = available[previousPattern];
      answers = [];
      showMemory();
    }

    function showMemory() {
      memory.replaceChildren(...phrase.map((lane, index) => {
        const answer = answers[index];
        const tile = document.createElement("span");
        const played = answer !== undefined;
        tile.textContent = played ? names[answer] : "·";
        if (played && phase === "done") {
          tile.dataset.result = lane === answer ? "correct" : "wrong";
          tile.setAttribute("aria-label", names[answer] + (lane === answer ? " corretta" : " diversa"));
        }
        return tile;
      }));
    }

    function hearPhrase() {
      prepare(() => {
        answers = [];
        showMemory();
        phase = "listen";
        applyButtons();
        say("Ascolta la frase.");
        const step = .47;
        const start = instrument.time + .12;
        const guided = level.querySelector("input:checked").value === "guided";
        phrase.forEach((lane, index) => sound(lane, "ocarina", start + index * step, { duration: .33 }));
        watch(() => {
          const elapsed = instrument.time - start;
          const index = Math.floor(elapsed / step);
          light(guided && index >= 0 && elapsed - index * step < .34 ? phrase[index] : -1);
          if (elapsed < phrase.length * step) return true;
          phase = "answer";
          allowKeys(true);
          applyButtons();
          say("Ora ripeti le note nello stesso ordine.");
          return false;
        });
      });
    }

    function answer(lane) {
      sound(lane, "ocarina", instrument.time, { duration: .22 });
      answers.push(lane);
      if (answers.length === phrase.length) {
        phase = "done";
        const correct = answers.filter((note, index) => note === phrase[index]).length;
        say(correct === phrase.length ? "Frase riuscita · " + correct + " su " + phrase.length
          : correct + " su " + phrase.length + " · Riascolta per riprovare.");
        allowKeys(false);
        applyButtons();
        if (correct === phrase.length) onComplete({ mode, score: correct, total: phrase.length });
      }
      showMemory();
    }

    function showChart() {
      const targets = loopCharts[rehearsal];
      showKeys(rehearsal);
      cells = targets.map((lane) => {
        const cell = document.createElement("span");
        cell.textContent = lane === null ? "·" : activeControls[lane].label;
        if (lane === null) cell.setAttribute("aria-label", "Pausa");
        return cell;
      });
      const measures = Array.from({ length: bars }, (_, bar) => {
        const group = document.createElement("span");
        group.className = "workshop-measure";
        group.append(...cells.slice(bar * barBeats, (bar + 1) * barBeats));
        return group;
      });
      score.replaceChildren(...measures);
      stepLabel.textContent = rehearsal === "arpa" ? "1 di 2 · Lira" : "2 di 2 · Ocarina";
    }

    function startLoop() {
      stopAudio();
      rehearsal = "arpa";
      takes = {};
      showChart();
      readyMessage = "Suona quattro battute con la Lira al metronomo. Tocca o scorri fra le corde.";
      ready();
    }

    function scheduleTake(family, when) {
      for (const { lane, offset } of takes[family].events) {
        sound(lane, family, when + offset, { volume: family === "arpa" ? .64 : .93 });
      }
    }

    function beginTake() {
      prepare(() => {
        const countFrom = instrument.time + .10;
        take = { start: countFrom + barBeats * beat, events: [], hits: new Set() };
        phase = "count";
        applyButtons();
        showChart();
        if (rehearsal === "ocarina") scheduleTake("arpa", take.start);
        for (let index = 0; index < barBeats + beats; index++) {
          instrument.click(countFrom + index * beat, { accent: index % barBeats === 0, volume: .52 });
        }
        watch(() => {
          const elapsed = instrument.time - take.start;
          if (elapsed < -timingWindow) {
            const count = Math.min(barBeats, Math.ceil(-elapsed / beat));
            say("Preparati · " + count);
            return true;
          }
          if (phase === "count") {
            phase = "play";
            allowKeys(true);
            applyButtons();
          }
          drawTake(elapsed);
          if (elapsed < takeLength) return true;
          finishTake();
          return false;
        });
      });
    }

    function drawTake(elapsed) {
      const target = Math.round(elapsed / beat);
      const lane = loopCharts[rehearsal][target];
      const live = lane != null && Math.abs(elapsed - target * beat) <= timingWindow && !take.hits.has(target);
      light(live ? lane : -1);
      for (const [index, cell] of cells.entries()) {
        const missed = loopCharts[rehearsal][index] !== null && elapsed > index * beat + timingWindow;
        const state = take.hits.has(index) ? "hit" : live && index === target ? "now" : missed ? "miss" : "";
        if (cell.dataset.result !== state) cell.dataset.result = state;
      }
      const bar = Math.max(1, Math.min(bars, Math.floor(elapsed / (barBeats * beat)) + 1));
      say("Battuta " + bar + " di " + bars);
    }

    function record(lane, glide = false) {
      const now = instrument.time;
      const elapsed = now - take.start;
      if (elapsed < -timingWindow || elapsed >= takeLength || take.events.length >= 96) return;
      const index = Math.round(elapsed / beat);
      const matches = lane === loopCharts[rehearsal][index] && Math.abs(elapsed - index * beat) <= timingWindow;
      if (glide && (!matches || take.hits.has(index))) return;
      sound(lane, rehearsal, now);
      take.events.push({ lane, offset: elapsed });
      if (matches) take.hits.add(index);
    }

    function finishTake() {
      stopGlides();
      allowKeys(false);
      light(-1);
      takes[rehearsal] = { events: take.events, score: take.hits.size };
      if (rehearsal === "arpa") {
        rehearsal = "ocarina";
        showChart();
        readyMessage = take.hits.size + " note di Lira a tempo. La tua registrazione accompagna l’ocarina.";
        ready();
        action.focus();
        return;
      }
      phase = "done";
      const result = take.hits.size + takes.arpa.score;
      const total = Object.values(loopCharts).flat().filter((lane) => lane !== null).length;
      say(result + " su " + total + " note a tempo · Due parti registrate.");
      stepLabel.textContent = "Giro completato";
      applyButtons();
      action.focus();
      onComplete({ mode, score: result, total });
    }

    function replayTakes() {
      prepare(() => {
        phase = "replay";
        applyButtons();
        say("Ascolta insieme le due parti che hai suonato.");
        const when = instrument.time + timingWindow + .10;
        scheduleTake("arpa", when);
        scheduleTake("ocarina", when);
        watch(() => {
          if (instrument.time < when + takeLength + .55) return true;
          phase = "done";
          say("Riascolto completato.");
          applyButtons();
          action.focus();
          return false;
        });
      });
    }

    function strike(lane) {
      if (!activeControls[lane]) return;
      if (mode === "ear" && phase === "answer") answer(lane);
      if (mode === "loop" && phase === "play") record(lane);
    }

    function close() {
      if (!dialog.open) return;
      stopAudio();
      dialog.close();
      mode = undefined;
      focusBefore?.focus({ preventScroll: true });
    }

    function open(requested) {
      if (dialog.open || !(requested === "ear" || requested === "loop")) return;
      focusBefore = document.activeElement;
      mode = requested;
      const byEar = mode === "ear";
      dialog.dataset.mode = mode;
      node("emblem").src = byEar ? "assets/polish/icone-aperta/audio.webp" : "assets/kit/pictograms/badge-ensemble.webp";
      dialog.querySelector("h2").textContent = byEar ? "A orecchio" : "Suona con te stesso";
      level.hidden = !byEar;
      memory.hidden = !byEar;
      score.hidden = byEar;
      stepLabel.hidden = byEar;
      dialog.showModal();
      if (byEar) {
        showKeys("ocarina");
        readyMessage = "Ascolta una breve frase e prova a ritrovarla sui tasti.";
        pickPhrase();
        ready();
      } else startLoop();
      action.focus();
    }

    action.addEventListener("click", () => {
      if (mode === "ear") {
        if (phase === "done") pickPhrase();
        hearPhrase();
      } else if (phase === "done") replayTakes();
      else if (phase === "ready") beginTake();
    });
    repeat.addEventListener("click", () => {
      if (mode === "ear") hearPhrase();
      else startLoop();
    });
    level.addEventListener("change", () => {
      stopAudio();
      previousPattern = -1;
      pickPhrase();
      ready();
    });
    node("close").addEventListener("click", close);
    keyboard.addEventListener("pointerdown", (event) => {
      const button = event.target.closest(".workshop-key");
      if (!button || button.disabled || event.button !== 0) return;
      const lane = Number(button.dataset.lane);
      strike(lane);
      if (mode === "loop" && phase === "play" && rehearsal === "arpa") {
        keyboard.setPointerCapture(event.pointerId);
        glides.set(event.pointerId, lane);
      }
    });
    keyboard.addEventListener("pointermove", (event) => {
      if (!glides.has(event.pointerId) || phase !== "play" || rehearsal !== "arpa") return;
      const button = document.elementFromPoint(event.clientX, event.clientY)?.closest(".workshop-key");
      const lane = button && keyboard.contains(button) ? Number(button.dataset.lane) : -1;
      if (lane === glides.get(event.pointerId)) return;
      glides.set(event.pointerId, lane);
      if (lane >= 0) record(lane, true);
    });
    for (const name of ["pointerup", "pointercancel", "lostpointercapture"]) {
      keyboard.addEventListener(name, ({ pointerId }) => glides.delete(pointerId));
    }
    dialog.addEventListener("cancel", (event) => {
      event.preventDefault();
      close();
    });
    dialog.addEventListener("keydown", (event) => {
      const lane = activeControls.findIndex(({ key }) => key === event.key.toUpperCase());
      if (lane < 0 || level.contains(event.target) || event.ctrlKey || event.altKey || event.metaKey) return;
      event.stopPropagation();
      event.preventDefault();
      if (!event.repeat) strike(lane);
    });
    document.addEventListener("visibilitychange", () => {
      if (!document.hidden || !dialog.open || ["ready", "done", "answer"].includes(phase)) return;
      stopAudio();
      if (phase === "replay") {
        phase = "done";
        applyButtons();
      } else {
        if (mode === "loop") showChart();
        ready();
      }
      say("Audio interrotto. Riprendi quando vuoi.");
    });

    return { open, close, get opened() { return dialog.open; } };
  }

  return { create };
})();
