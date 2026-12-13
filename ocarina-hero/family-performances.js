"use strict";

const OcarinaHeroFamilyPerformances = (() => {
  const habanera = "habanera-da-carmen";
  const habaneraDrum = habanera + "-tamburo";
  // Give the player the bass on statements of the theme; the band keeps the intervening phrases.
  const bassStatements = [[4, 8], [12, 16], [24, 28], [40, 44], [49, 53], [69, 73], [83, 87]];
  const bassButtons = [[48], [55], [48, 52, 55]];
  const pitchClass = pitch => (pitch + 120) % 12;

  function freeNotes(lane, pitch) {
    return bassButtons[lane]?.slice() ?? [pitch];
  }

  function notesFromBacking(rows) {
    const groups = new Map();
    for (const [tick, duration, role, , ...pitches] of rows) {
      if (role !== "B" || duration <= 0 || !pitches.length) continue;
      const event = groups.get(tick) ?? { tick, duration: 0, pitches: [] };
      event.duration = Math.max(duration, event.duration);
      for (const pitch of pitches) {
        if (!event.pitches.includes(pitch)) event.pitches.push(pitch);
      }
      event.pitches.sort((left, right) => left - right);
      groups.set(tick, event);
    }
    return [...groups.values()].sort((left, right) => left.tick - right.tick);
  }

  function pulse(event, until, fixedPad, pitches = [event.pitches[0]]) {
    const end = Math.min(until, event.tick + event.duration);
    return pitches.map(pitch => ({ pitch, start: event.tick, end, fixedPad, pulse: true }));
  }

  function percussion(track, bass, ppq) {
    const measureLength = ppq * 2;
    const notes = bass.filter(({ tick }) => tick < track.endTick).flatMap(event => {
      const accent = event.tick % measureLength === 0;
      const fixedPad = accent ? 0 : 1;
      return pulse(event, Math.min(track.endTick, event.tick + Math.round(ppq * .24)), fixedPad, [accent ? 38 : 42]);
    });
    return notes.length ? { ...track, notes, ...(track.performanceNotes ? { performanceNotes: notes } : {}) } : track;
  }

  function chordAbove(root, bar) {
    const chordRoot = 48 + pitchClass(root);
    const pitchClasses = new Set(bar.flatMap(event => event.pitches.map(pitch => pitchClass(pitch - root))));
    if (pitchClasses.size !== 3) return null;
    return [...pitchClasses].sort((a, b) => a - b).map(distance => chordRoot + distance);
  }

  function accordion(track, bass, ppq) {
    const notes = [];
    const playerBacking = [];
    const measureLength = ppq * 2;
    const byBar = new Map();
    for (const event of bass) {
      const measure = Math.floor(event.tick / measureLength);
      const events = byBar.get(measure) ?? [];
      events.push(event);
      byBar.set(measure, events);
    }
    for (const [from, to] of bassStatements) {
      for (let measure = from; measure < to; measure++) {
        const tick = measure * measureLength;
        const rows = byBar.get(measure);
        const root = rows?.find(event => event.tick === tick);
        if (!root || tick >= track.endTick) continue;
        const leadPitch = root.pitches[0];
        const chord = measure === to - 1 ? chordAbove(leadPitch, rows) : null;
        const firstEnd = Math.min(track.endTick, tick + Math.round(ppq * (chord ? .43 : .65)));
        notes.push(...pulse(root, firstEnd, chord ? 2 : 0, chord ?? [leadPitch]));
        playerBacking.push([tick, leadPitch]);
        if (chord) continue;
        const secondHalf = rows.filter(event => event.tick >= tick + ppq && event.tick < track.endTick);
        const fifth = pitchClass(leadPitch + 7);
        const alternate = secondHalf.find(event => event.pitches.some(pitch => pitchClass(pitch) === fifth)) ??
          secondHalf.find(event => event.pitches.some(pitch => pitchClass(pitch) !== pitchClass(leadPitch)));
        if (!alternate) continue;
        const alternatePitch = alternate.pitches.find(pitch => pitchClass(pitch) === fifth) ??
          alternate.pitches.find(pitch => pitchClass(pitch) !== pitchClass(leadPitch));
        const until = Math.min(track.endTick, alternate.tick + Math.round(ppq * .34));
        notes.push(...pulse(alternate, until, 1, [alternatePitch]));
        playerBacking.push([alternate.tick, alternatePitch]);
      }
    }
    if (!notes.length) return track;
    const order = (left, right) => left.start - right.start || Number(Boolean(left.pulse)) - Number(Boolean(right.pulse));
    return { ...track, playerBacking, polyphonic: true, notes: [...track.notes, ...notes].sort(order),
      ...(track.performanceNotes ? { performanceNotes: [...track.performanceNotes, ...notes].sort(order) } : {}) };
  }

  function standardTrack(item, original, backingRows) {
    if ((item.id !== habanera && item.id !== habaneraDrum) || !Array.isArray(backingRows) || !original.notes.length ||
        !original.sections?.length) return original;
    const ppq = original.ticksPerBeat ?? item.ticksPerBeat;
    if (!Number.isFinite(ppq) || ppq <= 0) return original;
    const bass = notesFromBacking(backingRows);
    return item.id === habaneraDrum ? percussion(original, bass, ppq) : accordion(original, bass, ppq);
  }

  function drumCues(backingRows, until) {
    const cues = new Map();
    for (const [tick, duration, role, gain, ...pitches] of backingRows ?? []) {
      if (tick >= until || duration <= 0 || !pitches.length || !["B", "P", "D"].includes(role)) continue;
      const weight = (role === "D" ? 1.1 : role === "B" ? .8 : .56) + Math.max(0, Math.min(1, gain ?? .5)) * .2;
      if ((cues.get(tick)?.weight ?? 0) >= weight) continue;
      cues.set(tick, { tick, endTick: Math.min(until, tick + duration), role, weight });
    }
    return [...cues.values()].sort((a, b) => a.tick - b.tick);
  }

  function track(item, original, backingRows, { layoutVersion } = {}) {
    const prepared = standardTrack(item, original, backingRows);
    if (layoutVersion !== 4 || !prepared.sections?.some(section => section.family === "tamburo")) return prepared;
    const cues = drumCues(backingRows, prepared.endTick);
    return cues.length ? { ...prepared, drumCues: cues } : prepared;
  }

  function backingRows(rows, track) {
    if (!track?.playerBacking?.length && !track?.playerDrums?.length) return rows;
    const played = new Set((track.playerBacking ?? []).map(([tick, pitch]) => tick + "|" + pitch));
    const drums = new Set(track.playerDrums);
    return rows.flatMap(row => {
      const [tick, duration, role, volume, ...tones] = row;
      if (role === "D" && drums.has(tick)) return [];
      if (role !== "B") return [row];
      const audible = tones.filter(pitch => !played.has(tick + "|" + pitch));
      return audible.length ? [[tick, duration, role, volume, ...audible]] : [];
    });
  }

  return { track, backingRows, freeNotes };
})();

if (typeof module === "object") module.exports = OcarinaHeroFamilyPerformances;
