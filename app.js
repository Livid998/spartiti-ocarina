"use strict";

const byId = (id) => document.getElementById(id);
const { readMidi, toMelody, noteName, voicePlan, demoMidi } = OcarinaMidi;
const number = new Intl.NumberFormat("it-IT", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
const speech = window.speechSynthesis;
const editorCommands = {
  plus: "Tap Aggiungi",
  raise: "Tap Alza",
  lower: "Tap Abbassa",
  shorter: "Tap Accorcia",
  longer: "Tap Allunga",
  pause: "Tap Pausa",
};
const clipNames = new Map(Object.values(editorCommands).map((text) => [text.toLowerCase(), text.slice(4).toLowerCase()]));
const voiceRecordings = new Map();
const canRecord = Boolean(navigator.mediaDevices?.getUserMedia && window.MediaRecorder);
let title = "";
let midi;
let events = [];
let fileRequest = 0;
let listening;
let speaking = false;
let voiceRun = 0;
let nextCommand;
let voiceMedia;
let voiceObjectUrl;
let capture;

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
  if (capture) return;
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

function currentVoicePlan() {
  const phrase = events.slice(0, Number(byId("voice-limit").value));
  const playable = phrase.length && phrase.every(({ pitch, steps }) =>
    (pitch === null || (pitch >= 48 && pitch <= 84)) && steps <= 16
  );
  const needsLengthCalibration = phrase.some(({ steps }) => steps !== 4);
  byId("new-length").disabled = !needsLengthCalibration;
  const plus = byId("plus").value.trim();
  const calibrated = plus && byId("new-pitch").value &&
    (!needsLengthCalibration || byId("new-length").value);
  if (!phrase.length) return { message: "Carica una traccia con almeno una nota." };
  if (!playable) return { message: "La prova vocale usa l’estensione da Do3 a Do6 e durate fino a 4 s." };
  if (!calibrated) return { message: "Completa le impostazioni dei comandi per questa sequenza." };

  const words = { ...editorCommands, plus };
  const commands = voicePlan(phrase, {
    copyPitch: byId("new-pitch").value === "copy",
    copyLength: byId("new-length").value === "copy",
  }).map((action) => words[action]);
  return { commands, target: phrase.map(({ pitch }) => noteName(pitch)).join(" · ") };
}

function canPlayCommand(mode, command) {
  if (mode === "synthetic") return Boolean(speech);
  if (mode === "recorded") return voiceRecordings.has(command);
  return clipNames.has(command.toLowerCase());
}

function refreshVoiceButtons() {
  const { commands, target, message } = currentVoicePlan();
  const mode = byId("voice-source").value;
  const recorded = mode === "recorded";
  const testCommand = byId("test-command").value;
  const busy = speaking || Boolean(capture);
  const ready = commands?.every((command) => canPlayCommand(mode, command));
  const preview = byId("voice-preview");
  preview.textContent = message ?? `${commands.length} comandi · Sequenza attesa: ${target}.`;
  if (commands && !ready && !recorded && mode !== "synthetic") {
    preview.textContent = "Per un comando personalizzato, usa la tua registrazione o la voce del browser.";
  }
  byId("run-voice").disabled = busy || !ready;
  byId("test-voice").disabled = busy || !canPlayCommand(mode, testCommand);
  byId("stop-voice").disabled = !speaking;
  for (const id of ["voice-source", "voice-limit", "command-gap", "test-command"]) byId(id).disabled = busy;
  byId("voice-recordings").hidden = !recorded;
  if (recorded) {
    renderRecordings([...new Set([testCommand, ...(commands ?? [])])]);
    if (!canRecord) byId("recording-status").textContent = "Apri la pagina HTTPS in un browser con accesso al microfono.";
  }
}

function renderRecordings(commands) {
  const container = byId("recording-controls");
  const focusedCommand = document.activeElement?.dataset.recording;
  const buttons = commands.map((command) => {
    const button = document.createElement("button");
    const active = capture?.command === command;
    button.type = "button";
    button.dataset.recording = command;
    button.textContent = active
      ? `Ferma «${command}»`
      : `${voiceRecordings.has(command) ? "Registra di nuovo" : "Registra"} «${command}»`;
    button.disabled = !canRecord || speaking || Boolean(capture && (!active || capture.recorder?.state !== "recording"));
    button.addEventListener("click", () => {
      if (capture?.command === command) capture.recorder.stop();
      else recordCommand(command);
    });
    return button;
  });
  container.replaceChildren(...buttons);
  buttons.find((button) => !button.disabled && button.dataset.recording === focusedCommand)?.focus();
}

async function recordCommand(command) {
  const status = byId("recording-status");
  const request = { command };
  capture = request;
  let stream;
  let deadline;
  let failed = false;
  const chunks = [];
  stopListening();
  status.textContent = "Apertura del microfono…";
  refreshVoiceButtons();
  try {
    stream = await navigator.mediaDevices.getUserMedia({ audio: true });
    const recorder = new MediaRecorder(stream);
    request.recorder = recorder;
    recorder.ondataavailable = ({ data }) => {
      if (data.size) chunks.push(data);
    };
    recorder.onerror = () => { failed = true; };
    recorder.onstop = () => {
      clearTimeout(deadline);
      stream.getTracks().forEach((track) => track.stop());
      const clip = new Blob(chunks, { type: recorder.mimeType });
      if (!failed && clip.size) {
        voiceRecordings.set(command, clip);
        status.textContent = `Registrato «${command}».`;
      } else {
        status.textContent = "La registrazione è vuota o non è riuscita. Riprova.";
      }
      capture = null;
      refreshVoiceButtons();
    };
    recorder.start();
    status.textContent = `Di’ «${command}», poi premi Ferma.`;
    deadline = setTimeout(() => {
      if (recorder.state === "recording") recorder.stop();
    }, 5000);
    refreshVoiceButtons();
  } catch (error) {
    stream?.getTracks().forEach((track) => track.stop());
    status.textContent = error.name === "NotAllowedError"
      ? "Consenti l’accesso al microfono nel browser e riprova."
      : "Il microfono non è disponibile. Verifica che il computer abbia un microfono attivo.";
    capture = null;
    refreshVoiceButtons();
  }
}

function stopSpeaking(message) {
  if (!speaking) return;
  voiceRun++;
  clearTimeout(nextCommand);
  speaking = false;
  if (voiceMedia) {
    voiceMedia.onended = null;
    voiceMedia.onerror = null;
    voiceMedia.pause();
    voiceMedia.removeAttribute("src");
    voiceMedia.load();
    voiceMedia = null;
    if (voiceObjectUrl) URL.revokeObjectURL(voiceObjectUrl);
    voiceObjectUrl = null;
  } else {
    speech?.cancel();
  }
  byId("voice-status").textContent = message ?? "";
  refreshVoiceButtons();
}

function playCommands(commands, completion) {
  stopListening();
  const mode = byId("voice-source").value;
  const delay = Number(byId("command-gap").value);
  const generated = mode === "sara" || mode === "nicola";
  const media = mode === "synthetic" ? null : new Audio();
  const voice = media ? null : speech.getVoices().find((item) => item.lang.toLowerCase().startsWith("it") && item.localService);
  const run = ++voiceRun;
  voiceMedia = media;
  speaking = true;
  refreshVoiceButtons();

  function play(index) {
    if (run !== voiceRun) return;
    if (index >= commands.length) {
      stopSpeaking(completion);
      return;
    }
    const command = commands[index];
    const next = () => {
      if (run !== voiceRun) return;
      if (index === commands.length - 1) stopSpeaking(completion);
      else nextCommand = setTimeout(() => play(index + 1), delay);
    };
    const failed = () => {
      if (run === voiceRun) stopSpeaking(`Il browser non ha potuto riprodurre «${command}».`);
    };
    byId("voice-status").textContent = `${index + 1}/${commands.length} · ${command}`;
    if (media) {
      if (!generated) {
        if (voiceObjectUrl) URL.revokeObjectURL(voiceObjectUrl);
        voiceObjectUrl = URL.createObjectURL(voiceRecordings.get(command));
      }
      media.onended = next;
      media.onerror = failed;
      media.src = generated ? `voice/${mode}-${clipNames.get(command.toLowerCase())}.wav` : voiceObjectUrl;
      media.play().catch(failed);
    } else {
      const utterance = new SpeechSynthesisUtterance(command);
      utterance.lang = "it-IT";
      if (voice) utterance.voice = voice;
      utterance.rate = 0.9;
      utterance.onend = next;
      utterance.onerror = failed;
      speech.speak(utterance);
    }
  }

  play(0);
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
for (const id of ["voice-source", "voice-limit", "test-command"]) {
  byId(id).addEventListener("change", () => {
    byId("voice-status").textContent = "";
    refreshVoiceButtons();
  });
}
byId("listen").addEventListener("click", listen);
byId("export").addEventListener("click", exportCsv);
byId("test-voice").addEventListener("click", () => {
  const command = byId("test-command").value;
  playCommands([command], "Verifica la modifica su iPhone. Per la sequenza, riparti da un solo Do.");
});
byId("stop-voice").addEventListener("click", () => stopSpeaking("Prova interrotta."));
byId("run-voice").addEventListener("click", () => {
  const { commands, target } = currentVoicePlan();
  if (commands) playCommands(commands, `Controlla sull’iPhone la sequenza ${target}.`);
});

loadDemo();
