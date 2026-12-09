"use strict";

const OcarinaHeroMusic = ((midi, baseScores) => {
  const keys = ["A", "S", "D", "F", "G", "H", "J", "K", "L", "Q", "W", "E"];
  const gameKeys = ["A", "S", "D", "J", "K", "L"];
  // C4–D5. Each pair uses one pad from each thumb's group.
  const fingerings = [
    [0], [0, 3], [1], [1, 3], [2], [3], [2, 3], [4],
    [2, 4], [5], [2, 5], [1, 4], [0, 4], [1, 5], [0, 5],
  ];
  const HIT_WINDOW = 0.18;
  const PERFECT_WINDOW = 0.085;
  const PAIR_WINDOW = 0.08;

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

  function makePlayChart(chart) {
    const notes = [];
    const previous = [];
    for (const note of chart.notes) {
      // Combine very close attacks in the game chart so both thumbs have time to move.
      if (notes.length && note.start - notes.at(-1).start < .09) continue;
      let pitch = note.pitch;
      while (pitch < 60) pitch += 12;
      while (pitch > 74) pitch -= 12;
      const playable = { ...note, pitch, pads: fingerings[pitch - 60], spacing: Infinity };
      for (const pad of playable.pads) {
        const last = previous[pad];
        if (last) {
          const gap = playable.start - last.start;
          playable.spacing = Math.min(playable.spacing, gap);
          last.spacing = Math.min(last.spacing, gap);
        }
        previous[pad] = playable;
      }
      notes.push(playable);
    }
    return { duration: chart.duration, notes };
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
    const simpleSong = (id, title, bpm, palette, sequence, author = "Melodia tradizionale") => ({
      id, title, author, palette, bpm,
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
    return [
      simpleSong("lucciole", "Sentiero delle lucciole", 112, "verde", [
        ...lights, 76, [74, .5], [72, .5], 71, 74, [72, .5], [69, .5], [67, 2], [null, 1],
        ...lights, 72, 76, [74, .5], [71, .5], 69, [71, .5], [69, .5], [67, 3],
      ], "Melodia originale"),
      simpleSong("pioggia", "Pioggia sulle torri", 110, "blu", [
        ...storm, 74, [72, .5], [69, .5], 67, [65, .5], [64, .5], [62, 2],
        ...storm, [76, .5], [74, .5], 72, 69, [65, .5], [64, .5], [62, 2],
      ], "Melodia originale"),
      ...baseScores,
      simpleSong("martino", "Fra Martino", 100, "menta", [
        ...bellMotif, ...bellMotif, 64, 65, [67, 2], 64, 65, [67, 2],
        ...bellRun, ...bellRun, 60, 55, [60, 2], 60, 55, [60, 2],
      ]),
      simpleSong("stellina", "Brilla, brilla, stellina", 94, "pesca", [
        ...starStart, ...starMiddle, ...starMiddle, ...starStart,
      ]),
    ];
  }

  class RhythmRound {
    constructor(chart, speed) {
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
      while (this.cursor < this.notes.length && time > this.notes[this.cursor].start + HIT_WINDOW) {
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
      let distance = HIT_WINDOW;
      for (let index = this.cursor; index < this.notes.length; index++) {
        const note = this.notes[index];
        if (note.start > time + HIT_WINDOW) break;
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
      if (time < -HIT_WINDOW) return null;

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
        time - other.time <= PAIR_WINDOW && Math.abs(time - other.target.start) < HIT_WINDOW);
      const target = pair?.target ?? this.closest(pad, time);

      if (!target) {
        this.combo = 0;
        this.extra++;
        this.last = { rating: "extra", time, pads: [pad] };
        return null;
      }

      if (target.pads.length === 2) {
        const partner = this.pressed.get(target.pads.find((lane) => lane !== pad));
        if (!partner || (!partner.used && time - partner.time > PAIR_WINDOW)) {
          touch.target = target;
          this.last = { rating: "pair", time, pads: target.pads };
          return null;
        }
      }
      for (const lane of target.pads) this.pressed.get(lane).used = true;
      const rating = Math.abs(time - target.start) <= PERFECT_WINDOW ? "perfect" : "good";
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
        const tolerance = Math.min(0.13, (note.end - note.start) * 0.18);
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

  return { makeChart, monophonicTrack, arrangeTrack, makeKeyboard, makePlayChart, gameKeys, starsFor, makeTrack, validScore, builtInSongs, RhythmRound, formatTime };
})(
  typeof module === "object" ? require("../midi.js") : OcarinaMidi,
  typeof module === "object" ? require("./base-scores.js") : OcarinaHeroBaseScores
);

if (typeof module === "object") module.exports = OcarinaHeroMusic;
