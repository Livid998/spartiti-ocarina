"use strict";

const OcarinaHeroMusic = ((midi, baseScores, repertoire) => {
  const keys = ["A", "S", "D", "F", "G", "H", "J", "K", "L", "Q", "W", "E"];
  const gameKeys = ["A", "S", "D", "J", "K", "L"];
  // C4–D5. Each pair uses one pad from each thumb's group.
  const fingerings = [
    [0], [0, 3], [1], [1, 3], [2], [3], [2, 3], [4],
    [2, 4], [5], [2, 5], [1, 4], [0, 4], [1, 5], [0, 5],
  ];
  const gameModes = {
    facile: { label: "Facile", gap: .32, pairGap: .88, hit: .245, perfect: .12, pair: .14, release: .24, hold: .95, look: 3.1 },
    normale: { label: "Normale", gap: .17, pairGap: .42, hit: .205, perfect: .095, pair: .10, release: .17, hold: .55, look: 2.65 },
    esperto: { label: "Esperto", gap: .09, pairGap: 0, hit: .18, perfect: .085, pair: .08, release: .13, hold: 0, look: 2.2 },
  };
  const gradeLabels = { tranquillo: "Tranquillo", medio: "Medio", impegnativo: "Impegnativo" };

  function tempoTimeline(ticksPerBeat, tempoChanges = []) {
    const atTick = new Map([[0, 500000]]);
    for (const { tick, microseconds } of tempoChanges) atTick.set(tick, microseconds);

    let previousTick = 0;
    let seconds = 0;
    let rate = 0;
    const segments = [...atTick.entries()].sort(([a], [b]) => a - b).map(([tick, microseconds]) => {
      seconds += (tick - previousTick) * rate;
      previousTick = tick;
      rate = microseconds / (1e6 * ticksPerBeat);
      return { tick, seconds, rate };
    });

    function secondsAt(tick) {
      let left = 0;
      let right = segments.length;
      while (left + 1 < right) {
        const middle = Math.floor((left + right) / 2);
        if (segments[middle].tick <= tick) left = middle;
        else right = middle;
      }
      const segment = segments[left];
      return segment.seconds + (tick - segment.tick) * segment.rate;
    }

    const bpm = 60 / (segments[0].rate * ticksPerBeat);
    return { secondsAt, bpm, variable: segments.length > 1 };
  }

  function makeChart(track, ticksPerBeat, tempoChanges) {
    const { secondsAt, bpm, variable } = tempoTimeline(ticksPerBeat, tempoChanges);
    const { intervals, polyphonic } = midi.melodyIntervals(track.notes);
    const notes = intervals.filter(({ note }) => note).map(({ note, start, end }) => ({
      pitch: note.pitch,
      start: secondsAt(start),
      end: secondsAt(end),
      accent: Math.min(start % ticksPerBeat, ticksPerBeat - start % ticksPerBeat) < ticksPerBeat * .08,
      hold: end - start >= ticksPerBeat * 1.5 && secondsAt(end) - secondsAt(start) >= 0.4,
    }));

    const low = notes.reduce((minimum, note) => Math.min(minimum, note.pitch), 127);
    const high = notes.reduce((maximum, note) => Math.max(maximum, note.pitch), 0);
    const duration = Math.max(notes.at(-1)?.end ?? 0, secondsAt(track.endTick ?? 0));
    return { notes, duration, low, high, bpm, variable, polyphonic };
  }

  function monophonicTrack(track) {
    const { intervals } = midi.melodyIntervals(track.notes);
    const notes = intervals.filter(({ note }) => note).map(({ note, start, end }) => ({ pitch: note.pitch, start, end }));
    return { label: "Melodia", notes, endTick: track.endTick ?? intervals.at(-1)?.end };
  }

  function arrangeTrack(parts, primaryIndex, ticksPerBeat) {
    const primary = monophonicTrack(parts[primaryIndex]);
    const backing = monophonicTrack({ notes: parts.flatMap((part, index) => index === primaryIndex ? [] : part.notes) });
    const endTick = parts.reduce((end, part) => Math.max(end, part.endTick ?? 0), Math.max(primary.endTick, backing.endTick ?? 0));
    const notes = [];
    let cursor = 0;
    let previousEnd = 0;

    function fillRest(start, end) {
      // Keep short rests in the lead and use the other instruments in longer gaps.
      if (end - start < ticksPerBeat) return;
      while (backing.notes[cursor]?.end <= start) cursor++;
      for (let index = cursor; backing.notes[index]?.start < end; index++) {
        const note = backing.notes[index];
        notes.push({ pitch: note.pitch, start: Math.max(start, note.start), end: Math.min(end, note.end) });
      }
    }

    for (const note of primary.notes) {
      fillRest(previousEnd, note.start);
      notes.push(note);
      previousEnd = note.end;
    }
    fillRest(previousEnd, endTick);
    return { label: "Melodia da più tracce", notes, endTick };
  }

  function makeKeyboard(pitches) {
    return [...new Set(pitches)].sort((a, b) => a - b).map((pitch, index) => ({ pitch, key: keys[index] }));
  }

  function foldPitch(pitch) {
    while (pitch < 60) pitch += 12;
    while (pitch > 74) pitch -= 12;
    return pitch;
  }

  function estimateDifficulty({ notes }) {
    if (notes.length < 2) return "tranquillo";
    let first = 0;
    const density = [];
    let pairs = 0;
    let rapidPairs = 0;
    for (const [index, note] of notes.entries()) {
      while (notes[first].start < note.start - 2) first++;
      density.push((index - first + 1) / 2);
      if (fingerings[foldPitch(note.pitch) - 60].length === 2) {
        pairs++;
        if (index && note.start - notes[index - 1].start < .35) rapidPairs++;
      }
    }
    density.sort((a, b) => a - b);
    const busy = density[Math.floor((density.length - 1) * .85)];
    const score = busy + 1.3 * pairs / notes.length + 2.2 * rapidPairs / notes.length;
    return score >= 5 ? "impegnativo" : score >= 3.1 ? "medio" : "tranquillo";
  }

  function thinForMode(notes, mode) {
    const selected = [];
    let pairAt = -Infinity;
    for (const note of notes) {
      const last = selected.at(-1);
      if (last && note.start - last.start < mode.gap - .000001) {
        const before = selected.at(-2);
        const replace = mode !== gameModes.esperto && note.accent && !last.accent &&
          note.pads.length === 1 && last.pads.length === 1 &&
          before && last.start - before.end < .55 && note.start - before.start >= mode.gap;
        if (replace) selected[selected.length - 1] = note;
        continue;
      }
      if (note.pads.length === 2) {
        if (note.start - pairAt < mode.pairGap) continue;
        pairAt = note.start;
      }
      selected.push(note);
    }
    return selected;
  }

  function makePlayChart(chart, level = "esperto") {
    const mode = gameModes[level] ?? gameModes.esperto;
    const melody = chart.notes.map((note) => {
      const pitch = foldPitch(note.pitch);
      return { ...note, pitch, pads: fingerings[pitch - 60] };
    });
    let selected = thinForMode(melody, gameModes.esperto);
    if (mode !== gameModes.esperto) selected = thinForMode(selected, gameModes.normale);
    if (mode === gameModes.facile) selected = thinForMode(selected, mode);
    const targets = new Set(selected);
    const notes = selected.map((note) => ({
      ...note, hold: note.hold && note.end - note.start >= mode.hold, spacing: Infinity,
    }));
    const previous = [];
    for (const playable of notes) {
      for (const pad of playable.pads) {
        const last = previous[pad];
        if (last) {
          const gap = playable.start - last.start;
          playable.spacing = Math.min(playable.spacing, gap);
          last.spacing = Math.min(last.spacing, gap);
        }
        previous[pad] = playable;
      }
    }
    return { duration: chart.duration, notes, mode, guide: melody.filter((note) => !targets.has(note)) };
  }

  function practicePhrase(chart, preferredStart = 0) {
    if (!chart.notes.length) return chart;
    const pivot = chart.notes.find((note) => note.start >= preferredStart) ?? chart.notes[0];
    const from = pivot.start;
    const until = Math.min(chart.duration, from + 26);
    const slice = (notes) => notes.filter((note) => note.start >= from && note.start < until).map((note) => ({
      ...note,
      hold: note.hold && Math.min(note.end, until) - note.start >= .4,
      start: note.start - from,
      end: Math.min(note.end, until) - from,
    }));
    return { ...chart, duration: until - from, notes: slice(chart.notes), guide: slice(chart.guide) };
  }

  function starsFor(accuracy, coverage) {
    if (coverage >= 95 && accuracy >= 92) return 3;
    if (coverage >= 80 && accuracy >= 80) return 2;
    if (coverage >= 60 && accuracy >= 65) return 1;
    return 0;
  }

  function makeTrack(sequence, ticksPerBeat) {
    let start = 0;
    const notes = [];
    for (const entry of sequence) {
      const [pitch, beats] = Array.isArray(entry) ? entry : [entry, 1];
      const end = start + Math.round(beats * ticksPerBeat);
      if (pitch !== null) notes.push({ pitch, start, end });
      start = end;
    }
    return { label: "Melodia", notes, endTick: start };
  }

  function validTiming(ticksPerBeat, tempoChanges) {
    return Number.isInteger(ticksPerBeat) && ticksPerBeat > 0 &&
      Array.isArray(tempoChanges) && tempoChanges.every((tempo) => Number.isInteger(tempo?.tick) &&
        tempo.tick >= 0 && Number.isInteger(tempo.microseconds) && tempo.microseconds > 0);
  }

  function validScore(item) {
    return typeof item?.id === "string" && item.id.length > 0 &&
      typeof item.title === "string" && item.title.trim().length > 0 && typeof item.author === "string" &&
      (item.palette === undefined || typeof item.palette === "string") &&
      validTiming(item.ticksPerBeat, item.tempoChanges) &&
      Array.isArray(item.parts) && item.parts.length > 0 && item.parts.every((part) =>
        typeof part?.label === "string" && Array.isArray(part.notes) && part.notes.length > 0 &&
        validTiming(part.ticksPerBeat ?? item.ticksPerBeat, part.tempoChanges ?? item.tempoChanges) &&
        (part.endTick === undefined || (Number.isFinite(part.endTick) && part.endTick > 0)) &&
        part.notes.every((note) => Number.isInteger(note?.pitch) && note.pitch >= 0 && note.pitch <= 127 &&
          Number.isFinite(note.start) && note.start >= 0 && Number.isFinite(note.end) && note.end > note.start &&
          (part.endTick === undefined || note.end <= part.endTick)));
  }

  function builtInSongs() {
    const simpleSong = (id, title, bpm, palette, sequence, category = "tradizionali") => ({
      id, title, palette, category,
      author: category === "originali" ? "Melodia originale" : "Melodia tradizionale",
      ticksPerBeat: 96,
      tempoChanges: [{ tick: 0, microseconds: Math.round(60000000 / bpm) }],
      parts: [makeTrack(sequence, 96)],
    });
    const bellMotif = [60, 62, 64, 60];
    const bellRun = [[67, .5], [69, .5], [67, .5], [65, .5], 64, 60];
    const starStart = [60, 60, 67, 67, 69, 69, [67, 2], 65, 65, 64, 64, 62, 62, [60, 2]];
    const starMiddle = [67, 67, 65, 65, 64, 64, [62, 2]];
    const lights = [[67, .5], [69, .5], 74, [71, .5], [67, .5], 69,
      71, [72, .5], [71, .5], 74, [76, .5], [74, .5]];
    const storm = [62, [69, .5], [65, .5], 64, [67, .5], [69, .5], 72, 67];
    const bridge = [62, [65, .5], [67, .5], 69, [67, .5], [65, .5], 64, 62, [60, 2]];
    const lantern = [60, [64, 2], 67, 69, [67, 2], 64, 65, [62, 2], 60, [62, 3]];
    const ruins = [[62, .5], [65, .5], [69, 1.5], [68, .5], 65, [67, .5], [65, .5], 62, [60, 2]];
    const ring = [67, [67, .5], [69, .5], 69, 67, [64, 2], 67, 69, [67, .5], [64, 1.5]];
    const farewell = [[55, 1], [60, 1.5], [60, .5], 60, 64, [62, 1.5], [60, .5], 62, 64,
      [60, 1.5], [60, .5], 64, 67, [69, 3], 69, [67, 1.5], [64, .5], 64, 60, [62, 2], [60, 1]];
    return [
      simpleSong("martino", "Fra Martino", 100, "menta", [
        ...bellMotif, ...bellMotif, 64, 65, [67, 2], 64, 65, [67, 2],
        ...bellRun, ...bellRun, 60, 55, [60, 2], 60, 55, [60, 2],
      ]),
      ...baseScores.map((item) => ({ ...item, category: "classica" })),
      ...repertoire,
      simpleSong("stellina", "Brilla, brilla, stellina", 94, "pesca", [
        ...starStart, ...starMiddle, ...starMiddle, ...starStart,
      ]),
      simpleSong("girotondo", "Giro giro tondo", 96, "pesca", [
        ...ring, 67, [69, .5], [67, .5], 71, 71, 67, 65, 64, 60, [60, 2], [null, 1],
        ...ring, 67, [69, .5], [67, .5], 71, 71, 67, 65, 64, 60, [60, 2],
      ]),
      {
        ...simpleSong("auld-lang-syne", "Auld Lang Syne", 91, "lilla", [
          ...farewell, [null, 1],
          69, [67, 1.5], [64, .5], 64, 60, [62, 1.5], [60, .5], 62, 69,
          [67, 1.5], [64, .5], 64, 67, [69, 3], 72,
          [67, 1.5], [64, .5], 64, 60, [62, 2], [60, 3],
        ]),
        author: "Tradizionale scozzese",
        source: "https://hymnary.org/tune/auld_lang_syne",
        attribution: "Hymnary · Melodia tradizionale di pubblico dominio",
      },
      simpleSong("lucciole", "Sentiero delle lucciole", 112, "verde", [
        ...lights, 76, [74, .5], [72, .5], 71, 74, [72, .5], [69, .5], [67, 2], [null, 1],
        ...lights, 72, 76, [74, .5], [71, .5], 69, [71, .5], [69, .5], [67, 3],
      ], "originali"),
      simpleSong("pioggia", "Pioggia sulle torri", 110, "blu", [
        ...storm, 74, [72, .5], [69, .5], 67, [65, .5], [64, .5], [62, 2],
        ...storm, [76, .5], [74, .5], 72, 69, [65, .5], [64, .5], [62, 2],
      ], "originali"),
      simpleSong("ponte-rame", "Il ponte di rame", 104, "pesca", [
        ...bridge, 62, 67, [69, .5], [71, .5], [72, 2], 71, 67, 65, [62, 2], [null, 1],
        [65, .5], [67, .5], 69, 72, 71, [69, 1.5], [65, .5], [67, 2],
        67, 65, 64, [67, .5], [64, .5], 62, 60, [62, 2], [null, 1],
        ...bridge, [62, .5], [65, .5], 67, [69, 1.5], [67, .5], 65, 64, 62, [60, 3],
      ], "originali"),
      simpleSong("lanterna-lago", "Lanterna sul lago", 82, "menta", [
        ...lantern, 60, [64, 2], 67, 69, [67, 2], 64, 65, [64, 2], 62, [60, 3],
        64, [69, 2], 67, 64, [65, 2], 60, 62, [67, 2], 65, [64, 3],
        69, [67, 2], 64, 67, [64, 2], 60, 65, [62, 2], 60, [62, 2], [null, 1],
        ...lantern.slice(0, -1), [60, 3],
      ], "originali"),
      simpleSong("vento-rovine", "Vento tra le rovine", 110, "lilla", [
        ...ruins, [62, .5], [65, .5], [69, 1.5], [72, .5], 71, 69, 67, [69, 2], [null, 1],
        [65, .5], [69, .5], [74, 1.5], [72, .5], [71, .5], [69, .5], 65, 64, [65, .5], [67, .5], 69, [72, 2],
        74, [72, .5], [69, .5], [68, .5], [69, .5], 65, [67, .5], [65, .5], [62, 2], [null, .5],
        ...ruins, 65, [67, .5], [65, .5], 64, [62, 3],
      ], "originali"),
    ];
  }

  class RhythmRound {
    constructor(chart, speed) {
      this.mode = chart.mode ?? gameModes.esperto;
      this.notes = chart.notes.map((note) => ({
        ...note, start: note.start / speed, end: note.end / speed, status: "waiting",
      }));
      this.duration = chart.duration / speed;
      this.cursor = 0;
      this.held = new Set();
      this.suspended = new Set();
      this.grace = 0;
      this.pressed = new Map();
      this.score = 0;
      this.combo = 0;
      this.bestCombo = 0;
      this.hits = 0;
      this.extra = 0;
      this.last = null;
    }

    get accuracy() {
      return this.hits + this.extra ? this.score / (this.hits + this.extra) : null;
    }

    get coverage() {
      return this.notes.length ? 100 * this.hits / this.notes.length : 0;
    }

    judge(note, rating, time) {
      const points = rating === "perfect" ? 100 : rating === "good" ? 65 : 0;
      note.status = points ? "played" : "missed";
      if (points) this.hits++;
      this.score += points;
      this.combo = points ? this.combo + 1 : 0;
      this.bestCombo = Math.max(this.combo, this.bestCombo);
      this.last = { rating, time, pads: note.pads };
    }

    advance(time) {
      while (this.cursor < this.notes.length && time > this.notes[this.cursor].start + this.mode.hit) {
        const note = this.notes[this.cursor++];
        if (note.status === "waiting") this.judge(note, "miss", time);
      }
      for (const note of this.held) {
        if (time >= note.end) {
          this.held.delete(note);
          this.judge(note, note.rating, time);
        }
      }
      for (const note of this.suspended) {
        if (time >= note.end || time > this.grace) {
          this.suspended.delete(note);
          this.judge(note, time >= note.end ? note.rating : "short", time);
        }
      }
    }

    closest(pad, time) {
      let target;
      let distance = this.mode.hit;
      for (let index = this.cursor; index < this.notes.length; index++) {
        const note = this.notes[index];
        if (note.start > time + this.mode.hit) break;
        const offset = Math.abs(note.start - time);
        if (note.pads.includes(pad) && note.status === "waiting" && offset < distance) {
          target = note;
          distance = offset;
        }
      }
      return target;
    }

    press(pad, time) {
      if (this.pressed.has(pad)) return null;
      this.advance(time);
      const touch = { time, used: false };
      this.pressed.set(pad, touch);
      if (time < -this.mode.hit) return null;

      const suspended = [...this.suspended].find((note) => note.pads.includes(pad));
      if (suspended) {
        if (!suspended.pads.every((lane) => this.pressed.has(lane))) return null;
        this.suspended.delete(suspended);
        this.held.add(suspended);
        for (const lane of suspended.pads) this.pressed.get(lane).used = true;
        return suspended;
      }

      // Finish the pair the player just started, even when the next note is close.
      const pair = [...this.pressed.values()].find((other) =>
        !other.used && other.target?.status === "waiting" && other.target.pads.includes(pad) &&
        time - other.time <= this.mode.pair && Math.abs(time - other.target.start) < this.mode.hit);
      const target = pair?.target ?? this.closest(pad, time);

      if (!target) {
        this.combo = 0;
        this.extra++;
        this.last = { rating: "extra", time, pads: [pad] };
        return null;
      }

      if (target.pads.length === 2) {
        const otherPad = target.pads.find((lane) => lane !== pad);
        const partner = this.pressed.get(otherPad);
        if (!partner || (!partner.used && time - partner.time > this.mode.pair)) {
          touch.target = target;
          this.last = { rating: "pair", time, pads: [otherPad] };
          return null;
        }
      }
      for (const lane of target.pads) this.pressed.get(lane).used = true;
      const rating = Math.abs(time - target.start) <= this.mode.perfect ? "perfect" : "good";
      if (target.hold) {
        target.status = "held";
        target.rating = rating;
        this.held.add(target);
        this.last = { rating: "hold", time, pads: target.pads };
      } else {
        this.judge(target, rating, time);
      }
      return target;
    }

    release(pad, time) {
      this.advance(time);
      this.pressed.delete(pad);
      for (const note of this.held) {
        if (!note.pads.includes(pad)) continue;
        this.held.delete(note);
        const tolerance = Math.min(this.mode.release, (note.end - note.start) * this.mode.release / .72);
        this.judge(note, time >= note.end - tolerance ? note.rating : "short", time);
      }
    }

    suspend(time) {
      this.advance(time);
      for (const note of this.held) this.suspended.add(note);
      this.held.clear();
      this.pressed.clear();
      this.grace = time + .22;
    }
  }

  function formatTime(seconds) {
    const whole = Math.max(0, Math.floor(seconds));
    return `${Math.floor(whole / 60)}:${String(whole % 60).padStart(2, "0")}`;
  }

  return { makeChart, monophonicTrack, arrangeTrack, makeKeyboard, makePlayChart, practicePhrase,
    estimateDifficulty, gradeLabels, gameModes, gameKeys, starsFor, makeTrack, validScore, builtInSongs, RhythmRound, formatTime };
})(
  typeof module === "object" ? require("../midi.js") : OcarinaMidi,
  typeof module === "object" ? require("./base-scores.js") : OcarinaHeroBaseScores,
  typeof module === "object" ? require("./repertoire.js") : OcarinaHeroRepertoire
);

if (typeof module === "object") module.exports = OcarinaHeroMusic;
