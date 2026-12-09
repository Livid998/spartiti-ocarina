"use strict";

const OcarinaHeroMusic = ((midi) => {
  const keys = ["A", "S", "D", "F", "G"];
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

    const pitches = [...new Set(notes.map(({ pitch }) => pitch))].sort((a, b) => a - b);
    const lanes = keys.map((key) => ({ key, pitches: [] }));
    const pitchLane = new Map();
    for (const [index, pitch] of pitches.entries()) {
      const lane = pitches.length <= lanes.length
        ? index + Math.floor((lanes.length - pitches.length) / 2)
        : Math.round(index * (lanes.length - 1) / (pitches.length - 1));
      lanes[lane].pitches.push(pitch);
      pitchLane.set(pitch, lane);
    }
    for (const note of notes) note.lane = pitchLane.get(note.pitch);
    return { notes, lanes, duration: notes.at(-1)?.end ?? 0, bpm, variable, polyphonic };
  }

  function makeTrack(sequence, ticksPerBeat) {
    let start = 0;
    const notes = [];
    for (const entry of sequence) {
      const [pitch, beats] = Array.isArray(entry) ? entry : [entry, 1];
      const end = start + beats * ticksPerBeat;
      if (pitch !== null) notes.push({ pitch, start, end });
      start = end;
    }
    return { label: "Melodia", notes };
  }

  function builtInSongs() {
    const demo = midi.readMidi(midi.demoMidi());
    const first = demo.parts[0].notes;
    const offset = first.at(-1).end;
    const second = first.map((note, index) => ({
      pitch: index >= 12 ? note.pitch - 2 : note.pitch,
      start: note.start + offset,
      end: note.end + offset,
    }));
    const simpleSong = (id, title, bpm, palette, sequence) => ({
      id, title, author: "Melodia tradizionale", palette, bpm,
      ticksPerBeat: 96,
      tempoChanges: [{ tick: 0, microseconds: Math.round(60000000 / bpm) }],
      parts: [makeTrack(sequence, 96)],
    });
    const bellMotif = [60, 62, 64, 60];
    const bellRun = [[67, .5], [69, .5], [67, .5], [65, .5], 64, 60];
    const starStart = [60, 60, 67, 67, 69, 69, [67, 2], 65, 65, 64, 64, 62, 62, [60, 2]];
    const starMiddle = [67, 67, 65, 65, 64, 64, [62, 2]];
    return [
      {
        id: "inno", title: "Inno alla gioia", author: "Ludwig van Beethoven", palette: "lilla", bpm: 96,
        ticksPerBeat: demo.ticksPerBeat,
        tempoChanges: [{ tick: 0, microseconds: 625000 }],
        parts: [{ label: "Melodia", notes: [...first, ...second] }],
      },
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

  return { keys, makeChart, builtInSongs, RhythmRound, formatTime };
})(typeof module === "object" ? require("../midi.js") : OcarinaMidi);

if (typeof module === "object") module.exports = OcarinaHeroMusic;
