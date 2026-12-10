"use strict";

const assert = require("node:assert/strict");
const { test } = require("node:test");
const group = require("../group-progress.js");

const leg = {
  song: "test-suite", role: "melodia", version: "complete", level: "facile", speed: .7,
};
const result = { ...leg, stars: 2, score: 200, coverage: 95, accuracy: 85 };
const program = (id) => ({
  id, program: "first-concert", legs: [leg, { ...leg, role: "risposta" }, leg],
});

function fixture(initial, baseTime = 100) {
  const rows = new Map(initial ? group.storageEntries(initial) : []);
  const storage = {
    getItem: (key) => rows.get(key) ?? null,
    setItem: (key, value) => rows.set(key, value),
  };
  let time = baseTime;
  const player = group.create({ storage, now: () => time++ });
  return { storage, player, snapshot: () => group.readSnapshot(storage) };
}

test("group records and recorded voices survive export and import without losing the better record", () => {
  const local = fixture();
  const backup = fixture();
  assert.equal(local.player.saveRecord(leg.song, leg.role, result).ok, true);
  assert.equal(backup.player.saveRecord(leg.song, leg.role, { ...result, stars: 3 }).ok, true);
  const events = [{ pitch: 60, start: 0, end: .35, family: "ocarina" }];
  assert.equal(local.player.saveTake({ ...leg, id: "local", duration: .5, events }).ok, true);
  assert.equal(backup.player.saveTake({ ...leg, id: "imported", duration: .5, events }).ok, true);
  const merged = group.mergeSnapshots(local.snapshot(), backup.snapshot());
  assert.equal(merged.skipped.length, 0);
  const restored = fixture(merged.snapshot);
  assert.equal(restored.player.record(leg.song, leg.role, { version: leg.version }).stars, 3);
  assert.deepEqual(restored.player.takes().map(({ id }) => id).sort(), ["imported", "local"]);
  assert.equal(group.storageEntries(restored.snapshot()).length, 3);
});

test("two imported checkpoints keep the furthest common leg and allow switching to the other concert", () => {
  const local = fixture();
  assert.equal(local.player.startConcert(program("a")).ok, true);
  assert.equal(local.player.finishLeg("a", 0, result).ok, true);
  const farther = fixture(local.snapshot(), 200);
  assert.equal(farther.player.finishLeg("a", 1, { ...result, role: "risposta" }).ok, true);
  const different = fixture(undefined, 300);
  assert.equal(different.player.startConcert(program("b")).ok, true);
  const advanced = group.mergeSnapshots(local.snapshot(), farther.snapshot());
  const merged = group.mergeSnapshots(advanced.snapshot, different.snapshot());
  const restored = fixture(merged.snapshot, 400);
  assert.equal(restored.player.concert().id, "a");
  assert.equal(restored.player.concert().results.length, 2);
  assert.equal(restored.player.alternateConcert().id, "b");
  assert.equal(restored.player.switchConcert("b").progress.id, "b");
  assert.equal(restored.player.alternateConcert().results.length, 2);
  assert.equal(restored.player.finishLeg("a", 2, result).reason, "not-found");
  assert.equal(restored.player.switchConcert("a").ok, true);
  assert.equal(restored.player.finishLeg("a", 2, result).summary.medal, 2);
  assert.equal(restored.player.alternateConcert().id, "b");
});

test("a conflicting result is skipped and an unversioned group slot remains untouched", () => {
  const local = fixture();
  assert.equal(local.player.startConcert(program("same")).ok, true);
  const conflicting = fixture(local.snapshot());
  assert.equal(local.player.finishLeg("same", 0, result).ok, true);
  assert.equal(conflicting.player.finishLeg("same", 0, { ...result, score: 201 }).ok, true);
  const merged = group.mergeSnapshots(local.snapshot(), conflicting.snapshot());
  assert.deepEqual(merged.skipped, ["same"]);
  assert.equal(merged.snapshot.concerts.progress.results[0].score, 200);
  local.storage.setItem(group.keys.concerts, "{");
  assert.equal(local.snapshot(), null);
  assert.equal(local.storage.getItem(group.keys.concerts), "{");
});
