"use strict";

const assert = require("node:assert/strict");
const { readFileSync, writeFileSync } = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");

const root = path.resolve(__dirname, "..");
const scope = vm.createContext({ indexLibrary: process.argv.includes("--index-library") || process.argv.includes("--release") });
const scripts = [
  "../midi.js", "base-scores.js", "repertoire.js", "guest-scores.js", "concert-scores.js", "thumb-planner.js",
  "instrument-layouts.js", "music.js",
  "bardbound-originals.js", "bardbound-music-data.js", "bardbound-repertoire.js", "ensemble-scores.js", "ensemble-play.js",
  "harmonic-scores.js", "accompaniment.js", "classical-source-data.js", "classical-performances.js",
  "concert-performances.js", "traditional-performances.js",
  "bardbound-campaign.js", "bardbound-rewards.js", "performance-events.js",
];
for (const filename of scripts) {
  vm.runInContext(readFileSync(path.resolve(root, filename), "utf8"), scope, { filename });
}

const inventory = vm.runInContext(`(() => {
  const music = BardboundRepertoire;
  const { harpRehearsal, accordionSourceId, accordionSong, lanternSourceId, lanternSong, mixedSong, authoredEditions } = OcarinaHeroEnsemblePlay;
  const presets = [...OcarinaHeroMusic.builtInSongs(), ...OcarinaHeroGuestScores, ...OcarinaHeroConcert.songs, ...music.presets];
  const written = authoredEditions(presets);
  const ensembleFactory = { [accordionSourceId]: accordionSong, [lanternSourceId]: lanternSong, "danza-dei-korogu": mixedSong };
  const entries = new Map(presets.map((source) => {
    const publicEdition = written.get(source.id);
    const base = publicEdition?.base ?? (source.id === "corde-del-vento" ? harpRehearsal(source) : source);
    const alternatives = [base,
      ...OcarinaHeroClassicalPerformances.editionsFor(source), ...OcarinaHeroConcertPerformances.editionsFor(source),
      ...OcarinaHeroTraditionalPerformances.editionsFor(source), ...(base === source ? [] : [source]),
      ensembleFactory[source.id]?.(source), ...(publicEdition?.alternatives ?? []), ...music.editionsFor(source)].filter(Boolean);
    return [source.id, [...new Map(alternatives.map((score) => [score.id, score])).values()]];
  }));
  const families = (score) => [...new Set(score.parts[0]?.sections?.map(({ family }) => family) ?? ["ocarina"])].sort().join("+");
  if (indexLibrary) {
    globalThis.summaries = Object.fromEntries([...entries.values()].flat().map((score) => [score.id,
      score.parts.map((track) => {
        const chart = OcarinaHeroMusic.makeChart(track, track.ticksPerBeat ?? score.ticksPerBeat,
          track.tempoChanges ?? score.tempoChanges, track.meter ?? score.meter);
        const { grade, effort } = OcarinaHeroMusic.evaluateDifficulty(chart);
        return { grade, effort, duration: chart.duration };
      }),
    ]));
  }
  const planned = new Set(music.catalog.map(({ id }) => id));
  const routed = new Set([...BardboundCampaign.chapters.flatMap(({ solos, finale }) => [...solos, finale].map(({ song }) => song)),
    ...BardboundRewards.rules.map(({ song }) => song)]);
  const chapters = BardboundCampaign.chapters.map(({ title, solos, finale }) => {
    const playable = solos.filter(({ song, edition, family }) => entries.get(song)?.some((score) =>
      score.id === edition && families(score) === family));
    const playableFinale = Boolean(entries.get(finale.song)?.some((score) => score.id === finale.edition
      && families(score) === [...finale.families].sort().join("+")));
    return { title, playableSolo: playable.length, finale: playableFinale,
      playableRoute: playableFinale && playable.length >= 5 && playable.some(({ unlock }) => unlock !== "first-star") };
  });
  const { concerts, concertEditions } = OcarinaHeroPerformanceEvents;
  const concertStatus = concerts.map(({ title, legs }) => ({ title,
    playable: legs.every(({ id }) => entries.get(id)?.some(({ id: edition }) => concertEditions[id].includes(edition))),
  }));
  const missingEditions = [];
  for (const { id, title, editions } of music.catalog) {
    const available = entries.get(id) ?? [];
    for (const { families: required } of editions) {
      if (!available.some((score) => families(score) === [...required].sort().join("+"))) {
        missingEditions.push({ title, instruments: required });
      }
    }
  }
  return {
    compositions: planned.size, present: [...planned].filter((id) => entries.has(id)).length,
    routesMatch: routed.size === planned.size && [...routed].every((id) => planned.has(id)),
    missing: music.catalog.filter(({ id }) => !entries.has(id)).map(({ title }) => title),
    chapterStatus: chapters, concertStatus, missingEditions: missingEditions.length,
    editions: [...entries.values()].flat().length,
  };
})()`, scope);

assert.equal(inventory.compositions, 90, "Il catalogo deve contenere 90 composizioni distinte.");
assert.ok(inventory.routesMatch, "Percorso, premi e catalogo devono usare gli stessi 90 identificatori.");
if (scope.summaries) {
  const file = path.join(root, "library-index.js");
  const content = "// Generated by tools/audit-bardbound.js --index-library\nconst BardboundLibraryIndex = " + JSON.stringify(scope.summaries) + ";\n";
  if (process.argv.includes("--index-library")) writeFileSync(file, content);
  else assert.ok(readFileSync(file, "utf8").replace(/\r\n/g, "\n") === content, "Rigenera l’indice con --index-library");
}
console.log(JSON.stringify(inventory, null, 2));
if (process.argv.includes("--release")) {
  assert.equal(inventory.missing.length, 0, "Restano composizioni senza partitura giocabile.");
  assert.equal(inventory.missingEditions, 0, "Restano edizioni previste senza partitura giocabile.");
  assert.ok(inventory.chapterStatus.every(({ playableSolo, finale }) => playableSolo === 7 && finale),
    "Tutte le sette Esibizioni devono avere sette solisti e il proprio finale.");
  assert.ok(inventory.concertStatus.every(({ playable }) => playable), "Restano Concerti con partiture mancanti.");
}
