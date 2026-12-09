"use strict";

const OcarinaHeroMusic = ((midi, baseScores) => {
  const keys = ["A", "S", "D", "F", "G", "H", "J", "K", "L", "Q", "W", "E"];
  const HIT_WINDOW = 0.18;
  const PERFECT_WINDOW = 0.085;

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

  function playSections(chart) {
    const parts = [];
    let first = 0;
    let pitches = new Set();
    for (const [index, { pitch }] of chart.notes.entries()) {
      if (!pitches.has(pitch) && pitches.size === keys.length) {
        parts.push(chart.notes.slice(first, index));
        first = index;
        pitches = new Set();
      }
      pitches.add(pitch);
    }
    if (pitches.size) parts.push(chart.notes.slice(first));

    return parts.map((part, index) => {
      const offset = index ? part[0].start : 0;
      const lanes = makeKeyboard(part.map(({ pitch }) => pitch));
      const columns = new Map(lanes.map(({ pitch }, lane) => [pitch, lane]));
      const notes = part.map((note) => ({
        ...note,
        start: note.start - offset,
        end: note.end - offset,
        lane: columns.get(note.pitch),
        spacing: Infinity,
      }));
      const preceding = new Map();
      for (const note of notes) {
        const previous = preceding.get(note.lane);
        if (previous) {
          note.spacing = note.start - previous.start;
          previous.spacing = Math.min(previous.spacing, note.spacing);
        }
        preceding.set(note.lane, note);
      }
      const duration = index === parts.length - 1 ? chart.duration - offset : notes.at(-1).end;
      return { notes, lanes, offset, duration };
    });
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

  function validScore(item) {
    return typeof item?.id === "string" && item.id.length > 0 &&
      typeof item.title === "string" && item.title.trim().length > 0 && typeof item.author === "string" &&
      (item.palette === undefined || typeof item.palette === "string") &&
      Number.isInteger(item.ticksPerBeat) && item.ticksPerBeat > 0 &&
      Array.isArray(item.tempoChanges) && item.tempoChanges.every((tempo) =>
        Number.isInteger(tempo?.tick) && tempo.tick >= 0 &&
        Number.isInteger(tempo.microseconds) && tempo.microseconds > 0) &&
      Array.isArray(item.parts) && item.parts.length > 0 && item.parts.every((part) =>
        typeof part?.label === "string" && Array.isArray(part.notes) && part.notes.length > 0 &&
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
      this.holds = new Map();
      this.score = 0;
      this.combo = 0;
      this.bestCombo = 0;
      this.judged = 0;
      this.extra = 0;
      this.last = null;
    }

    get accuracy() {
      return this.judged + this.extra ? this.score / (this.judged + this.extra) : null;
    }

    judge(note, rating, time) {
      const points = rating === "perfect" ? 100 : rating === "good" ? 65 : 0;
      note.status = points ? "played" : "missed";
      this.judged++;
      this.score += points;
      this.combo = points ? this.combo + 1 : 0;
      this.bestCombo = Math.max(this.combo, this.bestCombo);
      this.last = { rating, time, lane: note.lane };
    }

    advance(time) {
      while (this.cursor < this.notes.length && time > this.notes[this.cursor].start + HIT_WINDOW) {
        const note = this.notes[this.cursor++];
        if (note.status === "waiting") this.judge(note, "miss", time);
      }
      for (const [input, note] of this.holds) {
        if (time >= note.end) {
          this.holds.delete(input);
          this.judge(note, note.rating, time);
        }
      }
    }

    press(lane, time, input) {
      if (time < -HIT_WINDOW) return null;
      this.advance(time);
      let target;
      let distance = HIT_WINDOW;
      for (let index = this.cursor; index < this.notes.length; index++) {
        const note = this.notes[index];
        if (note.start > time + HIT_WINDOW) break;
        const offset = Math.abs(note.start - time);
        if (note.lane === lane && note.status === "waiting" && offset <= distance) {
          target = note;
          distance = offset;
        }
      }

      if (!target) {
        this.combo = 0;
        this.extra++;
        this.last = { rating: "extra", time, lane };
        return null;
      }
      const rating = distance <= PERFECT_WINDOW ? "perfect" : "good";
      if (target.hold) {
        target.status = "held";
        target.rating = rating;
        this.holds.set(input, target);
        this.last = { rating: "hold", time, lane };
      } else {
        this.judge(target, rating, time);
      }
      return target;
    }

    release(input, time) {
      this.advance(time);
      const note = this.holds.get(input);
      if (!note) return;
      this.holds.delete(input);
      const tolerance = Math.min(0.13, (note.end - note.start) * 0.18);
      this.judge(note, time >= note.end - tolerance ? note.rating : "short", time);
    }
  }

  function formatTime(seconds) {
    const whole = Math.max(0, Math.floor(seconds));
    return `${Math.floor(whole / 60)}:${String(whole % 60).padStart(2, "0")}`;
  }

  return { makeChart, monophonicTrack, arrangeTrack, makeKeyboard, playSections, makeTrack, validScore, builtInSongs, RhythmRound, formatTime };
})(
  typeof module === "object" ? require("../midi.js") : OcarinaMidi,
  typeof module === "object" ? require("./base-scores.js") : OcarinaHeroBaseScores
);

if (typeof module === "object") module.exports = OcarinaHeroMusic;
