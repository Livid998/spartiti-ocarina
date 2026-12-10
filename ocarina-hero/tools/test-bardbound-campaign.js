"use strict";

const assert = require("node:assert/strict");
const { test } = require("node:test");
const campaign = require("../bardbound-campaign.js");

function fixture(initial, prefix = "essai") {
  const rows = new Map(initial ? [[campaign.key, JSON.stringify(initial)]] : []);
  const storage = {
    getItem: (key) => rows.get(key) ?? null,
    setItem: (key, value) => rows.set(key, value),
  };
  let time = 0;
  const now = () => ++time;
  return { storage, journey: campaign.create({ storage, now, makeId: () => prefix + "-" + now() }) };
}

function played(entry, stars = 1) {
  return { song: entry.song, edition: entry.edition, revision: "v1", stars };
}

function legsOf(view) {
  return [...view.candidates.slice(0, 2), view.finale].map((entry) => ({
    song: entry.song, edition: entry.edition, revision: "v1", level: "facile", speed: .7,
  }));
}

function playedLeg(leg, stars = 1) {
  return { ...leg, stars, score: 100, coverage: 82, accuracy: 80 };
}

async function qualify(journey, id) {
  const entries = journey.view(id).solos.map((entry) => played(entry));
  const result = await journey.qualifyFromRecords(id, entries);
  assert.equal(result.qualified.length, 3);
}

test("the seven chapters each have seven distinct solists and one unique finale", () => {
  assert.equal(campaign.chapters.length, 7);
  const all = campaign.chapters.flatMap((entry) => {
    assert.equal(entry.solos.length, 7);
    assert.ok(entry.solos.filter((solo) => solo.unlock !== "first-star").length >= 3);
    assert.ok(entry.finale.families.length >= 2);
    return [...entry.solos, entry.finale].map((piece) => piece.song);
  });
  assert.equal(new Set(all).size, 56);
});

test("only qualifying editions advance a chapter; unplayed candidates and the fixed finale form its program", async () => {
  const { journey } = fixture();
  const bosco = journey.view("bosco");
  assert.equal(journey.hasCatalogAccess("the-great-sea"), false);
  assert.equal(journey.hasCatalogAccess("first-light"), true);
  assert.equal((await journey.recordSolo("lago", played(journey.view("lago").solos[0]))).reason, "locked");
  assert.equal((await journey.recordSolo("bosco", { ...played(bosco.solos[0]), edition: "alternate" })).reason, "invalid");
  assert.equal((await journey.recordSolo("bosco", played(bosco.solos[0], 0))).reason, "invalid");
  assert.equal((await journey.recordSolo("bosco", played(bosco.solos[0]))).added, true);
  assert.equal((await journey.recordSolo("bosco", played(bosco.solos[0]))).added, false);
  await qualify(journey, "bosco");
  assert.equal(journey.view("bosco").candidates.length, 4);
  const legs = legsOf(journey.view("bosco"));
  const invalid = [legs[0], legs[0], legs[2]];
  assert.equal((await journey.start("bosco", invalid)).reason, "invalid");
  assert.equal((await journey.start("bosco", [legs[0], legs[2], legs[1]])).reason, "invalid");
  const reordered = [legs[1], legs[0], legs[2]];
  assert.deepEqual((await journey.start("bosco", reordered)).active.legs, reordered);
});

test("a resumed set rejects the wrong result and pays its completion exactly once even at zero stars", async () => {
  const { storage, journey } = fixture();
  await qualify(journey, "bosco");
  const { active } = await journey.start("bosco", legsOf(journey.view("bosco")));
  const one = playedLeg(active.legs[0], 0);
  const two = playedLeg(active.legs[1], 0);
  const three = playedLeg(active.legs[2], 0);
  assert.equal((await journey.finish(active.id, 1, two)).reason, "conflict");
  assert.equal((await journey.finish(active.id, 0, { ...one, revision: "older" })).reason, "invalid");
  assert.equal((await journey.finish(active.id, 0, one)).summary, null);
  const restarted = campaign.create({ storage, now: () => 10 });
  assert.equal(restarted.view("bosco").active.results.length, 1);
  assert.equal((await restarted.finish(active.id, 0, one)).duplicate, true);
  assert.equal((await restarted.finish(active.id, 0, { ...one, score: 101 })).reason, "conflict");
  await restarted.finish(active.id, 1, two);
  const final = await restarted.finish(active.id, 2, three);
  assert.equal(final.firstCompletion, true);
  assert.equal(final.summary.medal, 0);
  assert.equal(restarted.view("lago").unlocked, true);
  assert.equal((await restarted.finish(active.id, 2, three)).firstCompletion, false);
});

