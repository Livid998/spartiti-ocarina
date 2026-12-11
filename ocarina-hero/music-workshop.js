"use strict";

const OcarinaHeroWorkshop = (() => {
  const keys = ["A", "S", "D", "J", "K", "L"];
  const pitches = [60, 62, 64, 67, 69, 72];
  const names = ["Do", "Re", "Mi", "Sol", "La", "Do↑"];
  const patterns = {
    guided: [[0, 2, 3], [3, 2, 0], [1, 3, 2], [4, 3, 2]],
    ear: [[0, 2, 3, 2], [2, 4, 3, 0], [3, 1, 4, 5], [4, 2, 3, 1]],
    expert: [[3, 1, 2, 4, 3], [5, 3, 4, 2, 0], [2, 3, 1, 3, 5], [0, 4, 2, 1, 3]],
  };
  const loopCharts = {
    arpa: [0, 3, 2, 4, 2, 0, 3, 1, 3, 0, 2, 3],
    ocarina: [2, 3, null, 4, 3, 2, 1, 3, 1, 0, null, 0],
  };
  const beat = 60 / 104;
  const barBeats = 3;
  const bars = 4;
  const beats = barBeats * bars;
  const takeLength = beats * beat;
  const noteLength = beat * .68;
  const timingWindow = .23;

  function create({ instrument, getTimbre = (family) => family, onComplete = () => {} }) {
    const dialog = document.createElement("dialog");
    dialog.className = "music-workshop";
    dialog.setAttribute("aria-labelledby", "music-workshop-title");
    dialog.innerHTML = `
      <header class="workshop-heading">
        <img data-workshop="emblem" alt="" width="32" height="32" draggable="false">
        <h2 id="music-workshop-title"></h2>
        <button type="button" class="icon-button secondary" data-workshop="close" aria-label="Chiudi il laboratorio">
          <img src="assets/kit/pictograms/close.webp" alt="" width="22" height="22" draggable="false">
        </button>
      </header>
      <div class="workshop-toolbar">
        <label data-workshop="ear-level" hidden>Aiuto
          <select aria-label="Difficoltà della sfida a orecchio" data-workshop="level">
            <option value="guided">Guidata · 3 note</option>
            <option value="ear">A orecchio · 4 note</option>
            <option value="expert">A orecchio · 5 note</option>
          </select>
        </label>
        <div class="workshop-loop-step" data-workshop="loop-step" hidden></div>
      </div>
      <p class="workshop-status" data-workshop="status" role="status" aria-atomic="true"></p>
      <div class="workshop-memory" data-workshop="memory" aria-label="Risposta" hidden></div>
      <div class="workshop-score" data-workshop="score" aria-label="Quattro battute da suonare" hidden></div>
      <div class="workshop-keys" data-workshop="keys" role="group" aria-label="Sei tasti musicali"></div>
      <div class="workshop-actions">
        <button type="button" class="button primary" data-workshop="action"></button>
        <button type="button" class="button secondary" data-workshop="repeat" hidden></button>
      </div>`;
    document.body.append(dialog);
    const node = (name) => dialog.querySelector(`[data-workshop="${name}"]`);
    const status = node("status");
    const action = node("action");
    const repeat = node("repeat");
    const level = node("level");
    const memory = node("memory");
    const score = node("score");
    const stepLabel = node("loop-step");
    const keyboard = node("keys");
    const buttons = pitches.map((_, lane) => {
      const button = document.createElement("button");
      button.type = "button";
      button.className = "workshop-key";
      button.setAttribute("aria-label", (lane === 5 ? "Do acuto" : names[lane]) + ", tasto " + keys[lane]);
      const label = document.createElement("strong");
      label.textContent = names[lane];
      const key = document.createElement("kbd");
      key.setAttribute("aria-hidden", "true");
      key.textContent = keys[lane];
      button.append(label, key);
      button.addEventListener("pointerdown", (event) => {
        if (event.button === 0) strike(lane);
      });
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

    function say(text) {
      if (status.textContent !== text) status.textContent = text;
    }

    function allowKeys(allowed) {
      for (const button of buttons) button.disabled = !allowed;
    }

    function light(lane) {
      for (let index = 0; index < buttons.length; index++) {
        const lit = index === lane;
        if (buttons[index].hasAttribute("data-lit") !== lit) buttons[index].toggleAttribute("data-lit", lit);
      }
    }

    function stopAudio() {
      generation++;
      cancelAnimationFrame(animation);
      instrument.stop();
      light(-1);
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
      stopAudio();
      const token = generation;
      phase = "loading";
      allowKeys(false);
      applyButtons();
      say("Preparazione dell’audio…");
      try {
        await instrument.prepare();
        const voices = (mode === "loop" ? ["ocarina", "arpa"] : ["ocarina"]).map(getTimbre)
          .filter(instrument.isSampleTimbre);
        if (voices.length) {
          const ready = await instrument.prepareSamples(voices, { pitches: new Map(voices.map((voice) => [voice, new Set(pitches)])) });
          if (ready.size !== voices.length) throw new Error("Campioni non disponibili.");
        }
        if (token === generation && dialog.open) run();
      } catch {
        if (token !== generation || !dialog.open) return;
        stopAudio();
        ready();
        say("Audio non disponibile. Riprova.");
      }
    }

    function sound(lane, family, when, { volume = 1, duration = noteLength, channel = family } = {}) {
      instrument.note(pitches[lane], when, duration, { timbre: getTimbre(family), volume, channel: "workshop-" + channel });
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
        action.textContent = phase === "done" ? "Nuova frase" : phase === "answer" ? "Riascolta" : "Ascolta la frase";
        if (phase === "done") {
          repeat.hidden = false;
          repeat.textContent = "Riprova la frase";
        }
      } else {
        action.textContent = phase === "done" ? "Riascolta insieme" : rehearsal === "arpa" ? "Registra l’arpa" : "Entra con l’ocarina";
        if (phase === "done" || rehearsal === "ocarina" && phase === "ready") {
          repeat.hidden = false;
          repeat.textContent = "Registra di nuovo";
        }
      }
    }

    function pickPhrase() {
      const available = patterns[level.value];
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
        const guided = level.value === "guided";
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
      cells = targets.map((lane) => {
        const cell = document.createElement("span");
        cell.textContent = lane === null ? "·" : names[lane];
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
      stepLabel.textContent = rehearsal === "arpa" ? "1 di 2 · Arpa" : "2 di 2 · Ocarina";
    }

    function startLoop() {
      stopAudio();
      rehearsal = "arpa";
      takes = {};
      showChart();
      readyMessage = "Suona le quattro battute d’arpa al metronomo.";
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

    function record(lane) {
      const now = instrument.time;
      const elapsed = now - take.start;
      if (elapsed < -timingWindow || elapsed >= takeLength || take.events.length >= 96) return;
      sound(lane, rehearsal, now);
      take.events.push({ lane, offset: elapsed });
      const index = Math.round(elapsed / beat);
      if (lane === loopCharts[rehearsal][index] && Math.abs(elapsed - index * beat) <= timingWindow) take.hits.add(index);
    }

    function finishTake() {
      allowKeys(false);
      light(-1);
      takes[rehearsal] = { events: take.events, score: take.hits.size };
      if (rehearsal === "arpa") {
        rehearsal = "ocarina";
        showChart();
        readyMessage = take.hits.size + " note d’arpa a tempo. La tua registrazione accompagna l’ocarina.";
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
      node("emblem").src = byEar ? "assets/kit/pictograms/headphones.webp" : "assets/kit/pictograms/badge-ensemble.webp";
      dialog.querySelector("h2").textContent = byEar ? "A orecchio" : "Suona con te stesso";
      node("ear-level").hidden = !byEar;
      memory.hidden = !byEar;
      score.hidden = byEar;
      stepLabel.hidden = byEar;
      dialog.showModal();
      if (byEar) {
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
    dialog.addEventListener("cancel", (event) => {
      event.preventDefault();
      close();
    });
    dialog.addEventListener("keydown", (event) => {
      const lane = keys.indexOf(event.key.toUpperCase());
      if (lane < 0 || event.target === level || event.ctrlKey || event.altKey || event.metaKey) return;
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
