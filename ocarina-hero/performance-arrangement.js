"use strict";

const OcarinaHeroPerformanceArrangement = (() => {
  const pilots = {
    "habanera-da-carmen": {
      family: "fisarmonica",
      // Pickups cue each statement. The response, interlude and final reprise
      // have their own entries even when the transcription reaches the boundary legato.
      entries: [7, 15, 23, 31, 39, 47, 54.75, 62.75, 70.75, 78.75, 92, 94,
        96, 97, 105, 113, 121, 129, 137, 144.75, 152.75, 160.75, 168.75, 176, 180],
      dynamics: [[7, .82], [15, .91], [31, .87], [47, .96], [54.75, 1.01], [70.75, 1.04],
        [86, .98], [92, .74], [96, .77], [97, .87], [113, .94], [137, .98], [144.75, 1.02],
        [160.75, 1.07], [176, 1.08], [180, .96]],
    },
    "corde-del-vento-arpa": {
      family: "arpa",
      // Rising opening, high answer, softer echo, low closing figure.
      entries: [0, 4, 8, 12, 16],
      dynamics: [[0, .76], [2, .95], [3, .81], [4, .86], [5, 1.04], [7, .85],
        [8, .74], [9, .92], [11, .77], [12, .80], [13, .94], [13.5, .82], [14, .89], [16, .69]],
    },
  };

  function supports(editionId, family) {
    return Object.hasOwn(pilots, editionId) && pilots[editionId].family === family;
  }

  const clamp = (value, minimum, maximum) => Math.min(maximum, Math.max(minimum, value));
  const steps = (value, intervals) => Math.round(value * intervals) / intervals;

  function lastAt(values, at) {
    let first = 0;
    let last = values.length;
    while (first < last) {
      const middle = Math.floor((first + last) / 2);
      if (values[middle] <= at + .000001) first = middle + 1;
      else last = middle;
    }
    return Math.max(0, first - 1);
  }

  function beatAt(beats, writtenTime) {
    const index = lastAt(beats, writtenTime);
    const start = beats[index] ?? 0;
    const length = (beats[index + 1] - start) || (start - beats[index - 1]) || .5;
    return index + (writtenTime - start) / length;
  }

  function curveAt(points, at) {
    for (let index = 1; index < points.length; index++) {
      const [end, to] = points[index];
      if (at > end) continue;
      const [start, from] = points[index - 1];
      const progress = clamp((at - start) / (end - start), 0, 1);
      return from + (to - from) * progress;
    }
    return points.at(-1)[1];
  }

  function notesWithin(target) {
    return target.compound?.notes ?? target.ornament ?? [target];
  }

  function adjacent(before, after, speed) {
    if (!before || !after || before.phrase !== after.phrase || before.pulse || after.pulse ||
        before.simultaneous || after.simultaneous) return false;
    const gap = (after.start - before.end) * speed;
    return gap >= -.002 && gap <= .02;
  }

  function voicePlan(voice, before, after, score, meter, speed) {
    const harp = score.family === "arpa";
    const fromPrevious = adjacent(before, voice, speed);
    const toNext = adjacent(voice, after, speed);
    const repeats = fromPrevious && before.pitch === voice.pitch;
    const legato = !harp && fromPrevious && !repeats;
    const outgoingLegato = !harp && toNext && voice.pitch !== after.pitch;
    const entry = !fromPrevious;
    const cadence = !toNext && voice.lengthBeats >= .72;
    const beat = Math.round(voice.beat);
    const onBeat = Math.abs(voice.beat - beat) < .055;
    const accent = onBeat ? beat % meter === 0 ? 1 : .45 : 0;
    const register = clamp((voice.pitch - (harp ? 67 : 68)) / 13, -1, 1);
    const weight = clamp((voice.lengthBeats - .3) / .95, 0, 1);
    const startBeat = score.entries[voice.phrase];
    const endBeat = score.entries[voice.phrase + 1] ?? startBeat + meter;
    const progress = clamp((voice.beat - startBeat) / (endBeat - startBeat), 0, 1);
    const swell = Math.sin(progress * Math.PI);
    const arc = curveAt(score.dynamics, voice.beat);
    const accentWeight = accent * (harp ? .025 : .048);
    const lift = (entry ? .041 : 0) + accentWeight + weight * .056 + swell * (harp ? .025 : .10);
    const ease = (repeats ? .027 : 0) + (cadence ? .023 : 0) + (voice.lengthBeats < .30 ? .035 : 0);
    // Keep the crossing figures light. The higher sustained reed line can
    // press forward, while high harp strings sound clear with a softer strike.
    const color = harp ? -register * .024 : register * weight * .037;
    const volume = steps(clamp(arc + lift - ease + color, .64, 1.15), 50);
    const pressure = steps(clamp(.40 + (arc - .83) * .75 + swell * .15 + accent * .08 +
      register * .06 + weight * .10 - (repeats ? .08 : 0) - (cadence ? .065 : 0), .20, .92), 10);
    const strike = steps(clamp(harp ? .46 + .15 * accent + .10 * weight + (entry ? .084 : 0) -
      .10 * register - (repeats ? .08 : 0) + (arc - .80) * .32 : .50 + .18 * accent +
        (entry || repeats ? .14 : 0) + .09 * swell, .27, .88), 10);
    const ring = harp ? steps(clamp(.89 + .12 * weight + (cadence ? .12 : 0) - .08 * register -
      (toNext && after.pitch === voice.pitch ? .14 : 0), .72, 1.12), 10) : 1;
    const articulation = voice.pulse ? "pulse" : harp ? "pluck" : repeats ? "reattack" : legato ? "legato" : "separated";
    return { volume, pressure, strike, ring, articulation, legato, outgoingLegato, entry, cadence };
  }

  function create({ editionId, family, notes, beats = [], beatsPerMeasure = 4, speed = 1, scoreFrom = 0 }) {
    if (!supports(editionId, family) || !notes?.length || !Number.isFinite(speed) || speed <= 0) return null;
    const score = pilots[editionId];
    const entries = [];
    const targets = new Map();
    for (const target of notes) {
      const targetVoices = [];
      targets.set(target, targetVoices);
      for (const member of notesWithin(target)) {
        const { pitch, start, end, pulse } = member;
        const writtenStart = scoreFrom + start * speed;
        const beat = beatAt(beats, writtenStart);
        const endBeat = beatAt(beats, scoreFrom + end * speed);
        const phrase = lastAt(score.entries, beat);
        entries.push({ target, targetVoices, pitch, start, end, pulse, beat, lengthBeats: endBeat - beat, phrase });
      }
    }
    entries.sort((before, after) => before.start - after.start);
    for (const [index, voice] of entries.entries()) {
      voice.simultaneous = Math.abs(voice.start - entries[index - 1]?.start) < .000001 ||
        Math.abs(entries[index + 1]?.start - voice.start) < .000001;
    }
    const voices = entries.map((voice, index) => {
      const { target, targetVoices, pitch, pulse, start, end, beat, phrase } = voice;
      const performance = voicePlan(voice, entries[index - 1], entries[index + 1], score, beatsPerMeasure, speed);
      const plan = {
        key: `${editionId}:${index}`, pitch, family, start, end, duration: end - start,
        delay: Math.max(0, start - target.start), pulse: Boolean(pulse), beat, phrase, ...performance,
      };
      targetVoices.push(plan);
      return plan;
    });
    return { id: editionId, family, voices, targets };
  }

  return { supports, create };
})();

if (typeof module === "object") module.exports = OcarinaHeroPerformanceArrangement;
