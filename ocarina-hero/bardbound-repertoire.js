"use strict";

const BardboundRepertoire = ((originals, music) => {
  const labels = {
    ocarina: "Ocarina", arpa: "Arpa", tamburo: "Tamburo", fisarmonica: "Fisarmonica",
    clavicembalo: "Clavicembalo", violoncello: "Violoncello", pianoforte: "Pianoforte",
  };
  const registers = {
    ocarina: [60, 84], arpa: [55, 85], fisarmonica: [53, 81],
    clavicembalo: [54, 84], violoncello: [43, 74], pianoforte: [51, 84],
  };
  const chords = {
    C: [48, 52, 55], C7: [48, 52, 55, 58], D: [50, 54, 57], D7: [50, 54, 57, 60],
    Dm: [50, 53, 57], E: [52, 56, 59], Em: [52, 55, 59], F: [53, 57, 60],
    Fsm: [54, 57, 61], G: [43, 47, 50], G7: [43, 47, 50, 53], Gm: [43, 46, 50],
    A: [45, 49, 52], A7: [45, 49, 52, 55], Am: [45, 48, 52], Bb: [46, 50, 53],
    Bm: [47, 50, 54], B7: [47, 51, 54, 57], Am5: [45, 52, 57], E5: [40, 47, 52], F5: [41, 48, 53],
  };
  const patterns = {
    respiro: [[0, .88, "S", .42, [1, 2]], [.52, .23, "P", .46, [0, 2]]],
    onda: [[.15, .16, "P", .57, [1]], [.36, .14, "P", .48, [2]],
      [.56, .26, "P", .47, [0, 2]], [.71, .18, "P", .4, [1]]],
    danza: [[.24, .12, "P", .65, [1, 2]], [.49, .15, "B", .58, [2]], [.74, .11, "P", .61, [1, 2]]],
    valzer: [[1 / 3, .24, "P", .64, [1, 2]], [2 / 3, .23, "P", .50, [0, 2]]],
    cavalcata: [[0, .72, "S", .58, [1, 2]], [.5, .15, "B", .62, [2]], [.74, .13, "P", .54, [1, 2]]],
    fioritura: [[.11, .33, "P", .56, [2]], [.57, .33, "P", .48, [1, 2]]],
  };
  const percussion = {
    respiro: [[0, 0]],
    onda: [[0, 0], [.5, 4], [.75, 2]],
    danza: [[0, 0], [.25, 4], [.5, 3], [.75, 1]],
    valzer: [[0, 0], [1 / 3, 4], [2 / 3, 2]],
    cavalcata: [[0, 0], [1 / 3, 2], [.5, 3], [5 / 6, 5]],
    fioritura: [[0, 0], [.5, 4]],
  };
  const drums = [36, 38, 42, 36, 38, 42];
  const credits = "Paolo Scaglia · Suite Hyruliana · riduzione e accompagnamento Bardbound";
  const originalsCredit = "https://github.com/Livid998/spartiti-ocarina/blob/main/ocarina-hero/CREDITI-MUSICALI.md#originali-di-paolo-scaglia";
  const licenseGroups = [
    { name: "CC BY 4.0", url: "https://creativecommons.org/licenses/by/4.0/",
      songs: ["canone-in-re", "carefree", "habanera-da-carmen", "monkeys-spinning-monkeys", "sneaky-snitch"] },
    { name: "CC BY 3.0", url: "https://creativecommons.org/licenses/by/3.0/",
      songs: ["grace-and-beauty", "sakura-sakura", "tico-tico-no-fuba"] },
    { name: "CC BY-SA 3.0", url: "https://creativecommons.org/licenses/by-sa/3.0/",
      songs: ["invenzione-n-1-bwv-772"] },
    { name: "CC0 1.0", url: "https://creativecommons.org/publicdomain/zero/1.0/",
      songs: ["can-can-galop-infernal", "shchedryk-carol-of-the-bells"] },
    { name: "Licenza CPDL", url: "https://imslp.org/wiki/IMSLP:CPDL_License_4.0",
      songs: ["la-danza-tarantella-napoletana"] },
  ];
  const licenses = new Map(licenseGroups.flatMap(({ name, url, songs }) => songs.map((song) => [song, { name, url }])));
  const backing = new Map();
  const sourceFor = new Map();
  const catalog = music.catalog;
  const metadata = new Map(catalog.map((entry) => [entry.id, entry]));
  const scores = new Map(originals.map((score) =>
    [score.id, { ...score, author: "Paolo Scaglia", attribution: credits, source: originalsCredit,
      category: "originali", palette: "ambra" }]));
  for (const score of music.transcriptions) scores.set(score.id, score);

  function toNotes(notes) {
    return notes.map(([pitch, start, end]) => ({ pitch, start, end }));
  }

  function registeredPitch(pitch, family) {
    const [low, high] = registers[family];
    let result = pitch;
    while (result < low) result += 12;
    while (result > high) result -= 12;
    return result;
  }

  function barTicks(meter, ppq) {
    return ppq * meter[0] * 4 / meter[1];
  }

  function scoredNote(start, duration, pitch, addition) {
    return { pitch, start: Math.round(start), end: Math.round(start + duration), ...addition };
  }

  function drumLine(part, from, until, meter, ppq, data) {
    const length = barTicks(meter, ppq);
    const fallback = percussion[data?.feel] ?? percussion.danza;
    const notes = [];
    for (let measure = from; measure < until; measure += length) {
      if (!part.notes.some(({ start, end }) => end > measure && start < measure + length)) continue;
      const bar = Math.floor(measure / length);
      const written = data?.drums?.[(bar + Math.floor(bar / 8)) % data.drums.length];
      const rhythm = written?.map(([eighth, pad]) => [eighth * ppq / 2 / length, pad]) ?? fallback;
      const variation = !written && bar % 4 === 3;
      for (const [phase, pad] of rhythm) {
        const fixedPad = variation && pad === 1 ? 5 : pad;
        const at = measure + Math.round(phase * length);
        if (at >= until) continue;
        const duration = Math.min(until - at, ppq * .24);
        notes.push(scoredNote(at, duration, drums[fixedPad], { fixedPad, pulse: true }));
      }
    }
    return notes;
  }

  function compass(source, part, section, until) {
    const { fromTick, family } = section;
    const ppq = part.ticksPerBeat ?? source.ticksPerBeat;
    const meter = part.meter ?? source.meter ?? [4, 4];
    if (family === "tamburo") return drumLine(part, fromTick, until, meter, ppq, scores.get(source.id));
    return part.notes
      .filter(({ start }) => start >= fromTick && start < until)
      .map(({ pitch, start, end }) => ({
        pitch: registeredPitch(pitch, family), start, end: Math.min(until, end),
      }));
  }

  function harmonicRows(data, ppq) {
    if (data.backing) return data.backing;
    const style = patterns[data.feel] ?? patterns.respiro;
    const length = barTicks(data.meter, ppq);
    const rows = [];
    for (const [bar, chord] of data.harmony.split(" ").entries()) {
      const voices = chords[chord];
      const from = Math.round(length * bar);
      const span = Math.min(length, data.end - from);
      if (!voices || span <= 0) continue;
      const phraseEnd = bar % 8 === 7;
      const strength = phraseEnd ? .86 : 1;
      rows.push([from, Math.round(span * (data.feel === "respiro" ? .79 : .45)), "B", .67 * strength, voices[0]]);
      for (const [when, duration, role, gain, pitches] of style) {
        const offset = Math.round(span * when);
        const ticks = Math.round(Math.min(span - offset, span * duration));
        if (ticks > 0) rows.push([from + offset, ticks, role, gain * strength, ...pitches.map((index) => voices[index] + 12)]);
      }
    }
    return rows;
  }

  function addMelodyDuringDrums(rows, part, sections) {
    for (const [index, section] of sections.entries()) {
      if (section.family !== "tamburo") continue;
      const until = sections[index + 1]?.fromTick ?? part.endTick;
      for (const { pitch, start, end } of part.notes) {
        if (start >= section.fromTick && start < until) {
          rows.push([start, Math.min(end, until) - start, "S", .84, registeredPitch(pitch, "ocarina")]);
        }
      }
    }
    return rows;
  }

  function edition(source, id, sections) {
    const original = source.parts.find(({ role }) => role === "melodia") ?? source.parts[0];
    const part = !original.sections?.length ? original : { ...original, sections: undefined };
    const resolved = sections.filter(({ fromTick }) => fromTick < part.endTick);
    const notes = resolved.flatMap((section, index) => {
      const until = resolved[index + 1]?.fromTick ?? part.endTick;
      return compass(source, part, section, until);
    });
    if (!notes.length) return null;
    const opening = resolved[1]?.fromTick;
    const ppq = part.ticksPerBeat ?? source.ticksPerBeat;
    const measure = barTicks(part.meter ?? source.meter ?? [4, 4], ppq);
    const preview = opening == null ? undefined : {
      fromTick: Math.max(0, opening - measure), untilTick: Math.min(part.endTick, opening + measure * 2),
    };
    const label = [...new Set(resolved.map(({ family }) => labels[family]))].join(" e ");
    const scored = { ...source, id, revision: 1, parts: [{ ...part, label, polyphonic: false, sections: resolved, preview, notes }] };
    const data = scores.get(source.id);
    const rows = data ? harmonicRows(data, ppq).slice() : [];
    const mixed = addMelodyDuringDrums(rows, part, resolved);
    if (mixed.length) backing.set(id, mixed);
    if (!data) sourceFor.set(id, source.id);
    return scored;
  }

  function prepare(data) {
    const ppq = data.ppq ?? 480;
    const license = licenses.get(data.id);
    const original = {
      id: data.id, title: data.title, author: data.author, attribution: data.attribution,
      source: data.source, palette: data.palette, category: data.category, revision: 1,
      ...(license ? { license: license.url, licenseName: license.name } : {}),
      ticksPerBeat: ppq, meter: data.meter, tempoChanges: data.tempo.map(([tick, microseconds]) => ({ tick, microseconds })),
      parts: [{ label: "Melodia", endTick: data.end, notes: toNotes(data.melody) }],
    };
    return { source: original, base: edition(original, original.id, [{ fromTick: 0, family: data.family }]) };
  }

  const prepared = new Map([...scores].map(([id, data]) => [id, prepare(data)]));
  const presets = [...prepared.values()].map(({ base }) => base).filter(Boolean);

  function editsFor(source) {
    const entry = metadata.get(source.id);
    if (!entry || !source.parts?.length) return [];
    const original = prepared.get(source.id)?.source ?? source;
    const alternates = entry.editions.filter(({ families }) => families.length === 1 && families[0] !== entry.family);
    const result = alternates.filter(({ implemented }) => !implemented).map(({ families: [family] }) =>
      edition(original, source.id + "-" + family, [{ fromTick: 0, family }]));
    const ensemble = music.ensembleForms[source.id];
    if (ensemble) {
      const meter = barTicks(original.parts[0].meter ?? original.meter ?? [4, 4], original.ticksPerBeat);
      const sections = ensemble.map(([bar, family]) => ({ fromTick: Math.round(bar * meter), family }));
      result.push(edition(original, source.id + "-ensemble", sections));
    }
    return result.filter(Boolean);
  }

  return {
    presets, catalog, editionsFor: editsFor,
    backingFor: (id) => backing.get(id),
    backingSourceFor: (id) => sourceFor.get(id),
    metadataFor: (id) => metadata.get(id),
  };
})(typeof module === "object" ? require("./bardbound-originals.js") : BardboundOriginals,
  typeof module === "object" ? require("./bardbound-music-data.js") : BardboundMusicData);

if (typeof module === "object") module.exports = BardboundRepertoire;
