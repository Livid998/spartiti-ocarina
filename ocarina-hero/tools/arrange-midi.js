"use strict";

const fs = require("node:fs");
const path = require("node:path");
const { randomUUID } = require("node:crypto");
const { readMidi, melodyIntervals } = require("../../midi.js");
const { validScore } = require("../music.js");

function notesBetween(notes, from, to) {
  let first = 0;
  let last = notes.length;
  while (first < last) {
    const middle = Math.floor((first + last) / 2);
    if (notes[middle].end <= from) first = middle + 1;
    else last = middle;
  }
  const clipped = [];
  for (let index = first; index < notes.length && notes[index].start < to; index++) {
    const { pitch, start, end } = notes[index];
    clipped.push({ pitch, start: Math.max(from, start), end: Math.min(to, end) });
  }
  return clipped;
}

function arrangeMidi(midi, settings) {
  const tracks = midi.parts.map((part) => melodyIntervals(part.notes).intervals
    .filter(({ note }) => note)
    .map(({ note, start, end }) => ({ pitch: note.pitch, start, end })));
  const endTick = tracks.reduce((end, notes) => Math.max(end, notes.at(-1)?.end ?? 0), 0);
  const defaultTrack = Math.max(0, midi.parts.findIndex(({ label }) => /melodia|melody|lead|soprano|ocarina|oboe|violino|violin/i.test(label)));
  const sections = settings.sections ?? [{ tracks: settings.tracks ?? [defaultTrack] }];
  const minimumGap = (settings.minimumGapBeats ?? 2) * midi.ticksPerBeat;
  if (!Number.isFinite(minimumGap) || minimumGap < 0) throw new Error("Durata minima delle pause non valida.");

  const notes = [];
  let previousEnd = 0;
  for (const section of sections) {
    const from = section.from ?? previousEnd;
    const to = section.to ?? endTick;
    const selected = section.tracks ?? settings.tracks ?? [defaultTrack];
    if (!Number.isFinite(from) || !Number.isFinite(to) || from < previousEnd || to <= from || to > endTick ||
        !Array.isArray(selected) || !selected.length || selected.some((index) => !Number.isInteger(index) || !tracks[index])) {
      throw new Error("Ogni sezione richiede un intervallo valido e le tracce melodiche, in ordine di priorità.");
    }

    const [main, ...alternatives] = selected;
    const primary = notesBetween(tracks[main], from, to);
    const pitchShift = section.transpose ?? settings.transpose ?? 0;
    if (!Number.isInteger(pitchShift)) throw new Error("La trasposizione deve essere espressa in semitoni interi.");
    const append = (note) => notes.push({ ...note, pitch: note.pitch + pitchShift });
    const fillGap = (start, end) => {
      if (end <= start || end - start < minimumGap) return;
      for (const index of alternatives) {
        const phrase = notesBetween(tracks[index], start, end);
        if (!phrase.length) continue;
        for (const note of phrase) append(note);
        break;
      }
    };

    let cursor = from;
    for (const note of primary) {
      fillGap(cursor, note.start);
      append(note);
      cursor = note.end;
    }
    fillGap(cursor, to);
    previousEnd = to;
  }

  const score = {
    id: settings.id,
    title: settings.title,
    author: settings.author ?? "Arrangiamento per ocarina",
    palette: settings.palette ?? "verde",
    ...(settings.source ? { source: settings.source } : {}),
    ticksPerBeat: midi.ticksPerBeat,
    tempoChanges: midi.tempoChanges,
    parts: [{ label: "Melodia", notes, endTick: previousEnd }],
  };
  if (!validScore(score)) throw new Error("Lo spartito deve avere un titolo e almeno una nota nell’estensione MIDI.");
  return score;
}

function writeAtomically(destination, body) {
  const temporary = `${destination}.${randomUUID()}.tmp`;
  try {
    fs.writeFileSync(temporary, body, { encoding: "utf8", flag: "wx" });
    fs.renameSync(temporary, destination);
  } finally {
    if (fs.existsSync(temporary)) fs.rmSync(temporary);
  }
}

function saveScore(score, destination) {
  writeAtomically(destination, JSON.stringify(score, null, 2) + "\n");
}

function installScore(score) {
  const destination = path.join(__dirname, "..", "base-scores.js");
  const lockPath = `${destination}.lock`;
  const lock = fs.openSync(lockPath, "wx");
  try {
    delete require.cache[require.resolve(destination)];
    const collection = new Map(require(destination).map((stored) => [stored.id, stored]));
    collection.set(score.id, score);
    const data = JSON.stringify([...collection.values()], null, 2);
    writeAtomically(destination, `"use strict";\n\nconst OcarinaHeroBaseScores = ${data};\n\n` +
      `if (typeof module === "object") module.exports = OcarinaHeroBaseScores;\n`);
  } finally {
    fs.closeSync(lock);
    fs.rmSync(lockPath);
  }
}

if (require.main === module) {
  try {
    const [input, recipe, output] = process.argv.slice(2);
    if (!input || !recipe || !output || (output !== "--base" && !output.endsWith(".ocarina.json"))) {
      throw new Error("Uso: node arrange-midi.js brano.mid arrangiamento.json brano.ocarina.json|--base");
    }
    const buffer = fs.readFileSync(input);
    const midi = readMidi(buffer.buffer.slice(buffer.byteOffset, buffer.byteOffset + buffer.byteLength));
    const score = arrangeMidi(midi, JSON.parse(fs.readFileSync(recipe, "utf8")));
    if (output === "--base") installScore(score);
    else saveScore(score, output);
    process.stdout.write(`${score.title} · ${score.parts[0].notes.length} note\n`);
  } catch (error) {
    process.stderr.write(error.message + "\n");
    process.exitCode = 1;
  }
}

module.exports = { arrangeMidi, saveScore, installScore };
