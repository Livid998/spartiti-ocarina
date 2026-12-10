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
  const phraseSeparation = 2.2;
  const phrasesByNotation = new WeakMap();

  function localBeats(notes, beats, fallback) {
    let beat = 0;
    return notes.map(({ start }) => {
      while (beats[beat + 1] <= start) beat++;
      return beats[beat + 1] - beats[beat] || fallback;
    });
  }

  function phraseCandidates({ notes, beats = [], beatDuration = .5 }) {
    const pulse = localBeats(notes, beats, beatDuration);
    const candidates = [];
    for (let first = 0; first + 3 < notes.length; first++) {
      const start = notes[first];
      const previous = notes[first - 1];
      if (previous?.start === start.start) continue;

      const leadIn = previous ? Math.max(0, start.start - previous.end) / pulse[first] : 1;
      const entry = (start.downbeat ? 1.4 : start.accent ? .6 : 0) + Math.min(1, leadIn) * .75;
      let end = start.end;
      let attacks = 1;
      let cramped = 0;
      let silence = 0;
      let beatsLong = 0;
      for (let last = first + 1; last < Math.min(notes.length, first + 8); last++) {
        const note = notes[last];
        if (note.family !== start.family) break;
        const step = note.start - notes[last - 1].start;
        if (step > .000001) {
          attacks++;
          cramped += Math.max(0, .185 - step) / .185;
          silence = Math.max(silence, (note.start - end) / pulse[last]);
          beatsLong += step / pulse[last];
        }
        end = Math.max(end, note.end);

        const next = notes[last + 1];
        if (attacks < 4 || next?.start === note.start) continue;
        const release = (note.end - note.start) / pulse[last];
        const rest = next ? Math.max(0, next.start - end) / pulse[last] : 1.4;
        // Prefer metrical arrivals or a breath at the end of a playable gesture.
        const cadence = Math.min(1.6, release) * .63 + Math.min(1.6, rest) * 1.4 +
          (next?.downbeat ? .95 : next?.accent ? .36 : 0);
        const fit = entry + cadence + .35 * Math.min(attacks - 4, 2)
          - 1.55 * cramped - .78 * Math.max(0, silence - .55) - .56 * Math.max(0, beatsLong - 5);
        candidates.push({ first, last, start: start.start, end, fit });
      }
    }
    return candidates;
  }

  function selectPhrases(notation, notes = notation.notes) {
    const saved = phrasesByNotation.get(notes);
    if (saved) return saved;
    const candidates = phraseCandidates({ ...notation, notes });
    if (!candidates.length) return [];
    const start = notes[0].start;
    const duration = notes.at(-1).end - start;
    const count = Math.min(16, Math.max(1, Math.ceil(duration / 31)));
    const region = duration / count;
    const selections = [];
    for (let index = 0; index < count; index++) {
      const middle = start + (index + .5) * region;
      const previous = selections.at(-1);
      let chosen;
      let highest = -Infinity;
      for (const candidate of candidates) {
        if (previous && candidate.start < previous.end + phraseSeparation) continue;
        const distance = Math.abs((candidate.start + candidate.end) / 2 - middle) / region;
        if (distance > .62 && count > 1) continue;
        const fit = candidate.fit - distance * 3.2;
        if (fit > highest) {
          chosen = candidate;
          highest = fit;
        }
      }
      if (chosen) selections.push(chosen);
    }
    // Very short editions and versions with extended rests can have a single
    // usable phrase outside the regular regions.
    if (!selections.length) selections.push(candidates.reduce((best, candidate) => candidate.fit > best.fit ? candidate : best));
    const phrases = selections.map(({ first, last }) => ({ first, last }));
    phrasesByNotation.set(notes, phrases);
    return phrases;
  }

  function answerRegister(pitch) {
    return pitch - 12 * Math.floor((pitch - 55) / 12);
  }

  function harmonicAnswer(backing, notes, closing, when, duration) {
    const melody = notes.filter((note) => !note.pulse && note.family !== "tamburo" &&
      note.start < when + duration && note.end > when);
    const candidates = new Map();
    for (const event of backing) {
      if (event.start > when + .013) break;
      if (event.start + event.duration <= when) continue;
      for (const { pitch, role, duration: length } of event.voices) {
        const remaining = event.start + length - when;
        if (role === "D" || remaining < .04) continue;
        const register = answerRegister(pitch);
        const clashes = melody.filter((note) => [1, 2, 6, 10, 11].includes((note.pitch - register + 120) % 12)).length;
        const fit = Math.min(remaining, duration) * 4 + (role === "B" ? 0 : .15)
          - .018 * Math.abs(register - 60) - clashes * 2;
        candidates.set(register, Math.max(fit, candidates.get(register) ?? -Infinity));
      }
    }
    const [answer] = [...candidates].reduce((best, current) => current[1] > best[1] ? current : best, [undefined, -Infinity]);
    if (answer !== undefined) return [answer];
    return closing.family === "tamburo" ? [] : [answerRegister(closing.pitch)];
  }

  function create(songId, chart, round, speed, { backing = [], notation = chart } = {}) {
    const targets = chart?.adaptive ? chart.targets : notation?.notes;
    if (!targets?.length || targets.length !== round?.notes?.length ||
        (!chart?.adaptive && chart?.notes?.length !== targets.length) || !Number.isFinite(speed) || speed <= 0) return null;

    const written = Object.hasOwn(editions, songId) ? editions[songId].flatMap(({ first, pitches, answer }) => {
      const notes = round.notes.slice(first, first + pitches.length);
      return notes.length === pitches.length && notes.every((note, index) =>
        note.pitch === pitches[index] && !note.ornament && !note.compound)
        ? [{ first, last: first + pitches.length - 1, answer }] : [];
    }) : [];
    const phrases = written.length ? written : selectPhrases(notation, targets);

    const groups = [];
    const marked = new Set();
    for (const { first, last, answer } of phrases) {
      const notes = round.notes.slice(first, last + 1);
      if (notes.some((note) => note.ornament)) continue;
      const closing = notes.at(-1);
      groups.push({
        notes, start: notes[0].start, end: Math.max(...notes.map((note) => note.end)),
        cadence: Math.max(closing.start, ...notes.filter((note) => note.hold).map((note) => note.end)),
        closing, answer, phase: "playing", settledAt: null, bonus: 0,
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
        const at = group.answer ? group.cadence : Math.max(group.cadence, time + .012);
        const answer = group.answer ?? harmonicAnswer(backing, round.notes, group.closing, at, duration);
        const voices = answer.length ? answer.map((pitch, index) => ({
          pitch, role: "P", velocity: index ? .36 : .48, duration,
        })) : [{ pitch: 42, role: "D", velocity: .48, duration }];
        rewards.push({ at, points: bonus, accent: { ensemble: true, duration, voices } });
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
