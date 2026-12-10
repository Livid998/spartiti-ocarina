"use strict";

const OcarinaHeroEnsemblePlay = (({ tempoTimeline }) => {
  const ticksPerBeat = 480;
  const beatsPerBar = 3;
  const ticks = (beats) => Math.round(beats * ticksPerBeat);
  const barTick = (bar) => ticks(bar * beatsPerBar);
  const harpSourceId = "danza-dei-korogu";
  const accordionSourceId = "valzer-di-vetro";
  const lanternSourceId = "lanterna-lago";
  const rehearsalSourceId = "corde-del-vento";
  const legacyMixedId = "danza-dei-korogu-duetto";
  const legacyAccordionId = "valzer-di-vetro-ensemble";
  const mixedId = legacyMixedId + "-completo";
  const accordionId = legacyAccordionId + "-completo";
  const lanternId = lanternSourceId + "-ensemble";
  const harpRehearsalId = rehearsalSourceId + "-arpa";
  const harpPassages = [[8, 16], [24, 32]];
  const accordionPassages = [[4, 12], [16, 20]];
  const lanternPassages = [[5, 10], [15, 20]];
  const lanternStrings = [60, 62, 64, 65, 67, 69];
  // Keep the theme's first pitch at every entry. The harp answers the longer
  // tones with connected strings, leaving a breath at the ocarina's returns.
  const lanternFigures = new Map([
    [16, [64, 65, 67, 65]],
    [20, [67, 65, 64]],
    [24, [64, 65, 67, 65]],
    [46, [67, 65, 64, 62]],
    [50, [64, 65, 67, 65]],
    [54, [62, 64, 65, 64]],
    [57, [62, 60, 62, 64]],
  ]);
  const rehearsalStrings = [
    0, 1, 2, 3, 4, 3,
    2, 3, 5, 4, 1,
    2, 3, 4, 3, 2, 1,
    0, 1, 2, 1, 0,
  ];
  const melodyPads = [0, 1, 2, 3, 4, 5];
  const fastestSpeed = 1.15;
  const tapGap = .15;
  const slideGap = .10;

  const harpExercise = [
    [[0, 60, 0], [1, 64, 1], [2, 67, 2]],
    [[0, 65, 3], [1, 69, 4], [2, 72, 5]],
    [[0, 60, 0], [.5, 64, 1], [1, 67, 2, .8], [2, 64, 1]],
    [[0, 72, 5], [.5, 69, 4], [1, 65, 3, .8], [2, 69, 4]],
    [[0, 60, 0], [.5, 64, 1], [1, 67, 2, .8], [2, 69, 4]],
    [[0, 65, 3], [.5, 69, 4], [1, 72, 5, .8], [2, 69, 4]],
    [[0, 67, 2], [.5, 64, 1], [1, 60, 0, .8], [2, 64, 1]],
    [[0, 60, 0], [.5, 64, 1], [1, 67, 2, 1.5]],
  ];

  // The left thumb enters first in the first four measures. The later paired
  // downbeats score independently, one sounded note per actual contact.
  const accordionExercise = [
    [[0, 48, 0, .65], [1, 64, 3, .77], [2, 67, 4, .77]],
    [[0, 53, 1, .65], [1, 69, 5, .77], [2, 67, 4, .77]],
    [[0, 55, 2, .65], [1, 67, 4, .77], [2, 69, 5, .77]],
    [[0, 48, 0, .65], [1, 67, 4, .77], [2, 64, 3, .77]],
    [[0, 53, 1, .65], [0, 69, 5, .77], [1, 67, 4, .77], [2, 64, 3, .77]],
    [[0, 48, 0, .65], [1, 64, 3, .77], [2, 67, 4, .77]],
    [[0, 55, 2, .65], [0, 67, 4, .77], [1, 69, 5, .77], [2, 67, 4, .77]],
    [[0, 48, 0, .65], [0, 64, 3, 1.25], [2, 67, 4, .65]],
  ];

  const voicedChords = {
    G: [43, 55, 59, 62], C: [48, 55, 60, 64], Am: [45, 57, 60, 64], F: [41, 53, 57, 60],
  };

  // The downbeats come from the chamber backing in concert-scores.js.
  const accordionBasses = [[45, 48, 41, 45, 45, 48, 52, 45], [45, 52, 50, 52]];
  const bassLanes = { 41: 1, 45: 0, 48: 1, 50: 1, 52: 2 };
  const trebleLanes = { 64: 3, 65: 4, 67: 5, 69: 3, 71: 4, 72: 5, 74: 3, 76: 4, 79: 5, 81: 3 };

  function placedNotes(bars, firstBar = 0, bassPulses = false) {
    return bars.flatMap((rows, bar) => rows.map(([beat, pitch, fixedPad, duration = .42]) => {
      const start = barTick(firstBar + bar) + ticks(beat);
      return { pitch, start, end: start + ticks(duration), fixedPad,
        ...(bassPulses && fixedPad < 3 ? { pulse: true } : {}) };
    }));
  }

  function score({ id, title, author, label, bpm, notes, sections, bars, polyphonic = false }) {
    return {
      id, title, author, category: "originali", ticksPerBeat, meter: [3, 4],
      tempoChanges: [{ tick: 0, microseconds: Math.round(60000000 / bpm) }],
      parts: [{ label, endTick: barTick(bars), notes, sections, polyphonic }],
    };
  }

  function insidePassage(bar, passages) {
    return passages.some(([from, until]) => bar >= from && bar < until);
  }

  function ensembleScore(source, id, label, family, passages, notes, polyphonic = false) {
    const ticksPerBar = beatsPerBar * source.ticksPerBeat;
    const [entrance] = passages[0];
    const sections = [{ fromTick: 0, family: "ocarina" }, ...passages.flatMap(([from, until]) => [
      { fromTick: from * ticksPerBar, family }, { fromTick: until * ticksPerBar, family: "ocarina" },
    ])];
    const previewBars = family === "fisarmonica" ? 4 : 3;
    const preview = { fromTick: (entrance - 1) * ticksPerBar, untilTick: (entrance + previewBars) * ticksPerBar };
    return {
      ...source, id, meter: [3, 4],
      parts: [{ ...source.parts[0], label, notes, sections, preview, polyphonic }],
    };
  }

  function mixedSong(source) {
    if (source?.id !== harpSourceId || !source.parts?.[0]?.notes?.length || !source.ticksPerBeat) return null;
    const ppq = source.ticksPerBeat;
    const { secondsAt } = tempoTimeline(ppq, source.tempoChanges);
    const previousByThumb = [];
    let previous;
    const notes = source.parts[0].notes.map((note, index, line) => {
      const time = secondsAt(note.start) / fastestSpeed;
      const before = line[index - 1];
      const after = line[index + 1];
      const closeAttack = (other) => other && Math.abs(time - secondsAt(other.start) / fastestSpeed) < tapGap;
      const harp = insidePassage(note.start / (ppq * beatsPerBar), harpPassages);
      if (!harp && !closeAttack(before) && !closeAttack(after)) {
        previousByThumb.length = 0;
        previous = undefined;
        return note;
      }
      let preferred = Math.min(5, Math.max(0, Math.floor((note.pitch - 74) / 2)));
      if (previous) {
        // Give nearby melodic steps a glide whenever the thumb can reach it.
        const direction = Math.sign(note.pitch - previous.pitch);
        const adjacent = previous.pad + direction;
        if (time - previous.time < .57 && direction && Math.floor(previous.pad / 3) === Math.floor(adjacent / 3)) preferred = adjacent;
      }
      // Check both thumbs, since a hand returns two attacks later in a fast run.
      // Adjacent strings can glide at a pace that would make repeated taps cramped.
      const canReach = (pad) => {
        const prior = previousByThumb[Math.floor(pad / 3)];
        const needed = prior && Math.abs(pad - prior.pad) === 1 ? slideGap : tapGap;
        return !prior || time - prior.time >= needed - 1e-6;
      };
      const candidates = [preferred, 5 - preferred, ...melodyPads];
      const fixedPad = candidates.find(canReach) ?? preferred;
      previous = { pad: fixedPad, pitch: note.pitch, time };
      previousByThumb[Math.floor(fixedPad / 3)] = previous;
      return { ...note, fixedPad };
    });
    return ensembleScore(source, mixedId, "Ensemble completo · Ocarina e arpa", "arpa", harpPassages, notes);
  }

  function accordionSong(source) {
    if (source?.id !== accordionSourceId || !source.parts?.[0]?.notes?.length || !source.ticksPerBeat) return null;
    const ppq = source.ticksPerBeat;
    const ticksPerBar = ppq * beatsPerBar;
    const melody = source.parts[0].notes.map((note) => !insidePassage(note.start / ticksPerBar, accordionPassages)
      ? note : { ...note, fixedPad: trebleLanes[note.pitch] ?? 3 + note.pitch % 3 });
    const bass = accordionPassages.flatMap(([from], passage) => accordionBasses[passage].map((pitch, bar) => {
      const start = (from + bar) * ticksPerBar;
      return { pitch, start, end: start + Math.round(ppq * .62), fixedPad: bassLanes[pitch], pulse: true };
    }));
    const notes = [...melody, ...bass].sort((a, b) => a.start - b.start || a.pitch - b.pitch);
    return ensembleScore(source, accordionId, "Ensemble completo · Ocarina e fisarmonica", "fisarmonica", accordionPassages, notes, true);
  }

  function lanternSong(source) {
    if (source?.id !== lanternSourceId || !source.parts?.[0]?.notes?.length || !source.ticksPerBeat) return null;
    const ppq = source.ticksPerBeat;
    const notes = source.parts[0].notes.flatMap((note) => {
      const beat = note.start / ppq;
      if (!insidePassage(beat / beatsPerBar, lanternPassages)) return [note];
      const figure = lanternFigures.get(beat);
      if (!figure || figure[0] !== note.pitch || note.end - note.start < figure.length * ppq / 2) {
        const fixedPad = lanternStrings.indexOf(note.pitch);
        return [fixedPad < 0 ? note : { ...note, fixedPad }];
      }
      return figure.map((pitch, index) => {
        const start = note.start + index * ppq / 2;
        const end = index === figure.length - 1 ? note.end : start + ppq / 2;
        return { pitch, start, end, fixedPad: lanternStrings.indexOf(pitch) };
      });
    });
    return ensembleScore(source, lanternId, "Ensemble · Ocarina e arpa", "arpa", lanternPassages, notes);
  }

  function harpRehearsal(source) {
    const part = source?.parts?.[0];
    if (source?.id !== rehearsalSourceId || part?.notes?.length !== rehearsalStrings.length) return null;
    const notes = part.notes.map((note, index) => ({ ...note, fixedPad: rehearsalStrings[index] }));
    return { ...source, id: harpRehearsalId, parts: [{ ...part, label: "Studio d’arpa",
      notes, sections: [{ fromTick: 0, family: "arpa" }] }] };
  }

  const trials = {
    arpa: score({
      id: "prova-arpa-lago", title: "Le corde del lago", author: "Ocarina Hero", label: "Prova dell’arpa", bpm: 96,
      notes: placedNotes(harpExercise), sections: [{ fromTick: 0, family: "arpa" }], bars: harpExercise.length,
    }),
    fisarmonica: score({
      id: "prova-fisarmonica-festa", title: "Il valzer della festa", author: "Ocarina Hero", label: "Prova della fisarmonica", bpm: 96,
      notes: placedNotes(accordionExercise, 0, true), sections: [{ fromTick: 0, family: "fisarmonica" }],
      bars: accordionExercise.length, polyphonic: true,
    }),
  };

  function waltzBacking(chords, role, gain, beat, length) {
    return chords.map((chord, bar) => [barTick(bar) + ticks(beat), ticks(length), role, gain,
      ...(role === "B" ? voicedChords[chord].slice(0, 1) : voicedChords[chord].slice(1))]);
  }

  const backing = {
    [trials.arpa.id]: waltzBacking(["C", "F", "C", "F", "Am", "F", "C", "C"], "B", .67, 0, 1.8),
    [trials.fisarmonica.id]: waltzBacking(["C", "F", "G", "C", "F", "C", "G", "C"], "S", .35, 1, 1.65),
  };

  function backingFor(songId, concertScores, harmonicScores, ppq) {
    const ticksPerBar = ppq * beatsPerBar;
    if (songId === mixedId) {
      return harmonicScores[harpSourceId + ":0"].map((row) => {
        const [tick, length, role, gain, ...pitches] = row;
        // Keep the chamber arrangement's offbeats and let the first inner
        // voice bow the harmony while the player takes over the plucked lead.
        return role === "P" && tick % ticksPerBar === ppq && insidePassage(tick / ticksPerBar, harpPassages)
          ? [tick, length, "S", gain * .78, ...pitches] : row;
      });
    }
    if (songId === accordionId) {
      return concertScores[accordionSourceId + ":0"].flatMap(([tick, length, role, ...pitches]) => {
        if (role !== "B" || !insidePassage(tick / ticksPerBar, accordionPassages)) return [[tick, length, role, 1, ...pitches]];
        // Leave the downbeat to the player's bass button. Higher inner
        // pulses preserve the written arpeggio through the accordion parts.
        const beat = tick % ticksPerBar / ppq;
        if (!beat) return [];
        const upper = pitches.map((pitch) => pitch < 53 ? pitch + 12 : pitch);
        return [[tick, length, "P", .77, ...upper]];
      });
    }
    if (songId === lanternId || songId === harpRehearsalId) {
      const source = songId === lanternId ? lanternSourceId : rehearsalSourceId;
      return harmonicScores[source + ":0"].map((row) => {
        const [tick, length, role, gain, ...pitches] = row;
        const harp = songId === harpRehearsalId || insidePassage(tick / ticksPerBar, lanternPassages);
        if (!harp || role !== "P") return row;
        // Move the chamber responses below the played strings in this edition.
        return [tick, length, role, gain * .65, ...pitches.map((pitch) => pitch >= 60 ? pitch - 12 : pitch)];
      });
    }
    return backing[songId];
  }

  function sectionAt(chart, seconds) {
    const sections = chart.sections;
    if (sections?.length) {
      for (let index = sections.length - 1; index > 0; index--) {
        if (seconds >= sections[index].start) return sections[index];
      }
      return sections[0];
    }
    return null;
  }

  return {
    mixedId, legacyMixedId, mixedSong, accordionSourceId, accordionId, legacyAccordionId, accordionSong,
    lanternSourceId, lanternSong, harpRehearsal, trials, backingFor, sectionAt,
  };
})(typeof module === "object" ? require("./music.js") : OcarinaHeroMusic);

if (typeof module === "object") module.exports = OcarinaHeroEnsemblePlay;
