"use strict";

(() => {
  const { makeChart, monophonicTrack, arrangeTrack, makeKeyboard, makePlayChart, practicePhrase,
    gameKeys, gameModes, gradeLabels, estimateDifficulty, starsFor, validScore, builtInSongs,
    RhythmRound, formatTime } = OcarinaHeroMusic;
  const instrument = OcarinaHeroInstrument;
  const $ = (id) => document.getElementById(id);
  const screens = ["brani", "editor", "catalogo", "ascolta", "suona", "gioca"];
  const release = document.querySelector('meta[name="ocarina-build"]');
  const build = Number(release.content);
  const catalogEntries = new Map(
    [...document.querySelectorAll(".catalog-list a[data-midi]")].map((link) => [
      link.dataset.midi.normalize("NFC").toLowerCase(),
      { title: link.querySelector("strong").textContent, preferredTrack: Number(link.dataset.track ?? 0) },
    ])
  );
  const libraryKey = "ocarinaHero.library.v1";
  const legacyRecordsKey = "ocarinaHero.records.v1";
  const recordsKey = "ocarinaHero.records.v2";
  const colors = ["#c2daa3", "#9fd2ba", "#89c8c9", "#f5d686", "#f1b970", "#eea591", "#c3dca5", "#b6c8df"];
  const padNames = ["Foglia", "Onda", "Sole"];
  const padSymbols = [
    "M28 4C14 3 5 10 5 19c0 2 1 4 2 5l-4 4 2 2 4-4c2 1 4 2 6 1C25 25 29 14 28 4ZM10 23c2-6 7-11 13-14-4 4-8 9-11 15l-2-1Z",
    "M2 14c4 0 7-7 12-7s7 5 11 5c2 0 4-1 5-2v4c-2 2-4 2-6 2-4 0-7-5-10-5-4 0-6 7-12 7Zm0 10c4 0 7-7 12-7s7 5 11 5c2 0 4-1 5-2v4c-2 2-4 2-6 2-4 0-7-5-10-5-4 0-6 7-12 7Z",
    "M16 8a8 8 0 1 1 0 16 8 8 0 1 1 0-16Zm-1.6-6h3.2v4h-3.2Zm0 24h3.2v4h-3.2ZM2 14.4h4v3.2H2Zm24 0h4v3.2h-4ZM5 7l2-2 3 3-2 2Zm17 17 2-2 3 3-2 2ZM5 25l3-3 2 2-3 3ZM22 8l3-3 2 2-3 3Z",
  ].map((path) => new Path2D(path));
  const coverSheets = {
    classici: ["inno", "per-elisa", "marcia-turca", "primavera-vivaldi", "sonata-n5", "minuetto-sol",
      "mattino", "greensleeves", "auld-lang-syne"],
    tradizione: ["martino", "stellina", "girotondo", "au-clair", "lucciole", "pioggia",
      "ponte-rame", "lanterna-lago", "vento-rovine"],
  };
  const genreLabels = { classica: "Classica", tradizionali: "Tradizionale", originali: "Originale", personali: "Spartito personale" };
  const ratings = { perfect: "Perfetto", good: "Bene", hold: "Tieni premuto", pair: "Tocca il tasto illuminato",
    short: "Troppo corta", miss: "Mancata", extra: "Fuori tempo" };
  const freeLanes = makeKeyboard([60, 62, 64, 65, 67, 69, 71, 72]);
  const presets = builtInSongs();
  let storedSongs = readLibrary() ?? [];
  let records = readRecords();
  let legacyRecords = readRecords(legacyRecordsKey);
  const sessionSongs = new Map();
  const library = [...presets, ...storedSongs];
  const inputs = new Map();
  const selectedTracks = new Map();
  const trackCharts = new WeakMap();
  const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
  const gameField = makeSurface("lanes");
  const listenField = makeSurface("listen-roll");
  let screen;
  let song;
  let activeTrack;
  let chart;
  let listenPitches = [];
  let playChart;
  let padBounds = [];
  let session;
  let result;
  let loading = false;
  let checkingVersion = false;
  let runToken = 0;
  let importToken = 0;
  let frame = 0;
  let renderedJudgment;
  const freePads = makePads("suona", freeLanes, $("free-pads"));
  const gamePads = makePads("gioca", gameKeys.map((key) => ({ key })), $("pads"));
  const editor = OcarinaHeroEditor({ onSave: saveEditorScore, onPreview: previewEditorNote });

  function write(id, text) {
    const node = $(id);
    if (node.textContent !== text) node.textContent = text;
  }

  function readLibrary() {
    try {
      const saved = JSON.parse(localStorage.getItem(libraryKey) ?? "[]");
      if (!Array.isArray(saved)) return null;
      return saved.filter((item) => validScore(item) && /^(midi|score|edit)-/.test(item.id));
    } catch {
      return null;
    }
  }

  function readRecords(key = recordsKey) {
    try {
      const saved = JSON.parse(localStorage.getItem(key) ?? "[]");
      return new Map(saved.filter((entry) => Array.isArray(entry) && typeof entry[0] === "string").filter(([, record]) =>
        Number.isInteger(record?.stars) && record.stars >= 0 && record.stars <= 3 &&
        Number.isSafeInteger(record.score) && record.score >= 0 &&
        Number.isFinite(record.speed) && record.speed > 0));
    } catch {
      return new Map();
    }
  }

  function starText(count) {
    return "★".repeat(count) + "☆".repeat(3 - count);
  }

  function scoreText(points) {
    return points.toLocaleString("it-IT") + " punti";
  }

  function recordKey(item, choice, level) {
    return JSON.stringify([item.id, choice, level]);
  }

  function updateRecordDisplay() {
    const items = Object.entries(gameModes).flatMap(([level, mode]) => {
      const record = records.get(recordKey(song, $("track").value, level));
      if (!record) return [];
      const row = document.createElement("li");
      const title = document.createElement("span");
      title.textContent = mode.label;
      const stars = document.createElement("strong");
      stars.textContent = starText(record.stars);
      stars.setAttribute("aria-label", record.stars + " stelle su 3");
      const detail = document.createElement("small");
      detail.textContent = scoreText(record.score) + " · " + Math.round(record.speed * 100) + "%";
      row.append(title, stars, detail);
      return [row];
    });
    $("feature-records").hidden = !items.length;
    $("feature-records").replaceChildren(...items);
    const legacy = legacyRecords.get(song.id);
    $("legacy-record").hidden = !legacy || Boolean(items.length);
    if (legacy) write("legacy-record", "Record precedente · " + starText(legacy.stars) + " · " + scoreText(legacy.score));
  }

  function betterRecord(entry, best) {
    return !best || entry.stars > best.stars || (entry.stars === best.stars &&
      (entry.score > best.score || (entry.score === best.score && entry.speed > best.speed)));
  }

  function saveRecord(key, entry) {
    const current = readRecords();
    for (const [id, record] of records) {
      if (betterRecord(record, current.get(id))) current.set(id, record);
    }
    const improved = betterRecord(entry, current.get(key));
    if (improved) current.set(key, entry);
    records = current;
    updateRecordDisplay();
    renderLibrary();
    let saved = true;
    if (improved) {
      try {
        localStorage.setItem(recordsKey, JSON.stringify([...records]));
      } catch {
        saved = false;
      }
    }
    return improved ? saved ? "Nuovo record" : "Record disponibile per questa sessione"
      : "Record personale · " + scoreText(current.get(key).score);
  }

  function setCover(element, id) {
    for (const [sheet, ids] of Object.entries(coverSheets)) {
      const index = ids.indexOf(id);
      if (index < 0) continue;
      element.dataset.cover = sheet;
      element.style.backgroundPosition = (index % 3) * 50 + "% " + Math.floor(index / 3) * 50 + "%";
      return;
    }
    delete element.dataset.cover;
    element.style.backgroundPosition = "";
  }

  function trackChoice(item) {
    return selectedTracks.get(item.id) ?? (item.parts.length > 1 && !item.movements ? "arrangement" : "0");
  }

  function trackChart(item, choice) {
    let choices = trackCharts.get(item);
    if (!choices) trackCharts.set(item, choices = new Map());
    if (choices.has(choice)) return choices.get(choice);
    let track = item.parts[Number(choice)] ?? item.parts[0];
    if (choice === "arrangement") {
      const preferred = item.preferredTrack;
      const primary = Number.isInteger(preferred) && item.parts[preferred] ? preferred
        : Math.max(0, item.parts.findIndex(({ label }) => /melodia|melody|lead|canto|solo/i.test(label)));
      track = arrangeTrack(item.parts, primary, item.ticksPerBeat);
    }
    const notation = makeChart(track, track.ticksPerBeat ?? item.ticksPerBeat, track.tempoChanges ?? item.tempoChanges);
    const result = { track, notation, grade: estimateDifficulty(notation) };
    choices.set(choice, result);
    return result;
  }

  function renderLibrary() {
    const focused = document.activeElement?.dataset.song;
    const genre = $("genre-filter").value;
    const difficulty = $("grade-filter").value;
    const rows = library.flatMap((item) => {
      const category = presets.includes(item) ? item.category : "personali";
      if (genre && category !== genre) return [];
      const choice = trackChoice(item);
      const { grade } = trackChart(item, choice);
      if (difficulty && difficulty !== grade) return [];
      const row = document.createElement("li");
      const button = document.createElement("button");
      button.type = "button";
      button.className = "song-card";
      button.dataset.song = item.id;
      button.dataset.palette = item.palette ?? "";
      button.setAttribute("aria-pressed", String(item === song));

      const symbol = document.createElement("span");
      symbol.className = "song-symbol";
      setCover(symbol, item.id);
      if (!symbol.dataset.cover) {
        const icon = document.createElement("img");
        icon.src = "assets/icons/note.png";
        icon.alt = "";
        icon.draggable = false;
        symbol.append(icon);
      }
      const description = document.createElement("span");
      description.className = "song-description";
      const title = document.createElement("strong");
      title.textContent = item.title;
      const author = document.createElement("small");
      author.textContent = item.author;
      const metadata = document.createElement("small");
      metadata.className = "song-meta";
      metadata.textContent = genreLabels[category] + " · " + gradeLabels[grade];
      description.append(title, author, metadata);
      const level = $("game-mode").value;
      const record = records.get(recordKey(item, choice, level));
      if (record) {
        const score = document.createElement("span");
        score.className = "song-record";
        score.textContent = starText(record.stars) + " · " + gameModes[level].label;
        score.setAttribute("aria-label", record.stars + " stelle su 3, " + scoreText(record.score));
        description.append(score);
      }
      button.append(symbol, description);
      button.addEventListener("click", () => {
        selectSong(item);
        $("brani").scrollTop = 0;
        $("feature-title").focus({ preventScroll: true });
      });
      row.append(button);
      return [row];
    });
    $("library").replaceChildren(...rows);
    $("library-empty").hidden = Boolean(rows.length);
    write("library-count", rows.length === 1 ? "1 brano" : rows.length + " brani");
    rows.find(({ firstChild }) => firstChild.dataset.song === focused)?.firstChild.focus({ preventScroll: true });
  }

  function selectSong(item) {
    if (item === song) return;
    song = item;
    const track = $("track");
    const options = song.parts.map(({ label }, index) => new Option(label, index));
    const multiTrack = song.parts.length > 1;
    const arrangement = multiTrack && !song.movements;
    if (arrangement) options.unshift(new Option("Melodia da più tracce", "arrangement"));
    track.replaceChildren(...options);
    track.value = trackChoice(song);
    if (track.selectedIndex < 0) track.selectedIndex = 0;
    $("track-control").hidden = !multiTrack;
    write("track-label", song.movements ? "Versione o movimento" : "Traccia MIDI");
    $("edit-score").hidden = !song.id.startsWith("edit-");
    $("delete-score").hidden = presets.includes(song);
    for (const id of ["feature-title", "listen-title", "game-title"]) write(id, song.title);
    for (const id of ["feature-author", "listen-author"]) write(id, song.author);
    setCover($("feature-art"), song.id);
    chooseTrack();
  }

  function chooseTrack() {
    const choice = $("track").value;
    selectedTracks.set(song.id, choice);
    const { track, notation, grade } = trackChart(song, choice);
    activeTrack = track;
    chart = notation;
    listenPitches = [...new Set(chart.notes.map(({ pitch }) => pitch))].sort((a, b) => b - a);
    write("feature-meta", `${formatTime(chart.duration)} · ${gradeLabels[grade]}`);
    const source = activeTrack.source ?? song.source;
    const attribution = activeTrack.attribution ?? song.attribution;
    const showCredit = typeof attribution === "string" && typeof source === "string" && /^https:\/\//.test(source);
    $("edition-credit").hidden = !showCredit;
    if (showCredit) {
      $("edition-source").href = source;
      write("edition-source", attribution);
    }
    const start = chart.notes[0]?.start ?? 0;
    const preferred = activeTrack.practiceFrom ?? start;
    const phrases = [[start, "Inizio"]];
    const finale = chart.duration - 26;
    if (finale - start > 24) phrases.push([(start + finale) / 2, "Metà"]);
    if (finale - start > 11) phrases.push([finale, "Finale"]);
    if (preferred !== start) phrases.push([preferred, "Tema"]);
    const options = phrases.sort(([a], [b]) => a - b).map(([time, label]) =>
      new Option(label + " · " + formatTime(time), time));
    $("game-phrase").replaceChildren(...options);
    $("game-phrase").value = String(preferred);
    configureGame();
    updateRecordDisplay();
    renderLibrary();
  }

  function configureGame() {
    const level = $("game-mode").value;
    const practice = $("game-format").value === "frase";
    const part = makePlayChart(chart, level);
    playChart = practice ? practicePhrase(part, Number($("game-phrase").value)) : part;
    $("phrase-control").hidden = !practice || $("game-phrase").options.length < 2;
    const movement = song.movements && song.parts.length > 1 ? activeTrack.label : "";
    write("game-meta", [movement, gameModes[level].label, practice ? "Frase di prova" : ""].filter(Boolean).join(" · "));
    reset();
    refresh();
  }

  function localId(prefix) {
    const suffix = globalThis.crypto?.randomUUID?.() ?? Date.now() + "-" + Math.random().toString(36).slice(2);
    return prefix + "-" + suffix;
  }

  function syncLibrary(saved) {
    storedSongs = saved;
    const local = new Map(saved.map((item) => [item.id, item]));
    for (const [id, item] of sessionSongs) local.set(id, item);
    const previousIndex = library.indexOf(song);
    library.splice(presets.length, library.length - presets.length, ...local.values());
    const current = presets.includes(song) ? song : local.get(song.id);
    if (!current) {
      selectedTracks.delete(song.id);
      selectSong(library[Math.min(previousIndex, library.length - 1)] ?? library[0]);
    } else if (current !== song && JSON.stringify(current) !== JSON.stringify(song)) {
      selectSong(current);
    } else {
      song = current;
      renderLibrary();
    }
  }

  function persistLibrary(changes, removedId) {
    const latest = readLibrary() ?? storedSongs;
    const saved = new Map(latest.map((item) => [item.id, item]));
    for (const item of changes) saved.set(item.id, item);
    const removed = saved.delete(removedId);
    try {
      if (changes.length || removed) localStorage.setItem(libraryKey, JSON.stringify([...saved.values()]));
    } catch {
      for (const item of changes) sessionSongs.set(item.id, item);
      syncLibrary(latest);
      return false;
    }
    for (const item of changes) sessionSongs.delete(item.id);
    sessionSongs.delete(removedId);
    syncLibrary([...saved.values()]);
    return true;
  }

  function showLibraryStatus(text, isError = false) {
    const status = $("file-status");
    status.classList.toggle("is-error", isError);
    status.textContent = text;
    status.hidden = false;
    $("brani").scrollTop = 0;
  }

  async function checkVersion() {
    if (checkingVersion) return;
    checkingVersion = true;
    try {
      const response = await fetch("version.json", { cache: "no-store" });
      if (!response.ok) return;
      const latest = await response.json();
      if (!Number.isSafeInteger(latest?.build) || latest.build <= build ||
          typeof latest.version !== "string" || !/^[a-z0-9-]+$/.test(latest.version)) return;
      const update = $("app-update");
      update.href = "./?v=" + latest.version + "#brani";
      update.hidden = false;
    } catch {
      // The app remains usable when the update check can't reach the server.
    } finally {
      checkingVersion = false;
    }
  }

  async function prepareOffline() {
    if (!("serviceWorker" in navigator) || !("caches" in window)) return;
    const cacheName = "ocarina-hero-offline-" + release.dataset.version;
    const page = new URL("./?v=" + release.dataset.version, location.href);
    async function updateOfflineStatus() {
      try {
        const cached = await caches.match(page.href, { cacheName });
        $("offline-ready").hidden = !cached || !navigator.serviceWorker.controller;
      } catch {
        $("offline-ready").hidden = true;
      }
    }
    try {
      await navigator.serviceWorker.register("./service-worker.js", { updateViaCache: "none" });
      navigator.serviceWorker.addEventListener("controllerchange", updateOfflineStatus);
      await navigator.serviceWorker.ready;
      await updateOfflineStatus();
    } catch {
      // Some browser sessions disable service workers and can still use the online app.
    }
  }

  function saveEditorScore(draft) {
    const item = { ...draft, id: draft.id ?? localId("edit") };
    const saved = persistLibrary([item]);
    selectSong(item);
    showLibraryStatus(saved ? "Spartito salvato nella libreria." : "Spartito disponibile per questa sessione.");
    location.hash = "brani";
    return item.id;
  }

  async function previewEditorNote(pitch) {
    const token = runToken;
    await instrument.prepare();
    if (screen === "editor" && token === runToken) instrument.note(pitch, instrument.time, .42);
  }

  async function importScores(files) {
    if (!files.length) return;
    const token = ++importToken;
    const status = $("file-status");
    const catalogStatus = $("catalog-file-status");
    status.hidden = true;
    catalogStatus.hidden = true;
    const added = [];
    const errors = [];
    for (const file of files) {
      try {
        if (file.size > 5 * 1024 * 1024) throw new Error("Scegli file fino a 5 MB.");
        const data = await file.arrayBuffer();
        if (token !== importToken) return;
        const filename = file.name.normalize("NFC").toLowerCase();
        if (filename.endsWith(".json")) {
          const score = JSON.parse(new TextDecoder().decode(data));
          if (!validScore(score)) throw new Error("Il file JSON non è uno spartito Ocarina Hero valido.");
          added.push({ ...score, id: localId("score") });
          continue;
        }
        const catalog = catalogEntries.get(filename);
        const title = file.name.replace(/\.midi?$/i, "").trim() || "MIDI senza titolo";
        added.push({
          id: localId("midi"),
          title: catalog?.title ?? title,
          preferredTrack: catalog?.preferredTrack,
          author: "MIDI importato",
          palette: "blu",
          ...OcarinaMidi.readMidi(data),
        });
      } catch (error) {
        if (token !== importToken) return;
        errors.push(error instanceof SyntaxError ? "Il file JSON non è leggibile." : error.message || "Impossibile leggere lo spartito.");
      }
    }
    if (!added.length) {
      const notice = screen === "catalogo" ? catalogStatus : status;
      notice.classList.add("is-error");
      notice.textContent = errors[0];
      notice.hidden = false;
      return;
    }

    const saved = persistLibrary(added);
    selectSong(added[0]);
    const count = added.length === 1 ? "Spartito aggiunto" : `${added.length} spartiti aggiunti`;
    const detail = errors.length === 1 ? " Un file non è stato letto." : errors.length ? ` ${errors.length} file non sono stati letti.` : "";
    showLibraryStatus(`${count} ${saved ? "alla libreria." : "per questa sessione."}${detail}`);
    if (screen === "catalogo") location.hash = "brani";
  }

  async function importLinkedScore(encoded) {
    const token = ++importToken;
    showLibraryStatus("Apro lo spartito…");
    try {
      const item = await OcarinaHeroScoreLink.readLink(encoded);
      if (token !== importToken) return;
      const existing = library.find(({ id }) => id === item.id);
      if (existing) {
        selectSong(existing);
        showLibraryStatus(existing.title + " è già nella libreria.");
        return;
      }
      const saved = persistLibrary([item]);
      selectSong(item);
      showLibraryStatus(saved ? item.title + " aggiunto alla libreria." : item.title + " disponibile per questa sessione.");
    } catch (error) {
      if (token !== importToken) return;
      showLibraryStatus(error.message || "Impossibile aprire lo spartito dal link.", true);
    }
  }

  function route() {
    let requested = location.hash.slice(1);
    const scoreLink = OcarinaHeroScoreLink.payloadFromHash(location.hash);
    if (scoreLink !== null) {
      history.replaceState(history.state, "", "#brani");
      requested = "brani";
      importLinkedScore(scoreLink);
    }
    const next = requested === "gioco" ? "gioca" : screens.includes(requested) ? requested : "brani";
    if (next === screen) return;
    reset();
    screen = next;
    document.body.dataset.screen = screen;
    const tab = screen === "catalogo" || screen === "editor" ? "brani" : screen;
    $("import-button").hidden = screen !== "brani" && screen !== "catalogo";
    for (const id of screens) $(id).hidden = id !== screen;
    for (const link of document.querySelectorAll(".navigation a")) {
      if (link.hash === "#" + tab) link.setAttribute("aria-current", "page");
      else link.removeAttribute("aria-current");
    }
    window.scrollTo(0, 0);
    resizeGame();
    resize(listenField);
    refresh();
  }

  function reset() {
    runToken++;
    cancelAnimationFrame(frame);
    instrument.stop();
    inputs.clear();
    loading = false;
    session = null;
    result = null;
    write("listen-status", "");
    write("game-status", "Premi quando la nota entra nel tasto.");
    write("free-status", "Tocca un tasto o usa la tastiera.");
  }

  function refresh() {
    const playRun = session?.mode === "gioca" ? session : null;
    const listenRun = session?.mode === "ascolta" ? session : null;
    const playing = playRun?.paused === null;
    const listening = listenRun?.paused === null;
    document.body.dataset.round = playing ? "live" : playRun ? "paused" : result ? "result" : "ready";
    write("game-label", playing ? "Pausa" : playRun ? "Riprendi" : result ? "Rigioca" : "Inizia");
    write("listen-label", listening ? "Pausa" : listenRun ? "Riprendi" : "Riproduci");
    $("game-icon").src = playing ? "assets/icons/pause.png" : "assets/icons/play.png";
    $("listen-icon").src = listening ? "assets/icons/pause.png" : "assets/icons/play.png";
    $("game-toggle").disabled = loading || !playChart.notes.length;
    $("listen-toggle").disabled = loading || !chart.notes.length;
    $("listen-restart").disabled = loading || !listenRun;
    $("game-stop").hidden = !playRun;
    $("replay").disabled = loading;
    $("results").hidden = !result;
    for (const select of $("gioca").querySelectorAll(".game-settings select")) select.disabled = Boolean(playRun) || loading;
    $("listen-speed").disabled = Boolean(listenRun) || loading;
    paintPads();
    render();
  }

  function elapsed(run) {
    return run.paused ?? instrument.time - run.started;
  }

  async function toggle(mode) {
    if (loading) return;
    if (session?.mode === mode) {
      if (session.paused === null) pause();
      else await resume();
      return;
    }
    await start(mode);
  }

  async function start(mode) {
    if (mode !== screen) return;
    reset();
    const part = mode === "gioca" ? playChart : chart;
    if (!part?.notes.length) {
      refresh();
      return;
    }
    loading = true;
    refresh();
    const token = runToken;
    const status = mode === "gioca" ? "game-status" : "listen-status";
    write(status, "Preparazione del suono…");
    try {
      await instrument.prepare();
      if (token !== runToken) return;
      const speed = Number($(mode === "gioca" ? "game-speed" : "listen-speed").value);
      const round = new RhythmRound(part, speed);
      const playing = mode === "gioca";
      const level = $("game-mode").value;
      const practice = $("game-format").value === "frase";
      const guideVolume = playing ? Number($("game-guide").value) : 0;
      const guideNotes = guideVolume ? part.guide.map((note) => ({
        pitch: note.pitch, start: note.start / speed, end: note.end / speed,
      })) : [];
      const lead = playing ? part.mode.look + .2 : .15;
      session = {
        mode, round, speed, lead, started: instrument.time + lead, paused: null,
        nextSound: 0, crossed: 0, voices: new Map(), guideNotes, guideVolume, practice,
        record: playing ? recordKey(song, $("track").value, level) : null,
      };
      loading = false;
      write(status, mode === "gioca" ? "Preparati" : "Ascolto in corso");
      refresh();
      tick();
    } catch (error) {
      if (token !== runToken) return;
      loading = false;
      write(status, error.message || "Riproduzione audio non disponibile.");
      refresh();
    }
  }

  function pause() {
    if (!session || session.paused !== null) return;
    const time = elapsed(session);
    session.paused = time;
    if (session.mode === "gioca") session.round.suspend(time);
    cancelAnimationFrame(frame);
    instrument.stop();
    session.voices.clear();
    inputs.clear();
    write(session.mode === "gioca" ? "game-status" : "listen-status", "In pausa");
    refresh();
  }

  async function resume() {
    const run = session;
    if (!run || run.paused === null) return;
    loading = true;
    refresh();
    try {
      await instrument.prepare();
      if (run !== session) return;
      if (document.hidden) {
        loading = false;
        refresh();
        return;
      }
      const time = run.paused;
      run.started = instrument.time - time;
      run.paused = null;
      run.nextSound = firstAfter(run.mode === "ascolta" ? run.round.notes : run.guideNotes, time, "end");
      loading = false;
      write(run.mode === "gioca" ? "game-status" : "listen-status", run.mode === "gioca" ? "" : "Ascolto in corso");
      refresh();
      tick();
    } catch (error) {
      if (run !== session) return;
      loading = false;
      write(run.mode === "gioca" ? "game-status" : "listen-status", error.message || "Errore audio.");
      refresh();
    }
  }

  function tick() {
    const run = session;
    if (!run || run.paused !== null) return;
    const time = elapsed(run);
    const notes = run.round.notes;
    const listening = run.mode === "ascolta";
    const audioNotes = listening ? notes : run.guideNotes;
    while (run.nextSound < audioNotes.length && audioNotes[run.nextSound].start <= time + .18) {
      const note = audioNotes[run.nextSound++];
      const start = Math.max(time, note.start);
      if (note.end > start) {
        instrument.note(note.pitch, run.started + start, note.end - start,
          listening ? undefined : { volume: run.guideVolume, channel: "guide" });
      }
    }
    if (listening) {
      while (run.crossed < notes.length && notes[run.crossed].start <= time) run.crossed++;
    } else {
      run.round.advance(time);
      for (const note of run.voices.keys()) if (note.status !== "held") run.voices.delete(note);
      write("game-status", time < 0 ? `Tra ${Math.max(1, Math.ceil(-time * 3 / run.lead))}` : "");
    }

    if (time > run.round.duration + .28) {
      reset();
      if (run.mode === "gioca") {
        result = run.round;
        const stars = starsFor(result.accuracy ?? 0, result.coverage);
        write("results-title", run.practice ? "Frase completata" : "Brano completato");
        write("results-stars", starText(stars));
        $("results-stars").setAttribute("aria-label", stars + " stelle su 3");
        write("results-summary", `${Math.floor(result.coverage)}% note riuscite · ${Math.floor(result.accuracy ?? 0)}% precisione`);
        write("results-points", scoreText(result.score));
        write("results-record", run.practice ? "" : saveRecord(run.record, { stars, score: result.score, speed: run.speed }));
      } else {
        write("listen-status", "Ascolto concluso.");
      }
      refresh();
      if (result) $("replay").focus({ preventScroll: true });
      return;
    }
    render();
    frame = requestAnimationFrame(tick);
  }

  function render() {
    if (screen === "ascolta") {
      const run = session?.mode === "ascolta" ? session : null;
      const time = run ? elapsed(run) : 0;
      const duration = run?.round.duration ?? chart.duration / Number($("listen-speed").value);
      const note = run?.round.notes[run.crossed - 1];
      updateProgress("listen", time, duration);
      write("listen-pitch", note && time < note.end ? OcarinaMidi.noteName(note.pitch) : "");
      drawListening(run ? Math.max(0, time * run.speed) : 0, note?.pitch);
    } else if (screen === "gioca") {
      const run = session?.mode === "gioca" ? session : null;
      const time = run ? elapsed(run) : result?.duration ?? 0;
      const round = run?.round ?? result;
      const duration = round?.duration ?? playChart.duration / Number($("game-speed").value);
      updateProgress("game", time, duration);
      write("score", (round?.score ?? 0).toLocaleString("it-IT"));
      write("combo", String(round?.combo ?? 0));
      write("accuracy", round?.accuracy != null ? `${Math.round(round.accuracy)}%` : "—");
      const last = run?.round.last;
      $("judgment").dataset.rating = last?.rating ?? "";
      write("judgment", last && time - last.time < .55 ? ratings[last.rating] : "");
      const held = run ? [...run.round.held] : [];
      for (const [lane, pad] of gamePads.entries()) {
        const feedback = last?.pads.includes(lane) && time - last.time < .27 ? last.rating : "";
        if (pad.dataset.feedback !== feedback) pad.dataset.feedback = feedback;
        const hold = held.find((note) => note.pads.includes(lane));
        if (hold) {
          pad.style.setProperty("--sustain", Math.max(0, (hold.end - time) / (hold.end - hold.start)) * 100 + "%");
        } else if (pad.style.getPropertyValue("--sustain")) {
          pad.style.removeProperty("--sustain");
        }
        if (!reducedMotion.matches && last !== renderedJudgment && (feedback === "perfect" || feedback === "good")) {
          pad.querySelector("canvas").animate([
            { transform: "scale(1.17)", filter: "brightness(1.5)" }, { transform: "scale(1)", filter: "brightness(1)" },
          ], { duration: 200, easing: "ease-out" });
        }
      }
      renderedJudgment = last;
      drawGame(run ? time : -.4);
    }
  }

  function updateProgress(id, time, duration) {
    const at = Math.min(duration, Math.max(0, time));
    write(id + "-elapsed", formatTime(at));
    write(id + "-duration", formatTime(duration));
    $(id + "-progress").value = duration ? at / duration : 0;
  }

  function makePads(mode, lanes, element) {
    element.style.setProperty("--columns", lanes.length || 1);
    const pads = lanes.map(({ key, pitch }, lane) => {
      const button = document.createElement("button");
      button.type = "button";
      button.className = "pad";
      button.style.setProperty("--lane", colors[lane]);
      if (mode === "gioca") {
        const hand = lane < 3 ? "sinistro" : "destro";
        button.setAttribute("aria-label", `${padNames[lane % 3]}, pollice ${hand}, tasto ${key}`);
        const icon = document.createElement("canvas");
        icon.width = icon.height = 64;
        icon.setAttribute("aria-hidden", "true");
        icon.draggable = false;
        const pen = icon.getContext("2d");
        pen.fillStyle = "#fff3d4";
        drawPadSymbol(pen, lane, 57, 32, 32);
        button.append(icon);
        button.addEventListener("contextmenu", (event) => event.preventDefault());
      } else {
        const label = OcarinaMidi.noteName(pitch);
        button.setAttribute("aria-label", `${label}, tasto ${key}`);
        const title = document.createElement("span");
        title.className = "pad-pitch";
        title.textContent = label;
        const shortcut = document.createElement("kbd");
        shortcut.textContent = key;
        button.append(title, shortcut);
      }
      button.addEventListener("pointerdown", (event) => {
        if (event.button !== 0) return;
        event.preventDefault();
        button.setPointerCapture(event.pointerId);
        press(mode, lane, "p" + event.pointerId, event.pointerType === "touch");
      });
      for (const event of ["pointerup", "pointercancel", "lostpointercapture"]) {
        button.addEventListener(event, (input) => lift("p" + input.pointerId));
      }
      button.addEventListener("click", (event) => {
        if (event.detail !== 0) return;
        const id = "click" + lane;
        press(mode, lane, id);
        setTimeout(() => lift(id), 160);
      });
      return button;
    });
    element.replaceChildren(...pads);
    return pads;
  }

  function paintPads() {
    const presses = [...inputs.values()];
    const live = presses.at(-1);
    write("free-pitch", screen === "suona" && live ? OcarinaMidi.noteName(live.pitch) : "");
    const pads = screen === "gioca" ? gamePads : freePads;
    for (const [index, pad] of pads.entries()) pad.classList.toggle("is-pressed", presses.some(({ lane }) => lane === index));
  }

  function press(mode, lane, id, touch = false) {
    if (mode !== screen || inputs.has(id) || loading || (session && session.paused !== null)) return;
    if (mode === "gioca" && (result || [...inputs.values()].some((input) => input.lane === lane))) return;
    const input = { lane, pitch: mode === "suona" ? freeLanes[lane].pitch : null };
    inputs.set(id, input);
    paintPads();
    if (session?.mode === "gioca") {
      const time = elapsed(session);
      const round = session.round;
      const note = round.press(lane, time);
      if (!note) return;
      const duration = note.hold ? Math.max(.04, note.end - time) : Math.min(.38, note.end - note.start);
      const release = instrument.note(note.pitch, instrument.time, duration);
      if (note.hold) session.voices.set(note, release);
      if (touch) navigator.vibrate?.(round.last.rating === "perfect" ? 15 : 9);
    } else if (mode === "suona") {
      const token = runToken;
      instrument.prepare().then(() => {
        if (token !== runToken || screen !== mode || session) return;
        if (inputs.get(id) === input) input.release = instrument.note(input.pitch);
        else if (!inputs.size) instrument.note(input.pitch, instrument.time, .16);
      }).catch(() => {
        if (token === runToken) write(mode === "suona" ? "free-status" : "game-status", "Audio non disponibile.");
      });
    }
  }

  function lift(id) {
    const input = inputs.get(id);
    if (!input) return;
    inputs.delete(id);
    input.release?.();
    if (session?.mode === "gioca" && session.paused === null) {
      session.round.release(input.lane, elapsed(session));
      for (const [note, release] of session.voices) {
        if (!note.pads.includes(input.lane)) continue;
        release?.();
        session.voices.delete(note);
      }
    }
    paintPads();
  }

  function makeSurface(id) {
    const canvas = $(id);
    return { canvas, pen: canvas.getContext("2d"), width: 0, height: 0 };
  }

  function resize(surface) {
    const { canvas, pen } = surface;
    const { width, height } = canvas.getBoundingClientRect();
    if (!width || !height) return;
    if (width === surface.width && height === surface.height) return;
    const ratio = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = Math.round(width * ratio);
    canvas.height = Math.round(height * ratio);
    surface.width = width;
    surface.height = height;
    pen.setTransform(ratio, 0, 0, ratio, 0, 0);
  }

  function firstAfter(notes, time, field) {
    let first = 0;
    let end = notes.length;
    while (first < end) {
      const middle = Math.floor((first + end) / 2);
      if (notes[middle][field] <= time) first = middle + 1;
      else end = middle;
    }
    return first;
  }

  function rounded(pen, x, y, width, height, radius) {
    pen.beginPath();
    if (typeof pen.roundRect === "function") pen.roundRect(x, y, width, height, radius);
    else pen.rect(x, y, width, height);
  }

  function drawListening(time, pitch) {
    const { pen, width, height } = listenField;
    pen.clearRect(0, 0, width, height);
    if (width < 70 || height < 50 || !listenPitches.length) return;
    const ruler = 23;
    const gutter = 42;
    const rows = Math.min(listenPitches.length, Math.max(1, Math.floor((height - ruler) / 20)));
    const focus = listenPitches.indexOf(pitch ?? chart.notes[0].pitch);
    const firstRow = Math.max(0, Math.min(listenPitches.length - rows, focus - Math.floor(rows / 2)));
    const pitches = listenPitches.slice(firstRow, firstRow + rows);
    const rowHeight = (height - ruler) / rows;
    const seconds = Math.max(3, Math.min(8, (width - gutter) / 68));
    const from = Math.max(0, Math.min(time - seconds * .28, chart.duration - seconds));
    const to = from + seconds;
    const toX = (at) => gutter + (at - from) * (width - gutter) / seconds;

    pen.fillStyle = "#1b1b16";
    pen.fillRect(0, 0, gutter, height);
    pen.fillRect(gutter, 0, width - gutter, ruler);
    pen.textBaseline = "middle";
    pen.font = "12px system-ui, sans-serif";
    for (const [row, tone] of pitches.entries()) {
      const top = ruler + row * rowHeight;
      if (row % 2 === 0) {
        pen.fillStyle = "#b8935512";
        pen.fillRect(gutter, top, width - gutter, rowHeight);
      }
      pen.fillStyle = "#d4ad7950";
      pen.fillRect(0, Math.round(top), width, 1);
      pen.fillStyle = "#e7d7b6";
      pen.textAlign = "right";
      pen.fillText(OcarinaMidi.noteName(tone), gutter - 7, top + rowHeight / 2, gutter - 9);
    }
    pen.textAlign = "left";
    for (let mark = Math.ceil(from); mark < to; mark++) {
      const x = Math.round(toX(mark));
      pen.fillStyle = "#d4ad7942";
      pen.fillRect(x, ruler, 1, height - ruler);
      pen.fillStyle = "#d8c6a9";
      if (x + 31 < width) pen.fillText(formatTime(mark), x + 5, ruler / 2);
    }

    const brickHeight = Math.min(24, rowHeight - 5);
    for (let index = firstAfter(chart.notes, from, "end"); index < chart.notes.length; index++) {
      const note = chart.notes[index];
      if (note.start >= to) break;
      const row = pitches.indexOf(note.pitch);
      if (row === -1) continue;
      const x = Math.max(gutter, toX(note.start));
      const length = Math.min(width - x, Math.max(2, toX(note.end) - x - 2));
      const y = ruler + (row + .5) * rowHeight;
      rounded(pen, x, y - brickHeight / 2, length, brickHeight, Math.min(4, length / 2));
      const playing = time >= note.start && time < note.end;
      pen.fillStyle = playing ? "#ffdb94" : "#dccc9f";
      pen.fill();
      if (length >= 35) {
        pen.fillStyle = "#342d22";
        pen.fillText(OcarinaMidi.noteName(note.pitch), x + 5, y, length - 10);
      }
    }
    const head = Math.min(width - 1, Math.max(gutter, toX(time)));
    pen.fillStyle = "#e9ab64";
    pen.fillRect(head, 0, 2, height);
  }

  function drawPadSymbol(pen, lane, size, x, y) {
    pen.save();
    pen.translate(x - size / 2, y - size / 2);
    pen.scale(size / 32, size / 32);
    pen.fill(padSymbols[lane % 3], "evenodd");
    pen.restore();
  }

  function resizeGame() {
    resize(gameField);
    const field = gameField.canvas.getBoundingClientRect();
    padBounds = gamePads.map((pad) => {
      const button = pad.getBoundingClientRect();
      return { x: button.left - field.left + button.width / 2, width: button.width };
    });
  }

  function drawGame(time) {
    const { pen, width, height } = gameField;
    if (!width || !height || !padBounds.length) return;
    const run = session?.mode === "gioca" ? session : null;
    const notes = run?.round.notes ?? playChart.notes;
    const line = height;
    const look = playChart.mode.look;
    const travel = (line - 8) / look;
    pen.clearRect(0, 0, width, height);

    for (const [lane, bounds] of padBounds.entries()) {
      const last = run?.round.last;
      const flash = last?.pads.includes(lane) && time - last.time < .23 && ["perfect", "good"].includes(last.rating);
      const tint = colors[lane];
      const laneGlow = pen.createLinearGradient(0, 0, 0, height);
      laneGlow.addColorStop(0, tint + "07");
      laneGlow.addColorStop(1, tint + (flash ? "55" : "1f"));
      pen.fillStyle = laneGlow;
      pen.fillRect(bounds.x - bounds.width / 2, 0, bounds.width, height);
    }

    for (let index = firstAfter(notes, time - .28, "end"); index < notes.length; index++) {
      const note = notes[index];
      if (note.start > time + look + .32) break;
      if (note.status === "played" || note.status === "missed") continue;
      const head = note.status === "held" ? line : line - (note.start - time) * travel;
      const tail = Math.max(-11, line - (note.end - time) * travel);
      if (head < 0 || head > height + 24) continue;
      const padWidth = Math.min(...note.pads.map((lane) => padBounds[lane].width));
      const spacing = note.spacing * travel / (run?.speed ?? 1);
      const brickHeight = Math.max(9, Math.min(25, padWidth * .65, spacing - 2));
      const brickWidth = Math.min(padWidth * .82, 54);
      const center = head - brickHeight / 2;
      if (note.pads.length === 2) {
        const [left, right] = note.pads.map((lane) => padBounds[lane].x);
        pen.strokeStyle = "#f4dbae7a";
        pen.lineWidth = Math.max(2, brickHeight * .16);
        pen.beginPath();
        pen.moveTo(left, center);
        pen.lineTo(right, center);
        pen.stroke();
        pen.lineWidth = 1;
      }
      for (const lane of note.pads) {
        const { x } = padBounds[lane];
        const tint = colors[lane];
        if (note.hold && tail < center) {
          const gradient = pen.createLinearGradient(0, tail, 0, center);
          gradient.addColorStop(0, tint + "24");
          gradient.addColorStop(1, tint + "cc");
          rounded(pen, x - brickWidth * .22, tail, brickWidth * .44, center - tail + 1, 5);
          pen.fillStyle = gradient;
          pen.fill();
        }
        rounded(pen, x - brickWidth / 2, head - brickHeight, brickWidth, brickHeight, 5);
        pen.fillStyle = tint;
        pen.fill();
        pen.strokeStyle = "#fff4d4a0";
        pen.stroke();
        pen.fillStyle = "#1a251e";
        drawPadSymbol(pen, lane, brickHeight * .76, x, center);
      }
    }
  }

  $("import-button").addEventListener("click", () => $("midi-file").click());
  $("midi-file").addEventListener("change", (event) => {
    importScores([...event.target.files]);
    event.target.value = "";
  });
  $("new-score").addEventListener("click", () => editor.load());
  $("edit-score").addEventListener("click", () => editor.load(song));
  const deleteDialog = $("delete-dialog");
  let pendingDelete;
  $("delete-score").addEventListener("click", () => {
    pendingDelete = song;
    write("delete-description", "«" + song.title + "» verrà rimosso dalla libreria di questo dispositivo.");
    deleteDialog.showModal();
  });
  $("delete-form").addEventListener("submit", (event) => {
    if (event.submitter?.value !== "delete") return;
    event.preventDefault();
    const { id, title } = pendingDelete;
    const removed = persistLibrary([], id);
    if (removed) selectedTracks.delete(id);
    deleteDialog.close();
    showLibraryStatus(removed ? "«" + title + "» eliminato dalla libreria." : "Impossibile eliminare lo spartito.", !removed);
  });
  OcarinaHeroScoreQR.wire({
    getShareScore: () => ({
      ...song, preferredTrack: undefined,
      ticksPerBeat: activeTrack.ticksPerBeat ?? song.ticksPerBeat,
      tempoChanges: activeTrack.tempoChanges ?? song.tempoChanges,
      source: activeTrack.source ?? song.source,
      attribution: activeTrack.attribution ?? song.attribution,
      license: activeTrack.license ?? song.license,
      title: song.movements && song.parts.length > 1 ? song.title + " · " + activeTrack.label : song.title,
      parts: [monophonicTrack(activeTrack)],
    }),
    shareAddress: new URL("./?v=" + release.dataset.version, location.href),
    onScan: importLinkedScore,
  });
  $("track").addEventListener("change", chooseTrack);
  $("genre-filter").addEventListener("change", renderLibrary);
  $("grade-filter").addEventListener("change", renderLibrary);
  $("game-mode").addEventListener("change", () => { configureGame(); renderLibrary(); });
  $("game-format").addEventListener("change", configureGame);
  $("game-phrase").addEventListener("change", configureGame);
  $("play-song").addEventListener("click", () => {
    $("game-format").value = "intero";
    configureGame();
  });
  $("try-phrase").addEventListener("click", () => {
    $("game-format").value = "frase";
    configureGame();
  });
  $("game-speed").addEventListener("change", () => { reset(); refresh(); });
  $("listen-speed").addEventListener("change", () => { reset(); refresh(); });
  $("listen-toggle").addEventListener("click", () => toggle("ascolta"));
  $("listen-restart").addEventListener("click", () => {
    if (session?.mode === "ascolta" && session.paused === null) {
      start("ascolta");
      return;
    }
    reset();
    refresh();
  });
  $("game-toggle").addEventListener("click", () => toggle("gioca"));
  $("game-stop").addEventListener("click", () => { reset(); refresh(); });
  $("results-back").addEventListener("click", () => {
    reset();
    refresh();
    $("game-mode").focus();
  });
  $("replay").addEventListener("click", () => start("gioca"));
  window.addEventListener("hashchange", route);
  window.addEventListener("keydown", (event) => {
    if (screen !== "gioca" && screen !== "suona") return;
    if (event.ctrlKey || event.altKey || event.metaKey || event.target.closest?.("input, select, textarea, [contenteditable]")) return;
    const key = event.key.toUpperCase();
    const lane = screen === "gioca" ? gameKeys.indexOf(key) : freeLanes.findIndex((entry) => entry.key === key);
    if (lane < 0) return;
    event.preventDefault();
    if (!event.repeat) press(screen, lane, "k" + event.code);
  });
  window.addEventListener("keyup", (event) => lift("k" + event.code));
  window.addEventListener("blur", () => {
    if (session?.mode === "gioca" && session.paused === null) pause();
    else for (const key of inputs.keys()) lift(key);
  });
  document.addEventListener("visibilitychange", () => {
    if (!document.hidden) checkVersion();
    else if (session) pause();
    else if (inputs.size || loading) {
      reset();
      refresh();
    }
  });
  window.addEventListener("pageshow", checkVersion);
  window.addEventListener("storage", (event) => {
    if (event.key === recordsKey || event.key === legacyRecordsKey || event.key === null) {
      records = readRecords();
      legacyRecords = readRecords(legacyRecordsKey);
      updateRecordDisplay();
      renderLibrary();
    }
    if (event.key !== libraryKey && event.key !== null) return;
    const saved = readLibrary();
    if (saved) syncLibrary(saved);
  });

  selectSong(library[0]);
  route();
  prepareOffline();
  const resizeObserver = new ResizeObserver(() => {
    resizeGame();
    resize(listenField);
    render();
  });
  resizeObserver.observe(gameField.canvas);
  resizeObserver.observe($("pads"));
  resizeObserver.observe(listenField.canvas);
})();
