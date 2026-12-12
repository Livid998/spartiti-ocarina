"use strict";

const OcarinaHeroTraditionalPerformances = ((music, repertoire, harmonies, concert) => {
  // The repertory credits record the authorized historical, public-domain, CC0
  // and attributed editions. These settings describe the new instrumental parts.
  const scores = {
    martino: { feel: "campane", families: ["arpa", "pianoforte", "clavicembalo", "violoncello"] },
    greensleeves: { feel: "ballata", meter: [3, 4], pickup: 1, families: ["arpa", "pianoforte", "violoncello", "fisarmonica"] },
    "au-clair": { feel: "corale", families: ["arpa", "pianoforte", "clavicembalo"] },
    stellina: { feel: "campane", families: ["arpa", "pianoforte", "clavicembalo"] },
    girotondo: { feel: "danza", families: ["arpa", "fisarmonica", "tamburo"] },
    "auld-lang-syne": { feel: "ballata", pickup: 1, families: ["arpa", "pianoforte", "violoncello", "fisarmonica"] },
    "scarborough-fair": { feel: "ballata", families: ["arpa", "pianoforte", "violoncello", "clavicembalo"] },
    "londonderry-air": { feel: "corale", families: ["arpa", "pianoforte", "violoncello"] },
    "funiculi-funicula": { feel: "marcia", families: ["fisarmonica", "pianoforte", "tamburo"] },
    "tico-tico-no-fuba": { feel: "choro", families: ["fisarmonica", "pianoforte", "tamburo"] },
    "la-paloma": { feel: "tango", families: ["fisarmonica", "pianoforte", "violoncello"] },
    "el-choclo": { feel: "tango", pickup: .75, families: ["fisarmonica", "pianoforte", "clavicembalo", "tamburo"] },
    "the-irish-washerwoman": { feel: "jig", pickup: .5, families: ["arpa", "fisarmonica", "clavicembalo", "tamburo"] },
    "shchedryk-carol-of-the-bells": { feel: "campane", pedal: 67, families: ["clavicembalo", "pianoforte", "violoncello"] },
    "santa-lucia": { feel: "barcarola", families: ["arpa", "pianoforte", "fisarmonica", "violoncello"] },
    "torna-a-surriento": { feel: "barcarola", families: ["pianoforte", "fisarmonica", "violoncello"] },
    "sakura-sakura": { feel: "petali", families: ["arpa", "clavicembalo", "violoncello"] },
    arirang: { feel: "ballata", families: ["arpa", "pianoforte", "violoncello"] },
    "the-skye-boat-song": { feel: "barcarola", families: ["arpa", "pianoforte", "violoncello", "fisarmonica"] },
    "drunken-sailor": { feel: "marcia", families: ["tamburo", "fisarmonica", "clavicembalo"] },
    "amazing-grace-new-britain": { feel: "corale", families: ["arpa", "pianoforte", "violoncello"] },
  };
  const transcriptions = new Map(music.transcriptions.map((score) => [score.id, score]));
  const repertoireCredits = "https://github.com/Livid998/spartiti-ocarina/blob/main/ocarina-hero/CREDITI-MUSICALI.md#nuovi-accompagnamenti";
  const names = { arpa: "Lira", pianoforte: "Pianoforte", clavicembalo: "Clavicembalo",
    violoncello: "Violoncello", fisarmonica: "Fisarmonica", tamburo: "Tamburo" };
  // Fractions of the bar for each style, with separate timing for broken
  // strings, pairs on the keyboard, accordion basses, and the two drum heads.
  const figures = {
    campane: { arpa: [.25, .75], clavicembalo: [0, .25, .5, .75], pianoforte: [0, .5] },
    ballata: { arpa: [1 / 6, 1 / 2, 5 / 6], clavicembalo: [0, 1 / 3, 2 / 3], pianoforte: [0, 2 / 3], fisarmonica: [0, 2 / 3] },
    corale: { arpa: [.25, .625], clavicembalo: [0, .375, .75], pianoforte: [0, .5] },
    danza: { arpa: [0, .375, .75], fisarmonica: [0, .5, .75], tamburo: [0, .25, .5, .75] },
    marcia: { clavicembalo: [0, .375, .5, .75], pianoforte: [0, .5], fisarmonica: [0, .5, .75], tamburo: [0, .25, .5, .75] },
    choro: { pianoforte: [0, .375, .625], fisarmonica: [0, .375, .75], tamburo: [0, .375, .5, .875] },
    tango: { clavicembalo: [0, .375, .625], pianoforte: [0, .375, .625], fisarmonica: [0, .375, .625], tamburo: [0, .375, .5, .75] },
    jig: { arpa: [0, .5, 5 / 6], clavicembalo: [0, 1 / 3, .5, 5 / 6], fisarmonica: [0, .5], tamburo: [0, 1 / 3, .5, 5 / 6] },
    barcarola: { arpa: [0, 1 / 3, 2 / 3], pianoforte: [0, 1 / 3, 2 / 3], fisarmonica: [0, 1 / 3, 2 / 3] },
    petali: { arpa: [0, .375, .75], clavicembalo: [0, .5, .75] },
  };
  const roles = new Set(["B", "P", "S", "R", "D"]);
  const pitchClass = (pitch) => ((pitch % 12) + 12) % 12;

  function fromTicks(pitch, start, end, extra) {
    return { pitch, start: Math.round(start), end: Math.round(end), ...extra };
  }

  function writtenRows(source, written, end) {
    const key = source.id + ":0";
    const ensemble = concert.backing[key];
    const original = written?.backing ?? harmonies[key]
      ?? ensemble?.map(([tick, length, role, ...tones]) => [tick, length, role, .83, ...tones])
      ?? repertoire.backingFor(source.id);
    if (!original) return [];
    return original.flatMap(([tick, length, role, volume, ...tones]) => {
      if (!roles.has(role) || tick < 0 || tick >= end || length <= 0 || !tones.length) return [];
      // The drum-only original puts an extra copy of the tune into its held
      // accompaniment. A new performance supplies its own melodic voice.
      if (source.id === "drunken-sailor" && role === "S" && volume === .84) return [];
      return [[tick, Math.min(end - tick, length), role, volume, ...tones]];
    }).sort((left, right) => left[0] - right[0]);
  }

  function lowPitch(pitch, floor) {
    return floor + pitchClass(pitch - floor);
  }

  function makeBars(rows, melody, length, pickup, end, pedal) {
    const bassRows = rows.filter(([, , role]) => role === "B");
    const harmonyRows = rows.filter(([, , role]) => role === "P" || role === "S");
    const bars = [];
    let bassIndex = 0;
    let chordIndex = 0;
    let melodyIndex = 0;
    for (let start = pickup, number = 0; start < end; start += length, number++) {
      const finish = Math.min(end, start + length);
      while (bassRows[bassIndex]?.[0] < start) bassIndex++;
      while (harmonyRows[chordIndex]?.[0] < start) chordIndex++;
      while (melody[melodyIndex]?.end <= start) melodyIndex++;
      const root = bassRows[bassIndex];
      const writtenTones = [];
      for (let i = chordIndex; harmonyRows[i]?.[0] < finish; i++) {
        writtenTones.push(...harmonyRows[i].slice(4));
      }
      const anchor = melody[melodyIndex];
      if ((!root || root[0] >= finish) && !writtenTones.length && (!anchor || anchor.start >= finish)) continue;
      const base = root?.[0] < finish ? Math.min(...root.slice(4))
        : pedal ?? (writtenTones.length ? Math.min(...writtenTones) : anchor.pitch);
      const written = new Set(writtenTones.map((pitch) => pitchClass(pitch - base)));
      const third = [3, 4].find((interval) => written.has(interval));
      const fifth = [7, 5, 8, 9].find((interval) => written.has(interval));
      const tones = [...new Set([0, third, fifth, 12].filter((interval) => interval !== undefined))];
      let midpoint = bassIndex + 1;
      while (bassRows[midpoint]?.[0] < start + length / 2) midpoint++;
      const middle = bassRows[midpoint];
      // The second half follows a written bass change when it falls in this
      // bar. Otherwise it uses the fifth or octave of the first harmony.
      const second = middle && middle[0] < finish ? Math.min(...middle.slice(4)) : base + (fifth ?? 12);
      bars.push({ start, finish, number, base, second, tones });
    }
    return bars;
  }

  function placeVoice(result, melody, pitch, start, length, end, ppq, { simultaneous = false, ...gesture } = {}) {
    const tick = Math.round(start);
    const spacing = ppq * .205;
    if (tick >= end || melody.some((note) => {
      if (note.start === tick) return !simultaneous || pitchClass(note.pitch) === pitchClass(pitch);
      return Math.abs(note.start - tick) < spacing;
    })) return;
    const voice = fromTicks(pitch, tick, Math.min(end, tick + length), gesture);
    if (voice.end > voice.start) result.push(voice);
  }

  function plucked(family, melody, bars, pattern, ppq, feel) {
    const notes = [];
    const isLyre = family === "arpa";
    const isPiano = family === "pianoforte";
    for (const { start, finish, number, base, second, tones } of bars) {
      const span = finish - start;
      const root = lowPitch(base, isLyre ? 48 : isPiano ? 36 : 43);
      for (const [step, fraction] of pattern.entries()) {
        const pitch = isPiano ? (step ? lowPitch(second, 43) : root)
          : root + tones[(step + (number % 2 && !isLyre ? 1 : 0)) % tones.length];
        const duration = ppq * (isLyre ? .61 : isPiano ? (step ? .64 : 1.1) : .33);
        placeVoice(notes, melody, pitch, start + fraction * span, duration, finish, ppq, { simultaneous: isPiano || step === 0 });
      }
      if (isLyre && (number % 4 === 3 || feel === "petali") && tones.length > 2) {
        placeVoice(notes, melody, root + tones[1] + 12, start + span * .875,
          ppq * .4, finish, ppq, { simultaneous: false });
      }
    }
    return notes;
  }

  function bellows(melody, bars, pattern, ppq) {
    const notes = [];
    for (const { start, finish, number, base, second, tones } of bars) {
      const root = lowPitch(base, 42);
      for (const [step, fraction] of pattern.entries()) {
        const exact = start + fraction * (finish - start);
        const chord = step === pattern.length - 1 && number % 4 === 3 && tones.length >= 4;
        const pitches = chord ? tones.slice(0, 3).map((tone) => root + tone)
          : [step === 0 ? root : lowPitch(second, 44)];
        for (const pitch of pitches) {
          placeVoice(notes, melody, pitch, exact, ppq * (step === 0 ? .50 : .32), finish, ppq,
            { simultaneous: true, pulse: true, fixedPad: chord ? 2 : step === 0 ? 0 : 1 });
        }
      }
    }
    return notes;
  }

  function arco(bars, ppq) {
    const notes = [];
    let previous;
    for (const { start, finish, number, base, second, tones } of bars) {
      const roots = [lowPitch(base, 37), lowPitch(base, 49)];
      const pitch = previous == null ? roots[0] : roots.reduce((best, value) =>
        Math.abs(previous - value) < Math.abs(previous - best) ? value : best);
      const span = finish - start;
      const walking = number % 4 >= 2 && span >= ppq * 1.8;
      const change = Math.round(start + span * .72);
      notes.push(fromTicks(pitch, start, walking ? change : finish - Math.max(1, ppq * .055)));
      previous = pitch;
      if (!walking) continue;
      const approach = [lowPitch(second, 38), lowPitch(second, 50)]
        .find((candidate) => Math.abs(pitch - candidate) <= 7 && candidate !== pitch)
        ?? pitch + (tones[1] || 12);
      notes.push(fromTicks(approach, change, finish - Math.max(1, ppq * .055)));
      previous = approach;
    }
    return notes;
  }

  function skin(bars, pattern, ppq) {
    return bars.flatMap(({ start, finish, number }) => pattern.flatMap((fraction, index) => {
      const tick = Math.round(start + (finish - start) * fraction);
      const rim = index === 0 || index === 2 && number % 4 === 3;
      const duration = Math.min(finish - tick, Math.round(ppq * (rim ? .23 : .16)));
      return duration > 0 ? [fromTicks(rim ? 38 : 42, tick, tick + duration, { pulse: true, fixedPad: rim ? 0 : 1 })] : [];
    }));
  }

  function mix(rows, melody, played, family) {
    const onsets = new Set(played.map(({ start, pitch }) => start + ":" + pitchClass(pitch)));
    const melodyIsBacking = family === "violoncello" || family === "tamburo";
    const backing = rows.flatMap(([tick, length, role, volume, ...tones]) => {
      if (family === "violoncello" && role === "B" || family === "tamburo" && role === "D") return [];
      const audible = tones.filter((pitch) => melodyIsBacking || !onsets.has(tick + ":" + pitchClass(pitch)));
      const scale = role === "P" ? .69 : .9;
      return audible.length ? [[tick, length, role, volume * scale, ...audible]] : [];
    });
    if (melodyIsBacking) {
      backing.push(...melody.map(({ pitch, start, end }) => [start, end - start, "R", .95, pitch]));
    }
    return backing.sort((left, right) => left[0] - right[0]);
  }

  function edition(source, part, melody, rows, bars, family, style, ppq, meter) {
    const pattern = figures[style.feel][family] ?? [0, .5];
    const isRhythm = family === "tamburo" || family === "violoncello";
    let written;
    switch (family) {
      case "violoncello": written = arco(bars, ppq); break;
      case "tamburo": written = skin(bars, pattern, ppq); break;
      case "fisarmonica": written = bellows(melody, bars, pattern, ppq); break;
      default: written = plucked(family, melody, bars, pattern, ppq, style.feel);
    }
    if (!written.length) return null;
    const played = (isRhythm ? written : [...melody, ...written])
      .sort((left, right) => left.start - right.start || right.pitch - left.pitch);
    const label = names[family] + (family === "violoncello" ? " · Basso ad arco" : family === "tamburo" ? " · Parte ritmica" : "");
    const attribution = (source.attribution ?? "Melodia tradizionale del repertorio Ocarina Hero")
      + " · Nuovo arrangiamento Ocarina Hero per " + names[family].toLocaleLowerCase("it");
    return {
      ...source, id: source.id + "-" + family + "-partitura", editionKind: "arrangiamento",
      recommended: false, revision: 1, source: source.source ?? repertoireCredits, attribution,
      parts: [{ label, endTick: part.endTick, ticksPerBeat: ppq, tempoChanges: part.tempoChanges ?? source.tempoChanges,
        meter, polyphonic: !isRhythm,
        sections: [{ fromTick: 0, family }], notes: played, backingRows: mix(rows, melody, played, family) }],
    };
  }

  function editionsFor(source) {
    if (source?.category !== "tradizionali" || !Object.hasOwn(scores, source.id)) return [];
    const style = scores[source.id];
    const part = source.parts.find(({ role }) => role === "melodia") ?? source.parts[0];
    const written = transcriptions.get(source.id);
    const ppq = part.ticksPerBeat ?? source.ticksPerBeat;
    const meter = style.meter ?? part.meter ?? source.meter ?? [4, 4];
    const length = ppq * 4 * meter[0] / meter[1];
    const melody = written ? written.melody.map(([pitch, start, end]) => ({ pitch, start, end }))
      : part.notes.map(({ pitch, start, end }) => ({ pitch, start, end }));
    const rows = writtenRows(source, written, part.endTick);
    const bars = makeBars(rows, melody, length, (style.pickup ?? 0) * ppq, part.endTick, style.pedal);
    return style.families.map((family) => edition(source, part, melody, rows, bars, family, style, ppq, meter)).filter(Boolean);
  }

  return { editionsFor };
})(typeof module === "object" ? require("./bardbound-music-data.js") : BardboundMusicData,
  typeof module === "object" ? require("./bardbound-repertoire.js") : BardboundRepertoire,
  typeof module === "object" ? require("./harmonic-scores.js") : OcarinaHeroHarmonicScores,
  typeof module === "object" ? require("./concert-scores.js") : OcarinaHeroConcert);

if (typeof module === "object") module.exports = OcarinaHeroTraditionalPerformances;
