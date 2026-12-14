"use strict";

function OcarinaHeroEditor({ onSave, onTry, onPlay, onPreview, onStop, now }) {
  const { melodyIntervals, noteName } = OcarinaMidi;
  const { tempoTimeline, validMeter } = OcarinaHeroMusic;
  const $ = (id) => document.getElementById(id);
  const form = $("score-editor");
  const title = $("editor-title");
  const tempo = $("editor-bpm");
  const meter = $("editor-meter");
  const properties = $("editor-properties");
  const noteTools = $("editor-note-tools");
  const listen = $("editor-play");
  const listenIcon = $("editor-play-icon");
  const listenLabel = $("editor-play-label");
  const zoom = $("editor-zoom");
  const pitch = $("editor-pitch");
  const duration = $("editor-duration-value");
  const scroll = $("editor-roll-scroll");
  const roll = $("editor-roll");
  const ruler = $("editor-ruler");
  const grid = $("editor-grid");
  const mark = $("editor-cursor-line");
  const playhead = $("editor-playhead");
  const shelf = $("editor-blocks");
  const status = $("editor-status");
  const barsPerPage = 8;
  const quarterWidth = 42;
  const zoomLevels = [.75, 1, 1.5, 2, 3];
  const rowHeight = 30;
  const draftPrefix = "ocarinaHero.editorDraft.v2.";
  const maxDurationBeats = 32768;
  const beatFormatter = new Intl.NumberFormat("it-IT", { maximumFractionDigits: 7, useGrouping: false });
  const positionFormatter = new Intl.NumberFormat("it-IT", { maximumFractionDigits: 2, useGrouping: false });
  const durationButtons = [...form.querySelectorAll("[data-duration]")];
  const undoStack = [];
  const redoStack = [];
  let state;
  let view;
  let draftKey;
  let nextId = 0;
  let draftDirty = false;
  let draftSaved = false;
  let persistTimer;
  let playbackToken = 0;
  let audioFrame = 0;
  let playing = false;
  let playbackOrigin;
  let interaction;
  let lastDrag;

  zoom.replaceChildren(...zoomLevels.map((level) => new Option(level * 100 + "%", String(level))));
  const rests = document.createElement("div");
  rests.className = "editor-rests";
  rests.setAttribute("aria-hidden", "true");
  grid.prepend(rests);
  const draftBadge = document.createElement("span");
  draftBadge.className = "editor-draft-state";
  draftBadge.setAttribute("role", "status");
  $("editor-status").before(draftBadge);
  const navigator = document.createElement("div");
  navigator.className = "editor-note-navigation";
  navigator.setAttribute("role", "group");
  navigator.setAttribute("aria-label", "Selezione e posizione della nota");
  function editorButton(label, text, artwork, action) {
    const button = document.createElement("button");
    button.type = "button";
    button.className = "button secondary";
    button.setAttribute("aria-label", label);
    button.title = label;
    const icon = document.createElement("img");
    icon.src = "assets/kit/pictograms/" + artwork + ".webp";
    icon.alt = "";
    icon.draggable = false;
    button.append(icon, text);
    button.addEventListener("click", action);
    navigator.append(button);
    return button;
  }
  const previous = editorButton("Seleziona la nota precedente", "Nota prec.", "chevron-left", () => selectNeighbor(-1));
  const following = editorButton("Seleziona la nota successiva", "Nota succ.", "chevron-right", () => selectNeighbor(1));
  const left = editorButton("Sposta la nota a sinistra", "Sposta indietro", "chevron-left", () => nudge(-1));
  const right = editorButton("Sposta la nota a destra", "Sposta avanti", "chevron-right", () => nudge(1));
  $("editor-note-actions").before(navigator);

  pitch.replaceChildren(...Array.from({ length: 128 }, (_, note) => new Option(noteName(note), String(note))));
  $("editor-pitches").replaceChildren(...Array.from({ length: 128 }, (_, row) => {
    const note = 127 - row;
    const label = document.createElement("span");
    label.textContent = noteName(note);
    label.classList.toggle("editor-octave", note % 12 === 0);
    return label;
  }));
  roll.style.setProperty("--row-height", rowHeight + "px");

  function message(text, error = false) {
    status.textContent = text;
    status.classList.toggle("is-error", error);
  }

  function barTicks() {
    const [beats, unit] = state.meter;
    return Math.max(1, Math.round(state.ticksPerBeat * beats * 4 / unit));
  }

  function pageTicks() {
    return barTicks() * barsPerPage;
  }

  function step() {
    return Math.max(1, Math.round(state.ticksPerBeat / 4));
  }

  function snap(tick) {
    const subdivision = Math.round(tick * 4 / state.ticksPerBeat);
    return Math.max(0, Math.round(subdivision * state.ticksPerBeat / 4));
  }

  function pixels(ticks) {
    return ticks * quarterWidth * view.zoom / state.ticksPerBeat;
  }

  function ticksAtWidth(width) {
    return width * state.ticksPerBeat / (quarterWidth * view.zoom);
  }

  function selectedNote() {
    return view.selected === null ? null : state.notes.find(({ id }) => id === view.selected);
  }

  function displayedBpm() {
    const microseconds = state.tempoChanges.findLast(({ tick }) => tick === 0)?.microseconds ?? 500000;
    return Math.round(6000000000 / microseconds) / 100;
  }

  function clearDraft() {
    clearTimeout(persistTimer);
    draftDirty = false;
    draftSaved = false;
    draftBadge.textContent = "";
    try { localStorage.removeItem(draftKey); } catch {}
  }

  function persist() {
    clearTimeout(persistTimer);
    if (!draftDirty) return;
    try {
      localStorage.setItem(draftKey, JSON.stringify({
        state: { ...state, title: title.value.trim() },
        view,
        tempo: tempo.value,
      }));
      draftDirty = false;
      draftSaved = true;
      draftBadge.textContent = "Bozza salvata sul dispositivo";
      draftBadge.classList.remove("is-error");
    } catch {
      draftBadge.textContent = "La bozza è aperta in questa sessione. Il salvataggio locale è fallito.";
      draftBadge.classList.add("is-error");
    }
  }

  function schedulePersist() {
    if (!draftDirty || playing) return;
    clearTimeout(persistTimer);
    persistTimer = setTimeout(persist, 220);
  }

  function trackView() {
    if (draftSaved && !playing) draftDirty = true;
    schedulePersist();
  }

  function readDraft() {
    try {
      const saved = JSON.parse(localStorage.getItem(draftKey) ?? "null");
      const document = saved?.state;
      if (typeof document?.title !== "string" || typeof document.author !== "string" ||
          !Number.isSafeInteger(document.ticksPerBeat) || document.ticksPerBeat < 1 ||
          !validMeter(document.meter) || !Array.isArray(document.notes) || !Array.isArray(document.tempoChanges) ||
          !Number.isSafeInteger(document.endTick) || document.endTick < 0 ||
          !document.tempoChanges.every(({ tick, microseconds }) => Number.isSafeInteger(tick) && tick >= 0 &&
            Number.isSafeInteger(microseconds) && microseconds > 0) ||
          !document.notes.every(({ id, pitch, start, end }, index) =>
            Number.isSafeInteger(id) && Number.isInteger(pitch) && pitch >= 0 && pitch < 128 &&
            Number.isSafeInteger(start) && start >= (document.notes[index - 1]?.end ?? 0) &&
            Number.isSafeInteger(end) && end > start && end <= document.endTick)) return null;
      return saved;
    } catch {
      return null;
    }
  }

  function load(item, { copy = false, part = item?.parts[0], choice = "0" } = {}) {
    if (state) {
      stop();
      persist();
    }
    $("editor-heading").textContent = copy ? "Copia dello spartito" : item ? "Modifica spartito" : "Nuovo spartito";
    draftKey = draftPrefix + (item ? (copy ? "copy:" + item.id + ":" + choice : item.id) : "new");
    const tempoChanges = part?.tempoChanges ?? item?.tempoChanges ?? [{ tick: 0, microseconds: 600000 }];
    const partMeter = part?.meter ?? item?.meter;
    const notes = part ? melodyIntervals(part.notes).intervals
      .filter(({ note }) => note)
      .map(({ note, start, end }, index) => ({ id: index + 1, start: Math.round(start),
        end: Math.max(Math.round(start) + 1, Math.round(end)), pitch: note.pitch })) : [];
    const initial = {
      id: copy ? undefined : item?.id,
      title: item ? item.title + (copy ? (item.movements ? " · " + part.label : "") + " · copia" : "") : "",
      author: item?.author ?? "Creato nell’editor",
      palette: item?.palette ?? "verde",
      ticksPerBeat: part?.ticksPerBeat ?? item?.ticksPerBeat ?? 96,
      tempoChanges,
      meter: validMeter(partMeter) ? partMeter : [4, 4],
      source: part?.source ?? item?.source,
      attribution: part?.attribution ?? item?.attribution,
      license: part?.license ?? item?.license,
      licenseName: part?.licenseName ?? item?.licenseName,
      notes,
      endTick: Math.max(Math.round(part?.endTick ?? 0), notes.at(-1)?.end ?? 0),
    };
    const saved = readDraft();
    state = saved ? { ...initial, ...saved.state, id: initial.id } : initial;
    properties.open = false;
    noteTools.open = false;
    draftDirty = false;
    draftSaved = Boolean(saved);
    draftBadge.textContent = saved ? "Bozza salvata sul dispositivo" : "";
    draftBadge.classList.remove("is-error");
    nextId = state.notes.reduce((high, { id }) => Math.max(high, id), 0);
    const first = state.notes[0];
    view = { tick: Math.max(0, Number(saved?.view?.tick) || 0), pitch: first?.pitch ?? 60,
      duration: 1, page: 0, selected: null, x: 0,
      zoom: zoomLevels.includes(saved?.view?.zoom) ? saved.view.zoom : 1,
      y: Math.max(0, (127 - (first?.pitch ?? 60) - 2) * rowHeight) };
    for (const key of ["pitch", "duration", "page", "x", "y"]) {
      const value = saved?.view?.[key];
      if (Number.isFinite(value) && value >= 0) view[key] = value;
    }
    view.pitch = Math.min(127, Math.round(view.pitch));
    view.page = Math.min(Math.floor(view.page), lastPage());
    if (state.notes.some(({ id }) => id === saved?.view?.selected)) view.selected = saved.view.selected;
    undoStack.length = redoStack.length = 0;
    message(saved ? "Bozza ripristinata" : "");
    updateDetails();
    if (saved && typeof saved.tempo === "string" && saved.tempo.length <= 20) tempo.value = saved.tempo;
    render();
  }

  function lastPage() {
    return Math.floor(state.endTick / pageTicks()) + 1;
  }

  function enter() {
    render();
    scroll.scrollLeft = view.x;
    scroll.scrollTop = view.y;
  }

  function updateDetails() {
    title.value = state.title;
    tempo.value = String(displayedBpm());
    const signature = state.meter.join("/");
    if (![...meter.options].some(({ value }) => value === signature)) meter.add(new Option(signature, signature));
    meter.value = signature;
    $("editor-variable-tempo").hidden = !state.tempoChanges.some(({ tick }) => tick > 0);
  }

  function snapshot() {
    return { state, view: { ...view } };
  }

  function commit(changes, nextView = {}) {
    stop();
    draftDirty = true;
    undoStack.push(snapshot());
    if (undoStack.length > 40) undoStack.shift();
    redoStack.length = 0;
    state = { ...state, ...changes };
    Object.assign(view, nextView);
    message("");
    render();
    schedulePersist();
  }

  function restore(from, to) {
    const item = from.pop();
    if (!item) return;
    stop();
    to.push(snapshot());
    ({ state, view } = item);
    draftDirty = true;
    message("");
    updateDetails();
    enter();
    schedulePersist();
  }

  function marker(element, tick) {
    const first = view.page * pageTicks();
    element.hidden = tick < first || tick > first + pageTicks();
    element.style.left = pixels(tick - first) + "px";
  }

  function renderRests(pageStart, pageEnd) {
    const ranges = [];
    let tick = pageStart;
    function gap(until) {
      if (until - tick < step()) return;
      const span = document.createElement("span");
      span.style.left = pixels(tick - pageStart) + "px";
      span.style.width = pixels(until - tick) + "px";
      ranges.push(span);
    }
    for (const { start, end } of state.notes) {
      if (start >= pageEnd) break;
      if (end <= pageStart) continue;
      gap(start);
      tick = end;
    }
    gap(Math.min(pageEnd, state.endTick));
    rests.replaceChildren(...ranges);
  }

  function render() {
    const pageStart = view.page * pageTicks();
    const pageEnd = pageStart + pageTicks();
    const selected = selectedNote();
    scroll.style.setProperty("--roll-width", pixels(pageTicks()) + "px");
    roll.style.setProperty("--beat-width", pixels(state.ticksPerBeat * 4 / state.meter[1]) + "px");
    roll.style.setProperty("--bar-width", pixels(barTicks()) + "px");
    renderRests(pageStart, pageEnd);
    ruler.replaceChildren(...Array.from({ length: barsPerPage }, (_, bar) => {
      const button = document.createElement("button");
      button.type = "button";
      button.dataset.tick = String(pageStart + bar * barTicks());
      const number = view.page * barsPerPage + bar + 1;
      button.textContent = number;
      button.setAttribute("aria-label", `Vai alla battuta ${number}`);
      return button;
    }));
    const notes = [];
    for (const note of state.notes) {
      if (note.start >= pageEnd) break;
      if (note.end <= pageStart) continue;
      const button = document.createElement("button");
      button.type = "button";
      button.className = "editor-block";
      button.tabIndex = note.id === view.selected ? 0 : -1;
      button.dataset.note = String(note.id);
      button.setAttribute("aria-pressed", String(note.id === view.selected));
      button.setAttribute("aria-label", noteName(note.pitch) + ", " + timeLabel(note.start));
      button.textContent = noteName(note.pitch);
      button.style.left = pixels(Math.max(note.start, pageStart) - pageStart) + "px";
      button.style.top = (127 - note.pitch) * rowHeight + "px";
      const width = Math.max(2, pixels(Math.min(note.end, pageEnd) - Math.max(note.start, pageStart)));
      button.style.width = width + "px";
      if (note.id === view.selected && note.end <= pageEnd && width >= 28) {
        const handle = document.createElement("span");
        handle.className = "editor-length-handle";
        handle.dataset.resize = "";
        handle.setAttribute("aria-hidden", "true");
        button.append(handle);
      }
      notes.push(button);
    }
    shelf.replaceChildren(...notes);
    marker(mark, view.tick);
    pitch.value = String(view.pitch);
    zoom.value = String(view.zoom);
    renderDuration(selected);
    for (const id of ["editor-remove", "editor-lower", "editor-raise", "editor-shorten", "editor-lengthen", "editor-duplicate"]) {
      $(id).disabled = !selected;
    }
    left.disabled = !selected || selected.start === 0;
    right.disabled = !selected;
    previous.disabled = !neighbor(-1);
    following.disabled = !neighbor(1);
    $("editor-undo").disabled = !undoStack.length;
    $("editor-redo").disabled = !redoStack.length;
    $("editor-prev").disabled = view.page === 0;
    $("editor-next").disabled = view.page >= lastPage();
    $("editor-page").textContent = `${view.page * barsPerPage + 1}–${(view.page + 1) * barsPerPage}`;
    const canPlay = state.notes.some(({ end }) => end > view.tick);
    $("editor-play").disabled = !playing && !canPlay;
    $("editor-try").disabled = !canPlay;
    $("editor-save").disabled = !state.notes.length;
    $("editor-cursor").textContent = timeLabel(view.tick) + " · " + noteName(view.pitch);
    $("editor-note-tools-label").textContent = selected ? "Modifica " + noteName(selected.pitch) : "Altezza e durata";
    $("editor-properties-label").textContent = state.title ? state.title + " · " + displayedBpm() + " BPM · " + state.meter.join("/")
      : "Titolo, tempo e metro";
  }

  function timeLabel(tick) {
    const offset = tick % barTicks();
    const unit = state.ticksPerBeat * 4 / state.meter[1];
    return "Battuta " + (Math.floor(tick / barTicks()) + 1) + " · " +
      positionFormatter.format(1 + offset / unit);
  }

  function navigate(tick = view.tick, note = view.pitch) {
    view.tick = Math.max(0, Math.min(tick, (lastPage() + 1) * pageTicks() - 1));
    view.pitch = Math.min(127, Math.max(0, note));
    const page = Math.floor(view.tick / pageTicks());
    if (page !== view.page) {
      view.page = page;
      scroll.scrollLeft = view.x = 0;
    }
    render();
    const x = pixels(view.tick - view.page * pageTicks());
    const rulerHeight = ruler.offsetHeight;
    const y = (127 - view.pitch) * rowHeight;
    if (x < scroll.scrollLeft || x > scroll.scrollLeft + scroll.clientWidth - 90) scroll.scrollLeft = x;
    if (y < scroll.scrollTop || y + rulerHeight + rowHeight > scroll.scrollTop + scroll.clientHeight) {
      const availableHalf = Math.max(0, (scroll.clientHeight - rulerHeight - rowHeight) / 2);
      scroll.scrollTop = Math.max(0, y - Math.floor(availableHalf / rowHeight) * rowHeight);
    }
    trackView();
  }

  function select(id, focus = false) {
    const note = state.notes.find((entry) => entry.id === id);
    if (!note) return;
    stop();
    view.selected = note.id;
    message("");
    navigate(note.start, note.pitch);
    if (focus) shelf.querySelector(`[data-note="${id}"]`)?.focus({ preventScroll: true });
  }

  function neighbor(direction) {
    const note = selectedNote();
    const tick = note?.start ?? view.tick;
    if (direction < 0) return state.notes.findLast(({ start }) => start < tick);
    return state.notes.find(({ start }) => note ? start > tick : start >= tick);
  }

  function selectNeighbor(direction) {
    const target = neighbor(direction);
    if (!target) return;
    select(target.id);
    audition(target.pitch);
  }

  function nudge(direction) {
    const note = selectedNote();
    if (!note) return;
    moveSelected(Math.max(0, note.start + direction * step()), note.pitch);
  }

  function overlaps(note) {
    return state.notes.some(({ id, start, end }) => id !== note.id && start < note.end && end > note.start);
  }

  function replace(note, nextView) {
    if (overlaps(note)) {
      message("Qui suona già una nota. Scegli un altro punto.", true);
      return;
    }
    const notes = state.notes.filter(({ id }) => id !== note.id);
    notes.push(note);
    notes.sort((a, b) => a.start - b.start);
    const tail = state.endTick > (state.notes.at(-1)?.end ?? 0) ? state.endTick : 0;
    commit({ notes, endTick: Math.max(tail, notes.at(-1).end) }, nextView);
    return true;
  }

  function add(tick, tone, length = Math.max(1, Math.round(state.ticksPerBeat * view.duration))) {
    const next = state.notes.find(({ start }) => start > tick);
    const note = { id: ++nextId, pitch: tone, start: tick, end: Math.min(tick + length, next?.start ?? Infinity) };
    if (replace(note, { selected: note.id, tick, pitch: tone })) {
      navigate(tick, tone);
      audition(tone);
    }
  }

  function remove(asRest) {
    const note = selectedNote();
    if (!note && !asRest) return;
    if (asRest && !note && state.notes.some(({ start, end }) => start <= view.tick && end > view.tick)) {
      message("Seleziona la nota per trasformarla in pausa.", true);
      return;
    }
    const next = state.notes.find(({ start }) => start > view.tick);
    const end = note?.end ?? Math.min(view.tick + Math.max(1, Math.round(state.ticksPerBeat * view.duration)),
      next?.start ?? Infinity);
    const notes = note ? state.notes.filter(({ id }) => id !== note.id) : state.notes;
    const tail = asRest ? Math.max(state.endTick, end)
      : state.endTick > (state.notes.at(-1)?.end ?? 0) ? state.endTick : 0;
    commit({ notes, endTick: Math.max(tail, notes.at(-1)?.end ?? 0) }, { selected: null, tick: asRest ? end : view.tick });
    navigate();
  }

  function renderDuration(note = selectedNote()) {
    const ticks = note ? note.end - note.start : Math.round(view.duration * state.ticksPerBeat);
    const beats = ticks / state.ticksPerBeat;
    const formatted = beatFormatter.format(beats);
    duration.value = formatted === "0" ? String(beats) : formatted;
    for (const button of durationButtons) {
      button.setAttribute("aria-pressed", String(Number(button.dataset.duration) === beats));
    }
  }

  function setDuration(beats) {
    const note = selectedNote();
    const tick = note?.start ?? view.tick;
    const limit = Math.max(maxDurationBeats, (note ? note.end - tick : 0) / state.ticksPerBeat);
    const length = Math.max(1, Math.round(state.ticksPerBeat * beats));
    if (!(beats > 0) || beats > limit || !Number.isSafeInteger(tick + length)) {
      renderDuration(note);
      message(beats > limit ? `La durata massima è di ${beatFormatter.format(limit)} battiti.` : "Inserisci una durata positiva.", true);
      return;
    }
    const nextView = { duration: length / state.ticksPerBeat };
    if (note) {
      const next = state.notes.find(({ start }) => start > tick);
      const end = Math.min(tick + length, next?.start ?? Infinity);
      if (end !== note.end) {
        replace({ ...note, end }, nextView);
        return;
      }
    }
    Object.assign(view, nextView);
    draftDirty = true;
    message("");
    renderDuration(note);
    schedulePersist();
  }

  function moveSelected(tick, tone, end) {
    const note = selectedNote();
    if (!note || tick < 0 || tone < 0 || tone > 127) return;
    if (tick === note.start && tone === note.pitch && (end === undefined || end === note.end)) return;
    if (replace({ ...note, start: tick, end: end ?? tick + note.end - note.start, pitch: tone },
      { tick, pitch: tone })) {
      navigate(tick, tone);
      if (tone !== note.pitch) audition(tone);
    }
  }

  function stop() {
    playbackToken++;
    cancelAnimationFrame(audioFrame);
    onStop();
    playing = false;
    if (playbackOrigin) {
      const { page, x, y } = playbackOrigin;
      playbackOrigin = undefined;
      Object.assign(view, { page, x, y });
      scroll.scrollLeft = x;
      scroll.scrollTop = y;
    }
    playhead.hidden = true;
    updatePlaybackControl(false);
  }

  function updatePlaybackControl(active) {
    const label = active ? "Ferma ascolto" : "Ascolta da qui";
    const icon = active ? "stop" : "play";
    listenLabel.textContent = listen.title = label;
    listenIcon.src = "assets/kit/pictograms/" + icon + ".webp";
  }

  function leave() {
    stop();
    view.x = scroll.scrollLeft;
    view.y = scroll.scrollTop;
    persist();
  }

  async function audition(tone) {
    if (playing) return;
    const token = ++playbackToken;
    try {
      if (await onPlay([tone]) && token === playbackToken) onPreview(tone, now(), .30);
    } catch {
      if (token === playbackToken) message("Audio non disponibile.", true);
    }
  }

  async function play() {
    if (playing) {
      stop();
      render();
      return;
    }
    const notes = state.notes.filter(({ end }) => end > view.tick);
    if (!notes.length || !commitFields()) return;
    const token = ++playbackToken;
    try {
      if (!(await onPlay(notes.map(({ pitch }) => pitch))) || token !== playbackToken) return;
      const { secondsAt, tickAt } = tempoTimeline(state.ticksPerBeat, state.tempoChanges);
      const from = secondsAt(view.tick);
      const duration = secondsAt(state.endTick) - from;
      const start = now() + .04;
      let next = 0;
      playbackOrigin = { page: view.page, x: scroll.scrollLeft, y: scroll.scrollTop };
      playing = true;
      updatePlaybackControl(true);
      function frame() {
        if (token !== playbackToken) return;
        const time = Math.max(0, now() - start);
        while (next < notes.length && secondsAt(notes[next].start) - from <= time + .1) {
          const note = notes[next++];
          const onset = Math.max(time, secondsAt(note.start) - from);
          const length = secondsAt(note.end) - from - onset;
          if (length > 0) onPreview(note.pitch, start + onset, length);
        }
        const tick = tickAt(from + time);
        const page = Math.floor(tick / pageTicks());
        if (page !== view.page) {
          view.page = page;
          scroll.scrollLeft = 0;
          render();
        }
        marker(playhead, tick);
        const x = pixels(tick - page * pageTicks());
        if (x > scroll.scrollLeft + scroll.clientWidth - 90) scroll.scrollLeft = x - 100;
        if (time < duration) audioFrame = requestAnimationFrame(frame);
        else {
          stop();
          navigate();
        }
      }
      frame();
    } catch {
      if (token === playbackToken) {
        stop();
        message("Audio non disponibile.", true);
      }
    }
  }

  function commitFields() {
    const bpm = Number(tempo.value);
    const microseconds = Math.round(60000000 / bpm);
    if (!(bpm > 0) || !Number.isSafeInteger(microseconds) || microseconds < 1) {
      message("Inserisci un tempo positivo.", true);
      properties.open = true;
      tempo.focus();
      return false;
    }
    const name = title.value.trim();
    const changes = {};
    if (name !== state.title) changes.title = name;
    if (bpm !== displayedBpm()) {
      changes.tempoChanges = [{ tick: 0, microseconds }, ...state.tempoChanges.filter(({ tick }) => tick > 0)];
    }
    const signature = meter.value.split("/").map(Number);
    if (validMeter(signature) && signature.join("/") !== state.meter.join("/")) changes.meter = signature;
    if (Object.keys(changes).length) {
      commit(changes);
      navigate();
    }
    return true;
  }

  function score() {
    return {
      id: state.id, title: state.title || "Bozza", author: state.author, palette: state.palette,
      ticksPerBeat: state.ticksPerBeat, tempoChanges: state.tempoChanges, meter: state.meter,
      source: state.source, attribution: state.attribution, license: state.license, licenseName: state.licenseName,
      parts: [{ label: "Melodia", endTick: state.endTick,
        notes: state.notes.map(({ pitch, start, end }) => ({ pitch, start, end })) }],
    };
  }

  function position(x, y) {
    const rect = grid.getBoundingClientRect();
    return { tick: snap(view.page * pageTicks() + ticksAtWidth(x - rect.left)),
      tone: Math.max(0, Math.min(127, 127 - Math.floor((y - rect.top) / rowHeight))) };
  }

  function dragTarget({ note, resizing, x, y }, event) {
    const shift = ticksAtWidth(event.clientX - x);
    if (resizing) {
      const next = state.notes.find(({ start }) => start > note.start);
      const limit = Math.max(note.start + maxDurationBeats * state.ticksPerBeat, note.end);
      return { ...note, end: Math.min(Math.max(note.start + 1, snap(note.end + shift)), next?.start ?? limit, limit) };
    }
    const start = Math.max(0, snap(note.start + shift));
    const pitch = Math.min(127, Math.max(0, note.pitch - Math.round((event.clientY - y) / rowHeight)));
    return { ...note, start, end: start + note.end - note.start, pitch };
  }

  scroll.addEventListener("scroll", () => {
    if (!scroll.clientWidth || playing) return;
    view.x = scroll.scrollLeft;
    view.y = scroll.scrollTop;
    trackView();
  });
  ruler.addEventListener("click", (event) => {
    const button = event.target.closest("[data-tick]");
    if (!button) return;
    stop();
    view.selected = null;
    navigate(Number(button.dataset.tick));
  });
  grid.addEventListener("click", (event) => {
    if (lastDrag && event.detail > 0 && performance.now() < lastDrag.until &&
        Math.hypot(event.clientX - lastDrag.x, event.clientY - lastDrag.y) < 14) return;
    const button = event.target.closest("[data-note]");
    if (button) {
      select(Number(button.dataset.note), true);
      audition(view.pitch);
    } else {
      const { tick, tone } = position(event.clientX, event.clientY);
      add(tick, tone);
    }
  });
  grid.addEventListener("pointerdown", (event) => {
    if (!interaction) lastDrag = undefined;
    const button = event.target.closest("[data-note]");
    if (!button || event.button !== 0 || interaction) return;
    const note = state.notes.find(({ id }) => id === Number(button.dataset.note));
    if (!note) return;
    if (playing) stop();
    interaction = {
      button, note, resizing: Boolean(event.target.closest("[data-resize]")), width: button.style.width,
      pointer: event.pointerId,
      x: event.clientX, y: event.clientY, moved: false,
    };
    button.setPointerCapture(event.pointerId);
  });
  grid.addEventListener("pointermove", (event) => {
    if (interaction?.pointer !== event.pointerId) return;
    const { button, note, resizing, x, y } = interaction;
    const dx = event.clientX - x;
    const dy = event.clientY - y;
    interaction.moved ||= (resizing ? Math.abs(dx) : Math.hypot(dx, dy)) >= 6;
    if (!interaction.moved) return;
    const target = dragTarget(interaction, event);
    const pageStart = view.page * pageTicks();
    const left = Math.max(pageStart, target.start);
    const end = Math.min(pageStart + pageTicks(), target.end);
    const px = pixels(left - Math.max(pageStart, note.start));
    const py = (note.pitch - target.pitch) * rowHeight;
    button.dataset.drag = overlaps(target) ? "blocked" : "moving";
    button.style.transform = `translate(${px}px,${py}px)`;
    button.style.width = Math.max(2, pixels(end - left)) + "px";
  });
  for (const type of ["pointerup", "pointercancel", "lostpointercapture"]) {
    grid.addEventListener(type, (event) => {
      if (interaction?.pointer !== event.pointerId) return;
      const drag = interaction;
      const { button, note, moved, resizing, width } = drag;
      interaction = null;
      delete button.dataset.drag;
      button.style.transform = "";
      button.style.width = width;
      if (type !== "pointerup" || !moved) return;
      lastDrag = { x: event.clientX, y: event.clientY, until: performance.now() + 180 };
      const target = dragTarget(drag, event);
      view.selected = note.id;
      if (resizing) {
        setDuration((target.end - note.start) / state.ticksPerBeat);
        render();
        return;
      }
      moveSelected(target.start, target.pitch);
    });
  }
  grid.addEventListener("keydown", (event) => {
    const id = Number(event.target.closest("[data-note]")?.dataset.note);
    const note = state.notes.find((entry) => entry.id === id);
    if (["ArrowLeft", "ArrowRight", "ArrowUp", "ArrowDown"].includes(event.key)) {
      event.preventDefault();
      const dt = event.key === "ArrowLeft" ? -step() : event.key === "ArrowRight" ? step() : 0;
      const dp = event.key === "ArrowUp" ? 1 : event.key === "ArrowDown" ? -1 : 0;
      if (note) {
        view.selected = note.id;
        moveSelected(note.start + dt, note.pitch + dp);
        shelf.querySelector(`[data-note="${note.id}"]`)?.focus({ preventScroll: true });
      } else {
        view.selected = null;
        navigate(view.tick + dt, view.pitch + dp);
      }
    } else if (event.key === "Enter" && !note) {
      event.preventDefault();
      const current = state.notes.find(({ start, end }) => start <= view.tick && end > view.tick);
      if (current) select(current.id, true);
      else add(view.tick, view.pitch);
    } else if (event.key === "Delete" && note) {
      event.preventDefault();
      view.selected = note.id;
      remove(false);
      grid.focus({ preventScroll: true });
    }
  });
  form.addEventListener("keydown", (event) => {
    const drawer = event.target.closest("details[open]");
    if (event.key === "Escape" && (drawer === properties || drawer === noteTools)) {
      drawer.open = false;
      drawer.querySelector("summary").focus();
      return;
    }
    if (!(event.metaKey || event.ctrlKey) || event.target.matches("input, textarea, select")) return;
    const key = event.key.toLowerCase();
    if (key !== "z" && key !== "y") return;
    event.preventDefault();
    if (key === "y" || event.shiftKey) restore(redoStack, undoStack);
    else restore(undoStack, redoStack);
  });
  for (const field of [title, tempo, meter]) field.addEventListener("change", commitFields);
  zoom.addEventListener("change", () => {
    const value = Number(zoom.value);
    if (!zoomLevels.includes(value)) return;
    stop();
    const left = ticksAtWidth(scroll.scrollLeft);
    view.zoom = value;
    render();
    scroll.scrollLeft = view.x = pixels(left);
    trackView();
  });
  for (const field of [title, tempo]) field.addEventListener("input", () => {
    draftDirty = true;
    schedulePersist();
  });
  window.addEventListener("pagehide", persist);
  document.addEventListener("visibilitychange", () => {
    if (document.visibilityState === "hidden") persist();
  });
  for (const [id, delta] of [["editor-prev", -1], ["editor-next", 1]]) {
    $(id).addEventListener("click", () => {
      stop();
      view.selected = null;
      navigate((view.page + delta) * pageTicks());
    });
  }
  duration.addEventListener("change", () => {
    const value = duration.value.trim();
    const fraction = /^(\d+)\s*\/\s*(\d+)$/.exec(value);
    const decimal = /^(?:\d+(?:[.,]\d*)?|[.,]\d+)(?:e[+-]?\d+)?$/i.test(value);
    setDuration(fraction ? Number(fraction[1]) / Number(fraction[2]) : decimal ? Number(value.replace(",", ".")) : NaN);
  });
  duration.addEventListener("keydown", (event) => {
    if (event.key !== "Enter") return;
    event.preventDefault();
    duration.blur();
  });
  for (const button of durationButtons) button.addEventListener("click", () => setDuration(Number(button.dataset.duration)));
  for (const [id, delta] of [["editor-lower", -1], ["editor-raise", 1]]) {
    $(id).addEventListener("click", () => {
      const note = selectedNote();
      if (note) moveSelected(note.start, note.pitch + delta);
    });
  }
  pitch.addEventListener("change", () => {
    const note = selectedNote();
    const tone = Number(pitch.value);
    if (note) moveSelected(note.start, tone);
    else {
      navigate(view.tick, tone);
      audition(tone);
    }
  });
  $("editor-add").addEventListener("click", () => add(selectedNote()?.end ?? view.tick, view.pitch));
  $("editor-duplicate").addEventListener("click", () => {
    const note = selectedNote();
    if (note) add(note.end, note.pitch, note.end - note.start);
  });
  for (const [id, delta] of [["editor-shorten", -1], ["editor-lengthen", 1]]) {
    $(id).addEventListener("click", () => {
      const note = selectedNote();
      if (note) setDuration(Math.max(1, note.end - note.start + delta * step()) / state.ticksPerBeat);
    });
  }
  $("editor-rest").addEventListener("click", () => remove(true));
  $("editor-remove").addEventListener("click", () => remove(false));
  $("editor-undo").addEventListener("click", () => restore(undoStack, redoStack));
  $("editor-redo").addEventListener("click", () => restore(redoStack, undoStack));
  $("editor-play").addEventListener("click", play);
  $("editor-try").addEventListener("click", () => {
    if (!commitFields()) return;
    const from = state.notes.find(({ end }) => end > view.tick);
    if (!from) return;
    stop();
    persist();
    onTry(score(), { from: from.start, until: (Math.floor(from.start / barTicks()) + 2) * barTicks() });
  });
  form.addEventListener("submit", (event) => {
    event.preventDefault();
    if (!commitFields()) return;
    if (!state.title) {
      message("Dai un titolo allo spartito.", true);
      properties.open = true;
      title.focus();
      return;
    }
    if (!state.notes.length) return;
    stop();
    const id = onSave(score());
    if (!id) {
      persist();
      message(draftSaved && !draftDirty
        ? "Lo spartito non è stato aggiunto a Brani. La bozza è salvata su questo dispositivo."
        : "Lo spartito non è stato aggiunto a Brani. Tieni aperto l’editor e riprova a salvare.", true);
      return;
    }
    clearDraft();
    draftKey = draftPrefix + id;
    state = { ...state, id };
  });

  load();
  return { load, enter, leave, stop };
}
