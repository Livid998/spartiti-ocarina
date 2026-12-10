"use strict";

const OcarinaHeroEnsemblePlay = (() => {
  const ticksPerBeat = 480;
  const beatsPerBar = 3;
  const ticks = (beats) => Math.round(beats * ticksPerBeat);
  const barTick = (bar) => ticks(bar * beatsPerBar);
  const mixedId = "danza-dei-korogu-duetto";
  const accordionSourceId = "valzer-di-vetro";
  const accordionId = "valzer-di-vetro-ensemble";

  // Every row specifies beat within the measure, sounding pitch, lane and duration.
  // Adjacent fingers within a hand follow the direction of each drawn arpeggio.
  const harpAnswer = [
    [[0, 64, 0], [.5, 67, 1], [1, 72, 2, .72], [2, 71, 4], [2.5, 69, 3]],
    [[0, 62, 3], [.5, 67, 4], [1, 71, 5, .72], [2, 69, 4], [2.5, 67, 3]],
    [[0, 72, 2], [.5, 69, 1], [1, 72, 2], [1.5, 76, 5], [2, 72, 4], [2.5, 69, 3]],
    [[0, 66, 0], [.5, 69, 1], [1, 72, 2], [1.5, 71, 5], [2, 69, 4], [2.5, 66, 3, .22]],
  ];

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
    G: [43, 55, 59, 62], D: [50, 57, 62, 66], Em: [40, 55, 59, 64], C: [48, 55, 60, 64],
    Am: [45, 57, 60, 64], D7: [50, 54, 60, 69], F: [41, 53, 57, 60],
    Dm: [50, 57, 62, 65], E7: [52, 56, 59, 62],
  };

  const accordionEntrance = 4;
  const accordionExit = 12;
  const glassWaltzBars = 16;
  const waltzHarmony = ["Am", "Em", "Dm", "E7", "Am", "C", "F", "Am",
    "Am", "C", "Em", "Am", "C", "Dm", "E7", "Am"];
  const accordionBasses = [[45, 0], [48, 1], [41, 1], [45, 0], [45, 0], [48, 1], [52, 2], [45, 0]];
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

  function mixedSong(guestSong) {
    const original = guestSong?.parts?.[0]?.notes;
    if (!original?.length) return null;
    const ppq = guestSong.ticksPerBeat;
    const readPhrase = (fromBar, untilBar, startBar) => {
      const from = fromBar * beatsPerBar * ppq;
      const until = untilBar * beatsPerBar * ppq;
      const translate = (tick) => barTick(startBar) + ticks((tick - from) / ppq);
      return original.filter(({ start }) => start >= from && start < until).map(({ pitch, start, end }) => ({
        pitch: pitch - 12, start: translate(start), end: translate(Math.min(until, end)),
      }));
    };
    return score({
      id: mixedId, title: guestSong.title, author: guestSong.author, label: "Ocarina e arpa · arrangiamento breve", bpm: 116,
      notes: [...readPhrase(0, 8, 0), ...placedNotes(harpAnswer, 8), ...readPhrase(16, 24, 12)],
      sections: [
        { fromTick: 0, family: "ocarina" }, { fromTick: barTick(8), family: "arpa" },
        { fromTick: barTick(12), family: "ocarina" },
      ],
      bars: 20,
    });
  }

  function accordionSong(source) {
    if (source?.id !== accordionSourceId || !source.parts?.[0]?.notes.length || !source.ticksPerBeat) return null;
    const sourceEnd = glassWaltzBars * beatsPerBar * source.ticksPerBeat;
    const translate = (tick) => ticks(tick / source.ticksPerBeat);
    const melody = source.parts[0].notes.filter(({ start }) => start < sourceEnd).map(({ pitch, start, end }) => {
      const onset = translate(start);
      const fixedPad = onset >= barTick(accordionEntrance) && onset < barTick(accordionExit)
        ? trebleLanes[pitch] ?? 3 + pitch % 3 : undefined;
      return { pitch, start: onset, end: translate(Math.min(end, sourceEnd)), ...(fixedPad === undefined ? {} : { fixedPad }) };
    });
    const bass = placedNotes(accordionBasses.map(([pitch, lane]) => [[0, pitch, lane, .62]]), accordionEntrance, true);
    return {
      ...score({
        id: accordionId, title: source.title, author: source.author, label: "Ocarina e fisarmonica · arrangiamento breve", bpm: 108,
        notes: [...melody, ...bass].sort((a, b) => a.start - b.start || a.pitch - b.pitch),
        sections: [
          { fromTick: 0, family: "ocarina" }, { fromTick: barTick(accordionEntrance), family: "fisarmonica" },
          { fromTick: barTick(accordionExit), family: "ocarina" },
        ],
        bars: glassWaltzBars, polyphonic: true,
      }),
      category: source.category, attribution: source.attribution,
    };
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

  const danceHarmony = ["G", "D", "Em", "C", "Am", "D7", "G", "G", "C", "G", "Am", "D7",
    "G", "D", "Em", "C", "Am", "D7", "G", "G"];
  const backing = {
    [mixedId]: [
      ...waltzBacking(danceHarmony, "B", .74, 0, 1.15),
      ...waltzBacking(danceHarmony, "S", .39, .75, 1.65),
    ],
    [trials.arpa.id]: waltzBacking(["C", "F", "C", "F", "Am", "F", "C", "C"], "B", .67, 0, 1.8),
    [trials.fisarmonica.id]: waltzBacking(["C", "F", "G", "C", "F", "C", "G", "C"], "S", .35, 1, 1.65),
    [accordionId]: [
      // The bass in the middle eight measures belongs to the accordion player.
      ...waltzBacking(waltzHarmony, "B", .65, 0, 1.48).filter(([start]) =>
        start < barTick(accordionEntrance) || start >= barTick(accordionExit)),
      ...waltzBacking(waltzHarmony, "S", .34, .68, 1.65).filter(([start]) =>
        start < barTick(5) || start >= barTick(6)),
      [barTick(5) + ticks(.62), ticks(.88), "S", .34, 55, 60, 64],
      [barTick(5) + ticks(1.5), ticks(1.3), "S", .34, 55, 59, 62],
    ],
  };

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

  return { mixedId, mixedSong, accordionSourceId, accordionId, accordionSong, trials, backing, sectionAt };
})();

if (typeof module === "object") module.exports = OcarinaHeroEnsemblePlay;
