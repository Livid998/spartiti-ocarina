"use strict";

function OcarinaHeroEditor({ onSave, onPreview }) {
  const { melodyIntervals, noteName } = OcarinaMidi;
  const { makeTrack } = OcarinaHeroMusic;
  const $ = (id) => document.getElementById(id);
  const title = $("editor-title");
  const tempo = $("editor-bpm");
  const pitch = $("editor-pitch");
  const duration = $("editor-duration");
  const timeline = $("editor-events");
  const status = $("editor-status");
  let resolution = 96;
  let events = [];
  let selected = -1;
  let editingId;

  pitch.replaceChildren(new Option("Pausa", ""), ...Array.from({ length: 128 }, (_, note) =>
    new Option(noteName(note), String(note))));

  function showError(message) {
    status.textContent = message;
    status.classList.toggle("is-error", Boolean(message));
  }

  function load(item) {
    editingId = item?.id;
    resolution = item?.ticksPerBeat ?? 96;
    const part = item?.parts[0];
    const intervals = part ? melodyIntervals(part.notes).intervals : [];
    events = intervals.map(({ note, start, end }) => ({ pitch: note?.pitch ?? null, ticks: end - start }));
    const tail = (part?.endTick ?? 0) - (intervals.at(-1)?.end ?? 0);
    if (tail > 0) events.push({ pitch: null, ticks: tail });
    selected = -1;
    $("editor-heading").textContent = editingId ? "Modifica spartito" : "Nuovo spartito";
    title.value = item?.title ?? "";
    const initialTempo = item?.tempoChanges.filter(({ tick }) => tick === 0).at(-1)?.microseconds;
    tempo.value = initialTempo ? Math.round(60000000 / initialTempo) : 100;
    pitch.value = "60";
    duration.value = "1";
    showError("");
    render();
  }

  function formatBeats(ticks) {
    return String(Math.round(ticks / resolution * 10000) / 10000);
  }

  function updateControls() {
    $("editor-preview").disabled = pitch.value === "";
    $("editor-apply").disabled = selected < 0;
    $("editor-remove").disabled = selected < 0;
    $("editor-save").disabled = !events.some((event) => event.pitch !== null);
  }

  function render(focus = false) {
    const buttons = [];
    const rows = events.map((event, index) => {
      const row = document.createElement("li");
      const button = document.createElement("button");
      const length = formatBeats(event.ticks);
      button.type = "button";
      button.className = "editor-event button secondary";
      button.setAttribute("aria-label", `${index + 1}. ${noteName(event.pitch)}, ${length} battiti`);
      button.setAttribute("aria-pressed", String(selected === index));
      const name = document.createElement("span");
      name.textContent = noteName(event.pitch);
      const beats = document.createElement("small");
      beats.textContent = length;
      button.append(name, beats);
      button.addEventListener("click", () => selectEvent(index, true));
      buttons.push(button);
      row.append(button);
      return row;
    });
    timeline.replaceChildren(...rows);
    $("editor-empty").hidden = events.length > 0;
    const total = events.reduce((ticks, event) => ticks + event.ticks, 0);
    $("editor-length").textContent = total ? `${formatBeats(total)} battiti` : "";
    updateControls();
    const current = buttons[selected];
    if (current) {
      if (focus) current.focus({ preventScroll: true });
      current.scrollIntoView({ block: "nearest", inline: "nearest" });
    }
  }

  function selectEvent(index, focus = false) {
    selected = events[index] ? index : -1;
    const event = events[selected];
    if (event) {
      pitch.value = event.pitch ?? "";
      duration.value = formatBeats(event.ticks);
    }
    showError("");
    render(focus);
  }

  function readEvent(asRest) {
    const ticks = Math.round(Number(duration.value) * resolution);
    if (!Number.isSafeInteger(ticks) || ticks < 1) {
      showError("Inserisci una durata positiva in battiti.");
      return null;
    }
    return { pitch: asRest || pitch.value === "" ? null : Number(pitch.value), ticks };
  }

  function addEvent(asRest) {
    const event = readEvent(asRest);
    if (!event) return;
    const index = selected < 0 ? events.length : selected + 1;
    events.splice(index, 0, event);
    selectEvent(index);
  }

  $("editor-add").addEventListener("click", () => addEvent(false));
  $("editor-rest").addEventListener("click", () => addEvent(true));
  $("editor-apply").addEventListener("click", () => {
    const event = readEvent(false);
    if (!event || selected < 0) return;
    events[selected] = event;
    selectEvent(selected);
  });
  $("editor-remove").addEventListener("click", () => {
    if (selected < 0) return;
    events.splice(selected, 1);
    selectEvent(Math.min(selected, events.length - 1));
  });
  pitch.addEventListener("change", updateControls);
  $("editor-preview").addEventListener("click", async () => {
    try {
      showError("");
      await onPreview(Number(pitch.value));
    } catch (error) {
      showError(error.message || "Audio non disponibile.");
    }
  });
  $("score-editor").addEventListener("submit", (event) => {
    event.preventDefault();
    const name = title.value.trim();
    if (!name) {
      showError("Dai un titolo allo spartito.");
      title.focus();
      return;
    }
    const bpm = Number(tempo.value);
    if (!Number.isSafeInteger(bpm) || bpm <= 0 || bpm > 60000000) {
      showError("Inserisci un tempo intero maggiore di zero.");
      tempo.focus();
      return;
    }
    if (!events.some((entry) => entry.pitch !== null)) return;
    const track = makeTrack(events.map((entry) => [entry.pitch, entry.ticks / resolution]), resolution);
    editingId = onSave({
      id: editingId,
      title: name,
      author: "Creato nell’editor",
      palette: "verde",
      ticksPerBeat: resolution,
      tempoChanges: [{ tick: 0, microseconds: Math.round(60000000 / bpm) }],
      parts: [track],
    });
  });

  load();
  return { load };
}
