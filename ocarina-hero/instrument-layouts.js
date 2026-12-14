"use strict";

const OcarinaHeroLayouts = ((thumbs) => {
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
  const cembalo = [
    ...[65, 67, 69, 71].map((pitch, id) => lane(id, "ASJK"[id], names[id + 3], "white", pitch)),
    ...[66, 68, 70].map((pitch, index) => lane(index + 4, "WEI"[index], names[index + 3] + "♯", "black", pitch, index + .5)),
  ];

  function forFamily(family, { compact = true } = {}) {
    if (family === "clavicembalo" && compact) {
      return { id: family, family, lanes: cembalo, columns: 4, compact: true, capacity };
    }
    const simple = { ocarina: fingerHoles, arpa: lyra, tamburo: drum, violoncello: cello, fisarmonica: bellows };
    return { id: family === "arpa" ? "lira" : family, family, lanes: simple[family] ?? keyboard, capacity };
  }

  function shortcutsFor(lanes, saved = []) {
    const shortcuts = lanes.map(({ id, key }) => {
      const custom = saved[id];
      return typeof custom === "string" && /^[A-Z0-9]$/.test(custom) ? custom : key;
    });
    return new Set(shortcuts).size === lanes.length ? shortcuts : lanes.map(({ key }) => key);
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

  function fitOnset(onset, family, held, positions, recent, manual) {
    if (family === "ocarina") return onset;
    const assigned = [];
    const hands = new Set();
    const pads = new Set();
    const side = id => manual ? id === 5 ? null : id < 2 || id === 4 ? 0 : 1 : fixedHand(family, id);
    for (const note of onset) {
      const choices = manual?.(note) ?? candidates(note, family, positions);
      function allowed(id) {
        const hand = side(id);
        return !pads.has(id) && (hand === null || !hands.has(hand));
      }
      const free = choices.filter(allowed);
      const available = free.filter(pad => held.every(earlier => earlier.pads[0] !== pad));
      const id = available.find(pad => pad !== recent) ?? available[0] ?? free[0];
      if (id !== undefined && assigned.length < 2) {
        const target = { ...note, pads: [id] };
        assigned.push([target]);
        pads.add(id);
        hands.add(side(id));
      } else {
        const group = assigned.find(([earlier]) => choices.includes(earlier.pads[0]) ||
          side(choices[0]) !== null && side(choices[0]) === side(earlier.pads[0]));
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

  function drumPattern(seeds, cues, from, until, beat, level) {
    const length = until - from;
    const authored = seeds.map(note => ({ start: note.start, end: note.end, pitch: note.pitch, weight: .65 }));
    const source = cues.length > 1 ? cues : authored;
    const pickup = (events, position) => events.reduce((best, event) => {
      const phase = (event.start - from) / beat;
      // Syncopated attacks identify the groove better than a second plain beat.
      const rank = event.weight + (Math.abs(phase - Math.round(phase)) > .10 ? .6 : 0) -
        Math.abs((event.start - from) / length - position);
      return !best || rank > best.rank ? { event, rank } : best;
    }, null)?.event;
    if (level !== "facile") {
      const slots = Math.max(4, Math.round(length / beat * (level === "esperto" ? 2 : 1.5)));
      if (source.length <= slots || source === authored) return source;
      const available = Array.from({ length: slots }, () => []);
      for (const event of source) available[Math.min(slots - 1, Math.floor((event.start - from) / length * slots))].push(event);
      return available.flatMap((events, index) => {
        const selected = !index ? events[0] : pickup(events, (index + .5) / slots);
        return selected ? [selected] : [];
      });
    }
    if (source.length <= 2) return source;
    const selected = [source[0]];
    const half = from + length * .5;
    const offbeat = pickup(source.slice(1).filter(event => event.start < half), .375);
    if (offbeat) selected.push(offbeat);
    const second = source.find(event => event.start >= half);
    if (second && (!offbeat || length >= beat * 2.8)) selected.push(second);
    return selected;
  }

  function drumStrikes(track, chart, from, until, speed, level, attackId, useBacking) {
    if (!track.length) return track;
    const end = Math.min(until, chart.duration);
    const meter = chart.beatsPerMeasure || 4;
    const cues = useBacking ? chart.drumCues ?? [] : [];
    const bars = [from, ...(chart.beats ?? []).filter((time, index) => index % meter === 0 && time > from && time < end), end];
    const strikes = [];
    let first = 0;
    let cueIndex = cues.findIndex(cue => cue.start >= from);
    if (cueIndex < 0) cueIndex = cues.length;
    let phrase = 0;
    const last = [-Infinity, -Infinity];

    function add(event, pad, accent, limit, extra = {}) {
      while (chart.phrases[phrase + 1]?.start <= event.start) phrase++;
      strikes.push({ ...extra, pitch: drum[pad].pitch, pads: [pad], fixedPad: pad, start: event.start,
        end: Math.min(limit, Math.max(event.start + .000001, event.end)), accent, downbeat: accent,
        phrase, attackId: attackId(), family: "tamburo", pulse: true, hold: false,
        ...(event.role === "D" ? { drumBacking: true } : {}) });
      last[pad] = event.start;
    }

    for (let bar = 0; bar + 1 < bars.length; bar++) {
      const start = bars[bar];
      const limit = bars[bar + 1];
      let next = first;
      while (next < track.length && track[next].start < limit) next++;
      let nextCue = cueIndex;
      while (nextCue < cues.length && cues[nextCue].start < limit) nextCue++;
      const seeds = track.slice(first, next);
      const current = cues.slice(cueIndex, nextCue);
      first = next;
      cueIndex = nextCue;
      if (!seeds.length) continue;
      const beat = (limit - start) / meter || chart.beatDuration;
      const events = drumPattern(seeds, current, start, limit, beat, level);
      const close = Math.max(.095 * speed, beat * .11);
      let sounded = 0;
      for (const [index, raw] of events.entries()) {
        const event = { ...raw, end: Math.min(raw.end, raw.start + beat * .28) };
        const accent = index === 0 || raw.pitch === 38 && raw.start - start < beat * .12;
        const preferred = raw.pitch ? Number(raw.pitch === 42) : Number(!accent && (level === "facile" || sounded % 2 === 1));
        const previous = strikes.at(-1);
        if (previous && event.start - previous.start < close) continue;
        const pad = event.start - last[preferred] >= .105 * speed ? preferred : 1 - preferred;
        if (event.start - last[pad] < .105 * speed) continue;
        add(event, pad, accent, limit);
        sounded++;
        // A two-thumb accent uses two different sounds on the same downbeat.
        // Leave the next player's contact clear, rather than imposing a third touch.
        if (level === "esperto" && bar % 8 === 4 && index === 0 && event.start - start < beat * .40 &&
            event.start - last[1 - pad] >= .14 * speed && (events[1]?.start ?? limit) - event.start >= .15 * speed) {
          add(event, 1 - pad, accent, limit, { drumAccent: true });
        }
      }
      if (level === "esperto" && bar % 4 === 3 && sounded > 0) {
        const nextAttack = track[first]?.start ?? end;
        // A cadence leaves room for a brief alternating response. The final beat
        // gives it a real subdivision even when the source has no percussion part.
        const positions = chart.compoundMeter ? [1 / 3, 1 / 6] : [1 / 2, 1 / 4];
        for (const distance of positions) {
          const time = limit - beat * distance;
          const prior = strikes.at(-1);
          const pad = 1 - prior.pads[0];
          if (time - prior.start < .105 * speed || time - last[pad] < .12 * speed || nextAttack - time < .115 * speed) continue;
          add({ start: time, end: time + beat * .13 }, pad, false, limit, { drumFill: true });
        }
      }
    }
    return strikes.length ? strikes : track;
  }

  function easyPhrases(notes, family, speed) {
    if (["ocarina", "fisarmonica", "violoncello"].includes(family)) {
      let changed = false;
      const selected = notes.map((note, index) => {
        const previous = notes[index - 1];
        const next = notes[index + 1];
        if (!note.hold || note.downbeat || previous?.phrase !== note.phrase || next?.phrase !== note.phrase ||
            (note.end - note.start) / speed >= 1.8) return note;
        changed = true;
        return { ...note, hold: false, letRing: true };
      });
      return changed ? selected : notes;
    }
    if (!["arpa", "clavicembalo", "pianoforte"].includes(family)) return notes;
    const selected = [];
    for (let index = 0; index < notes.length;) {
      const first = notes[index];
      const next = notes[index + 1];
      const last = notes[index + 2];
      const gap = next && (next.start - first.start) / speed;
      const attack = note => note && !note.compound && !note.hold && !note.pulse && (note.end - note.start) / speed < .24;
      if (attack(first) && attack(next) && last && first.phrase === next.phrase && !next.accent &&
          gap >= .09 && gap < .17 && last.start > next.start && (last.start - next.start) / speed > gap * 1.55 &&
          notes[index - 1]?.start !== first.start && next.slideFrom !== first.attackId) {
        selected.push(makeCompound([first, next], "arpeggio"));
        index += 2;
      } else {
        selected.push(first);
        index++;
      }
    }
    return selected.length === notes.length ? notes : selected;
  }

  function expertVoicing(notes, layout, speed, mode, attackId, manual) {
    const { family, lanes } = layout;
    if (!["arpa", "clavicembalo", "pianoforte"].includes(family)) return notes;
    const result = [];
    const padsFor = note => family === "clavicembalo" && layout.compact ? manual(note) : candidates(note, family);
    for (const [index, note] of notes.entries()) {
      const chord = note.compound;
      const previous = result.at(-1);
      const next = notes[index + 1];
      let split;
      if (chord?.kind === "chord" && chord.notes.length >= 3 && !note.pulse && note.accent &&
          previous?.start !== note.start && next?.start !== note.start &&
          chord.notes.every(part => part.start === note.start)) {
        const lead = chord.notes.reduce((high, part) => part.pitch > high.pitch ? part : high);
        const rest = chord.notes.filter(part => part !== lead);
        const background = { ...note, pitch: rest[0].pitch, end: Math.max(...rest.map(part => part.end)),
          compound: { ...chord, notes: rest } };
        const accompaniment = background.pitch === note.pitch ? note.pads : padsFor({ pitch: background.pitch });
        for (const low of accompaniment) {
          for (const pad of padsFor(lead)) {
            if (low === pad) continue;
            const lower = { ...background, pads: [low] };
            const voice = { ...note, ...lead, compound: undefined, pads: [pad], rollFrom: note.attackId };
            const preview = [previous, lower, voice, next].filter(Boolean);
            if (thumbs.inspect(preview, lanes, speed, family, { mode }).overloads.length) continue;
            split = [lower, { ...voice, attackId: attackId() }];
            break;
          }
          if (split) break;
        }
      }
      result.push(...(split ?? [note]));
    }
    return result.length === notes.length ? notes : result;
  }

  function expertArticulation(notes, family, speed) {
    if (!["arpa", "fisarmonica", "violoncello"].includes(family)) return notes;
    const byId = new Map(notes.map(note => [note.attackId, note]));
    let changed = false;
    const result = notes.map((note) => {
      const previous = byId.get(note.slideFrom);
      if (!previous || (note.start - previous.start) / speed < .18 || (note.start - previous.end) / speed < .055) return note;
      changed = true;
      const articulated = { ...note, separateAttack: true };
      delete articulated.slideFrom;
      return articulated;
    });
    return changed ? result : notes;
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
      if (alternating && previous && !queued && !target.separateAttack && !previous.hold && !target.hold && !previous.compound && !target.compound &&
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

  function playableRuns(notes, layout, speed, mode, level) {
    const { family, lanes } = layout;
    const measure = current => thumbs.inspect(current, lanes, speed, family, { mode }).overloads;
    let result = notes;
    const margin = level === "facile" ? .025 : level === "normale" ? .038 : .045;
    const actionable = overload => overload.shortfall >= margin;

    function strained(current) {
      const risks = measure(current).filter(actionable);
      // Alternating thumbs can cover a quick pair. Four consecutive contacts at
      // this rate leave little margin to see and execute a new fingering.
      for (let first = 0; first + 3 < current.length; first++) {
        const run = current.slice(first, first + 4);
        if (run.every((note, index) => {
          if (note.hold || note.compound || note.rollFrom !== undefined || note.pads.length !== 1) return false;
          if (!index) return true;
          const previous = run[index - 1];
          const gap = (note.start - previous.start) / speed;
          return gap > .000001 && gap < .075 && note.slideFrom !== previous.attackId;
        })) risks.push({ index: first + 3, previousIndex: first, reason: "burst" });
      }
      return risks;
    }

    let remaining = strained(result);
    for (let pass = 0; pass < 3 && remaining.length; pass++) {
      const options = new Map();
      const release = new Set();
      for (const issue of remaining) {
        const { index, previousIndex: first, reason } = issue;
        if (first === undefined || index <= first) continue;
        const start = result[first];
        const target = result[index];
        if (reason === "hold" && start.hold) {
          release.add(start);
          continue;
        }
        if (target.start === start.start && index === first + 1) {
          options.set(first, { until: index + 1, kind: "chord" });
          continue;
        }
        if (index - first >= 4) continue;
        let until = first;
        while (until < result.length && until < first + 4) {
          const note = result[until];
          const previous = result[until - 1];
          if (note.hold || note.compound || note.rollFrom !== undefined || note.pads.length !== 1 ||
              note.phrase !== start.phrase || note.pulse !== start.pulse || previous?.start === note.start ||
              result[until + 1]?.start === note.start ||
              (until > first && ((note.start - previous.start) / speed > .16 ||
                (note.start - start.start) / speed > .37))) break;
          until++;
          if (until > first + 1 && note.downbeat) break;
        }
        if (until <= index) continue;
        const last = result[until - 1];
        const twoHits = (level === "esperto" || last.downbeat) && until - first >= 3 &&
          (last.start - start.start) / speed >= .105 && !measure([start, last]).some(actionable);
        if (!last.downbeat || twoHits) options.set(first, { until, kind: "arpeggio", twoHits });
      }
      if (!options.size && !release.size) break;
      const next = [];
      for (let index = 0; index < result.length;) {
        const group = options.get(index);
        if (!group) {
          const note = result[index++];
          next.push(release.has(note) ? { ...note, hold: false, letRing: true } : note);
          continue;
        }
        const until = group.twoHits ? group.until - 1 : group.until;
        next.push(makeCompound(result.slice(index, until), group.kind));
        if (group.twoHits) next.push({ ...result[until], rollFrom: result[index].attackId });
        index = group.until;
      }
      result = next;
      remaining = strained(result);
    }
    return { targets: result, needsSlowerTempo: remaining.length > 0 };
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
    let usedVersion = chart.layoutVersion ?? 1;
    // The same layout IDs are reused by each instrument. Regions keep the hit
    // windows and held gestures on their side of the change of instrument.
    const regions = chart.sections?.length ? [{ ...chart.sections[0], start: 0 }, ...chart.sections.slice(1)] :
      [{ start: 0, family: defaultFamily }];
    const modern = version >= 3;
    const skills = version === 4;
    let nextAttack = skills ? input.reduce((latest, note) => Math.max(latest, (note.attackId ?? 0) + 1), 0) : 0;
    const attackId = () => nextAttack++;
    const compact = modern && regions.some(({ family }) => family === "clavicembalo");
    const cembaloPlan = compact ? thumbs.cembalo(input.filter(note => familyOf(note) === "clavicembalo"), cembalo, speed) : null;
    if (cembaloPlan) {
      layouts.clavicembalo = { ...forFamily("clavicembalo"), byPitch: cembaloPlan.byPitch };
      usedVersion = Math.max(usedVersion, 3);
    }
    const compactLayout = layouts.clavicembalo?.compact ? layouts.clavicembalo : null;
    const manual = compactLayout ? note => {
      const planned = cembaloPlan?.candidates.get(note.attackId);
      if (planned) return planned;
      const lead = compactLayout.byPitch?.get(pitchClass(note.pitch));
      const kind = keyboard[keyboardPad[pitchClass(note.pitch)]].kind;
      const sameRow = compactLayout.lanes.filter(lane => lane.kind === kind).map(lane => lane.id);
      const saved = note.pads?.[0];
      return [...new Set([saved, lead, ...sameRow].filter(id => sameRow.includes(id)))];
    } : null;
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
        const useBacking = track.every(note => note.pulse);
        track = devoted ? track.map(translateDrums) : makeDrumLine(track, speed);
        if (skills) {
          const scored = drumStrikes(track, chart, start, end, speed, level, attackId, useBacking);
          if (scored.length !== track.length || scored.some((note, index) => {
            const original = track[index];
            return note.pitch !== original.pitch || note.start !== original.start || note.end !== original.end ||
              Boolean(note.compound) !== Boolean(original.compound) || note.drumBacking;
          })) {
            track = scored;
            usedVersion = 4;
          }
        }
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
        const playable = fitOnset(attacks, family, held, positions, blocked, family === "clavicembalo" ? manual : null);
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
      layouts[family] ??= forFamily(family, { compact: version >= 3 });
      if (modern && family !== "ocarina") contactHints(adapted, family, speed);
      const playable = skills && family !== "tamburo" && level === "facile" ? easyPhrases(adapted, family, speed) :
        skills && level === "esperto" ? expertArticulation(
          expertVoicing(adapted, layouts[family], speed, mode, attackId, manual), family, speed) : adapted;
      if (playable !== adapted) usedVersion = 4;
      const planned = modern ? playableRuns(playable, layouts[family], speed, mode, level) : null;
      const gestures = planned?.targets ?? (version === 2 && keyboardPart && (level === "facile" || level === "normale")
        ? consolidateKeyboardRuns(adapted, speed, level === "facile") : adapted);
      if (gestures !== adapted) usedVersion = Math.max(usedVersion, modern ? 3 : version);
      if (family === "ocarina") needsSlowerTempo ||= chart.needsSlowerTempo;
      else needsSlowerTempo = contactHints(gestures, family, speed) || needsSlowerTempo;
      needsSlowerTempo ||= planned?.needsSlowerTempo ?? false;
      targets.push(...gestures);
      families.add(family);
    }
    const byId = new Map(targets.map(target => [target.attackId, target]));
    for (const target of targets) {
      const previous = byId.get(target.slideFrom);
      if (!previous || previous.hold || target.hold || familyOf(previous) !== familyOf(target) ||
          previous.layoutFrom !== target.layoutFrom) delete target.slideFrom;
      const roll = byId.get(target.rollFrom);
      if (!roll?.compound || roll.layoutFrom !== target.layoutFrom || roll.phrase !== target.phrase) delete target.rollFrom;
    }
    for (const family of families) layouts[family] ??= forFamily(family, { compact: version >= 3 });
    layouts[defaultFamily] ??= forFamily(defaultFamily, { compact: version >= 3 });
    if (layouts.violoncello && !layouts.violoncello.positions) layouts.violoncello = { ...layouts.violoncello, positions };
    return { ...chart, targets, layouts, layoutVersion: usedVersion, layoutFamily: defaultFamily, needsSlowerTempo };
  }

  return { forFamily, shortcutsFor, adapt, capacity };
})(typeof module === "object" ? require("./thumb-planner.js") : OcarinaHeroThumbPlanner);

if (typeof module === "object") module.exports = OcarinaHeroLayouts;
