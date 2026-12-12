"use strict";

const assert = require("node:assert/strict");
const { test } = require("node:test");
const concert = require("../concert-scores.js");
const repertoire = require("../bardbound-repertoire.js");
const music = require("../music.js");
const accompaniment = require("../accompaniment.js");
const packs = [
  require("../classical-performances.js"),
  require("../concert-performances.js"),
  require("../traditional-performances.js"),
];

const songs = [...music.builtInSongs(), ...concert.songs, ...repertoire.presets];
const entries = songs.map((song) => [song, packs.flatMap((pack) => pack.editionsFor(song))]);

test("the historical repertoire has qualified editions with independent, valid parts", () => {
  const historical = new Set(["classica", "tradizionali", "ragtime"]);
  const used = new Set();
  for (const [song, editions] of entries) {
    assert.equal(editions.length > 0, historical.has(song.category), song.id);
    for (const edition of editions) {
      assert.ok(!used.has(edition.id), edition.id);
      used.add(edition.id);
      assert.ok(music.validScore(edition), edition.id);
      assert.ok(["partitura", "arrangiamento"].includes(edition.editionKind), edition.id);
      if (edition.movements) assert.equal(edition.parts.length, song.parts.length, edition.id);
      for (const part of edition.parts) {
        assert.ok(Array.isArray(part.backingRows) && part.sections.length > 0, edition.id);
        assert.ok(part.notes.every((note) => note.end <= part.endTick), edition.id);
        assert.ok(part.backingRows.every(([start, length, , velocity, ...pitches]) =>
          start >= 0 && length > 0 && start + length <= part.endTick &&
          velocity >= 0 && velocity <= 1 && pitches.every((pitch) => Number.isInteger(pitch) && pitch >= 0 && pitch < 128)), edition.id);
      }
    }
  }
});

test("source parts play their own distinct backing timbres and explicit solos stay solo", () => {
  const get = (id) => entries.flatMap(([, editions]) => editions).find((edition) => edition.id === id);
  const player = get("primavera-vivaldi-violoncello-partitura");
  assert.deepEqual(player.parts.map((part) => part.editionKind), ["partitura", "arrangiamento", "partitura"]);
  const first = player.parts[0];
  const options = { songId: player.id, track: first,
    ticksPerBeat: first.ticksPerBeat, tempoChanges: first.tempoChanges, duration: 2000 };
  const roles = accompaniment.makeBacking(options).flatMap(({ voices }) => voices.map(({ role }) => role));
  assert.deepEqual([...new Set(roles)].sort(), ["viola", "violino"]);
  const canon = get("canone-in-re-parti-ensemble");
  assert.deepEqual(canon.parts[0].sections.map(({ family }) => family), ["violoncello", "arpa"]);
  assert.deepEqual(accompaniment.makeBacking({ ...options, track: { ...first, backingRows: [] } }), []);
});
