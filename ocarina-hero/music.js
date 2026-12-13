"use strict";

const OcarinaHeroMusic = ((midi, baseScores, repertoire, instrumentLayouts) => {
  const keys = ["A", "S", "D", "F", "G", "H", "J", "K", "L", "Q", "W", "E"];
  const gameKeys = ["A", "S", "D", "J", "K", "L"];
  // C4–D5. Each pair uses one pad from each thumb's group.
  const fingerings = [
    [0], [0, 3], [1], [1, 3], [2], [3], [2, 3], [4],
    [2, 4], [5], [2, 5], [1, 4], [0, 4], [1, 5], [0, 5],
  ];
  // The pitches still sound at their written register. These are touch positions.
  const singlePads = [0, 4, 3, 5, 1, 4, 2, 2, 0, 5, 3, 1];
  const gameModes = {
    facile: { label: "Facile", speed: .7, hit: .28, perfect: .115, pair: 0, release: .26, releaseRatio: .29,
      hold: 1.15, look: 3.1, goodPoints: 80, forgiveExtras: true },
    normale: { label: "Normale", speed: .9, hit: .235, perfect: .092, pair: .18, release: .19, releaseRatio: .23,
      hold: .65, look: 2.65, goodPoints: 73, pairGap: .58, adjacentGap: .19 },
    esperto: { label: "Esperto", speed: 1, hit: .18, perfect: .074, pair: .11, release: .14, releaseRatio: .19,
      hold: .4, look: 2.2, goodPoints: 67, pairGap: .21, adjacentGap: .10 },
  };
  const thumbReleaseTime = .07;
  const sustainSeconds = { facile: .90, normale: .67, esperto: .54 };
  const pronouncedSustains = {
    facile: { written: .60, played: .80 },
    normale: { written: .50, played: .59 },
    esperto: { written: .43, played: .49 },
  };
  const sustainingFamilies = new Set(["ocarina", "fisarmonica", "violoncello"]);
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

    function segmentAt(value, field) {
      let left = 0;
      let right = segments.length;
      while (left + 1 < right) {
        const middle = Math.floor((left + right) / 2);
        if (segments[middle][field] <= value) left = middle;
        else right = middle;
      }
      return segments[left];
    }

    function secondsAt(tick) {
      const segment = segmentAt(tick, "tick");
      return segment.seconds + (tick - segment.tick) * segment.rate;
    }

    function tickAt(seconds) {
      const segment = segmentAt(seconds, "seconds");
      return segment.tick + (seconds - segment.seconds) / segment.rate;
    }

    const bpm = 60 / (segments[0].rate * ticksPerBeat);
    return { secondsAt, tickAt, bpm, variable: segments.length > 1 };
  }

  function makeChart(track, ticksPerBeat, tempoChanges, meter = track.meter) {
    const { secondsAt, bpm, variable } = tempoTimeline(ticksPerBeat, tempoChanges);
    const [numerator, denominator] = validMeter(meter) ? meter : [4, 4];
    const compoundMeter = denominator >= 8 && numerator >= 6 && numerator % 3 === 0;
    const beatLength = ticksPerBeat * 4 / denominator * (compoundMeter ? 3 : 1);
    const beatsPerMeasure = compoundMeter ? numerator / 3 : numerator;
    const sections = track.sections?.map(({ fromTick, family }) => ({ start: secondsAt(fromTick), family }));
    const { intervals, polyphonic } = sections?.length
      ? { intervals: track.notes.map((note) => ({ note, start: note.start, end: note.end })), polyphonic: Boolean(track.polyphonic) }
      : midi.melodyIntervals(track.notes);
    function timedNote(note, start, end) {
      const onset = secondsAt(start);
      const finish = secondsAt(end);
      const beat = Math.round(start / beatLength);
      const accent = Math.abs(start - beat * beatLength) < beatLength * .08;
      return { pitch: note.pitch, start: onset, end: finish, accent, downbeat: accent && beat % beatsPerMeasure === 0,
        hold: end - start >= ticksPerBeat * 1.5 && finish - onset >= .4 };
    }

    let activeSection = 0;
    const notes = intervals.flatMap(({ note, start, end }) => {
      if (!note) return [];
      const target = timedNote(note, start, end);
      if (sections?.length) {
        while (sections[activeSection + 1]?.start <= target.start) activeSection++;
        target.family = sections[activeSection].family;
        if (Number.isInteger(note.fixedPad)) target.fixedPad = note.fixedPad;
        if (note.pulse) target.pulse = true;
        if (target.family === "arpa") target.hold = false;
      }
      return [target];
    });

    const low = notes.reduce((minimum, note) => Math.min(minimum, note.pitch), 127);
    const high = notes.reduce((maximum, note) => Math.max(maximum, note.pitch), 0);
    const lastTick = Math.max(intervals.at(-1)?.end ?? 0, track.endTick ?? 0);
    const duration = secondsAt(lastTick);
    const beats = Array.from({ length: Math.min(32768, Math.ceil(lastTick / beatLength)) }, (_, beat) => secondsAt(beat * beatLength));
    const beatDuration = secondsAt(beatLength);
    // Keep the monophonic projection for the listener and existing challenges.
    // Adaptive charts can use the original attacks of a selected MIDI track.
    const attacks = track.performanceNotes ?? (polyphonic || track.notes.some((note) => Number.isInteger(note.fixedPad))
      ? track.notes : null);
    const performanceNotes = !sections?.length && attacks
      ? attacks.map((note) => ({
        ...timedNote(note, note.start, note.end),
        ...(Number.isInteger(note.fixedPad) ? { fixedPad: note.fixedPad } : {}),
      })).sort((left, right) => left.start - right.start) : null;
    const drumCues = track.drumCues?.map(({ tick, endTick, role, weight }) => ({
      start: secondsAt(tick), end: secondsAt(endTick), role, weight,
    }));
    return { notes, duration, beats, beatsPerMeasure, beatDuration, low, high, bpm, variable, polyphonic, compoundMeter,
      ...(performanceNotes ? { performanceNotes } : {}),
      ...(drumCues?.length ? { drumCues } : {}),
      ...(sections?.length ? { sections } : {}) };
  }

  function monophonicTrack(track) {
    const { intervals } = midi.melodyIntervals(track.notes);
    const notes = intervals.filter(({ note }) => note).map(({ note, start, end }) => ({ pitch: note.pitch, start, end }));
    return { label: "Melodia", notes, endTick: track.endTick ?? intervals.at(-1)?.end };
  }

  function arrangeTrack(parts, primaryIndex, ticksPerBeat) {
    const lead = parts[primaryIndex];
    const primary = monophonicTrack(lead);
    const backing = monophonicTrack({ notes: parts.flatMap((part, index) => index === primaryIndex ? [] : part.notes) });
    const endTick = parts.reduce((end, part) => Math.max(end, part.endTick ?? 0), Math.max(primary.endTick, backing.endTick ?? 0));
    const notes = [];
    const performanceNotes = [...lead.notes];
    let cursor = 0;
    let previousEnd = 0;

    function fillRest(start, end) {
      // Keep short rests in the lead and use the other instruments in longer gaps.
      if (end - start < ticksPerBeat) return;
      while (backing.notes[cursor]?.end <= start) cursor++;
      for (let index = cursor; backing.notes[index]?.start < end; index++) {
        const note = backing.notes[index];
        const reply = { pitch: note.pitch, start: Math.max(start, note.start), end: Math.min(end, note.end) };
        notes.push(reply);
        performanceNotes.push(reply);
      }
    }

    for (const note of primary.notes) {
      fillRest(previousEnd, note.start);
      notes.push(note);
      previousEnd = note.end;
    }
    fillRest(previousEnd, endTick);
    return { label: "Melodia da più tracce", notes, endTick, performanceNotes };
  }

  function makeKeyboard(pitches) {
    return [...new Set(pitches)].sort((a, b) => a - b).map((pitch, index) => ({ pitch, key: keys[index] }));
  }

  function foldPitch(pitch) {
    while (pitch < 60) pitch += 12;
    while (pitch > 74) pitch -= 12;
    return pitch;
  }

  function gestureDensity(notes, window) {
    let first = 0;
    const counts = [0];
    for (const [index, note] of notes.entries()) {
      while (note.start - notes[first].start > window + .000001) first++;
      const density = index - first + 1;
      counts[density] = (counts[density] ?? 0) + 1;
    }

    let seen = 0;
    let usual;
    let burst;
    const usualIndex = Math.floor((notes.length - 1) * .9);
    const burstIndex = Math.floor((notes.length - 1) * .97);
    for (const [density, count] of counts.entries()) {
      seen += count ?? 0;
      if (seen > usualIndex && usual === undefined) usual = density;
      if (seen > burstIndex) {
        burst = density;
        break;
      }
    }
    return { usual: usual ?? 0, burst: burst ?? 0, peak: counts.length - 1 };
  }

  function evaluateDifficulty({ notes }) {
    const { usual, burst, peak } = gestureDensity(notes, 1);
    const rapid = notes.reduce((count, note, index) =>
      count + Number(index > 0 && note.start - notes[index - 1].start < .15), 0);
    const effort = Math.round(61 * usual + 27 * burst + 12 * peak + 40 * rapid / Math.max(1, notes.length - 1)) / 100;
    const grade = effort >= 6 ? "impegnativo" : effort >= 3.5 ? "medio" : "tranquillo";
    const suggestedSpeed = [.7, .65, .6, .55, .5].find((speed) => {
      const expected = gestureDensity(notes, speed);
      return expected.usual <= 5 && expected.burst <= 6;
    }) ?? .5;
    return { grade, effort, suggestedSpeed };
  }

  function estimateDifficulty(chart) {
    return evaluateDifficulty(chart).grade;
  }

  function firstNoteAt(notes, time) {
    let first = 0;
    let last = notes.length;
    while (first < last) {
      const middle = Math.floor((first + last) / 2);
      if (notes[middle].start < time) first = middle + 1;
      else last = middle;
    }
    return first;
  }

  function phraseWindows(chart) {
    const { notes, duration } = chart;
    if (!notes.length) return [];
    const final = Math.min(duration, notes.at(-1).end + 1);
    const limit = 192;
    const span = Math.max(8, (final - notes[0].start) / limit);
    const phrases = [];
    let index = 0;
    while (index < notes.length) {
      const start = notes[index].start;
      if (final - start <= span * 1.28 || phrases.length === limit - 1) {
        phrases.push({ start, end: final });
        break;
      }

      const first = Math.max(index + 1, firstNoteAt(notes, start + span * .74));
      const latest = start + span * 1.22;
      let next = first;
      let bestFit = -Infinity;
      for (let candidate = first; candidate < notes.length && notes[candidate].start <= latest; candidate++) {
        const note = notes[candidate];
        const pause = Math.min(1, note.start - notes[candidate - 1].end);
        const metric = note.downbeat ? 1.5 : note.accent ? .6 : 0;
        const fit = 4 * pause + metric - .35 * Math.abs(note.start - start - span);
        if (fit > bestFit) {
          bestFit = fit;
          next = candidate;
        }
      }
      const boundary = notes[next]?.start ?? final;
      const end = boundary > latest
        ? Math.min(boundary, Math.max(latest, notes[next - 1].end))
        : boundary;
      phrases.push({ start, end });
      index = next;
    }
    return phrases;
  }

  function makePlayChart(chart, level = "esperto", {
    ornaments = false, speed, optimizeThumbs = true, sustainFamily, sustainVersion, layoutVersion, layoutFamily,
  } = {}) {
    const mode = gameModes[level] ?? gameModes.esperto;
    const playSpeed = Number.isFinite(speed) && speed > 0 ? speed : mode.speed;
    const phrases = phraseWindows(chart);
    if (optimizeThumbs === "adaptive") {
      const sustain = sustainFamily === undefined ? null : {
        family: sustainFamily,
        minimum: sustainSeconds[level] ?? sustainSeconds.esperto,
        ...(sustainVersion === 2 ? { version: 2, pronounced: pronouncedSustains[level] ?? pronouncedSustains.esperto } : {}),
      };
      const family = [1, 2, 3, 4].includes(layoutVersion) ? layoutFamily ?? sustainFamily ?? "ocarina" : undefined;
      const playable = makeAdaptivePlayChart(chart, mode, playSpeed, phrases, sustain, family);
      return family ? adaptInstrumentLayout(playable, family, layoutVersion, level) : playable;
    }
    const notes = chart.notes.map((note) => ({ ...note }));
    if (!chart.sections) spaceGraceNotes(notes, chart.beats ?? [], phrases, playSpeed);
    let phrase = 0;
    for (const note of notes) {
      if (phrases[phrase + 1]?.start <= note.start) phrase++;
      note.pads = [note.fixedPad ?? singlePads[note.pitch % 12]];
      note.phrase = phrase;
      note.hold = note.hold && note.end - note.start >= mode.hold;
    }

    alternateFastRuns(notes, .26 * mode.speed, thumbReleaseTime * playSpeed);
    if (mode.pair) addSafePairs(notes, mode, playSpeed);
    if (optimizeThumbs && !chart.sections) relieveThumbCrowding(notes, mode, playSpeed);
    // The v16 option keeps the earlier optimized layout for existing challenge links.
    if (optimizeThumbs === true) refineFastFingering(notes, mode, playSpeed);
    addLaneSpacing(notes);
    const groupOrnaments = Boolean(ornaments && mode === gameModes.facile && !chart.sections);
    return { ...chart, notes, targets: groupOrnaments ? ornamentTargets(notes, playSpeed) : notes, mode, phrases,
      ornaments: groupOrnaments, playSpeed, guide: [] };
  }

  function canSustain(note, speed, sustain) {
    if (note.pulse || !sustainingFamilies.has(note.family ?? sustain.family)) return false;
    const written = note.end - note.start;
    const played = written / speed;
    const pronounced = sustain.pronounced;
    // Keep an audible long tone playable even at higher speeds. The written
    // duration guard keeps ordinary subdivisions as taps in slower practice.
    return played >= sustain.minimum - .000001 || Boolean(pronounced &&
      written >= pronounced.written - .000001 && played >= pronounced.played - .000001);
  }

  function adaptInstrumentLayout(chart, family, version, level) {
    const playable = instrumentLayouts.adapt(chart, family, version, level);
    markAdaptiveArticulations(playable.targets, chart.playSpeed);
    addLaneSpacing(playable.targets);
    return playable;
  }

  function makeAdaptivePlayChart(chart, mode, speed, phrases, sustain, layoutFamily) {
    let phrase = 0;
    const notes = (chart.performanceNotes ?? chart.notes).map((note, attackId) => {
      while (phrases[phrase + 1]?.start <= note.start) phrase++;
      const family = note.family ?? layoutFamily;
      const allowedHold = !layoutFamily || sustainingFamilies.has(family);
      const hold = allowedHold && (sustain ? canSustain(note, speed, sustain) : note.hold && note.end - note.start >= mode.hold);
      return { ...note, attackId, phrase, hold };
    });
    const targets = adaptiveTargets(notes, chart, speed, Boolean(sustain), layoutFamily);
    const layoutHolds = layoutFamily ? targets.filter(note => note.hold && (note.family ?? layoutFamily) !== "ocarina") : [];
    const sustainCandidates = sustain?.version === 2 ? targets.filter(({ hold }) => hold) : [];
    assignAdaptivePads(targets, mode, speed, sustainCandidates.length > 0);
    if (sustain) clearConflictingHolds(targets, mode, speed);
    for (const note of sustainCandidates) if (!note.hold) note.letRing = true;
    for (const note of layoutHolds) {
      note.hold = true;
      delete note.letRing;
    }
    const needsSlowerTempo = connectAdaptiveSlides(targets, mode, speed);
    markAdaptiveArticulations(targets, speed);
    addLaneSpacing(targets);
    return { ...chart, notes, targets, mode, phrases, ornaments: false, playSpeed: speed,
      adaptive: true, needsSlowerTempo, guide: [], ...(sustain ? { sustain } : {}) };
  }

  function isFixed(note) {
    return Number.isInteger(note.fixedPad) && note.fixedPad >= 0 && note.fixedPad < gameKeys.length;
  }

  function compatibleMembers(members) {
    const first = members[0];
    return members.every((note) => !isFixed(note) && note.family === first.family &&
      note.pulse === first.pulse && note.phrase === first.phrase);
  }

  function compoundTarget(kind, members) {
    const [first] = members;
    return {
      ...first, hold: false, end: members.reduce((latest, { end }) => Math.max(latest, end), first.end),
      compound: {
        kind,
        notes: members.map(({ pitch, start, end, family, pulse }) => ({
          pitch, start, end, ...(family ? { family } : {}), ...(pulse ? { pulse } : {}),
        })),
      },
    };
  }

  function simultaneousTargets(onset, pitchLayout) {
    if (pitchLayout || !onset.some(isFixed)) {
      // Simultaneous unisons are one attack, even if the MIDI has several copies.
      const distinct = new Map();
      for (const note of onset) {
        const key = note.pitch + "|" + (note.family ?? "") + "|" + Boolean(note.pulse);
        const previous = distinct.get(key);
        if (!previous || note.end > previous.end) distinct.set(key, note);
      }
      const voices = [...distinct.values()];
      return voices.length >= 3 ? [compoundTarget("chord", voices)] : voices.map((note) => ({ ...note }));
    }

    // Keep an authored pad on each occupied hand. Only a genuine collision
    // within that hand is bundled, leaving the other hand independently playable.
    const hands = [[], []];
    const free = [];
    for (const note of onset) {
      if (isFixed(note)) hands[thumbOf(note.fixedPad)].push(note);
      else free.push(note);
    }
    const groups = hands.filter((hand) => hand.length > 0);
    if (groups.length === 1 && free.length) groups.push(free);
    else {
      for (const note of free) {
        const leftDistance = Math.abs(note.pitch - hands[0][0].pitch);
        const rightDistance = Math.abs(note.pitch - hands[1][0].pitch);
        hands[leftDistance <= rightDistance ? 0 : 1].push(note);
      }
    }
    return groups.map((notes) => notes.length > 1 ? compoundTarget("chord", notes) : { ...notes[0] })
      .sort((left, right) => left.attackId - right.attackId);
  }

  function adaptiveTargets(notes, chart, speed, preserveSustain, layoutFamily) {
    const targets = [];
    const beats = chart.beats ?? [];
    let beat = 0;
    for (let index = 0; index < notes.length;) {
      const first = notes[index];
      let end = index + 1;
      while (notes[end]?.start === first.start) end++;
      const onset = notes.slice(index, end);

      if (onset.length > 1) {
        const family = layoutFamily && (first.family ?? layoutFamily);
        const pitchLayout = family && family !== "ocarina" && family !== "fisarmonica";
        targets.push(...simultaneousTargets(onset, pitchLayout));
        index = end;
        continue;
      }

      while (beats[beat + 1] <= first.start + .000001) beat++;
      const three = notes.slice(index, index + 3);
      if (isTightTriplet(three, notes[index - 1], notes[index + 3], beats[beat] ?? 0,
          (beats[beat + 1] - beats[beat]) || chart.beatDuration, speed, chart.compoundMeter)) {
        targets.push(compoundTarget("triplet", three));
        index += 3;
        continue;
      }

      const ornament = tightOrnament(notes, index, speed, preserveSustain);
      if (ornament) {
        targets.push(compoundTarget("ornament", ornament));
        index += ornament.length;
      } else {
        targets.push({ ...first });
        index++;
      }
    }
    return targets;
  }

  function adjacentTravel(family) {
    return family === "arpa" ? .082 : .10;
  }

  function isTightTriplet(members, previous, next, beatStart, beatDuration, speed, compoundMeter) {
    if (compoundMeter || members.length !== 3 || !compatibleMembers(members) || members.some((note) => note.hold)) return false;
    const [first, middle, last] = members;
    if (middle.start <= first.start || last.start <= middle.start ||
        (last.start - first.start) / speed >= adjacentTravel(first.family) - .000001) return false;
    return [beatDuration, beatDuration / 2].some((section) => {
      const tolerance = section * .057;
      const start = beatStart + Math.round((first.start - beatStart) / section) * section;
      return Math.abs(first.start - start) <= tolerance &&
        Math.abs(middle.start - start - section / 3) <= tolerance &&
        Math.abs(last.start - start - section * 2 / 3) <= tolerance &&
        (!previous || previous.start < start - tolerance) &&
        (!next || next.start >= start + section - tolerance);
    });
  }

  function tightOrnament(notes, index, speed, preserveSustain) {
    for (const count of [3, 2]) {
      const members = notes.slice(index, index + count);
      if (members.length !== count || !compatibleMembers(members) ||
          new Set(members.map(({ pitch }) => pitch)).size !== count) continue;
      const anchor = members.at(-1);
      const body = members.slice(0, -1);
      if (notes[index + count]?.start === anchor.start || (preserveSustain && anchor.hold)) continue;
      const isGrace = body.every((note, position) => {
        const gap = (members[position + 1].start - note.start) / speed;
        return !note.hold && gap > .000001 && gap < .046 &&
          (note.end - note.start) / speed <= .042 &&
          note.end - members[position + 1].start <= .008 * speed;
      });
      if (isGrace && (anchor.accent || (anchor.end - anchor.start) / speed >= .072)) return members;
    }
    return null;
  }

  function earliestRelease(note, mode, speed) {
    return note.end - Math.min(mode.release * speed, (note.end - note.start) * mode.releaseRatio);
  }

  function travelShortfall(previous, note, pad, mode, speed) {
    if (previous.note.start === note.start) return 1;
    const distance = Math.abs(previous.pad - pad);
    const glide = distance === 1 && !previous.note.compound && !note.compound &&
      previous.note.family === note.family;
    const needed = previous.hold ? thumbReleaseTime + distance * .02
      : glide ? adjacentTravel(note.family) : distance === 0 ? .14 : .15;
    const from = previous.hold ? earliestRelease(previous.note, mode, speed) : previous.note.start;
    return Math.max(0, needed - (note.start - from) / speed - .000001);
  }

  function adaptiveMotifs(targets) {
    return targets.map((note, index) => {
      const following = targets[index + 1];
      if (!following || following.phrase !== note.phrase || following.start - note.start > .65) return null;
      const last = targets[index + 2];
      const detail = ({ pitch, start, compound }) => pitch + "/" + Math.round((start - note.start) * 80) +
        (compound ? "/" + compound.kind : "");
      const continuation = last?.phrase === note.phrase && last.start - following.start < .65 ? "|" + detail(last) : "";
      return (note.family ?? "") + "|" + detail(note) + "|" + detail(following) + continuation;
    });
  }

  function adaptiveReservations(targets) {
    const reservations = [];
    const fixedByHand = [null, null];
    let bothHandsAt = Infinity;
    for (let index = targets.length - 1; index >= 0; index--) {
      const note = targets[index];
      const after = reservations[index + 1];
      reservations[index] = {
        bothHandsAt: bothHandsAt > note.start ? bothHandsAt : after?.bothHandsAt ?? Infinity,
        fixed: fixedByHand.map((fixed, hand) => fixed?.start > note.start ? fixed : after?.fixed[hand]),
      };
      if (isFixed(note)) fixedByHand[thumbOf(note.fixedPad)] = note;
      if (targets[index + 1]?.start === note.start) bothHandsAt = note.start;
    }
    return reservations;
  }

  function assignAdaptivePads(targets, mode, speed, sustainAware) {
    const motifs = adaptiveMotifs(targets);
    const reservations = adaptiveReservations(targets);
    const remembered = new Map();
    const allPads = gameKeys.map((_, pad) => pad);
    const compare = (a, b) => a.collisions - b.collisions ||
      (sustainAware ? a.heldCollisions - b.heldCollisions : 0) || a.bottlenecks - b.bottlenecks ||
      (sustainAware ? a.droppedHolds - b.droppedHolds : 0) || a.cost - b.cost;
    const beamWidth = 12;

    function assign(first, last, recent) {
      let paths = [{ recent, collisions: 0, heldCollisions: 0, bottlenecks: 0, droppedHolds: 0, cost: 0 }];
      for (let index = first; index < last; index++) {
        const note = targets[index];
        const key = motifs[index];
        const repeat = remembered.get(key);
        const preferred = singlePads[note.pitch % 12];
        const choices = isFixed(note) ? [note.fixedPad] : allPads;
        const releaseAt = note.hold ? earliestRelease(note, mode, speed) : note.start;
        const reservation = reservations[index];
        // Preserve the sustained sound even if another onset makes the held
        // gesture impractical. Changing the gesture never changes note.end.
        const releasesEarly = note.hold && targets[index + 1]?.start <
          releaseAt + .17 * speed;
        const nextPaths = new Map();
        for (const path of paths) {
          for (const pad of choices) {
            const thumb = thumbOf(pad);
            const fixed = reservation.fixed[thumb];
            const sustainedCollision = note.hold && (reservation.bothHandsAt < releaseAt + thumbReleaseTime * speed ||
              fixed && fixed.start < releaseAt + (thumbReleaseTime + Math.abs(pad - fixed.fixedPad) * .02) * speed);
            const holds = sustainedCollision ? [false] : releasesEarly ? [true, false] : [Boolean(note.hold)];
            const prior = path.recent[thumb];
            const collision = prior?.note.start === note.start;
            const shortfall = prior ? travelShortfall(prior, note, pad, mode, speed) : 0;
            const distance = prior ? Math.abs(prior.pad - pad) : 0;
            const preference = pad === preferred ? 0 : pad === 5 - preferred ? .52 : .8;
            for (const hold of holds) {
              const after = path.recent.slice();
              after[thumb] = { note, pad, hold };
              const candidate = {
                recent: after, previous: path, pad, hold,
                collisions: path.collisions + Number(collision),
                heldCollisions: path.heldCollisions + Number(Boolean(prior?.hold && shortfall > 0)),
                bottlenecks: path.bottlenecks + Number(shortfall > 0),
                droppedHolds: path.droppedHolds + Number(note.hold && !hold),
                cost: path.cost + preference + (repeat !== undefined && repeat !== pad ? 1.1 : 0) +
                  (note.hold && !hold ? 3.2 : 0) + distance * .09 + shortfall * 18,
              };
              const state = after.map((contact) => contact ?
                contact.note.attackId + ":" + contact.pad + ":" + Number(contact.hold) : "").join("|");
              if (!nextPaths.has(state) || compare(candidate, nextPaths.get(state)) < 0) nextPaths.set(state, candidate);
            }
          }
        }
        paths = [...nextPaths.values()].sort(compare).slice(0, beamWidth);
      }

      let path = paths[0];
      const latest = path.recent;
      for (let index = last - 1; index >= first; index--) {
        targets[index].pads = [path.pad];
        targets[index].hold = path.hold;
        path = path.previous;
      }
      for (let index = first; index < last; index++) {
        const key = motifs[index];
        if (key !== null && !remembered.has(key)) remembered.set(key, targets[index].pads[0]);
      }
      return latest;
    }

    let first = 0;
    let recent = [null, null];
    let readyAgain = -Infinity;
    for (const [index, note] of targets.entries()) {
      const space = note.start - readyAgain;
      const canBreakPhrase = note.phrase !== targets[first].phrase && (!sustainAware || space > .17 * speed);
      if (index > first && (space > .35 * speed || canBreakPhrase)) {
        recent = assign(first, index, recent);
        first = index;
      }
      readyAgain = Math.max(readyAgain, note.hold ? earliestRelease(note, mode, speed) : note.start);
    }
    if (first < targets.length) assign(first, targets.length, recent);
  }

  function clearConflictingHolds(targets, mode, speed) {
    const recent = [];
    for (const note of targets) {
      const [pad] = note.pads;
      const thumb = thumbOf(pad);
      const previous = recent[thumb];
      // A conflict can survive the search across phrase boundaries or a dense
      // run. Keep both attacks and the written sound, and free this thumb.
      if (previous?.hold && travelShortfall(previous, note, pad, mode, speed) > 0) {
        previous.note.hold = false;
      }
      recent[thumb] = { note, pad, hold: note.hold };
    }
  }

  function connectAdaptiveSlides(targets, mode, speed) {
    const recent = [null, null];
    let previous;
    let needsSlowerTempo = false;
    for (const target of targets) {
      const [pad] = target.pads;
      const thumb = thumbOf(pad);
      const prior = recent[thumb];
      const blocking = prior && travelShortfall(prior, target, pad, mode, speed) > 0;
      if (blocking && prior.note.start < target.start) needsSlowerTempo = true;

      const harp = target.family === "arpa";
      const source = harp && previous && Math.abs(previous.pad - pad) === 1 ? previous : prior;
      if (source && !blocking && !source.hold && !target.compound && !source.note.compound &&
          source.note.phrase === target.phrase && source.note.family === target.family &&
          (harp || thumbOf(source.pad) === thumb) && Math.abs(source.pad - pad) === 1) {
        const gap = (target.start - source.note.start) / speed;
        if (gap >= adjacentTravel(target.family) - .000001 && gap <= (harp ? .42 : .29)) {
          target.slideFrom = source.note.attackId;
        }
      }
      previous = { note: target, pad, hold: target.hold };
      recent[thumb] = previous;
    }
    return needsSlowerTempo;
  }

  function markAdaptiveArticulations(targets, speed) {
    for (const note of targets) {
      delete note.graceGroup;
      delete note.graceBody;
    }
    let first = 0;
    while (first < targets.length) {
      let last = first;
      while (last - first < 7 && targets[last + 1]) {
        const before = targets[last];
        const after = targets[last + 1];
        const gap = (after.start - before.start) / speed;
        if (before.compound || after.compound || before.hold || after.hold ||
            before.phrase !== after.phrase || before.family !== after.family ||
            gap <= .000001 || gap > .125 || (before.end - before.start) / speed > .058) break;
        last++;
      }
      if (last > first) {
        for (let index = first; index <= last; index++) {
          targets[index].graceGroup = targets[first].attackId;
          if (index < last) targets[index].graceBody = true;
        }
      }
      first = last + 1;
    }
  }

  function spaceGraceNotes(notes, beats, phrases, speed) {
    // Redistribute only near-simultaneous attacks. Land the ornament on its
    // original beat so the backing and practice excerpts stay in sync.
    const closeGap = .075 * speed;
    const tapGap = .105 * speed;
    const advanceLimit = .18 * speed;
    const anchors = new Set(beats);
    for (const phrase of phrases) anchors.add(phrase.start);
    let beat = 0;
    let first = 0;
    while (first < notes.length - 1) {
      let last = first;
      while (notes[last + 1] && notes[last + 1].start - notes[last].start < closeGap) {
        last++;
        if (anchors.has(notes[last].start)) break;
      }

      if (last > first && !anchors.has(notes[first].start)) {
        const start = notes[first].start;
        const previous = notes[first - 1];
        while (beats[beat + 1] <= start) beat++;
        const before = previous ? previous.start + Math.min(tapGap, start - previous.start) : 0;
        const boundary = Math.max(before, beats[beat] ?? 0, start - advanceLimit);
        const gap = Math.min(tapGap, (notes[last].start - boundary) / (last - first));
        const originalGap = (notes[last].start - start) / (last - first);
        if (gap - originalGap > .005 * speed) {
          for (let index = last - 1; index >= first; index--) {
            const note = notes[index];
            const next = notes[index + 1];
            const newStart = Math.min(note.start, Math.max(note.start - advanceLimit, next.start - gap));
            const length = note.end - note.start;
            if (length <= .050 * speed && newStart < note.start - .001 * speed) {
              note.graceGroup = first;
              note.graceBody = true;
              next.graceGroup = first;
            }
            note.end = Math.min(next.start, newStart + (note.end - note.start));
            note.start = newStart;
          }
          if (previous) previous.end = Math.min(previous.end, notes[first].start);
        }
      }
      first = last + 1;
    }
  }

  function addSafePairs(notes, mode, speed) {
    const candidates = notes.map((note) => {
      if (note.fixedPad !== undefined) return [];
      const pads = fingerings[foldPitch(note.pitch) - 60];
      return pads.length === 2 && (mode === gameModes.esperto || note.accent || note.hold) ? pads : [];
    });
    const upcoming = gameKeys.map(() => Infinity);
    const nextOnPair = [];
    for (let index = notes.length - 1; index >= 0; index--) {
      const [left, right] = candidates[index];
      if (left !== undefined) nextOnPair[index] = Math.min(upcoming[left], upcoming[right]);
      upcoming[notes[index].pads[0]] = notes[index].start;
    }

    // Reusing a lane cuts its timing window at the midpoint. Reserve room for
    // both tap orders around the intended onset, measured at the chosen tempo.
    const laneGap = 2 * mode.pair * speed;
    const releaseGap = thumbReleaseTime * speed;
    const tempoFactor = Math.max(1, speed / mode.speed);
    const adjacentGap = Math.max(mode.adjacentGap * tempoFactor, (mode.pair + thumbReleaseTime) * speed);
    const lastOnPad = gameKeys.map(() => -Infinity);
    let lastPair = -Infinity;
    for (const [index, note] of notes.entries()) {
      const [left, right] = candidates[index];
      const previous = notes[index - 1];
      const next = notes[index + 1];
      const fromPrevious = note.start - (previous?.start ?? -Infinity);
      const toNext = (next?.start ?? Infinity) - note.start;
      const afterSustain = previous?.hold && note.start - previous.end < adjacentGap;
      const beforeNext = note.hold && next && next.start - note.end < releaseGap;
      if (left !== undefined && !afterSustain && !beforeNext &&
          note.start - lastPair >= mode.pairGap * tempoFactor &&
          Math.min(fromPrevious, toNext) >= adjacentGap &&
          note.start - Math.max(lastOnPad[left], lastOnPad[right]) >= laneGap &&
          nextOnPair[index] - note.start >= laneGap) {
        note.pads = candidates[index];
        lastPair = note.start;
      }
      for (const pad of note.pads) lastOnPad[pad] = note.start;
    }
  }

  function alternateFastRuns(notes, gap, releaseGap) {
    let start = 0;
    while (start < notes.length) {
      if (notes[start].fixedPad !== undefined) {
        start++;
        continue;
      }
      let end = start + 1;
      while (notes[end] && notes[end].fixedPad === undefined && notes[end].start - notes[end - 1].start < gap) end++;
      const previous = notes[start - 1];
      const useFreeThumb = previous?.hold && notes[start].start - previous.end < releaseGap;
      if (end > start + 1 || useFreeThumb) {
        // The entire run chooses a starting thumb from its pitches. Identical runs
        // use the same motion wherever they recur.
        let preference = 0;
        for (let index = start; index < end; index++) {
          const onLeft = notes[index].pads[0] < 3;
          const leftIfStartedLeft = (index - start) % 2 === 0;
          preference += onLeft === leftIfStartedLeft ? 1 : -1;
        }
        const preferredLeft = preference === 0 ? notes[start].pads[0] < 3 : preference > 0;
        const startsLeft = useFreeThumb ? previous.pads[0] >= 3 : preferredLeft;
        for (let index = start; index < end; index++) {
          const pad = notes[index].pads[0];
          const shouldBeOnLeft = (index - start) % 2 === 0 ? startsLeft : !startsLeft;
          if ((pad < 3) !== shouldBeOnLeft) notes[index].pads = [5 - pad];
        }
      }
      start = end;
    }
  }

  function thumbOf(pad) {
    return Math.floor(pad / 3);
  }

  function thumbHasTime(before, from, after, to, mode, speed) {
    const distance = Math.abs(to - from);
    if (before.hold) {
      const release = Math.min(mode.release, (before.end - before.start) / speed * mode.releaseRatio);
      const time = (after.start - before.end) / speed + release;
      return time >= thumbReleaseTime + distance * .02 - .000001;
    }
    // Adjacent pads can be reached with a glide. Repeating a pad leaves less
    // space for its two timing windows, while a jump across a hand needs travel.
    const time = (after.start - before.start) / speed;
    return time >= (distance === 1 ? .10 : .15) - .000001;
  }

  function relieveThumbCrowding(notes, mode, speed) {
    const lanes = gameKeys.map(() => []);
    for (const [index, note] of notes.entries()) {
      for (const pad of note.pads) lanes[pad].push(index);
    }
    const cursors = gameKeys.map(() => 0);
    const previousOnPad = [];
    const previousByThumb = [];
    function nextOnPad(pad) {
      return lanes[pad][cursors[pad]] ?? Infinity;
    }
    function canUse(note, pad) {
      const thumb = thumbOf(pad);
      const previous = previousByThumb[thumb];
      if (previous && !thumbHasTime(previous.note, previous.pad, note, pad, mode, speed)) return false;
      const pairGap = 2 * mode.pair * speed;
      const before = previousOnPad[pad];
      const after = notes[nextOnPad(pad)];
      if ((before?.pads.length === 2 && note.start - before.start < pairGap) ||
          (after?.pads.length === 2 && after.start - note.start < pairGap)) return false;
      let nextIndex = Infinity;
      let nextPad;
      for (let candidate = thumb * 3; candidate < thumb * 3 + 3; candidate++) {
        const index = nextOnPad(candidate);
        if (index >= nextIndex) continue;
        nextIndex = index;
        nextPad = candidate;
      }
      return nextPad === undefined || thumbHasTime(note, pad, notes[nextIndex], nextPad, mode, speed);
    }
    for (const note of notes) {
      for (const pad of note.pads) cursors[pad]++;
      const pad = note.pads[0];
      const thumb = thumbOf(pad);
      const previous = previousByThumb[thumb];
      if (note.pads.length === 1 && note.fixedPad === undefined && previous &&
          !thumbHasTime(previous.note, previous.pad, note, pad, mode, speed)) {
        const fallback = [5 - pad, ...[pad - 1, pad + 1].filter((candidate) => thumbOf(candidate) === thumb)]
          .find((candidate) => canUse(note, candidate));
        if (fallback !== undefined) note.pads = [fallback];
      }
      for (const pad of note.pads) {
        previousOnPad[pad] = note;
        previousByThumb[thumbOf(pad)] = { note, pad };
      }
    }
  }

  function refineFastFingering(notes, mode, speed) {
    const retapGap = .15;
    const pairGap = 2 * mode.pair;
    const clearGap = Math.max(retapGap, pairGap) * speed;
    const padCount = gameKeys.length;
    const pool = gameKeys.map((_, pad) => [pad]);
    const reach = 16;

    function empty() {
      return { lanes: Array(padCount).fill(null), hands: [null, null], cost: 0 };
    }

    function release(note) {
      return note.end - Math.min(mode.release * speed, (note.end - note.start) * mode.releaseRatio);
    }

    function costOf(state, pads, index) {
      const note = notes[index];
      const nominal = note.start / speed;
      const tolerance = .07;
      let earliest = nominal - tolerance;
      let total = 0;
      for (const pad of pads) {
        const lane = state.lanes[pad];
        const hand = state.hands[thumbOf(pad)];
        if (lane) {
          const gap = (note.start - notes[lane.index].start) / speed;
          const needed = pads.length === 2 || lane.pads.length === 2 ? Math.max(pairGap, retapGap) : retapGap;
          if (gap < needed - .000001) total += 8 + 120 * (needed - gap);
        }
        if (!hand) continue;
        const previous = notes[hand.index];
        const distance = Math.abs(pad - hand.pad);
        let gap = (note.start - previous.start) / speed;
        let needed = distance === 1 ? .12 : retapGap;
        if (previous.hold) {
          gap = (note.start - release(previous)) / speed;
          needed = thumbReleaseTime + distance * .02;
        } else if (hand.index === index - 1 && distance === 1 && pads.length === 1 &&
                   hand.pads.length === 1 && previous.family === note.family) {
          needed = .10;
        }
        earliest = Math.max(earliest, (previous.hold ? release(previous) / speed : hand.earliest) + needed);
        if (gap < needed - .000001) total += 4 + 80 * (needed - gap);
      }
      if (earliest > nominal + tolerance) total += 20 + 120 * (earliest - nominal - tolerance);
      return { earliest: Math.min(earliest, nominal + tolerance), penalty: total };
    }

    function extend(state, pads, index, cost, earliest) {
      const lanes = state.lanes.slice();
      const hands = state.hands.slice();
      for (const pad of pads) {
        const contact = { index, pad, pads, earliest };
        lanes[pad] = contact;
        hands[thumbOf(pad)] = contact;
      }
      return { lanes, hands, cost, pads, previous: state };
    }

    function refine(first, last) {
      let original = empty();
      for (let index = first; index < last; index++) {
        const { pads } = notes[index];
        const { penalty, earliest } = costOf(original, pads, index);
        original = extend(original, pads, index, original.cost + penalty, earliest);
      }
      if (!original.cost) return;

      // Consider a few viable paths across the burst so a local fix doesn't
      // force an awkward return to the same pad a note or two later.
      let paths = [empty()];
      for (let index = first; index < last; index++) {
        const preferred = notes[index].pads;
        const choices = notes[index].fixedPad === undefined ? [preferred, ...pool.filter(([pad]) =>
          preferred.length === 2 || pad !== preferred[0])] : [preferred];
        const alternatives = new Map();
        for (const state of paths) {
          for (const pads of choices) {
            const change = pads === preferred ? 0 : preferred.length === 2 ? 10 :
              pads[0] === padCount - 1 - preferred[0] ? 1 : 1.15;
            const { penalty, earliest } = costOf(state, pads, index);
            const cost = state.cost + change + penalty;
            if (cost >= original.cost) continue;
            const candidate = extend(state, pads, index, cost, earliest);
            const key = candidate.lanes.map((lane) => lane ? lane.index * 2 + lane.pads.length : 0).join(",");
            if ((alternatives.get(key)?.cost ?? Infinity) > cost) alternatives.set(key, candidate);
          }
        }
        paths = [...alternatives.values()].sort((left, right) => left.cost - right.cost).slice(0, reach);
        if (!paths.length) return;
      }
      let candidate = paths[0];
      for (let index = last - 1; index >= first; index--) {
        notes[index].pads = candidate.pads;
        candidate = candidate.previous;
      }
    }

    let first = 0;
    let latestRelease = -Infinity;
    for (const [index, note] of notes.entries()) {
      // A genuine pause provides a fresh starting point for both thumbs.
      if (index > first && note.start - latestRelease >= clearGap - .000001) {
        refine(first, index);
        first = index;
      }
      latestRelease = Math.max(latestRelease, note.hold ? Math.max(note.start, release(note)) : note.start);
    }
    refine(first, notes.length);
  }

  function addLaneSpacing(notes) {
    const previous = [];
    for (const note of notes) {
      note.spacing = Infinity;
      for (const pad of note.pads ?? []) {
        const last = previous[pad];
        if (last) {
          const gap = note.start - last.start;
          note.spacing = Math.min(note.spacing, gap);
          last.spacing = Math.min(last.spacing, gap);
        }
        previous[pad] = note;
      }
    }
  }

  function ornamentTargets(notes, speed) {
    const tapGap = .26 * speed;
    const accentGap = .20 * speed;
    const clearRest = .105 * speed;
    const targets = [];
    let index = 0;
    while (index < notes.length) {
      const first = notes[index];
      let end = index + 1;
      while (end - index < 4 && notes[end]?.phrase === first.phrase) {
        const next = notes[end];
        const leadTime = next.start - first.start;
        if (notes[end - 1].hold || next.hold || next.start - notes[end - 1].end >= clearRest ||
          leadTime >= (next.downbeat ? accentGap : tapGap)) break;
        end++;
      }

      const target = { ...first };
      if (end > index + 1) {
        target.ornament = notes.slice(index, end).map(({ pitch, start, end }) => ({ pitch, start, end }));
        target.end = notes[end - 1].end;
      }
      const previous = targets.at(-1);
      if (previous?.phrase === target.phrase && target.start - previous.start < (.29 * speed) &&
        Math.floor(target.pads[0] / 3) === Math.floor(previous.pads[0] / 3)) {
        target.pads = [5 - target.pads[0]];
      }
      targets.push(target);
      index = end;
    }
    addLaneSpacing(targets);
    return targets;
  }

  function adaptiveExcerpt(chart, from, until) {
    const targets = [];
    const preserveFingering = chart.layoutVersion >= 4;
    for (const note of chart.targets) {
      if (note.start >= until) break;
      if (!note.compound && note.start < from) continue;
      const members = note.compound?.notes.filter(({ start }) => start >= from && start < until)
        .map((member) => ({ ...member, start: member.start - from, end: Math.min(member.end, until) - from }));
      if (members?.length === 0) continue;

      const start = note.start - from;
      const end = Math.min(note.end, until) - from;
      const target = { ...note, start, end };
      target.hold = excerptHold(note, target, chart);
      if (target.letRing && chart.sustain && !canSustain(target, chart.playSpeed, chart.sustain)) delete target.letRing;
      if (preserveFingering) {
        target.layoutFrom = Math.max(0, (note.layoutFrom ?? 0) - from);
        target.layoutUntil = Math.min(until, note.layoutUntil ?? Infinity) - from;
      } else delete target.slideFrom;
      if (members) {
        target.pitch = members[0].pitch;
        target.start = members[0].start;
        target.end = members.reduce((latest, member) => Math.max(latest, member.end), members[0].end);
        if (members.length === 1) delete target.compound;
        else target.compound = { kind: note.compound.kind, notes: members };
      }
      targets.push(target);
    }

    targets.sort((left, right) => left.start - right.start);
    let needsSlowerTempo = chart.needsSlowerTempo;
    if (preserveFingering) {
      const byId = new Map(targets.map((target) => [target.attackId, target]));
      for (const target of targets) {
        const slide = byId.get(target.slideFrom);
        if (!slide || slide.hold || target.hold) delete target.slideFrom;
        if (!byId.get(target.rollFrom)?.compound) delete target.rollFrom;
      }
    } else needsSlowerTempo = connectAdaptiveSlides(targets, chart.mode, chart.playSpeed);
    markAdaptiveArticulations(targets, chart.playSpeed);
    addLaneSpacing(targets);
    return { targets, needsSlowerTempo };
  }

  function excerptHold(note, excerpt, chart) {
    return note.hold && (chart.sustain ? canSustain(excerpt, chart.playSpeed, chart.sustain) : excerpt.end - excerpt.start >= .4);
  }

  function practicePhrase(chart, preferredStart = 0, preferredEnd) {
    if (!chart.notes.length) return chart;
    const first = firstNoteAt(chart.notes, preferredStart);
    const pivot = chart.notes[first] ?? chart.notes[0];
    const from = pivot.start;
    const until = Math.min(chart.duration, preferredEnd > from ? preferredEnd : from + 8);
    const notes = chart.notes.slice(first === chart.notes.length ? 0 : first, firstNoteAt(chart.notes, until)).map((note) => {
      const excerpt = { ...note, start: note.start - from, end: Math.min(note.end, until) - from };
      excerpt.hold = excerptHold(note, excerpt, chart);
      return excerpt;
    });
    addLaneSpacing(notes);
    const beats = chart.beats?.filter((beat) => beat >= from && beat < until).map((beat) => beat - from) ?? [];
    const origin = chart.from ?? 0;
    const sections = chart.sections?.reduce((result, section) => {
      if (section.start <= from) result[0] = { ...section, start: 0 };
      else if (section.start < until) result.push({ ...section, start: section.start - from });
      return result;
    }, []);
    const excerpt = chart.adaptive ? adaptiveExcerpt(chart, from, until) :
      { targets: chart.ornaments ? ornamentTargets(notes, chart.playSpeed) : notes };
    const playable = { ...chart, duration: until - from, notes, ...excerpt,
      beats, from: origin + from, until: origin + until, ...(sections ? { sections } : {}) };
    if (!chart.layoutVersion || chart.layoutVersion >= 4) return playable;
    return adaptInstrumentLayout(playable, chart.layoutFamily);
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

  function validMeter(meter) {
    return Array.isArray(meter) && meter.length === 2 && Number.isInteger(meter[0]) &&
      meter[0] >= 1 && meter[0] <= 32 && [1, 2, 4, 8, 16, 32].includes(meter[1]);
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
      (item.meter === undefined || validMeter(item.meter)) &&
      validTiming(item.ticksPerBeat, item.tempoChanges) &&
      Array.isArray(item.parts) && item.parts.length > 0 && item.parts.every((part) =>
        typeof part?.label === "string" && Array.isArray(part.notes) && part.notes.length > 0 &&
        (part.meter === undefined || validMeter(part.meter)) &&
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
      simpleSong("corde-del-vento", "Le corde del vento", 104, "menta", [
        [60, .5], [64, .5], [66, .5], [67, .5], 69, 67,
        [71, .5], [72, .5], [76, 1.5], [74, .5], 67,
        [65, .5], [67, .5], [69, .5], [67, .5], 66, 64,
        [60, .5], [64, .5], [66, .5], [64, .5], [60, 2],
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
    constructor(chart, speed, { offset = 0 } = {}) {
      this.mode = chart.mode ?? gameModes.esperto;
      this.offset = Number.isFinite(offset) ? offset : 0;
      const layouts = Boolean(chart.layoutVersion);
      this.notes = (chart.targets ?? chart.notes).map((note) => ({
        ...note, start: note.start / speed, end: note.end / speed, status: "waiting",
        hold: !note.compound && note.hold,
        ...(note.compound ? { compound: {
          ...note.compound, notes: note.compound.notes.map((part) => ({
            ...part, start: part.start / speed, end: part.end / speed,
          })),
        } } : {}),
        ornament: note.ornament?.map(({ pitch, start, end }) => ({ pitch, start: start / speed, end: end / speed })),
        windowStart: Math.max(note.start / speed - this.mode.hit, layouts && note.layoutFrom > 0 ? note.layoutFrom / speed : -Infinity),
        windowEnd: Math.min(note.start / speed + this.mode.hit, layouts ? (note.layoutUntil ?? Infinity) / speed : Infinity),
      }));
      this.duration = chart.duration / speed;
      const laneCount = layouts ? instrumentLayouts.capacity : gameKeys.length;
      this.lanes = Array.from({ length: laneCount }, () => []);
      this.windowsByNote = new Map();
      this.rapidAttacks = new Map();
      let graceGroup;
      for (const [index, note] of this.notes.entries()) {
        if (note.graceGroup !== undefined && !note.compound && !note.ornament && !note.hold && note.pads?.length === 1) {
          const previous = this.notes[index - 1];
          const next = this.notes[index + 1];
          const preceding = previous?.graceGroup === note.graceGroup && this.rapidAttacks.has(previous) ? previous : null;
          if (!preceding) graceGroup = note;
          const space = note.graceBody && next ? next.start - note.start : 0;
          this.rapidAttacks.set(note, { group: graceGroup, order: index, preceding, space });
        }
        const windows = [];
        for (const pad of note.pads ?? []) {
          const lane = this.lanes[pad];
          const last = lane.at(-1);
          const window = { note, pad, windowStart: note.windowStart, windowEnd: note.windowEnd };
          if (last) {
            // A neighbouring attack narrows this lane only, even when either attack uses two pads.
            const midpoint = (last.note.start + note.start) / 2;
            last.windowEnd = Math.min(last.windowEnd, midpoint);
            window.windowStart = Math.max(window.windowStart, midpoint);
          }
          lane.push(window);
          windows.push(window);
        }
        this.windowsByNote.set(note, windows);
      }
      for (const [note, windows] of this.windowsByNote) {
        if (!windows.length) continue;
        note.windowStart = Math.min(...windows.map((entry) => entry.windowStart));
        note.windowEnd = Math.max(...windows.map((entry) => entry.windowEnd));
      }
      this.deadlines = this.notes.slice().sort((a, b) => a.windowEnd - b.windowEnd);
      this.completeAt = Math.max(this.duration, this.deadlines.at(-1)?.windowEnd ?? 0) + Math.max(0, this.offset);
      this.cursor = 0;
      this.pending = new Map();
      this.held = new Set();
      this.suspended = new Set();
      this.grace = 0;
      this.pressed = new Map();
      this.score = 0;
      this.combo = 0;
      this.bestCombo = 0;
      this.hits = 0;
      this.noteCount = this.notes.reduce((count, note) => count + (note.compound ? 1 : note.ornament?.length ?? 1), 0);
      this.extra = 0;
      this.last = null;
      this.lastByPad = Array(laneCount).fill(null);
    }

    articulation(note) {
      const attack = this.rapidAttacks.get(note);
      if (!attack) return undefined;
      const { group, order, preceding, space } = attack;
      return {
        group, order, waitingFor: preceding?.status === "waiting" ? order - 1 : undefined,
        space: space - Math.max(0, note.timing ?? 0),
      };
    }

    get accuracy() {
      const attempts = this.hits + (this.mode.forgiveExtras ? 0 : this.extra);
      return attempts ? this.score / attempts : null;
    }

    get coverage() {
      return this.noteCount ? 100 * this.hits / this.noteCount : 0;
    }

    signal(rating, time, pads, note, judgment = rating, offset = note?.timing ?? null) {
      this.last = { rating, judgment, time, pads, note, offset, combo: this.combo };
      for (const pad of pads) this.lastByPad[pad] = this.last;
    }

    judge(note, rating, time) {
      const points = rating === "perfect" ? 100 : rating === "good" ? this.mode.goodPoints : 0;
      const count = note.compound ? 1 : note.ornament?.length ?? 1;
      note.status = points ? "played" : "missed";
      note.result = rating;
      if (points) this.hits += count;
      this.score += points * count;
      this.combo = points ? this.combo + 1 : 0;
      this.bestCombo = Math.max(this.combo, this.bestCombo);
      const judgment = rating === "good" ? (note.timing < 0 ? "early" : "late") : rating;
      this.signal(rating, time, note.pads ?? [], note, judgment);
    }

    advance(time) {
      const at = time - this.offset;
      for (const note of this.held) {
        if (at >= note.end - .000001) {
          this.held.delete(note);
          this.judge(note, note.rating, time);
        }
      }
      for (const note of this.suspended) {
        if (at >= note.end || time > this.grace) {
          this.suspended.delete(note);
          this.judge(note, at >= note.end ? note.rating : "short", time);
        }
      }
      for (const [note, pending] of this.pending) {
        if (time > pending.until + .000001) this.pending.delete(note);
      }
      while (this.cursor < this.deadlines.length && at > this.deadlines[this.cursor].windowEnd + .000001) {
        const note = this.deadlines[this.cursor++];
        if (note.status === "waiting") this.judge(note, "miss", time);
      }
    }

    touchPosition(lane, time) {
      let first = 0;
      let last = lane.length;
      while (first < last) {
        const middle = Math.floor((first + last) / 2);
        if (lane[middle].windowEnd < time - .000001) first = middle + 1;
        else last = middle;
      }
      return first;
    }

    waitingTarget(lane, time, first) {
      for (let index = first; index < lane.length && lane[index].windowStart <= time + .000001; index++) {
        if (lane[index].note.status === "waiting") return lane[index];
      }
      return null;
    }

    suspendedOnPad(pad, time) {
      if (time > this.grace) return null;
      const at = time - this.offset;
      for (const note of this.suspended) {
        if (at < note.end && note.sustainPads.includes(pad)) return note;
      }
      return null;
    }

    peekTarget(pad, time, lead) {
      const lane = this.lanes[pad];
      const at = time - this.offset;
      const until = at + lead;
      if (!lane || !Number.isFinite(at) || this.pressed.has(pad) || until < -this.mode.hit ||
          this.suspendedOnPad(pad, time)) return null;
      return this.waitingTarget(lane, until, this.touchPosition(lane, at))?.note ?? null;
    }

    activeTarget(pad, time) {
      return this.peekTarget(pad, time, 0);
    }

    slideTarget(pad, time, lead = 0) {
      const target = this.peekTarget(pad, time, Math.max(0, lead));
      return target?.pads.length === 1 ? target : null;
    }

    canSlideTo(pad, time) {
      return Boolean(this.slideTarget(pad, time));
    }

    press(pad, time, contact = pad) {
      const lane = this.lanes[pad];
      if (!lane || !Number.isFinite(time) || this.pressed.has(pad)) return null;
      this.advance(time);
      this.pressed.set(pad, contact);
      const at = time - this.offset;
      if (at < -this.mode.hit) return null;

      const suspended = this.suspendedOnPad(pad, time);
      if (suspended) {
        if (!suspended.sustainPads.every((position) => this.pressed.has(position))) return null;
        this.suspended.delete(suspended);
        this.held.add(suspended);
        this.signal("hold", time, suspended.pads, suspended);
        return suspended;
      }

      const nearest = this.touchPosition(lane, at);
      const target = this.waitingTarget(lane, at, nearest)?.note;

      if (!target) {
        if (!this.mode.forgiveExtras) {
          this.combo = 0;
          this.extra++;
        }
        const before = lane[nearest - 1];
        const after = lane[nearest];
        if (before?.note.result === "miss" && at - before.windowEnd <= .13) {
          this.signal("extra", time, [pad], before.note, "too-late", at - before.note.start);
        } else if (after?.note.status === "waiting" && after.windowStart - at <= .13) {
          this.signal("extra", time, [pad], after.note, "too-early", at - after.note.start);
        } else if (!this.mode.forgiveExtras) {
          this.signal("extra", time, [pad]);
        }
        return null;
      }

      let timing = at - target.start;
      if (target.pads.length === 2) {
        const other = this.windowsByNote.get(target).find((entry) => entry.pad !== pad);
        const first = this.pending.get(target);
        if (!first || !this.pressed.has(first.pad) || Math.abs(time - first.time) > this.mode.pair + .000001) {
          const until = Math.min(time + this.mode.pair, other.windowEnd + this.offset);
          if (until < Math.max(time, other.windowStart + this.offset) - .000001) return null;
          this.pending.set(target, { pad, time, until });
          this.signal("pair", time, [other.pad], target, "pair", timing);
          return null;
        }
        if (first.pad === pad) return null;
        this.pending.delete(target);
        timing = ((first.time + time) / 2) - this.offset - target.start;
      }
      const rating = Math.abs(timing) <= this.mode.perfect ? "perfect" : "good";
      target.timing = timing;
      if (target.hold) {
        target.status = "held";
        target.rating = rating;
        target.sustainPads = target.pads;
        this.held.add(target);
        this.signal("hold", time, target.pads, target);
      } else {
        this.judge(target, rating, time);
      }
      return target;
    }

    release(pad, time, contact = pad) {
      if (this.pressed.get(pad) !== contact || !Number.isFinite(time)) return;
      this.advance(time);
      this.pressed.delete(pad);
      for (const [note, pending] of this.pending) {
        if (pending.pad === pad) this.pending.delete(note);
      }
      for (const note of this.held) {
        if (!note.sustainPads.includes(pad)) continue;
        this.held.delete(note);
        this.judge(note, time - this.offset >= this.releaseAt(note) ? note.rating : "short", time);
      }
    }

    releaseAt(note) {
      return note.end - Math.min(this.mode.release, (note.end - note.start) * this.mode.releaseRatio);
    }

    suspend(time) {
      this.advance(time);
      for (const note of this.held) this.suspended.add(note);
      this.held.clear();
      this.pending.clear();
      this.pressed.clear();
      this.grace = time + .4;
    }
  }

  function formatTime(seconds) {
    const whole = Math.max(0, Math.floor(seconds));
    return `${Math.floor(whole / 60)}:${String(whole % 60).padStart(2, "0")}`;
  }

  return { tempoTimeline, validMeter, makeChart, monophonicTrack, arrangeTrack, makeKeyboard, makePlayChart, practicePhrase, phraseWindows,
    evaluateDifficulty, estimateDifficulty, gradeLabels, gameModes, gameKeys, starsFor, makeTrack, validScore, builtInSongs, RhythmRound, formatTime };
})(
  typeof module === "object" ? require("../midi.js") : OcarinaMidi,
  typeof module === "object" ? require("./base-scores.js") : OcarinaHeroBaseScores,
  typeof module === "object" ? require("./repertoire.js") : OcarinaHeroRepertoire,
  typeof module === "object" ? require("./instrument-layouts.js") : OcarinaHeroLayouts
);

if (typeof module === "object") module.exports = OcarinaHeroMusic;
