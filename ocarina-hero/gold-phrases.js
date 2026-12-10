"use strict";

const OcarinaHeroGoldPhrases = (() => {
  // Consecutive attacks from the published solo editions. The written pitches
  // guard the annotations if an edition is revised or a different take is used.
  const editions = {
    greensleeves: [
      { first: 12, pitches: [64, 64, 63, 64, 66, 63, 59], answer: [54, 59] },
      { first: 66, pitches: [64, 63, 61, 63, 64, 64], answer: [55, 59, 67] },
    ],
    "valzer-di-vetro": [
      { first: 17, pitches: [74, 71, 72, 69, 65, 64, 69], answer: [60, 64] },
      { first: 65, pitches: [74, 69, 71, 72, 74, 68, 69], answer: [60, 64, 72] },
    ],
    "the-entertainer": [
      { first: 63, pitches: [81, 77, 79, 81, 76, 79, 77], answer: [60, 69] },
      { first: 140, pitches: [81, 77, 79, 81, 76, 79, 77], answer: [57, 60, 69] },
    ],
  };
  const bonusFraction = .2;
  const before = .42;
  const after = .78;

  function create(songId, chart, round, speed) {
    if (!Object.hasOwn(editions, songId) || !chart?.notes?.length ||
        chart.notes.length !== round?.notes?.length || !Number.isFinite(speed) || speed <= 0) return null;

    const groups = [];
    const marked = new Set();
    for (const { first, pitches, answer } of editions[songId]) {
      const notes = round.notes.slice(first, first + pitches.length);
      if (notes.length !== pitches.length || notes.some((note, index) => note.pitch !== pitches[index] || note.ornament)) continue;
      const last = notes.at(-1);
      groups.push({
        notes, start: notes[0].start, end: Math.max(...notes.map((note) => note.end)),
        cadence: last.hold ? last.end : last.start, answer, phase: "playing", settledAt: null, bonus: 0,
      });
      for (const note of notes) marked.add(note);
    }
    if (!groups.length) return null;

    let won = 0;
    let points = 0;
    function advance(time) {
      const rewards = [];
      for (const group of groups) {
        if (group.phase !== "playing") continue;
        if (group.notes.some((note) => note.status === "missed")) {
          group.phase = "missed";
          group.settledAt = time;
          continue;
        }
        if (!group.notes.every((note) => note.status === "played")) continue;
        group.phase = "won";
        group.settledAt = time;
        won++;
        const subtotal = group.notes.reduce((sum, note) => sum + (note.result === "perfect" ? 100 : round.mode.goodPoints), 0);
        const bonus = Math.round(subtotal * bonusFraction);
        group.bonus = bonus;
        points += bonus;
        const duration = .18;
        const voices = group.answer.map((pitch, index) => ({
          pitch, role: "P", velocity: index ? .36 : .48, duration,
        }));
        rewards.push({ at: group.cadence, points: bonus, accent: { ensemble: true, duration, voices } });
      }
      return rewards;
    }

    function state(time) {
      const at = time - round.offset;
      const group = groups.find(({ start, end, phase, settledAt }) =>
        at >= start - Math.max(before, round.mode.hit) &&
        (phase === "won" ? time <= settledAt + after : at <= end + round.mode.hit));
      if (!group) return null;
      return {
        hits: group.notes.filter((note) => note.status === "played").length,
        total: group.notes.length,
        failed: group.phase === "missed",
        won: group.phase === "won",
        bonus: group.bonus,
      };
    }

    return {
      has: (note) => marked.has(note),
      advance,
      state,
      summary: () => ({ won, total: groups.length, points }),
    };
  }

  return { create };
})();

if (typeof module !== "undefined") module.exports = OcarinaHeroGoldPhrases;