test("legacy profiles preserve chapter access and prior results unlock the right editions", async () => {
  const { journey } = fixture();
  assert.equal((await journey.migrateLegacy(4)).migrated, true);
  assert.equal((await journey.migrateLegacy(6)).migrated, false);
  assert.equal(journey.view("passo").unlocked, true);
  assert.equal(journey.view("castello").unlocked, false);
  const lago = journey.view("lago");
  const firstStar = lago.solos.find((entry) => entry.unlock === "first-star");
  assert.equal((await journey.recordSolo("lago", played(firstStar))).reason, "locked");
  const roster = [firstStar, ...lago.solos.filter((entry) => entry !== firstStar)];
  const qualified = (await journey.qualifyFromRecords("lago", roster.map((entry) => played(entry)))).qualified;
  assert.notEqual(qualified[0].song, firstStar.song);
  assert.equal(qualified[1].song, firstStar.song);
});

test("a fresh player can qualify for and complete all seven stages without spending or importing", async () => {
  const { journey } = fixture();
  for (const chapter of campaign.chapters) {
    const view = journey.view(chapter.id);
    assert.equal(view.unlocked, true);
    const available = view.solos.filter(({ unlocked }) => unlocked).slice(0, 3);
    assert.equal(available.length, 3);
    for (const entry of available) assert.equal((await journey.recordSolo(chapter.id, played(entry))).added, true);
    const { active } = await journey.start(chapter.id, legsOf(journey.view(chapter.id)));
    assert.equal(active.legs[2].edition, chapter.finale.edition);
    for (const [index, round] of active.legs.entries()) await journey.finish(active.id, index, playedLeg(round, 0));
    assert.equal(journey.view(chapter.id).best.medal, 0);
    assert.equal(journey.view(chapter.id).active, null);
  }
  assert.equal(Object.keys(campaign.validateSnapshot(journey.snapshot()).progress).length, 7);
});

test("backups merge contiguous compatible checkpoints and preserve a separate paused run", async () => {
  const { journey } = fixture(undefined, "local");
  await qualify(journey, "bosco");
  const { active } = await journey.start("bosco", legsOf(journey.view("bosco")));
  await journey.finish(active.id, 0, playedLeg(active.legs[0], 3));
  const advanced = fixture(journey.snapshot()).journey;
  await advanced.finish(active.id, 1, playedLeg(active.legs[1], 2));
  assert.equal((await journey.restore(advanced.snapshot())).ok, true);
  assert.equal(journey.view("bosco").active.results.length, 2);
  const other = fixture(undefined, "backup").journey;
  await qualify(other, "bosco");
  const separate = (await other.start("bosco", legsOf(other.view("bosco")))).active;
  assert.equal((await journey.restore(other.snapshot())).ok, true);
  assert.equal(journey.view("bosco").active.id, active.id);
  assert.equal(journey.view("bosco").alternate.id, separate.id);
  assert.equal((await journey.switchAttempt(separate.id)).active.id, separate.id);
  assert.equal(journey.view("bosco").alternate.id, active.id);
  assert.equal((await journey.finish(active.id, 2, playedLeg(active.legs[2], 3))).reason, "inactive");
  await journey.switchAttempt(active.id);
  assert.equal((await journey.finish(active.id, 2, playedLeg(active.legs[2], 3))).summary.medal, 3);
  assert.equal(campaign.validateSnapshot(journey.snapshot()).progress.bosco.best.id, active.id);
});

test("a storage write error leaves the previous checkpoint durable", async () => {
  const { storage, journey } = fixture();
  await qualify(journey, "bosco");
  const { active } = await journey.start("bosco", legsOf(journey.view("bosco")));
  const readOnly = campaign.create({ storage: { getItem: storage.getItem, setItem() { throw new Error("quota"); } } });
  const result = await readOnly.finish(active.id, 0, playedLeg(active.legs[0]));
  assert.deepEqual(result, { ok: false, saved: false, reason: "storage" });
  assert.equal(journey.view("bosco").active.results.length, 0);
});
