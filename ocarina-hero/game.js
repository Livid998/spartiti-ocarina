"use strict";

(() => {
  const { keys, makeChart, builtInSongs, RhythmRound, formatTime } = OcarinaHeroMusic;
  const instrument = OcarinaHeroInstrument;
  const byId = (id) => document.getElementById(id);
  const canvas = byId("lanes");
  const pen = canvas.getContext("2d");
  const game = byId("gioco");
  const padsElement = byId("pads");
  const progress = byId("progress");
  const libraryKey = "ocarinaHero.library.v1";
  const lanes = [
    { base: "#87c9f1", light: "#d0eeff" },
    { base: "#a99cf4", light: "#e5dcff" },
    { base: "#bcea91", light: "#e6ffc4" },
    { base: "#f4be90", light: "#ffe3bd" },
    { base: "#eda6ce", light: "#ffdef1" },
  ];
  const labels = {
    perfect: "Perfetto", good: "Bene", hold: "Tieni premuto",
    short: "Troppo corta", miss: "Mancata", extra: "Fuori tempo",
  };
  const localSongs = readLibrary();
  const library = [...builtInSongs(), ...localSongs];
  const inputs = new Map();
  const selectedTracks = new Map();
  let song;
  let chart;
  let session;
  let result;
  let loading = "";
  let runToken = 0;
  let importToken = 0;
  let animation = 0;
  let width = 0;
  let height = 0;

  function write(id, text) {
    const node = byId(id);
    if (node.textContent !== text) node.textContent = text;
  }

  function pitchLabel(pitch) {
    return OcarinaMidi.noteName(pitch).replace(/-?\d+$/, "");
  }

  function readLibrary() {
    try {
      const saved = JSON.parse(localStorage.getItem(libraryKey) ?? "[]");
      if (!Array.isArray(saved)) return [];
      return saved.filter((item) =>
        typeof item?.id === "string" && item.id.startsWith("midi-") &&
        typeof item.title === "string" && typeof item.author === "string" &&
        Number.isInteger(item.ticksPerBeat) && item.ticksPerBeat > 0 &&
        Array.isArray(item.tempoChanges) && item.tempoChanges.every((tempo) =>
          Number.isInteger(tempo?.tick) && tempo.tick >= 0 &&
          Number.isInteger(tempo.microseconds) && tempo.microseconds > 0
        ) && Array.isArray(item.parts) &&
        item.parts.length && item.parts.every((part) => typeof part?.label === "string" &&
          Array.isArray(part.notes) && part.notes.length &&
          part.notes.every((note) => Number.isInteger(note?.pitch) && note.pitch >= 0 && note.pitch <= 127 &&
            Number.isFinite(note.start) && note.start >= 0 && Number.isFinite(note.end) && note.end > note.start))
      );
    } catch {
      return [];
    }
  }

  function renderLibrary() {
    const focused = document.activeElement?.dataset.song;
    const items = library.map((item) => {
      const row = document.createElement("li");
      const button = document.createElement("button");
      button.type = "button";
      button.className = "song-card";
      button.dataset.palette = item.palette;
      button.dataset.song = item.id;
      button.setAttribute("aria-pressed", String(item === song));

      const tile = document.createElement("span");
      tile.className = "song-tile";
      tile.setAttribute("aria-hidden", "true");
      tile.textContent = item.palette === "menta" ? "♫" : item.palette === "pesca" ? "✦" : "♪";
      const details = document.createElement("span");
      details.className = "song-details";
      const title = document.createElement("strong");
      title.textContent = item.title;
      const info = document.createElement("small");
      info.textContent = item.author;
      details.append(title, info);
      button.append(tile, details);
      row.append(button);
      button.addEventListener("click", () => selectSong(item, true));
      return row;
    });
    byId("library").replaceChildren(...items);
    items.find(({ firstChild }) => firstChild.dataset.song === focused)?.firstChild.focus({ preventScroll: true });
  }

  function selectSong(item, scroll = false) {
    if (item === song) {
      if (scroll) alignGame();
      return;
    }
    song = item;
    const options = item.parts.map((part, index) => new Option(part.label, index));
    const track = byId("track");
    track.replaceChildren(...options);
    const defaultTrack = Math.max(0, item.parts.findIndex(({ label }) => /melodia|melody|lead|canto/i.test(label)));
    track.value = String(selectedTracks.get(item.id) ?? defaultTrack);
    byId("track-control").hidden = item.parts.length < 2;
    write("song-title", item.title);
    write("song-credit", item.author);
    chooseTrack();
    renderLibrary();
    if (scroll) alignGame();
  }

  function chooseTrack() {
    const index = Number(byId("track").value);
    selectedTracks.set(song.id, index);
    chart = makeChart(song.parts[index], song.ticksPerBeat, song.tempoChanges);
    const tempo = chart.variable ? "Tempo variabile" : `${Math.round(chart.bpm)} BPM`;
    write("song-meta", `${tempo} · ${chart.notes.length} note${chart.polyphonic ? " · Voce più alta" : ""}`);
    clearRound();
  }

  function alignGame() {
    const top = game.getBoundingClientRect().top;
    const bottom = padsElement.getBoundingClientRect().bottom;
    if (top < 0 || bottom > window.innerHeight - 8) {
      game.scrollIntoView({ block: "start" });
    }
  }

  function showFileStatus(message, failed = false) {
    const status = byId("file-status");
    status.hidden = !message;
    status.classList.toggle("is-error", failed);
    status.textContent = message;
  }

  async function importMidi(file) {
    const token = ++importToken;
    if (!file) return;
    try {
      if (file.size > 5 * 1024 * 1024) throw new Error("Scegli un file MIDI fino a 5 MB.");
      const decoded = OcarinaMidi.readMidi(await file.arrayBuffer());
      if (token !== importToken) return;
      const entry = {
        id: "midi-" + (globalThis.crypto?.randomUUID?.() ?? Date.now() + "-" + Math.random().toString(36).slice(2)),
        title: file.name.replace(/\.midi?$/i, "").trim() || "MIDI senza titolo",
        author: "MIDI importato",
        palette: "blu",
        ...decoded,
      };
      library.push(entry);
      localSongs.push(entry);
      let saved = true;
      try {
        localStorage.setItem(libraryKey, JSON.stringify(localSongs));
      } catch {
        saved = false;
      }
      selectSong(entry, true);
      showFileStatus(saved ? "MIDI aggiunto ai brani di questo browser." : "MIDI aggiunto per questa sessione.");
    } catch (error) {
      if (token === importToken) showFileStatus(error.message || "Impossibile leggere il MIDI.", true);
    }
  }

  function refreshControls() {
    const mode = loading || session?.mode;
    const playable = chart.notes.length > 0;
    byId("listen").disabled = !playable;
    byId("play").disabled = !playable;
    byId("speed").disabled = Boolean(mode);
    write("listen-label", mode === "listen" ? "Ferma" : "Ascolta");
    write("play-label", mode === "play" ? "Interrompi" : "Gioca");
    byId("play").classList.toggle("is-active", mode === "play");
    byId("results").hidden = !result;
    for (const [index, pad] of pads.entries()) {
      const lane = chart.lanes[index];
      pad.disabled = !lane.pitches.length;
      const pitch = lane.pitches.length === 1 ? pitchLabel(lane.pitches[0]) : lane.pitches.length ? "Più note" : "—";
      pad.querySelector(".pad-pitch").textContent = pitch;
      pad.setAttribute("aria-label", `Tasto ${lane.key}, ${lane.pitches.map(pitchLabel).join(", ") || "corsia inattiva"}`);
    }
    paintPads();
  }

  function clearRound(status) {
    ++runToken;
    loading = "";
    session = null;
    result = null;
    cancelAnimationFrame(animation);
    instrument.stop();
    inputs.clear();
    byId("countdown").hidden = true;
    byId("judgment").hidden = true;
    refreshControls();
    updateHud(null, 0, chart.duration / speed());
    write("game-status", status ?? (chart.notes.length ? "Premi un tasto per provare il suono." : "Scegli una traccia con delle note."));
    drawField(-0.45);
  }

  function speed() {
    return Number(byId("speed").value);
  }

  async function start(mode) {
    if (mode === (loading || session?.mode)) {
      clearRound("Riproduzione interrotta.");
      return;
    }
    if (!chart.notes.length) return;
    clearRound("Preparazione del suono…");
    loading = mode;
    const token = runToken;
    refreshControls();
    alignGame();
    try {
      await instrument.prepare();
      if (token !== runToken) return;

      const rate = speed();
      const round = new RhythmRound(chart, rate);
      const lead = mode === "play" ? 2.4 : 0.15;
      session = {
        mode, round, lead, start: instrument.time + lead,
        beat: 60 / (chart.bpm * rate), nextSound: 0, lit: -1, crossed: 0,
      };
      loading = "";
      refreshControls();
      write("game-status", mode === "play" ? "Suona quando la nota raggiunge la linea." : "Ascolto in corso.");
      renderFrame();
    } catch (error) {
      if (token === runToken) clearRound(error.message || "Il suono non è disponibile. Riprova.");
    }
  }

  function updateHud(round, seconds, duration) {
    const at = Math.min(duration, Math.max(0, seconds));
    write("elapsed", formatTime(at));
    write("duration", formatTime(duration));
    progress.value = duration ? at / duration : 0;
    write("score", (round?.score ?? 0).toLocaleString("it-IT"));
    write("combo", String(round?.combo ?? 0));
    write("accuracy", round?.accuracy != null ? `${Math.round(round.accuracy)}%` : "—");
  }

  function finish(round) {
    clearRound("Partita conclusa.");
    result = round;
    updateHud(round, round.duration, round.duration);
    write("results-summary", `${Math.round(round.accuracy ?? 0)}% di precisione · Serie massima ${round.bestCombo}`);
    write("results-points", round.score.toLocaleString("it-IT"));
    refreshControls();
    byId("replay").focus({ preventScroll: true });
  }

  function renderFrame() {
    if (!session) return;
    const { round, mode, start: startAt } = session;
    const time = instrument.time - startAt;
    if (mode === "listen") {
      while (session.nextSound < round.notes.length && round.notes[session.nextSound].start <= time + .18) {
        const note = round.notes[session.nextSound++];
        instrument.note(note.pitch, startAt + note.start, note.end - note.start);
      }
      while (session.crossed < round.notes.length && round.notes[session.crossed].start <= time) session.crossed++;
      const note = round.notes[session.crossed - 1];
      const lit = note && time < note.end ? note.lane : -1;
      if (lit !== session.lit) {
        session.lit = lit;
        paintPads();
      }
    } else {
      round.advance(time);
    }

    const countdown = byId("countdown");
    countdown.hidden = mode !== "play" || time >= 0;
    if (!countdown.hidden) write("countdown", String(Math.max(1, Math.ceil(-time * 3 / session.lead))));
    const last = mode === "play" && round.last;
    const judgment = byId("judgment");
    judgment.hidden = !last || time - last.time > .66 || !countdown.hidden;
    if (!judgment.hidden) {
      judgment.dataset.rating = last.rating;
      write("judgment", labels[last.rating]);
    }
    updateHud(mode === "play" ? round : null, time, round.duration);
    drawField(time);

    if (time > round.duration + .34) {
      if (mode === "play") finish(round);
      else clearRound("Ascolto concluso. Premi Gioca per suonare.");
      return;
    }
    animation = requestAnimationFrame(renderFrame);
  }

  function paintPads() {
    const pressed = new Set([...inputs.values()].map(({ lane }) => lane));
    for (const [index, pad] of pads.entries()) {
      pad.classList.toggle("is-pressed", pressed.has(index) || session?.lit === index);
    }
  }

  function press(lane, id) {
    if (inputs.has(id) || !chart.lanes[lane].pitches.length || loading || session?.mode === "listen") return;
    const input = { lane };
    inputs.set(id, input);
    paintPads();
    if (session?.mode === "play") {
      const time = instrument.time - session.start;
      const target = session.round.press(lane, time, id);
      if (target) {
        const duration = target.hold ? Math.max(.07, target.end - time) : Math.min(.38, Math.max(.09, target.end - target.start - .035));
        const stop = instrument.note(target.pitch, instrument.time, duration);
        if (target.hold) input.stop = stop;
      }
    } else {
      const token = runToken;
      const pitch = chart.lanes[lane].pitches[0];
      instrument.prepare().then(() => {
        if (token !== runToken) return;
        if (inputs.get(id) === input) input.stop = instrument.note(pitch);
        else instrument.note(pitch, instrument.time, .16);
      }).catch(() => {
        if (token === runToken) write("game-status", "Suono non disponibile. Riprova con Ascolta.");
      });
    }
  }

  function lift(id) {
    const input = inputs.get(id);
    if (!input) return;
    inputs.delete(id);
    input.stop?.();
    if (session?.mode === "play") session.round.release(id, instrument.time - session.start);
    paintPads();
  }

  function drawField(time) {
    if (!width || !height || !chart) return;
    const laneWidth = width / lanes.length;
    const line = height - 31;
    const lookAhead = session ? 2.7 : 4.65;
    const travel = (line - 13) / lookAhead;
    const beat = session?.beat ?? 60 / chart.bpm;
    const notes = session?.round.notes ?? chart.notes;
    const last = session?.round.last;
    pen.clearRect(0, 0, width, height);

    for (const [lane, ink] of lanes.entries()) {
      const x = lane * laneWidth;
      const flash = last?.lane === lane && time - last.time < .24 && ["perfect", "good"].includes(last.rating);
      pen.fillStyle = ink.base + (flash ? "30" : "08");
      pen.fillRect(x, 0, laneWidth, height);
      if (lane) {
        pen.fillStyle = "#baa5d525";
        pen.fillRect(Math.round(x), 0, 1, height);
      }
    }

    const beatStep = Math.max(beat, beat * Math.ceil(24 / (beat * travel)));
    for (let mark = Math.ceil(time / beatStep) * beatStep; mark <= time + lookAhead; mark += beatStep) {
      const y = Math.round(line - (mark - time) * travel);
      pen.fillStyle = "#c5b2de1d";
      pen.fillRect(0, y, width, 1);
    }

    pen.fillStyle = "#e3d4ff92";
    pen.fillRect(0, line, width, 1.5);
    for (const [lane, ink] of lanes.entries()) {
      const targetWidth = Math.min(laneWidth * .66, 94);
      const targetX = (lane + .5) * laneWidth - targetWidth / 2;
      pen.beginPath();
      pen.roundRect(targetX, line - 7, targetWidth, 15, 5);
      pen.fillStyle = "#211a35";
      pen.fill();
      pen.strokeStyle = ink.base + "ce";
      pen.stroke();
    }

    let first = 0;
    let end = notes.length;
    while (first < end) {
      const middle = Math.floor((first + end) / 2);
      if (notes[middle].end < time - .24) first = middle + 1;
      else end = middle;
    }

    for (let index = first; index < notes.length; index++) {
      const note = notes[index];
      if (note.start > time + lookAhead + .23) break;
      if (note.status === "played" || note.status === "missed") continue;
      const head = note.status === "held" ? line : line - (note.start - time) * travel;
      if (head < -20 || head > height + 20) continue;
      drawNote(note, head, Math.max(-7, line - (note.end - time) * travel), laneWidth);
    }
  }

  function drawNote(note, head, tail, laneWidth) {
    const ink = lanes[note.lane];
    const center = (note.lane + .5) * laneWidth;
    const noteWidth = Math.min(laneWidth * .65, 98);
    const noteHeight = width > 590 ? 23 : 19;
    if (note.hold && tail < head - 6) {
      const tailWidth = noteWidth * .34;
      const gradient = pen.createLinearGradient(0, tail, 0, head);
      gradient.addColorStop(0, ink.base + "28");
      gradient.addColorStop(1, ink.base + "ab");
      pen.beginPath();
      pen.roundRect(center - tailWidth / 2, tail, tailWidth, head - tail + 2, 4);
      pen.fillStyle = gradient;
      pen.fill();
    }
    pen.beginPath();
    pen.roundRect(center - noteWidth / 2, head - noteHeight / 2, noteWidth, noteHeight, 6);
    const material = pen.createLinearGradient(0, head - noteHeight / 2, 0, head + noteHeight / 2);
    material.addColorStop(0, ink.light);
    material.addColorStop(1, ink.base);
    pen.shadowColor = ink.base + "70";
    pen.shadowBlur = 9;
    pen.fillStyle = material;
    pen.fill();
    pen.shadowBlur = 0;
    pen.strokeStyle = ink.light;
    pen.stroke();
    pen.font = `700 ${width > 590 ? 12 : 10}px "Segoe UI", sans-serif`;
    pen.textAlign = "center";
    pen.textBaseline = "middle";
    pen.fillStyle = "#231b39";
    pen.fillText(pitchLabel(note.pitch), center, head);
  }

  function resize() {
    const rectangle = canvas.getBoundingClientRect();
    width = rectangle.width;
    height = rectangle.height;
    const ratio = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = Math.round(width * ratio);
    canvas.height = Math.round(height * ratio);
    pen.setTransform(ratio, 0, 0, ratio, 0, 0);
    drawField(session ? instrument.time - session.start : -.45);
  }

  const pads = keys.map((key, lane) => {
    const pad = document.createElement("button");
    pad.type = "button";
    pad.className = "pad";
    pad.style.setProperty("--lane", lanes[lane].base);
    const cap = document.createElement("kbd");
    cap.textContent = key;
    const pitch = document.createElement("span");
    pitch.className = "pad-pitch";
    pad.append(cap, pitch);
    pad.addEventListener("pointerdown", (event) => {
      if (event.button !== 0) return;
      event.preventDefault();
      pad.setPointerCapture(event.pointerId);
      press(lane, `p${event.pointerId}`);
    });
    for (const type of ["pointerup", "pointercancel", "lostpointercapture"]) {
      pad.addEventListener(type, (event) => lift(`p${event.pointerId}`));
    }
    pad.addEventListener("click", (event) => {
      if (event.detail !== 0) return;
      const id = `click${lane}`;
      press(lane, id);
      setTimeout(() => lift(id), 160);
    });
    return pad;
  });
  padsElement.replaceChildren(...pads);

  byId("import-button").addEventListener("click", () => byId("midi-file").click());
  byId("midi-file").addEventListener("change", (event) => {
    importMidi(event.target.files[0]);
    event.target.value = "";
  });
  byId("track").addEventListener("change", chooseTrack);
  byId("speed").addEventListener("change", () => clearRound());
  byId("listen").addEventListener("click", () => start("listen"));
  byId("play").addEventListener("click", () => start("play"));
  byId("replay").addEventListener("click", () => start("play"));
  window.addEventListener("keydown", (event) => {
    const lane = keys.indexOf(event.key.toUpperCase());
    if (lane < 0 || event.ctrlKey || event.altKey || event.metaKey ||
      event.target.closest?.("input, select, textarea, [contenteditable]")) return;
    event.preventDefault();
    if (!event.repeat) press(lane, "k" + lane);
  });
  window.addEventListener("keyup", (event) => {
    const lane = keys.indexOf(event.key.toUpperCase());
    if (lane >= 0) lift("k" + lane);
  });
  window.addEventListener("blur", () => {
    for (const id of inputs.keys()) lift(id);
  });
  document.addEventListener("visibilitychange", () => {
    if (document.hidden && (session || loading || inputs.size)) clearRound("Riproduzione interrotta.");
  });

  selectSong(library[0]);
  new ResizeObserver(resize).observe(canvas);
})();
