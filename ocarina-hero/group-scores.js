"use strict";

const OcarinaHeroGroupScores = (({ tempoTimeline, validMeter }, { makeBacking }) => {
  const dedicated = {
    "lanterna-lago": {
      family: "arpa", meter: [3, 4], turns: [[5, 10], [15, 20]], replyBeats: [1, 2],
      title: "Risposta d’arpa",
    },
    "danza-dei-korogu": {
      family: "fisarmonica", meter: [3, 4], turns: [[4, 8], [12, 16], [20, 24], [28, 32], [36, 40], [44, 48]],
      replyBeats: [0, 2], title: "Risposta di fisarmonica", innerSupport: true,
    },
    "rondo-all-hyruliana": {
      family: "clavicembalo", meter: [4, 4], turns: [[4, 8], [12, 16], [20, 24], [28, 32], [36, 40]],
      replyBeats: [1, 3], title: "Risposta di clavicembalo",
    },
  };
  const timbreFamilies = new Set(["ocarina", "arpa", "fisarmonica", "tamburo", "clavicembalo", "violoncello", "pianoforte"]);
  const registerCenter = { ocarina: 68, arpa: 68, fisarmonica: 62, clavicembalo: 64, violoncello: 52, pianoforte: 64 };
  const sourceRank = { R: 2.9, P: 1.9, S: .65 };
  const dissonantIntervals = new Set([1, 2, 6, 10, 11]);
  const consonances = new Set([3, 4, 5, 7, 8, 9]);
  const cache = new WeakMap();
  const epsilon = 1e-7;

  function byAttack(a, b) {
    return a.start - b.start || a.pitch - b.pitch;
  }

  function register(pitch, center) {
    return pitch + 12 * Math.round((center - pitch) / 12);
  }

  function defaultPartner(family, category) {
    if (family !== "ocarina") return "ocarina";
    if (category === "ragtime") return "pianoforte";
    if (category === "classica") return "clavicembalo";
    return "arpa";
  }

  function firstAt(notes, tick) {
    let first = 0;
    let last = notes.length;
    while (first < last) {
      const middle = Math.floor((first + last) / 2);
      if (notes[middle].start < tick) first = middle + 1;
      else last = middle;
    }
    return first;
  }

  function backingParts(events, timeline) {
    const voices = [];
    const accents = [];
    for (const { start, duration, accent, voices: parts } of events) {
      if (accent > 0) accents.push({ start, end: start + duration, accent });
      for (const part of parts) {
        voices.push({ ...part, start, end: start + part.duration, tick: Math.round(timeline.tickAt(start)) });
      }
    }
    return { voices, accents };
  }

  function nearestLead(line, tick, distance) {
    const next = firstAt(line, tick + epsilon);
    const before = line[next - 1];
    if (before && before.end > tick) return before;
    const after = line[next];
    const near = before && (!after || tick - before.end < after.start - tick) ? before : after;
    return near && Math.max(near.start - tick, tick - near.end) <= distance ? near : null;
  }

  function harmonyPitch(melody, lead, tick, beatTicks, center, previous) {
    let winner = register(lead.pitch + 7, center);
    let best = -Infinity;
    for (let index = firstAt(melody, tick - beatTicks); index < melody.length; index++) {
      const note = melody[index];
      if (note.start > tick + beatTicks * 1.1) break;
      if (!consonances.has((note.pitch - lead.pitch + 144) % 12)) continue;
      const pitch = register(note.pitch, center);
      const movement = previous === undefined ? 0 : Math.abs(pitch - previous);
      const fit = -Math.abs(tick - note.start) / beatTicks - movement * .08;
      if (fit > best) {
        best = fit;
        winner = pitch;
      }
    }
    return winner;
  }

  function addScaffold(voices, melody, endTick, beatTicks, beatsPerBar, timeline) {
    const hasBass = voices.some(({ role }) => role === "B");
    function voice(tick, pitch, length, role, velocity) {
      const start = timeline.secondsAt(tick);
      const end = timeline.secondsAt(Math.min(endTick, tick + length));
      if (end - start >= .018) voices.push({ tick, start, end, pitch, velocity, role, normalization: .64 });
    }
    for (let beat = 0; beat * beatTicks < endTick; beat++) {
      const tick = Math.round(beat * beatTicks);
      const current = nearestLead(melody, tick, beatTicks * .9);
      if (!current) continue;
      const harmonyStart = Math.max(0, tick - (beat % beatsPerBar) * beatTicks);
      const root = nearestLead(melody, harmonyStart, beatTicks) ?? current;
      const bass = register(beat % beatsPerBar === 0 ? root.pitch : current.pitch, 46);
      const lower = harmonyPitch(melody, current, tick, beatTicks, 57);
      const response = harmonyPitch(melody, current, tick + beatTicks * .48, beatTicks, 64, lower);
      if (!hasBass) voice(tick, bass, beatTicks * .82, "B", beat % beatsPerBar === 0 ? .66 : .49);
      voice(tick, lower, beatTicks * .76, "S", .44);
      voice(Math.round(tick + beatTicks * .48), response, beatTicks * .33, "P", .62);
    }
  }

  function replyBuckets(voices, beatTicks) {
    const buckets = new Map();
    for (const voice of voices) {
      if (!Object.hasOwn(sourceRank, voice.role) || voice.continued) continue;
      const beat = Math.floor((voice.tick + epsilon) / beatTicks);
      if (!buckets.has(beat)) buckets.set(beat, []);
      buckets.get(beat).push(voice);
    }
    return buckets;
  }

  function extractReplies({ melody, selected, family, endTick, beatTicks, beatsPerBar, timeline, buckets, chooseBeat, belongs, used }) {
    const line = [];
    let previousStart = -Infinity;
    let previousEnd = -Infinity;
    let previousPitch;
    const center = registerCenter[family] ?? 64;

    function playable(tick) {
      const start = timeline.secondsAt(tick);
      if (!belongs(tick) || start < previousEnd - epsilon || start - previousStart < .16) return false;
      const boundary = firstAt(selected, tick + epsilon);
      const before = selected[boundary - 1];
      const after = selected[boundary];
      return (!before || before.end <= tick && tick - before.start >= beatTicks * .24) &&
        (!after || after.start >= tick + beatTicks * .2);
    }

    for (let beat = 0; beat * beatTicks < endTick; beat++) {
      if (!chooseBeat(beat, beatsPerBar)) continue;
      const tick = Math.round(beat * beatTicks);
      const candidates = buckets.get(beat) ?? [];
      let choice;
      let best = -Infinity;
      for (const voice of candidates) {
        if (used.has(voice) || !playable(voice.tick)) continue;
        const lead = nearestLead(melody, voice.tick, beatTicks * .45);
        const placed = register(voice.pitch, center);
        const pitch = lead?.start === voice.tick && lead.pitch === placed ? placed - 12 : placed;
        const interval = lead ? (pitch - lead.pitch + 144) % 12 : 7;
        const leap = previousPitch === undefined ? 0 : Math.abs(previousPitch - pitch);
        const suitability = sourceRank[voice.role] + voice.velocity + (lead ? 0 : .42) -
          (dissonantIntervals.has(interval) ? 1.65 : 0) - leap * .055 -
          (lead?.pitch === pitch ? 1.5 : 0) - (pitch === previousPitch ? .3 : 0);
        if (suitability > best) {
          best = suitability;
          choice = { voice, pitch };
        }
      }

      // Fill a missing response only after a measure without an attack. A
      // local chord tone follows the lead rather than filling an actual rest.
      const replyTick = Math.round(tick + beatTicks * .48);
      const last = line.at(-1);
      if (!choice && (!last || replyTick - last.start > beatTicks * Math.min(beatsPerBar, 4) + epsilon) && playable(replyTick)) {
        const lead = nearestLead(melody, replyTick, beatTicks * .66);
        if (lead) {
          choice = { pitch: harmonyPitch(melody, lead, replyTick, beatTicks, center, previousPitch) };
        }
      }
      if (!choice) continue;

      const { voice, pitch } = choice;
      const start = voice?.tick ?? replyTick;
      const nextLead = selected[firstAt(selected, start + epsilon)];
      const writtenEnd = voice ? Math.round(timeline.tickAt(voice.end)) : start + Math.round(beatTicks * .43);
      const end = Math.min(endTick, writtenEnd, start + Math.round(beatTicks * .92), nextLead?.start ?? Infinity);
      const when = timeline.secondsAt(start);
      if (timeline.secondsAt(end) - when < .035) continue;
      line.push({ pitch, start, end });
      if (voice) used.add(voice);
      previousStart = when;
      previousEnd = timeline.secondsAt(end) + .045;
      previousPitch = pitch;
    }
    if (line.length || selected.length) return line;
    // A very short score still has a second playable line. Use its own pitches.
    const seed = melody[0];
    return [{ pitch: register(seed.pitch, center - 7), start: seed.start, end: seed.end }];
  }

  function roleTrack(sheet, tempo, family, label, notes) {
    return {
      label, notes: notes.sort(byAttack), ticksPerBeat: sheet.ticksPerBeat, tempoChanges: tempo,
      meter: sheet.meter, endTick: sheet.endTick, sections: [{ fromTick: 0, family }],
    };
  }

  function roleVoices(role, timeline) {
    return role.track.notes.map((note) => ({
      tick: note.start, start: timeline.secondsAt(note.start), end: timeline.secondsAt(note.end),
      pitch: note.pitch, role: "R", velocity: .68, normalization: .9,
      family: role.family, counterpart: true, ...(note.pulse ? { pulse: true } : {}),
    }));
  }

  function innerSupport(voices, melody, endTick, beatTicks, barTicks, timeline) {
    const bars = new Map();
    for (const voice of voices) {
      const bar = Math.floor(voice.tick / barTicks);
      if (!bars.has(bar)) bars.set(bar, []);
      bars.get(bar).push(voice);
    }

    const support = [];
    for (const [bar, notes] of bars) {
      const tick = Math.round(bar * barTicks + beatTicks);
      const lead = nearestLead(melody, tick, beatTicks * .6);
      const root = notes.find(({ role }) => role === "B");
      if (!lead || !root) continue;
      const eligible = (pitch) => {
        const fromLead = (pitch - lead.pitch + 144) % 12;
        const fromBass = (pitch - root.pitch + 144) % 12;
        return consonances.has(fromLead) && consonances.has(fromBass);
      };
      const written = notes.find((note) => Object.hasOwn(sourceRank, note.role) && eligible(note.pitch));
      const pitch = written ? register(written.pitch, 55) : harmonyPitch(melody, lead, tick, beatTicks, 55);
      if (!eligible(pitch)) continue;
      const start = timeline.secondsAt(tick);
      const end = timeline.secondsAt(Math.min(endTick, tick + Math.round(beatTicks * .92)));
      if (end > start + .018) support.push({ tick, start, end, pitch, role: "S", velocity: .41, normalization: .73 });
    }
    return support;
  }

  function gainSegment(points, from, until, speed) {
    if (!points?.length) return undefined;
    function at(time) {
      for (let index = 1; index < points.length; index++) {
        const [end, value] = points[index];
        if (end < time) continue;
        const [start, before] = points[index - 1];
        return start < end ? before + (value - before) * Math.max(0, time - start) / (end - start) : value;
      }
      return points.at(-1)[1];
    }
    return [[0, at(from)], ...points.filter(([time]) => time > from && time < until)
      .map(([time, value]) => [(time - from) / speed, value]), [(until - from) / speed, at(until)]];
  }

  function createBacking(voices, accents, partner, fullDuration) {
    const together = [...voices, ...partner].sort((a, b) => a.start - b.start);
    return ({ from = 0, duration = fullDuration - from, speed = 1, includePartner = true } = {}) => {
      if (![from, duration, speed].every(Number.isFinite) || from < 0 || duration <= 0 || speed <= 0) return [];
      const until = Math.min(fullDuration, from + duration);
      const events = new Map();
      for (const voice of includePartner ? together : voices) {
        if (voice.start >= until - epsilon) break;
        if (voice.end <= from + epsilon) continue;
        const continued = voice.start < from - epsilon;
        if (continued && (voice.role === "P" || voice.role === "D" || voice.family === "arpa" || voice.family === "clavicembalo")) continue;
        const start = Math.max(from, voice.start);
        const end = Math.min(until, voice.end);
        const length = (end - start) / speed;
        if (length <= epsilon || !voice.counterpart && length < .018) continue;
        const envelope = gainSegment(voice.gainPoints, start - voice.start, end - voice.start, speed);
        const at = (start - from) / speed;
        const event = events.get(at) ?? { start: at, duration: 0, voices: [], ensemble: true };
        event.duration = Math.max(event.duration, length);
        event.voices.push({
          pitch: voice.pitch, role: voice.role, velocity: voice.velocity, duration: length,
          normalization: voice.normalization, continued,
          ...(envelope ? { gainPoints: envelope } : {}),
          ...(voice.counterpart ? { counterpart: true, family: voice.family, ...(voice.pulse ? { pulse: true } : {}) } : {}),
        });
        events.set(at, event);
      }
      const percussion = accents.filter(({ start }) => start >= from - epsilon && start < until - epsilon)
        .map(({ start, end, accent }) => ({
          start: Math.max(0, (start - from) / speed), duration: (Math.min(until, end) - start) / speed, accent, voices: [],
        }));
      return [...events.values(), ...percussion].sort((a, b) => a.start - b.start);
    };
  }

  function fingerprint(id, choice, roles) {
    const text = JSON.stringify([1, id, choice, roles.map(({ family, track }) =>
      [family, track.ticksPerBeat, track.tempoChanges, track.meter, track.endTick,
        track.notes.map(({ pitch, start, end, pulse }) => [pitch, start, end, Boolean(pulse)])])]);
    let hash = 0x811c9dc5;
    for (let index = 0; index < text.length; index++) hash = Math.imul(hash ^ text.charCodeAt(index), 0x01000193);
    return (hash >>> 0).toString(16).padStart(8, "0");
  }

  function arrange({ song, trackIndex = 0, track = song?.parts?.[trackIndex], family = "ocarina" } = {}) {
    const ticksPerBeat = track?.ticksPerBeat ?? song?.ticksPerBeat;
    if (!song?.id || !track?.notes?.length || !Number.isFinite(ticksPerBeat) || ticksPerBeat <= 0) return null;
    const cachedBySong = cache.get(song) ?? new WeakMap();
    const cachedByTrack = cachedBySong.get(track) ?? new Map();
    const cacheKey = String(trackIndex) + ":" + family;
    if (cachedByTrack.has(cacheKey)) return cachedByTrack.get(cacheKey);

    const recipe = Object.hasOwn(dedicated, song.id) ? dedicated[song.id] : undefined;
    const leadFamily = recipe ? "ocarina" : timbreFamilies.has(family) ? family : "ocarina";
    const replyFamily = recipe?.family ?? defaultPartner(leadFamily, song.category);
    const tempo = track.tempoChanges ?? song.tempoChanges ?? [];
    const writtenMeter = track.meter ?? song.meter;
    const meter = validMeter(writtenMeter) ? writtenMeter : recipe?.meter ?? [4, 4];
    const [numerator, denominator] = meter;
    const compound = denominator >= 8 && numerator >= 6 && numerator % 3 === 0;
    const beatTicks = ticksPerBeat * 4 / denominator * (compound ? 3 : 1);
    const beatsPerBar = compound ? numerator / 3 : numerator;
    const barTicks = beatTicks * beatsPerBar;
    const valid = track.notes.filter(({ pitch, start, end }) =>
      Number.isInteger(pitch) && pitch >= 0 && pitch <= 127 && Number.isInteger(start) && start >= 0 && Number.isInteger(end) && end > start);
    const leadNotes = valid.filter(({ pulse }) => !pulse);
    const melody = (leadNotes.length ? leadNotes : valid).map(({ pitch, start, end, pulse }) =>
      ({ pitch, start, end, ...(pulse ? { pulse: true } : {}) })).sort(byAttack);
    if (!melody.length) return null;

    const declaredEnd = Number.isFinite(track.endTick) ? track.endTick : 0;
    const endTick = valid.reduce((latest, { end }) => Math.max(latest, end), declaredEnd);
    const timeline = tempoTimeline(ticksPerBeat, tempo);
    const fullDuration = timeline.secondsAt(endTick);
    const index = Number.isInteger(Number(trackIndex)) ? Number(trackIndex) : 0;
    const { voices, accents } = backingParts(makeBacking({
      songId: song.id, trackIndex: index, track, ticksPerBeat, tempoChanges: tempo, duration: fullDuration,
    }), timeline);
    for (const note of leadNotes.length ? valid.filter(({ pulse }) => pulse) : []) {
      voices.push({ tick: note.start, start: timeline.secondsAt(note.start), end: timeline.secondsAt(note.end),
        pitch: note.pitch, role: "B", velocity: .56, normalization: .74 });
    }
    if (!voices.some(({ role }) => Object.hasOwn(sourceRank, role))) {
      addScaffold(voices, melody, endTick, beatTicks, beatsPerBar, timeline);
    }
    voices.sort((a, b) => a.start - b.start);
    const inReplyTurn = (tick) => recipe?.turns.some(([from, until]) => tick >= from * barTicks && tick < until * barTicks) ?? false;
    const mainTheme = melody.filter(({ start }) => !inReplyTurn(start));
    const answerTheme = melody.filter(({ start }) => inReplyTurn(start));
    const chooseBeat = (beat, beats) => !recipe || recipe.replyBeats.includes(beat % beats);
    const used = new Set();
    const options = { melody, used, endTick, beatTicks, beatsPerBar, timeline, buckets: replyBuckets(voices, beatTicks), chooseBeat };
    const mainReplies = recipe && answerTheme.length ? extractReplies({
      ...options, selected: mainTheme, family: leadFamily, belongs: inReplyTurn,
    }) : [];
    const answerReplies = extractReplies({
      ...options, selected: answerTheme, family: replyFamily, belongs: (tick) => !inReplyTurn(tick),
    });

    const sheet = { ticksPerBeat, meter, endTick };
    const lead = { id: "melodia", family: leadFamily, title: "Melodia",
      track: roleTrack(sheet, tempo, leadFamily, "Melodia", [...mainTheme, ...mainReplies]) };
    const answerTitle = recipe?.title ?? "Risposta";
    const answer = { id: "risposta", family: replyFamily, title: answerTitle,
      track: roleTrack(sheet, tempo, replyFamily, answerTitle, [...answerTheme, ...answerReplies]) };
    const played = [...lead.track.notes, ...answer.track.notes];
    const attacks = new Set(played.map(({ start, pitch }) => start + ":" + pitch));
    const pitchClasses = new Set(played.map(({ start, pitch }) => start + ":" + pitch % 12));
    // Drop melodic doubles at the same onset, even if the arrangement folded
    // the double down an octave. Leave the bass and sustained chord structure.
    const accompaniment = recipe?.innerSupport ? [...voices, ...innerSupport(voices, melody, endTick, beatTicks, barTicks, timeline)] : voices;
    const base = accompaniment.filter((voice) => !used.has(voice) && !attacks.has(voice.tick + ":" + voice.pitch) &&
      (!(voice.role === "P" || voice.role === "R") || !pitchClasses.has(voice.tick + ":" + voice.pitch % 12)));
    base.sort((left, right) => left.start - right.start);
    lead.backing = createBacking(base, accents, roleVoices(answer, timeline), fullDuration);
    answer.backing = createBacking(base, accents, roleVoices(lead, timeline), fullDuration);

    const roles = [lead, answer];
    const group = { id: song.id, version: fingerprint(song.id, trackIndex, roles), roles };
    cachedByTrack.set(cacheKey, group);
    cachedBySong.set(track, cachedByTrack);
    cache.set(song, cachedBySong);
    return group;
  }

  return { arrange };
})(typeof module === "object" ? require("./music.js") : OcarinaHeroMusic,
  typeof module === "object" ? require("./accompaniment.js") : OcarinaHeroAccompaniment);

if (typeof module === "object") module.exports = OcarinaHeroGroupScores;
