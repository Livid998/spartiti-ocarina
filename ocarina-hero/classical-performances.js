"use strict";

const OcarinaHeroClassicalPerformances = ((midi, repertoire, music, accompaniment, concert, harmonic, ensemble) => {
  const cc = {
    "CC BY 4.0": "https://creativecommons.org/licenses/by/4.0/",
    "CC BY-SA 3.0": "https://creativecommons.org/licenses/by-sa/3.0/",
    "CC BY-SA 4.0": "https://creativecommons.org/licenses/by-sa/4.0/",
  };
  const mutopia = {
    "marcia-turca": [108, "Rune Zedeler e Chris Sawer"],
    "per-elisa": [931, "Stelios Samelis"],
    "sonata-n5": [778, "Stelios Samelis"],
    inno: [528, "Peter Chubb"],
    "primavera-vivaldi": [301, "Edizione Mutopia da Performers’ Facsimiles", "CC BY-SA 3.0"],
    "minuetto-sol": [75, "Allen Garvin"],
    "nellantro-del-re-della-montagna": [1888, "Edizione University Society, 1918"],
    "invenzione-n-1-bwv-772": [40, "Jeff Covey", "CC BY-SA 3.0"],
    "canone-in-re": [2047, "Michael Fischer v. Mollard", "CC BY 4.0"],
    "air-bach": [1534, "Mike Blackstock"],
    "sicilienne-faure": [636, "Olivier Flatrs e Federico Bruni, da Ludovic Alexandre Morin"],
    "pavane-faure": [2196, "Gabriel Hondet", "CC BY-SA 4.0"],
    "la-follia": [1633, "Allen Garvin"],
  };
  const ownMidiPlans = {
    "marcia-turca": [["pianoforte", "Due mani", true, "partitura"], ["clavicembalo", "Mano sinistra", false, "arrangiamento", [1], ["pianoforte"]]],
    "per-elisa": [["pianoforte", "Due mani", true, "partitura"], ["arpa", "Arpeggi della mano sinistra", false, "arrangiamento", [1], ["pianoforte"]]],
    "sonata-n5": [["pianoforte", "Due mani", true, "partitura"]],
    inno: [["pianoforte", "Due mani", true, "arrangiamento"]],
    "minuetto-sol": [["clavicembalo", "Due voci", true, "partitura"], ["arpa", "Voce inferiore", false, "arrangiamento", [1], ["clavicembalo"]]],
    "nellantro-del-re-della-montagna": [["pianoforte", "Riduzione storica", true, "arrangiamento"],
      ["violoncello", "Parte inferiore ad arco", false, "arrangiamento", [1], ["pianoforte"]]],
    "invenzione-n-1-bwv-772": [["clavicembalo", "Due voci", true, "partitura"],
      ["arpa", "Voce inferiore pizzicata", false, "arrangiamento", [1], ["clavicembalo"]]],
    "canone-in-re": [["violoncello", "Basso continuo", true, "partitura", [3], ["violino", "violino", "violino"]],
      ["arpa", "Secondo violino alla lira", false, "arrangiamento", [1], ["violino", "violino", "violino", "violoncello"]]],
    "air-bach": [["violoncello", "Parte della chitarra all’arco", false, "arrangiamento", [1], ["flauto"]],
      ["ocarina", "Parte del flauto", true, "arrangiamento", [0], [null, "chitarra"]]],
    "sicilienne-faure": [["arpa", "Parti della chitarra alla lira", true, "arrangiamento"]],
    "pavane-faure": [["arpa", "Chitarra alla lira", true, "arrangiamento", [1], ["flauto"]],
      ["ocarina", "Parte del flauto", false, "arrangiamento", [0], [null, "chitarra"]]],
    "la-follia": [["ocarina", "Diminuzioni dal violino", false, "arrangiamento"]],
  };
  const writtenPlans = {
    mattino: [["violoncello", "Basso sotto i fiati", "bass", "flauto"], ["arpa", "Armonie pizzicate", "harmony", "flauto"]],
    inno: [["violoncello", "Bassi e coro", "bass", "corno"]],
    "grace-and-beauty": [["pianoforte", "Melodia e mano sinistra", "keys"], ["fisarmonica", "Bassi del rag", "bass", "pianoforte"]],
    charleston: [["pianoforte", "Riduzione del rullo storico", "keys"], ["fisarmonica", "Basso sincopato", "bass", "pianoforte"]],
    "can-can-galop-infernal": [["pianoforte", "Melodia e bassi del galop", "keys"], ["fisarmonica", "Basso di danza", "bass", "clarinetto"]],
    "the-ragtime-dance": [["pianoforte", "Melodia e mano sinistra", "keys"], ["fisarmonica", "Bassi e levare", "bass", "pianoforte"]],
    "il-cigno": [["violoncello", "Canto con pianoforte", "lead", "pianoforte"], ["arpa", "Arpeggi sotto il violoncello", "harmony", "violoncello"]],
    "la-danza-tarantella-napoletana": [["fisarmonica", "Melodia e basso di danza", "keys"], ["arpa", "Accompagnamento della tarantella", "harmony", "clarinetto"]],
    "guglielmo-tell-finale-dellouverture": [["violoncello", "Basso sotto le fanfare", "bass", "tromba"], ["pianoforte", "Riduzione delle voci", "keys"]],
    "la-donna-e-mobile": [["pianoforte", "Melodia e accompagnamento dell’aria", "keys"], ["fisarmonica", "Accompagnamento dell’aria", "bass", "clarinetto"]],
    "habanera-da-carmen": [["violoncello", "Basso di habanera", "bass", "clarinetto"], ["pianoforte", "Melodia e basso di habanera", "keys"]],
    "sonatina-op-36-n-1": [["pianoforte", "Melodia e mano sinistra", "keys"], ["clavicembalo", "Voce inferiore", "bass", "pianoforte"]],
    "danza-della-fata-confetto": [["arpa", "Pizzicati e contrappunti", "harmony", "celesta"], ["violoncello", "Basso sotto la celesta", "bass", "celesta"]],
    "al-chiaro-di-luna-i-movimento": [["pianoforte", "Melodia e arpeggi", "keys"], ["arpa", "Moto d’accompagnamento", "harmony", "pianoforte"]],
    "danza-ungherese-n-5": [["pianoforte", "Melodia e accompagnamento della danza", "keys"], ["violoncello", "Basso sotto i violini", "bass", "violino"]],
    "when-the-saints-go-marching-in": [["pianoforte", "Melodia, basso e accordi", "keys"],
      ["fisarmonica", "Basso della marcia", "bass", "tromba"]],
  };
  const rawTracks = new Map(music.transcriptions.map((score) => [score.id, score]));
  const ranges = { arpa: [54, 91], violoncello: [36, 76], ocarina: [57, 91], fisarmonica: [45, 88] };
  const names = { arpa: "Lira", ocarina: "Ocarina", clavicembalo: "Clavicembalo", pianoforte: "Pianoforte",
    fisarmonica: "Fisarmonica", violoncello: "Violoncello" };

  function credits(source, index) {
    const original = source.parts[index] ?? source.parts[0];
    const entry = mutopia[source.id];
    if (!entry || (source.id === "sonata-n5" || source.id === "inno") && index === 1) {
      return { source: original.source ?? source.source, attribution: original.attribution ?? source.attribution,
        license: original.license ?? source.license, licenseName: original.licenseName ?? source.licenseName };
    }
    const [mutopiaId, editor, terms] = entry;
    const id = source.id === "sonata-n5" && index === 2 ? 779 : mutopiaId;
    return {
      source: "https://www.mutopiaproject.org/cgibin/piece-info.cgi?id=" + id,
      attribution: `${source.author} · ${editor} · Mutopia n. ${id} · ${terms ?? "Pubblico dominio"}`,
      ...(terms ? { license: cc[terms], licenseName: terms } : {}),
    };
  }

  function onto(pitch, family) {
    const range = ranges[family];
    if (!range) return pitch;
    while (pitch < range[0]) pitch += 12;
    while (pitch > range[1]) pitch -= 12;
    return pitch;
  }

  function notesFrom(triples, family) {
    return triples.map(([pitch, start, end]) => ({ pitch: onto(pitch, family), start, end }));
  }

  function deduplicate(notes) {
    const unique = new Map();
    for (const note of notes) {
      const key = note.start * 128 + note.pitch;
      if ((unique.get(key)?.end ?? -1) < note.end) unique.set(key, note);
    }
    return [...unique.values()].sort((a, b) => a.start - b.start || a.pitch - b.pitch);
  }

  function midiMovement(source, index, info, plan, written = {}) {
    const [family, title, , kind, selected, band = []] = plan;
    const original = source.parts[index] ?? source.parts[0];
    const target = selected ?? info.staves.map((_, staff) => staff);
    const adaptation = kind === "arrangiamento";
    const roles = (staff) => band[staff] ?? "pianoforte";
    let notes;
    let backingRows;
    const label = source.movements && original.label ? original.label + " · " + title : title;
    const endTick = info.staves.reduce((last, staff) => staff.reduce((max, [, , end]) => Math.max(max, end), last), 0);
    return {
      ...credits(source, index), label,
      get notes() {
        return notes ??= written.notes?.() ?? deduplicate(target.flatMap((staff) =>
          notesFrom(info.staves[staff], adaptation ? family : undefined)));
      },
      get backingRows() {
        return backingRows ??= written.backingRows?.() ?? info.staves.flatMap((staff, j) => target.includes(j) ? [] :
          staff.map(([pitch, start, end, velocity]) => [start, end - start, roles(j), velocity / 127, pitch]));
      },
      endTick, editionKind: kind, sections: [{ fromTick: 0, family }],
      ticksPerBeat: info.ppq, tempoChanges: info.tempo.map(([tick, microseconds]) => ({ tick, microseconds })),
      meter: info.meter ?? original.meter ?? source.meter, polyphonic: true,
    };
  }

  function spring(source, index, info, family) {
    const largo = info.staves.length === 4;
    const title = family === "violoncello" ? (largo ? "Viola trascritta per violoncello" : "Violoncello originale") : "Violino solista trascritto";
    const staff = family === "violoncello" ? info.staves.length - 1 : 0;
    return midiMovement(source, index, info, [family, title, false,
      family === "ocarina" || largo ? "arrangiamento" : "partitura", [staff],
      ["violino", "violino", "violino", "viola", "violoncello"]]);
  }

  function canonEnsemble(source, info) {
    const handoff = info.staves[1][0][1];
    const isPlayed = (staff, tick) => tick < handoff ? staff === 3 : staff === 1;
    const roles = ["violino", "violino", "violino", "violoncello"];
    const track = midiMovement(source, 0, info, ["violoncello", "Basso continuo e ingresso della lira", false,
      "arrangiamento", [3], ["violino", "violino", "violino"]], {
      notes: () => deduplicate(info.staves.flatMap((staff, j) => notesFrom(
        staff.filter(([, start]) => isPlayed(j, start)), j === 1 ? "arpa" : undefined))),
      backingRows: () => info.staves.flatMap((staff, j) => staff
        .filter(([, start]) => !isPlayed(j, start))
        .map(([pitch, start, end, velocity]) => [start, end - start, roles[j], velocity / 127, pitch])),
    });
    track.sections.push({ fromTick: handoff, family: "arpa" });
    track.preview = { fromTick: Math.max(0, handoff - 4 * info.ppq), untilTick: handoff + 8 * info.ppq };
    return {
      ...source, ...credits(source, 0), id: source.id + "-parti-ensemble",
      editionKind: "arrangiamento", parts: [track],
    };
  }

  function writtenRows(source, index) {
    const key = source.id + ":" + index;
    return repertoire.backingFor(source.id) ?? harmonic[key] ??
      (ensemble[key] ?? concert.backing[key])?.map(([at, length, role, ...pitches]) => [at, length, role, .76, ...pitches]) ??
      accompaniment.writtenPartsFor(source.id, index).map(([at, length, ...pitches]) => [at, length, "B", .76, ...pitches]);
  }

  function writtenMovement(source, index, plan) {
    const [family, label, mode, leadRole] = plan;
    const original = source.parts[index];
    const raw = rawTracks.get(source.id);
    const lead = raw ? notesFrom(raw.melody) : original.notes;
    const rows = writtenRows(source, index);
    const bass = rows.filter(([, , role]) => role === "B");
    const harmony = rows.filter(([, , role]) => role === "P" || role === "S");
    const owned = mode === "lead" ? [] : bass.length && mode !== "harmony" ? bass : harmony.length ? harmony : bass;
    if (mode !== "lead" && !owned.length) return null;
    const keys = mode === "keys";
    const notes = mode === "lead" || keys ? lead.map(({ pitch, start, end }) => ({ pitch: onto(pitch, family), start, end })) : [];
    for (const [start, duration, , , ...pitches] of owned) {
      const played = keys ? pitches : mode === "bass" ? [Math.min(...pitches)] : pitches;
      for (const pitch of played) notes.push({ pitch: onto(pitch, family), start, end: start + duration });
    }
    const ownedRows = new Set(owned);
    const backingRows = rows.flatMap(([start, duration, role, velocity, ...pitches], i) => {
      const instrument = keys || source.id === "il-cigno" ? "pianoforte" : role;
      if (!ownedRows.has(rows[i])) return [[start, duration, instrument, velocity, ...pitches]];
      if (mode !== "bass" || pitches.length < 2) return [];
      return [[start, duration, instrument, velocity, ...pitches.filter((pitch) => pitch !== Math.min(...pitches))]];
    });
    if (leadRole && !keys && mode !== "lead") {
      for (const { pitch, start, end } of lead) backingRows.push([start, end - start, leadRole, .8, pitch]);
    }
    if (!notes.length) return null;
    const endTick = Math.max(original.endTick,
      ...notes.map(({ end }) => end), ...backingRows.map(([start, duration]) => start + duration));
    return {
      ...credits(source, index), label: source.movements ? original.label + " · " + label : label, editionKind: "arrangiamento",
      notes: deduplicate(notes), endTick, backingRows, sections: [{ fromTick: 0, family }],
      ticksPerBeat: original.ticksPerBeat ?? source.ticksPerBeat,
      tempoChanges: original.tempoChanges ?? source.tempoChanges, meter: original.meter ?? source.meter,
      polyphonic: family !== "violoncello" || mode !== "bass",
    };
  }

  function entry(source, family, title, editionKind, recommended, parts) {
    if (parts.some((part) => !part)) return null;
    return {
      ...source, ...credits(source, 0), id: `${source.id}-${family}-partitura`,
      editionTitle: names[family] + " · " + title, editionKind, recommended,
      parts, movements: Boolean(source.movements),
    };
  }

  function editionsFor(source) {
    if (!source) return [];
    const files = Object.hasOwn(midi, source.id) ? midi[source.id] : undefined;
    const plans = Object.hasOwn(ownMidiPlans, source.id) ? ownMidiPlans[source.id] : [];
    const editions = files ? plans.map((plan) => {
      const [family, label, recommended, kind] = plan;
      const parts = files.map((info, index) => info ? midiMovement(source, index, info, plan)
        : writtenMovement(source, index, [family, "Riduzione a due mani", "keys"]));
      return entry(source, family, label, kind, recommended, parts);
    }) : [];
    if (source.id === "primavera-vivaldi" && files) {
      for (const family of ["violoncello", "ocarina"]) {
        editions.push(entry(source, family, family === "violoncello" ? "Archi e basso continuo" : "Violino solista trascritto",
          "arrangiamento", family === "violoncello", files.map((info, i) => spring(source, i, info, family))));
      }
    }
    if (source.id === "canone-in-re" && files) editions.push(canonEnsemble(source, files[0]));
    for (const [family, title, mode, lead] of Object.hasOwn(writtenPlans, source.id) ? writtenPlans[source.id] : []) {
      editions.push(entry(source, family, title, "arrangiamento", mode === "keys" || mode === "lead",
        source.parts.map((_, index) => writtenMovement(source, index, [family, title, mode, lead]))));
    }
    return editions.filter(Boolean);
  }

  return { editionsFor };
})(
  typeof module === "object" ? require("./classical-source-data.js") : OcarinaHeroClassicalSourceData,
  typeof module === "object" ? require("./bardbound-repertoire.js") : BardboundRepertoire,
  typeof module === "object" ? require("./bardbound-music-data.js") : BardboundMusicData,
  typeof module === "object" ? require("./accompaniment.js") : OcarinaHeroAccompaniment,
  typeof module === "object" ? require("./concert-scores.js") : OcarinaHeroConcert,
  typeof module === "object" ? require("./harmonic-scores.js") : OcarinaHeroHarmonicScores,
  typeof module === "object" ? require("./ensemble-scores.js") : OcarinaHeroEnsembleScores);

if (typeof module === "object") module.exports = OcarinaHeroClassicalPerformances;
