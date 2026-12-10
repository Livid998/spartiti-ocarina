"use strict";

const OcarinaHeroEnsemblePlay = (({ tempoTimeline, builtInSongs }, concert, guestScores) => {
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
    E: [40, 52, 56, 59],
  };

  // The downbeats come from the chamber backing in concert-scores.js.
  const accordionBasses = [[45, 48, 41, 45, 45, 48, 52, 45], [45, 52, 50, 52]];
  const bassLanes = { 41: 1, 45: 0, 48: 1, 50: 1, 52: 2 };
  const trebleLanes = { 64: 3, 65: 4, 67: 5, 69: 3, 71: 4, 72: 5, 74: 3, 76: 4, 79: 5, 81: 3 };
  const drumPitches = [36, 38, 42, 36, 38, 42];

  const lanternSoloFigures = new Map([
    ...lanternFigures,
    [1, [64, 65, 67, 65]], [5, [67, 65, 64, 65]], [9, [62, 64, 65, 64]],
    [12, [62, 64, 65, 67, 65, 64]], [27, [60, 62, 64, 65, 67, 64]],
    [31, [69, 67, 65, 67]], [35, [65, 67, 69, 67]], [39, [67, 65, 64, 62]],
    [42, [64, 65, 67, 69, 67, 65]], [61, [64, 65, 67, 65]], [65, [67, 65, 64, 65]],
    [69, [62, 64, 65, 64]], [72, [60, 62, 64, 67, 64, 60]],
  ]);
  const sicilienneChanges = [[0, "ocarina"], [8, "fisarmonica"], [16, "ocarina"],
    [24, "fisarmonica"], [32, "ocarina"]];
  const sicilienneBasses = new Map([
    [8, [43, 41]], [9, [52, 53]], [10, [46, 46]], [11, [38]], [12, [43, 41]],
    [13, [39, 38]], [14, [48, 38]], [15, [43]], [24, [53, 43]], [25, [51, 50]],
    [26, [53, 43]], [27, [48, 50]], [28, [53, 43]], [29, [51, 50]], [30, [53, 43]],
    [31, [48, 38]],
  ]);
  const sangreChanges = [[0, "tamburo"], [2, "ocarina"], [8, "tamburo"], [12, "ocarina"],
    [43, "tamburo"], [45, "ocarina"], [66, "tamburo"], [67, "ocarina"]];
  const sangreDrumBars = new Map([
    [0, [[0, 0], [1, 4], [2, 3], [3, 1], [3.5, 5]]],
    [1, [[0, 0], [.75, 4], [1.5, 2], [2, 3], [3, 1]]],
    [8, [[0, 0], [1.5, 4], [2, 3], [2.75, 1], [3.5, 5]]],
    [9, [[0, 0], [.75, 5], [1.5, 1], [2, 3], [3, 1]]],
    [10, [[0, 0], [1, 4], [1.5, 2], [2, 3], [3, 1], [3.5, 5]]],
    [11, [[0, 0], [.75, 4], [1.5, 2], [2, 3], [2.75, 2], [3, 5], [3.5, 1]]],
    [43, [[0, 0], [1, 4], [2, 3], [2.5, 2], [3, 5], [3.5, 1]]],
    [44, [[0, 3], [.75, 2], [1.5, 4], [2, 0], [2.5, 5], [3, 1]]],
    [66, [[0, 0], [1, 4], [1.5, 2], [2, 3], [2.75, 1], [3.5, 5]]],
  ]);
  const folliaChanges = [[0, "ocarina"], [4, "clavicembalo"], [8, "ocarina"],
    [12, "clavicembalo"], [24, "ocarina"], [28, "clavicembalo"]];
  const bachChanges = [[0, "violoncello"], [2, "ocarina"], [5, "violoncello"], [9, "ocarina"],
    [13, "violoncello"], [17, "ocarina"], [18, "violoncello"]];

  const drumExercise = [
    [[0, 36, 0], [1, 36, 3], [2, 38, 1], [3, 38, 4]],
    [[0, 36, 0], [1, 38, 4], [2, 36, 3], [3, 42, 2]],
    [[0, 36, 0], [.5, 38, 4], [1.5, 42, 2], [2, 36, 3], [3, 38, 1]],
    [[0, 36, 3], [1, 38, 1], [1.5, 42, 5], [2.5, 38, 1], [3, 36, 0]],
    [[0, 36, 0], [1, 38, 4], [2, 36, 3], [2.5, 38, 1], [3, 42, 5], [3.5, 42, 2]],
    [[0, 36, 3], [.5, 38, 1], [1, 42, 5], [1.5, 42, 2], [2.5, 36, 0], [3, 38, 4]],
    [[0, 36, 0], [.75, 38, 4], [1.5, 42, 2], [2, 36, 3], [3, 38, 1], [3.5, 42, 5]],
    [[0, 36, 0], [1, 38, 4], [1.5, 42, 2], [2, 36, 3]],
  ];
  const harpsichordExercise = [
    [[0, 45, 0], [.5, 64, 3], [1, 69, 4], [2, 72, 5]],
    [[0, 40, 1], [.5, 62, 3], [1, 68, 4], [2, 71, 5]],
    [[0, 45, 0], [0, 69, 4], [1, 72, 5], [1.5, 69, 4], [2, 64, 3]],
    [[0, 43, 2], [0, 67, 4], [1, 71, 5], [1.5, 67, 4], [2, 62, 3]],
    [[0, 41, 1], [0, 65, 3], [.5, 69, 4], [1, 72, 5], [2, 65, 3]],
    [[0, 45, 0], [0, 64, 3], [.5, 69, 4], [1, 72, 5], [2, 69, 4]],
    [[0, 40, 1], [0, 68, 4], [1, 71, 5], [1.5, 68, 4], [2, 64, 3]],
    [[0, 45, 0], [0, 69, 4], [1, 64, 3], [2, 69, 4, .9]],
  ];
  const celloExercise = [
    [[0, 55, 1, 2], [2, 57, 2, .85]],
    [[0, 59, 3, 1.85], [2, 60, 4, .85]],
    [[0, 62, 5, 1.9], [2, 60, 4, .85]],
    [[0, 59, 3, 1.4], [1.5, 57, 2, 1.3]],
    [[0, 55, 1, 2.85]],
    [[0, 60, 4, 1.4], [1.5, 59, 3, 1.3]],
    [[0, 57, 2, 1.85], [2, 54, 0, .85]],
    [[0, 55, 1, 2.9]],
  ];
  const pianoExercise = [
    [[0, 48, 0, 1.4], [1, 64, 3, .9], [2, 67, 4, .75], [3, 72, 5, .85]],
    [[0, 45, 1, 1.5], [0, 69, 4, 1.4], [2, 64, 3, .75], [3, 67, 4, .85]],
    [[0, 41, 2, 1.5], [0, 65, 3, 1.4], [2, 69, 4, .85], [3, 72, 5, .85]],
    [[0, 43, 2, 1.4], [0, 71, 5, 1.3], [2, 67, 4, .85], [3, 62, 3, .85]],
    [[0, 48, 0, 1.4], [0, 64, 3, .8], [1, 67, 4, .8], [2, 55, 2], [2.5, 72, 5, 1.3]],
    [[0, 45, 1, 1.4], [0, 69, 4, .8], [1, 64, 3, .7], [2, 57, 2], [2.5, 67, 4, 1.3]],
    [[0, 43, 2, 1.4], [0, 71, 5, .8], [1, 67, 4, .8], [2, 50, 1], [2.5, 62, 3, 1.3]],
    [[0, 48, 0, 2.5], [0, 60, 3, 2.7]],
  ];

  function placedNotes(bars, firstBar = 0, bassPulses = false, meter = beatsPerBar) {
    return bars.flatMap((rows, bar) => rows.map(([beat, pitch, fixedPad, duration = .42]) => {
      const start = ticks((firstBar + bar) * meter + beat);
      return { pitch, start, end: start + ticks(duration), fixedPad,
        ...(bassPulses && fixedPad < 3 ? { pulse: true } : {}) };
    }));
  }

  function score({ id, title, author, label, bpm, notes, sections, bars, meter = beatsPerBar, polyphonic = false }) {
    return {
      id, title, author, category: "originali", ticksPerBeat, meter: [meter, 4],
      tempoChanges: [{ tick: 0, microseconds: Math.round(60000000 / bpm) }],
      parts: [{ label, endTick: ticks(meter * bars), notes, sections, polyphonic }],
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

  function barLength({ ticksPerBeat, meter: [numerator, denominator] = [4, 4] }) {
    return ticksPerBeat * numerator * 4 / denominator;
  }

  function edition(source, id, label, changes, arrange, attribution, previewBars, polyphonic = false) {
    const part = source.parts[0];
    const bar = barLength(source);
    const sections = changes.map(([measure, family]) => ({ fromTick: measure * bar, family }));
    const preview = previewBars ? { fromTick: previewBars[0] * bar, untilTick: previewBars[1] * bar } : undefined;
    const notes = [];
    for (const [index, { fromTick, family }] of sections.entries()) {
      const end = sections[index + 1]?.fromTick ?? part.endTick;
      const phrase = part.notes.filter(({ start }) => start >= fromTick && start < end);
      notes.push(...arrange(phrase, family, fromTick, end));
    }
    return {
      ...source, id, attribution,
      parts: [{ ...part, label, sections, notes: notes.sort((a, b) => a.start - b.start || a.pitch - b.pitch),
        preview, polyphonic }],
    };
  }

  function activeFamily(changes, bar) {
    return changes.findLast(([at]) => at <= bar)[1];
  }

  function newNote(start, duration, pitch, fixedPad, pulse = false) {
    return { start, end: start + Math.round(duration), pitch, fixedPad, ...(pulse ? { pulse: true } : {}) };
  }

  function positionLead(source, notes, preferredPad, bass = [], allowLeft = false) {
    const ppq = source.ticksPerBeat;
    const { secondsAt } = tempoTimeline(ppq, source.tempoChanges);
    const priorByThumb = [];
    let bassIndex = 0;
    return notes.map((note) => {
      const start = secondsAt(note.start) / fastestSpeed;
      while (bass[bassIndex + 1]?.start <= note.start) bassIndex++;
      const previousBass = bass[bassIndex];
      const nextBass = previousBass?.start <= note.start ? bass[bassIndex + 1] : previousBass;
      const canReach = (pad, prior) => {
        if (!prior) return true;
        const distance = Math.abs(pad - prior.fixedPad);
        const before = secondsAt(prior.start) / fastestSpeed;
        const end = secondsAt(prior.end) / fastestSpeed;
        if (prior.end - prior.start >= ppq * 1.5 && end - before >= .4) {
          const release = end - Math.min(.14, (end - before) * .19);
          return start - release >= .07 + distance * .02;
        }
        return start - before >= (distance === 1 ? .12 : .168) - .000001;
      };
      const leftOpen = allowLeft && (!nextBass || secondsAt(nextBass.start) / fastestSpeed - start >= .19);
      const preferred = preferredPad(note);
      const right = [preferred, ...[3, 4, 5].filter((pad) => pad !== preferred)];
      const choices = leftOpen ? [preferred, 5 - preferred, ...right.slice(1), 1, 0, 2] : right;
      const fixedPad = choices.find((pad) => {
        const thumb = Math.floor(pad / 3);
        if (thumb === 0 && previousBass?.start <= note.start && !canReach(pad, previousBass)) return false;
        return canReach(pad, priorByThumb[thumb]);
      }) ?? preferred;
      const result = { ...note, fixedPad };
      priorByThumb[Math.floor(fixedPad / 3)] = result;
      return result;
    });
  }

  function harpSolo(source) {
    const ppq = source.ticksPerBeat;
    return edition({ ...source, meter: [3, 4] }, "lanterna-lago-arpa", "Arpa solista", [[0, "arpa"]],
      (phrase) => phrase.flatMap((note) => {
        const figure = lanternSoloFigures.get(note.start / ppq);
        if (!figure) return [{ ...note, fixedPad: lanternStrings.indexOf(note.pitch) }];
        return figure.map((pitch, index) => {
          const start = note.start + index * ppq / 2;
          return newNote(start, index + 1 < figure.length ? ppq / 2 : note.end - start,
            pitch, lanternStrings.indexOf(pitch));
        });
      }), "Ocarina Hero · Arpeggi e cadenze per arpa sulle frasi originali", [0, 5]);
  }

  function sicilienne(source) {
    const ppq = source.ticksPerBeat;
    const bar = barLength(source);
    const leftPad = { 38: 0, 39: 1, 41: 1, 43: 0, 46: 1, 48: 0, 50: 2, 51: 1, 52: 1, 53: 2 };
    return edition(source, "sicilienne-faure-ensemble", "Ocarina e fisarmonica · 6/8", sicilienneChanges,
      (phrase, family, from, until) => {
        if (family === "ocarina") return phrase;
        const melody = positionLead(source, phrase.map((note) => {
          const pitch = note.pitch < 60 ? note.pitch + 12 : note.pitch;
          return { ...note, pitch, end: Math.min(until, note.end) };
        }), ({ pitch }) => trebleLanes[pitch] ?? 3 + pitch % 3);
        const bass = [...sicilienneBasses].filter(([measure]) => measure * bar >= from && measure * bar < until)
          .flatMap(([measure, pitches]) => pitches.map((pitch, index) => {
            const start = measure * bar + ppq * index * 1.5;
            const length = measure === 11 ? 2.45 : measure === 15 ? 1.7 : .66;
            return newNote(start, ppq * length, pitch, leftPad[pitch], true);
          }));
        return [...melody, ...bass];
      }, source.attribution + " · Dialogo in 6/8 con bassi e mantice", [7, 11], true);
  }

  function sangre(source) {
    const ppq = source.ticksPerBeat;
    const bar = barLength(source);
    return edition({ ...source, meter: source.meter ?? [4, 4] }, "sangue-dei-gerudo-ensemble", "Ocarina e tamburo a cornice", sangreChanges,
      (phrase, family, from, until) => {
        if (family === "ocarina") return phrase.map((note) => ({ ...note, end: Math.min(until, note.end) }));
        return [...sangreDrumBars].filter(([measure]) => measure * bar >= from && measure * bar < until)
          .flatMap(([measure, strokes]) => strokes.map(([beat, pad]) =>
            newNote(measure * bar + ppq * beat, ppq * .24, drumPitches[pad], pad)));
      }, "Paolo Scaglia · CC BY 4.0 · Arrangiamento per ocarina, tamburo a cornice e base da camera", [7, 11]);
  }

  // The left hand receives the root and selected broken-chord notes from the
  // written accompaniment. The right normally carries the tune, with the
  // free thumb taking brief notes in the fastest ornamental passages.
  function keyboardBasses(source, piano) {
    const bar = barLength(source);
    const ppq = source.ticksPerBeat;
    return concert.backing[source.id + ":0"].filter(([tick, length, role]) => {
      if (role !== "B") return false;
      const measure = Math.floor(tick / bar);
      const beat = tick % bar / ppq;
      return beat === 0 && length >= ppq || (piano ? [2, 6, 9, 10, 12, 14].includes(measure) && beat === .5 :
        [0, 2, 4, 6, 8, 10, 12, 14, 16, 20, 24, 28].includes(measure) && beat === 1.5);
    });
  }

  function keyboardLeft(source, piano) {
    const ppq = source.ticksPerBeat;
    return keyboardBasses(source, piano).map(([start, duration, , pitch], index, rows) => {
      const gap = (rows[index + 1]?.[0] ?? Infinity) - start;
      const length = Math.min(duration, gap - ppq * .14, ppq * (piano ? 3.2 : .68));
      const pad = pitch % 12 === 9 || pitch % 12 === 0 ? 0 : pitch % 12 === 7 ? 2 : 1;
      return newNote(start, length, pitch, pad);
    });
  }

  function keyboardPhrase(source, phrase, left, piano) {
    const right = positionLead(source, phrase,
      ({ pitch }) => pitch < (piano ? 65 : 69) ? 3 : pitch >= (piano ? 71 : 72) ? 5 : 4, left, true);
    return [...right, ...left];
  }

  function keyboard(source, piano, ensemble = false) {
    const family = piano ? "pianoforte" : "clavicembalo";
    const bar = barLength(source);
    const label = piano ? "Pianoforte · Ballata" : ensemble ? "Ocarina e clavicembalo · Tema e prima variazione" :
      "Clavicembalo · Tema e prima variazione";
    const changes = ensemble ? folliaChanges : [[0, family]];
    const id = source.id + "-" + (ensemble ? "ensemble" : family);
    const left = keyboardLeft(source, piano);
    return edition(source, id, label, changes, (phrase, active, from, until) => active !== family ? phrase :
      keyboardPhrase(source, phrase, left.filter((note) => note.start >= from && note.start < until), piano),
    source.attribution + (piano ? " · Riduzione per pianoforte e archi" :
      " · Basso di folia e diminuzioni per " + (ensemble ? "ocarina e clavicembalo" : "clavicembalo")),
    ensemble ? [3, 7] : [0, Math.min(5, source.parts[0].endTick / bar)], true);
  }

  function bach(source, ensemble = false) {
    const id = source.id + "-" + (ensemble ? "ensemble" : "violoncello");
    const changes = ensemble ? bachChanges : [[0, "violoncello"]];
    return edition(source, id, ensemble ? "Dialogo · Ocarina e violoncello" : "Cantabile · Violoncello",
      changes, (phrase, family) => phrase.map((note) => family === "violoncello" ? { ...note, pitch: note.pitch - 12 } : note),
      source.attribution + (ensemble ? " · Dialogo tra ocarina e violoncello" : " · Tema abbassato di un’ottava per l’arco"),
      ensemble ? [1, 5] : [0, 4]);
  }

  const authoredArrangements = {
    [lanternSourceId]: (source) => ({ alternatives: [harpSolo(source)] }),
    "sicilienne-faure": (source) => ({ alternatives: [sicilienne(source)] }),
    "sangue-dei-gerudo": (source) => ({ alternatives: [sangre(source)] }),
    "la-follia": (source) => ({ base: keyboard(source, false), alternatives: [keyboard(source, false, true)] }),
    "air-bach": (source) => ({ base: bach(source), alternatives: [bach(source, true)] }),
    "first-light": (source) => ({ base: keyboard(source, true), alternatives: [] }),
  };
  const catalogSources = [...builtInSongs(), ...guestScores, ...concert.songs];

  function authoredEditions(presets = catalogSources) {
    return new Map(presets.flatMap((source) => {
      const arrange = Object.hasOwn(authoredArrangements, source.id) && authoredArrangements[source.id];
      return arrange ? [[source.id, arrange(source)]] : [];
    }));
  }

  function trial(family, id, title, label, bpm, rows, meter, polyphonic = false) {
    return score({ id, title, label, bpm, author: "Ocarina Hero", notes: placedNotes(rows, 0, false, meter),
      sections: [{ fromTick: 0, family }], bars: rows.length, meter, polyphonic });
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
    tamburo: trial("tamburo", "prova-tamburo-festa", "Il passo del corteo", "Centro e bordo", 105, drumExercise, 4),
    clavicembalo: trial("clavicembalo", "prova-clavicembalo-salotto", "La chiave del salotto",
      "Accordi e arpeggi", 96, harpsichordExercise, 3, true),
    violoncello: trial("violoncello", "prova-violoncello-notturno", "Il respiro della sera",
      "Legato e cambi d’arco", 72, celloExercise, 3),
    pianoforte: trial("pianoforte", "prova-pianoforte-orchestra", "Le prime luci",
      "Accordi e passaggi fra le mani", 84, pianoExercise, 4, true),
  };

  function waltzBacking(chords, role, gain, beat, length) {
    return chords.map((chord, bar) => [barTick(bar) + ticks(beat), ticks(length), role, gain,
      ...(role === "B" ? voicedChords[chord].slice(0, 1) : voicedChords[chord].slice(1))]);
  }

  const backing = {
    [trials.arpa.id]: waltzBacking(["C", "F", "C", "F", "Am", "F", "C", "C"], "B", .67, 0, 1.8),
    [trials.fisarmonica.id]: waltzBacking(["C", "F", "G", "C", "F", "C", "G", "C"], "S", .35, 1, 1.65),
    [trials.tamburo.id]: [50, 50, 48, 48, 46, 46, 45, 50].flatMap((pitch, bar) => [
      [ticks(bar * 4), ticks(3.75), "B", .69, pitch],
      [ticks(bar * 4 + 1), ticks(1.75), "S", .52, pitch + 7, pitch + (pitch === 45 ? 16 : 15)],
    ]),
    [trials.clavicembalo.id]: waltzBacking(["Am", "E", "Am", "G", "F", "Am", "E", "Am"], "S", .57, .5, 2.15),
    [trials.violoncello.id]: waltzBacking(["G", "G", "C", "G", "G", "C", "G", "G"], "P", .64, .5, 1.25),
    [trials.pianoforte.id]: ["C", "Am", "F", "G", "C", "Am", "G", "C"].map((chord, bar) =>
      [ticks(bar * 4 + .25), ticks(3.5), "S", .51, ...voicedChords[chord].slice(1)]),
  };

  function sicilienneBacking(rows, ppq) {
    return rows.flatMap(([tick, length, role, ...pitches]) => {
      const measure = Math.floor(tick / (3 * ppq));
      const played = sicilienneBasses.get(measure);
      if (!played) return [[tick, length, role, .96, ...pitches]];
      const beat = tick / ppq % 3;
      const fromWrittenBass = (beat === .5 && pitches[0] === played[0]) || (beat === 2 && pitches[0] === played[1]);
      if (role === "B" && fromWrittenBass) return [];
      if (role === "B" && length <= ppq / 2) {
        return [[tick, length, "P", .64, ...pitches.map((pitch) => pitch < 53 ? pitch + 12 : pitch)]];
      }
      return [[tick, length, role, role === "P" ? .75 : .8, ...pitches]];
    });
  }

  function sangreBacking(rows, ppq) {
    const source = guestScores.find(({ id }) => id === "sangue-dei-gerudo");
    const bar = ppq * 4;
    const ocarinaResponses = sangreChanges.flatMap(([measure, family], index) => {
      if (family !== "tamburo") return [];
      const start = measure * bar;
      const end = sangreChanges[index + 1][0] * bar;
      return source.parts[0].notes.flatMap((note) => {
        const from = Math.max(start, note.start);
        const until = Math.min(end, note.end);
        return until > from ? [[from, until - from, "R", .95, note.pitch - 12]] : [];
      });
    });
    const drumResponses = [3, 7, 15, 19, 23, 27, 31, 35, 42, 49, 53, 57, 61, 65, 68].flatMap((measure) => [
      [bar * measure, Math.round(ppq * .3), "D", .57, 36],
      [bar * measure + ppq * 2.5, Math.round(ppq * .21), "D", .45, 38],
    ]);
    return [...rows, ...ocarinaResponses, ...drumResponses];
  }

  function keyboardBacking(sourceId, rows, ensemble) {
    const source = concert.songs.find(({ id }) => id === sourceId);
    const piano = sourceId === "first-light";
    const bar = barLength(source);
    const playable = new Set(keyboardBasses(source, piano));
    return rows.flatMap((row) => {
      const [tick, length, role, ...pitches] = row;
      const playerOnKeys = !ensemble || activeFamily(folliaChanges, tick / bar) === "clavicembalo";
      if (playerOnKeys && playable.has(row)) return [];
      const shortBass = role === "B" && length < source.ticksPerBeat;
      const voice = shortBass && !piano ? "P" : role;
      const gain = role === "S" ? .78 : shortBass ? .64 : .93;
      return [[tick, length, voice, gain, ...pitches]];
    });
  }

  function bachBacking(rows, ppq, ensemble) {
    return rows.map(([tick, length, role, ...pitches]) => {
      const cello = !ensemble || activeFamily(bachChanges, tick / (4 * ppq)) === "violoncello";
      // Preserve the walking bass under the cantabile, with higher voices
      // moving to the bow or to a quiet pluck above the player's register.
      if (role === "S") return [tick, length, cello ? "S" : "R", cello ? .7 : .57,
        ...pitches.map((pitch) => cello && pitch < 65 ? pitch + 12 : pitch)];
      return [tick, length, role, role === "B" ? .85 : .59,
        ...pitches.map((pitch) => cello && role === "P" && pitch < 63 ? pitch + 12 : pitch)];
    });
  }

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
    if (songId === "lanterna-lago-arpa") return harmonicScores[lanternSourceId + ":0"].map(([tick, length, role, gain, ...pitches]) =>
      [tick, length, role, gain * (role === "B" ? 1 : .79),
        ...pitches.map((pitch) => role !== "B" && pitch >= 60 ? pitch - 12 : pitch)]);
    if (songId === "sicilienne-faure-ensemble") return sicilienneBacking(concertScores["sicilienne-faure:0"], ppq);
    if (songId === "sangue-dei-gerudo-ensemble") return sangreBacking(harmonicScores["sangue-dei-gerudo:0"], ppq);
    if (songId === "la-follia-clavicembalo" || songId === "la-follia-ensemble") {
      return keyboardBacking("la-follia", concertScores["la-follia:0"], songId === "la-follia-ensemble");
    }
    if (songId === "first-light-pianoforte") return keyboardBacking("first-light", concertScores["first-light:0"], false);
    if (songId === "air-bach-violoncello" || songId === "air-bach-ensemble") {
      return bachBacking(concertScores["air-bach:0"], ppq, songId === "air-bach-ensemble");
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
    lanternSourceId, lanternSong, harpRehearsal, authoredEditions, trials, backingFor, sectionAt,
  };
})(typeof module === "object" ? require("./music.js") : OcarinaHeroMusic,
  typeof module === "object" ? require("./concert-scores.js") : OcarinaHeroConcert,
  typeof module === "object" ? require("./guest-scores.js") : OcarinaHeroGuestScores);

if (typeof module === "object") module.exports = OcarinaHeroEnsemblePlay;
