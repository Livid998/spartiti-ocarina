"use strict";

const OcarinaHeroLayouts = (() => {
  const capacity = 12;
  const names = ["Do", "Re", "Mi", "Fa", "Sol", "La", "Si"];
  const whitePitches = [60, 62, 64, 65, 67, 69, 71];
  const blackPitches = [61, 63, 66, 68, 70];
  const blackColumns = [.5, 1.5, 3.5, 4.5, 5.5];
  const openStrings = [36, 43, 50, 57];
  const keyboardPad = [0, 7, 1, 8, 2, 3, 9, 4, 10, 5, 11, 6];
  const stringPad = [0, 0, 1, 1, 2, 3, 3, 4, 4, 5, 5, 6];
  const sixKeys = ["A", "S", "D", "J", "K", "L"];
  const pitchClass = pitch => ((pitch % 12) + 12) % 12;

  function lane(id, key, label, kind, pitch, column = id) {
    return { id, key, label, kind, column, ...(pitch === undefined ? {} : { pitch }) };
  }

  const fingerHoles = sixKeys.map((key, id) => lane(id, key, "Foro " + (id + 1), "hole"));
  const lyra = whitePitches.map((pitch, id) => lane(id, "ASDFJKL"[id], names[id], "string", pitch));
  const cello = openStrings.map((pitch, id) => lane(id, "ASJK"[id], ["Do2", "Sol2", "Re3", "La3"][id], "string", pitch));
  const drum = [lane(0, "A", "Bordo", "drum", 38), lane(1, "L", "Tocco", "drum", 42)];
  const bellows = ["Basso", "Alternato", "Accordo", "Gravi", "Medi", "Acuti"].map((label, id) =>
    lane(id, sixKeys[id], label, id < 3 ? "bass" : "treble", [48, 55, 60, 64, 67, 72][id]));
  const keyboard = [
    ...whitePitches.map((pitch, id) => lane(id, "ASDFGHJ"[id], names[id], "white", pitch)),
    ...blackPitches.map((pitch, index) => lane(index + 7, "WETYU"[index],
      names[Math.floor(blackColumns[index])] + "♯", "black", pitch, blackColumns[index])),
  ];

  function forFamily(family) {
    const simple = { ocarina: fingerHoles, arpa: lyra, tamburo: drum, violoncello: cello, fisarmonica: bellows };
    return { id: family === "arpa" ? "lira" : family, family, lanes: simple[family] ?? keyboard, capacity };
  }

  function drumPitch(note) {
    if (note.pitch === 38 || note.pitch === 42) return note.pitch;
    return note.downbeat ? 38 : 42;
  }

  function celloPads(pitch, preferred) {
    const natural = Math.max(0, openStrings.findLastIndex(open => pitch >= open));
    const positions = openStrings.flatMap((open, string) => string === natural || pitch >= open && pitch - open <= 24 ? [string] : []);
    const position = preferred ?? natural;
    return positions.sort((a, b) => Math.abs(a - position) - Math.abs(b - position) || b - a);
  }

  function celloPositions(notes) {
    const counts = new Map();
    for (const note of notes) counts.set(note.pitch, (counts.get(note.pitch) ?? 0) + 1);
    if (counts.size < 3) return {};
    let before = 0;
    const positions = {};
    for (const pitch of [...counts.keys()].sort((a, b) => a - b)) {
      const count = counts.get(pitch);
      // Use successive strings within the passage's register. Keep repeats on
      // the same string, and choose only finger positions reachable from its open note.
      const suggested = Math.floor(4 * (before + count / 2) / notes.length);
      positions[pitch] = celloPads(pitch, suggested)[0];
      before += count;
    }
    return positions;
  }

  function candidates(note, family, positions) {
    const degree = pitchClass(note.pitch);
    switch (family) {
      case "tamburo": return [note.pitch === 38 ? 0 : 1];
      case "pianoforte":
      case "clavicembalo": return [keyboardPad[degree]];
      case "arpa": return [stringPad[degree]];
      case "violoncello": return celloPads(note.pitch, positions?.[note.pitch]);
      case "fisarmonica": {
        if (Number.isInteger(note.fixedPad) && note.fixedPad >= 0 && note.fixedPad < 6) return [note.fixedPad];
        if (note.pulse) return [degree === 0 || degree === 9 ? 0 : degree === 7 ? 1 : 2];
        return [3 + Math.floor(stringPad[degree] * 3 / 7)];
      }
      default: return note.pads ?? [0];
    }
  }

  function fixedHand(family, pad) {
    if (family === "fisarmonica" || family === "ocarina") return pad < 3 ? 0 : 1;
    return null;
  }

  function translateDrums(note) {
    const rewrite = member => ({ ...member, pitch: drumPitch({ ...note, ...member }), hold: false });
    const target = { ...rewrite(note), pulse: true };
    delete target.letRing;
    if (note.compound) {
      const distinct = new Map();
      for (const member of note.compound.notes.map(rewrite)) {
        const key = member.start + "|" + member.pitch;
        if (!distinct.has(key) || distinct.get(key).end < member.end) distinct.set(key, member);
      }
      const members = [...distinct.values()];
      if (members.length > 1) target.compound = { ...note.compound, notes: members };
      else delete target.compound;
    }
    return target;
  }

  function makeCompound(onset, kind = "chord") {
    const first = onset[0];
    const distinct = new Map();
    for (const note of onset) {
      for (const { pitch, start, end, family, pulse } of note.compound?.notes ?? [note]) {
        const key = start + "|" + pitch + "|" + Boolean(pulse);
        if (!distinct.has(key) || distinct.get(key).end < end) distinct.set(key,
          { pitch, start, end, ...(family ? { family } : {}), ...(pulse ? { pulse } : {}) });
      }
    }
    const notes = [...distinct.values()].sort((a, b) => a.start - b.start);
    if (notes.length === 1) return { ...first, end: notes[0].end };
    const target = { ...first, hold: false, end: Math.max(...notes.map(({ end }) => end)), compound: { kind, notes } };
    delete target.letRing;
    return target;
  }

  function releaseTime(note, mode, speed) {
    return note.end - Math.min(mode.release * speed, (note.end - note.start) * mode.releaseRatio);
  }

  function freeHold(hold) {
    hold.hold = false;
    hold.letRing = true;
  }

  function fitOnset(onset, family, held, positions, recent) {
    if (family === "ocarina") return onset;
    const assigned = [];
    const hands = new Set();
    const pads = new Set();
    for (const note of onset) {
      const choices = candidates(note, family, positions);
      function allowed(id) {
        const hand = fixedHand(family, id);
        return !pads.has(id) && (hand === null || !hands.has(hand));
      }
      const free = choices.filter(allowed);
      const available = free.filter(pad => held.every(earlier => earlier.pads[0] !== pad));
      const id = available.find(pad => pad !== recent) ?? available[0] ?? free[0];
      if (id !== undefined && assigned.length < 2) {
        const target = { ...note, pads: [id] };
        assigned.push([target]);
        pads.add(id);
        hands.add(fixedHand(family, id));
      } else {
        const group = assigned.find(([earlier]) => choices.includes(earlier.pads[0]) ||
          fixedHand(family, choices[0]) !== null && fixedHand(family, choices[0]) === fixedHand(family, earlier.pads[0]));
        (group ?? assigned[0]).push(note);
      }
    }
    return assigned.map(group => group.length === 1 ? group[0] : makeCompound(group));
  }

  function makeDrumLine(track, speed) {
    // A pitched score played as percussion follows the score's own phrasing.
    // Only existing attacks contribute, including the first after a rest.
    const result = [];
    let previous;
    for (const note of track) {
      const last = result.at(-1);
      const phraseStart = !previous || note.start - previous.end >= .23 * speed;
      const space = !last || note.start - last.start >= .30 * speed;
      if (phraseStart || space && (note.downbeat || note.accent || note.start - last.start >= .53 * speed)) {
        const played = translateDrums({ ...note, compound: undefined });
        result.push(played);
      }
      if (!previous || note.end > previous.end) previous = note;
    }
    return result;
  }

  function contactHints(notes, family, speed) {
    let slower = false;
    let previous;
    let older;
    for (const target of notes) {
      const [pad] = target.pads;
      const gap = previous ? (target.start - previous.start) / speed : Infinity;
      const queued = older && older.start === previous?.start;
      const alternating = family === "arpa" || family === "violoncello" || family === "fisarmonica";
      const previousHand = previous ? fixedHand(family, previous.pads[0]) : null;
      const hand = fixedHand(family, pad);
      const sameHand = hand !== null && hand === previousHand;
      if (gap > .000001 && gap < .095 && (pad === previous.pads[0] || sameHand)) slower = true;
      if (alternating && previous && !queued && !previous.hold && !target.hold && !previous.compound && !target.compound &&
          previous.phrase === target.phrase && (hand === null || sameHand) &&
          Math.abs(previous.pads[0] - pad) === 1 && gap >= (family === "arpa" ? .08 : .105) &&
          gap <= (family === "arpa" ? .42 : .29)) target.slideFrom = previous.attackId;
      older = previous;
      previous = target;
    }
    return slower;
  }

  function consolidateKeyboardRuns(notes, speed, easy) {
    const condensed = [];
    // Keep each written attack audible. Group only adjacent attacks that leave
    // little time for this key move, especially jumps between distant columns.
    const maxSpan = easy ? .34 : .245;
    const closeGap = easy ? .115 : .075;
    const wideGap = easy ? .17 : .115;
    const soloTap = (note, index) => !note.compound && !note.pulse && !note.hold &&
      notes[index - 1]?.start !== note.start && notes[index + 1]?.start !== note.start;

    for (let index = 0; index < notes.length;) {
      const first = notes[index];
      let until = index + 1;
      while (until < notes.length && until - index < 4 && soloTap(first, index)) {
        const note = notes[until];
        if (!soloTap(note, until) || note.phrase !== first.phrase || note.downbeat ||
            (note.start - first.start) / speed > maxSpan) break;
        const previous = notes[until - 1];
        const gap = (note.start - previous.start) / speed;
        const distance = Math.abs(keyboard[note.pads[0]].column - keyboard[previous.pads[0]].column);
        if (gap > (distance >= 3 ? wideGap : closeGap)) break;
        until++;
      }
      condensed.push(until > index + 1 ? makeCompound(notes.slice(index, until), "arpeggio") : first);
      index = until;
    }
    return condensed.length === notes.length ? notes : condensed;
  }

  function adapt(chart, defaultFamily = "ocarina", version = 1, level = "esperto") {
    const familyOf = note => note.family ?? defaultFamily;
    const layouts = { ...chart.layouts };
    const input = chart.targets ?? chart.notes;
    const targets = [];
    const families = new Set();
    const speed = chart.playSpeed;
    const mode = chart.mode;
    const positions = layouts.violoncello?.positions ?? celloPositions(input.flatMap(note =>
      familyOf(note) === "violoncello" ? note.compound?.notes ?? [note] : []));
    let needsSlowerTempo = false;
    let condensed = chart.layoutVersion === 2;
    // The same layout IDs are reused by each instrument. Regions keep the hit
    // windows and held gestures on their side of the change of instrument.
    const regions = chart.sections?.length ? [{ ...chart.sections[0], start: 0 }, ...chart.sections.slice(1)] :
      [{ start: 0, family: defaultFamily }];
    let first = 0;
    for (const [regionIndex, region] of regions.entries()) {
      const { family, start } = region;
      const end = regions[regionIndex + 1]?.start ?? Infinity;
      while (first < input.length && input[first].start < start) first++;
      let until = first;
      while (until < input.length && input[until].start < end) until++;
      let track = input.slice(first, until);
      first = until;
      if (family === "tamburo") {
        const devoted = track.every(note => [36, 38, 42].includes(note.pitch) || note.family === "tamburo" && note.pulse);
        track = devoted ? track.map(translateDrums) : makeDrumLine(track, speed);
      }

      let held = [];
      const adapted = [];
      for (let index = 0; index < track.length;) {
        const onset = track[index].start;
        let last = index + 1;
        while (track[last]?.start === onset) last++;
        held = held.filter(note => releaseTime(note, mode, speed) + .05 * speed > onset);
        const attacks = track.slice(index, last).map(note => ({ ...note, layoutFrom: start, layoutUntil: end }));
        const previous = adapted.at(-1);
        const blocked = family === "violoncello" && previous && (onset - previous.start) / speed < .095 ? previous.pads[0] : undefined;
        const playable = fitOnset(attacks, family, held, positions, blocked);
        const pads = new Set(playable.flatMap(note => note.pads));
        const hands = new Set([...pads].map(pad => fixedHand(family, pad)).filter(hand => hand !== null));
        for (const previous of held) {
          const pad = previous.pads[0];
          if (pads.has(pad) || hands.has(fixedHand(family, pad))) freeHold(previous);
        }
        held = held.filter(note => note.hold);
        while (held.length + pads.size > 2 && held.length) freeHold(held.pop());

        for (const note of playable) {
          if (note.hold && Number.isFinite(end) && releaseTime(note, mode, speed) > end - .05 * speed) freeHold(note);
          if (note.hold) held.push(note);
          if (family !== "ocarina") delete note.slideFrom;
          adapted.push(note);
        }
        index = last;
      }
      const keyboardPart = family === "clavicembalo" || family === "pianoforte";
      const gestures = version === 2 && keyboardPart && (level === "facile" || level === "normale")
        ? consolidateKeyboardRuns(adapted, speed, level === "facile") : adapted;
      condensed ||= gestures !== adapted;
      if (family === "ocarina") needsSlowerTempo ||= chart.needsSlowerTempo;
      else needsSlowerTempo = contactHints(gestures, family, speed) || needsSlowerTempo;
      targets.push(...gestures);
      families.add(family);
    }
    const byId = new Map(targets.map(target => [target.attackId, target]));
    for (const target of targets) {
      const previous = byId.get(target.slideFrom);
      if (!previous || previous.hold || target.hold || familyOf(previous) !== familyOf(target) ||
          previous.layoutFrom !== target.layoutFrom) delete target.slideFrom;
    }
    for (const family of families) layouts[family] ??= forFamily(family);
    layouts[defaultFamily] ??= forFamily(defaultFamily);
    if (layouts.violoncello && !layouts.violoncello.positions) layouts.violoncello = { ...layouts.violoncello, positions };
    return { ...chart, targets, layouts, layoutVersion: condensed ? 2 : 1, layoutFamily: defaultFamily, needsSlowerTempo };
  }

  return { forFamily, adapt, capacity };
})();

if (typeof module === "object") module.exports = OcarinaHeroLayouts;
