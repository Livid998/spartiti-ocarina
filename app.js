"use strict";

const byId = (id) => document.getElementById(id);
const { readMidi, toMelody, noteName, voicePlan, demoMidi } = OcarinaMidi;
const number = new Intl.NumberFormat("it-IT", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
const speech = window.speechSynthesis;
let title = "";
let midi;
let events = [];
let fileRequest = 0;
let listening;
let speaking = false;
let voiceRun = 0;
let nextCommand;

function command(steps) {
  if (steps === 4) return "Durata base";
  const action = steps < 4 ? "Accorcia" : "Allunga";
  return `${action} ×${Math.abs(steps - 4)}`;
}

function showFileStatus(message, error = false) {
  byId("file-status").textContent = message;
  byId("file-status").classList.toggle("error", error);
}

function refresh() {
  stopListening();
  stopSpeaking();
  const status = byId("conversion-status");
  status.hidden = true;
  status.classList.remove("error");
  events = [];

  if (midi) {
    try {
      const transpose = byId("transpose").valueAsNumber;
      if (!Number.isInteger(transpose) || !byId("transpose").validity.valid) {
        throw new Error("Scegli una trasposizione intera tra −24 e +24 semitoni.");
      }
      const track = midi.parts[byId("track").value];
      const melody = toMelody(track.notes, midi.ticksPerBeat, Number(byId("beat").value), transpose);
      events = melody.events;
      const messages = [];
      if (melody.polyphonic) messages.push("Nei passaggi con più voci viene usata la nota più alta.");
      if (melody.rounded) messages.push("Le durate sono state adattate ai passi dell’editor.");
      if (melody.omitted) messages.push(`Eventi troppo brevi per la griglia: ${melody.omitted}.`);
      status.textContent = messages.join(" ");
      status.hidden = messages.length === 0;
    } catch (error) {
      status.textContent = error.message;
      status.hidden = false;
      status.classList.add("error");
    }
  }

  const rows = document.createDocumentFragment();
  let noteCount = 0;
  let restCount = 0;
  let steps = 0;
  for (const [index, event] of events.entries()) {
    const row = document.createElement("tr");
    if (event.pitch === null) {
      restCount++;
      row.className = "rest";
    } else {
      noteCount++;
    }
    steps += event.steps;
    for (const text of [index + 1, noteName(event.pitch), `${number.format(event.steps / 4)} s`, command(event.steps)]) {
      const cell = document.createElement("td");
      cell.textContent = text;
      row.append(cell);
    }
    rows.append(row);
  }
  byId("sequence").replaceChildren(rows);
  byId("summary").textContent = events.length
    ? `${noteCount} note · ${restCount} pause · ${number.format(steps / 4)} s nominali`
    : "Nessuna nota da mostrare.";
  byId("listen").disabled = noteCount === 0;
  byId("export").disabled = events.length === 0;
  byId("voice-status").textContent = "";
  refreshVoiceButtons();
}

function loadMidi(buffer, name) {
  midi = readMidi(buffer);
  title = name;
  const options = midi.parts.map((part, index) => new Option(part.label, index));
  byId("track").replaceChildren(...options);
  showFileStatus(title);
  refresh();
}

function loadDemo() {
  fileRequest++;
  byId("file").value = "";
  byId("beat").value = "4";
  byId("transpose").value = "0";
  loadMidi(demoMidi(), "Inno alla gioia · primo tema, in Do");
}

function stopListening() {
  if (!listening) return;
  const { audio, timer } = listening;
  clearTimeout(timer);
  listening = null;
  audio.close().catch(() => {});
  byId("listen").textContent = "Ascolta";
}

async function listen() {
  if (listening) {
    stopListening();
    return;
  }
  stopSpeaking();
  const audio = new AudioContext();
  listening = { audio, timer: null };
  byId("listen").textContent = "Ferma anteprima";
  try {
    await audio.resume();
    if (listening?.audio !== audio) return;
    let time = audio.currentTime + 0.045;
    const deadline = time + 30;
    for (const event of events) {
      if (time >= deadline) break;
      const duration = Math.min(event.steps / 8, deadline - time);
      if (event.pitch !== null) {
        const oscillator = audio.createOscillator();
        const volume = audio.createGain();
        oscillator.type = "sine";
        oscillator.frequency.value = 440 * 2 ** ((event.pitch - 69) / 12);
        const release = time + duration * 0.9;
        volume.gain.setValueAtTime(0, time);
        volume.gain.linearRampToValueAtTime(0.18, time + Math.min(0.025, duration * 0.25));
        volume.gain.linearRampToValueAtTime(0, release);
        oscillator.connect(volume).connect(audio.destination);
        oscillator.start(time);
        oscillator.stop(time + duration);
      }
      time += duration;
    }
    listening.timer = setTimeout(stopListening, (time - audio.currentTime) * 1000 + 80);
  } catch {
    if (listening?.audio === audio) stopListening();
    const status = byId("conversion-status");
    status.hidden = false;
    status.textContent = "Il browser non ha potuto riprodurre l’anteprima.";
  }
}

function exportCsv() {
  const content = ["n;nota;durata_nominale_s;comando"];
  for (const [index, event] of events.entries()) {
    content.push([index + 1, noteName(event.pitch), number.format(event.steps / 4), command(event.steps)].join(";"));
  }
  const file = new Blob(["\uFEFF", content.join("\r\n")], { type: "text/csv;charset=utf-8" });
  const url = URL.createObjectURL(file);
  const link = document.createElement("a");
  link.href = url;
  link.download = title.replace(/\.[^.]+$/, "").replace(/[^\p{L}\p{N}-]+/gu, "-") + ".csv";
  link.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

function refreshVoiceButtons() {
  const phrase = events.slice(0, 3);
  const playable = phrase.length === 3 && phrase.every(({ pitch, steps }) =>
    pitch !== null && pitch >= 48 && pitch <= 84 && steps <= 16
  );
  const needsLengthCalibration = phrase.some(({ steps }) => steps !== 4);
  byId("new-length").disabled = !needsLengthCalibration;
  const calibrated = byId("plus").value.trim() && byId("new-pitch").value &&
    (!needsLengthCalibration || byId("new-length").value);
  const preview = byId("voice-preview");
  if (!playable) preview.textContent = "La prova richiede tre note consecutive nell’estensione da Do3 a Do6 e di durata fino a 4 s.";
  else if (!calibrated) preview.textContent = "Completa le impostazioni dei comandi per questa sequenza.";
  else preview.textContent = `Sequenza attesa: ${phrase.map(({ pitch }) => noteName(pitch)).join(" · ")}.`;
  byId("run-voice").disabled = speaking || !speech || !playable || !calibrated;
  byId("test-voice").disabled = speaking || !speech;
  byId("stop-voice").disabled = !speaking;
}

function stopSpeaking(message) {
  if (!speaking) return;
  voiceRun++;
  clearTimeout(nextCommand);
  speaking = false;
  speech.cancel();
  byId("voice-status").textContent = message ?? "";
  refreshVoiceButtons();
}

function speakCommands(commands, completion) {
  stopListening();
  const voice = speech.getVoices().find((item) => item.lang.toLowerCase().startsWith("it") && item.localService);
  const run = ++voiceRun;
  speaking = true;
  refreshVoiceButtons();

  function speak(index) {
    if (run !== voiceRun) return;
    if (index >= commands.length) {
      stopSpeaking(completion);
      return;
    }
    const utterance = new SpeechSynthesisUtterance(commands[index]);
    utterance.lang = "it-IT";
    if (voice) utterance.voice = voice;
    utterance.rate = 0.9;
    byId("voice-status").textContent = `${index + 1}/${commands.length} · ${commands[index]}`;
    utterance.onend = () => {
      if (run === voiceRun) nextCommand = setTimeout(() => speak(index + 1), 900);
    };
    utterance.onerror = () => {
      if (run === voiceRun) stopSpeaking("La voce italiana non è disponibile o non ha risposto.");
    };
    speech.speak(utterance);
  }

  speak(0);
}

byId("demo").addEventListener("click", loadDemo);
byId("file").addEventListener("change", async (event) => {
  const file = event.target.files[0];
  if (!file) return;
  const request = ++fileRequest;
  try {
    if (file.size > 2 * 1024 * 1024) throw new Error("Scegli un MIDI fino a 2 MB.");
    const buffer = await file.arrayBuffer();
    if (request === fileRequest) loadMidi(buffer, file.name);
  } catch (error) {
    if (request === fileRequest) showFileStatus(`${error.message} Brano aperto: ${title}.`, true);
  }
  if (request === fileRequest) event.target.value = "";
});
for (const id of ["track", "beat", "transpose"]) byId(id).addEventListener("change", refresh);
for (const id of ["plus", "new-pitch", "new-length"]) byId(id).addEventListener("input", refreshVoiceButtons);
byId("listen").addEventListener("click", listen);
byId("export").addEventListener("click", exportCsv);
byId("test-voice").addEventListener("click", () => speakCommands(["Tap Alza"], "Verifica che il Do sia diventato Do♯."));
byId("stop-voice").addEventListener("click", () => stopSpeaking("Prova interrotta."));
byId("run-voice").addEventListener("click", () => {
  const calibration = {
    copyPitch: byId("new-pitch").value === "copy",
    copyLength: byId("new-length").value === "copy",
  };
  const words = {
    plus: byId("plus").value.trim(),
    raise: "Tap Alza",
    lower: "Tap Abbassa",
    shorter: "Tap Accorcia",
    longer: "Tap Allunga",
  };
  const phrase = events.slice(0, 3);
  const commands = voicePlan(phrase, calibration).map((action) => words[action]);
  const target = phrase.map(({ pitch }) => noteName(pitch)).join(" · ");
  speakCommands(commands, `Controlla sull’iPhone la sequenza ${target}.`);
});

loadDemo();
