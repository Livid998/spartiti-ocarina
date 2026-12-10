"use strict";

const assert = require("node:assert/strict");
const { test } = require("node:test");
const rewards = require("../bardbound-rewards.js");

function played(song, kind = "solo", fields = {}) {
  return { song, edition: song, kind, stars: 2, ...fields };
}

function statuses(context) {
  return rewards.evaluate(context).bySong;
}

test("the published reward table has twelve levels, ten prices, eight quests and four trophies", () => {
  const counts = Object.fromEntries(["level", "shop", "quest", "trophy"].map((kind) =>
    [kind, rewards.rules.filter(({ type }) => type === kind).length]));
  assert.deepEqual(counts, { level: 12, shop: 10, quest: 8, trophy: 4 });
  assert.equal(new Set(rewards.rules.map(({ song }) => song)).size, 34);
  assert.equal(Object.values(rewards.prices).reduce((sum, amount) => sum + amount), 61);
});

test("levels, stable purchases and grandfathering are independent unlock sources", () => {
  const purchase = rewards.purchaseId("pioggia");
  assert.equal(purchase, "brano-pioggia");
  assert.equal(rewards.prices[purchase], 5);
  assert.equal(statuses({ level: 8 }).get("marcia-turca").unlocked, false);
  assert.equal(statuses({ level: 9 }).get("marcia-turca").unlocked, true);
  assert.equal(statuses({ balance: 5 }).get("pioggia").ready, true);
  assert.equal(statuses({ balance: 4 }).get("pioggia").ready, false);
  assert.equal(statuses({ purchases: [purchase] }).get("pioggia").unlocked, true);
  const original = statuses({ legacyAccess: true });
  assert.equal([...original.values()].filter(({ unlocked }) => unlocked).length, 19);
  assert.equal(original.get("grace-and-beauty").unlocked, false);
});

test("two full compatible performances must come from distinct compositions", () => {
  const start = [played("gymnopedie-1", "solo", { family: "arpa" }),
    played("gymnopedie-1", "solo", { family: "arpa", edition: "gymnopedie-1-arpa" }),
    played("corde-del-vento", "solo", { family: "arpa", full: false })];
  assert.equal(statuses({ performances: start }).get("amazing-grace-new-britain").progress[0].current, 1);
  const data = [...start, played("corde-del-vento", "solo", { family: "arpa" })];
  assert.equal(statuses({ performances: data }).get("amazing-grace-new-britain").unlocked, true);
  assert.equal(statuses({ performances: [played("canone-in-re", "ensemble", { successfulSwitch: true }),
    played("lanterna-lago", "ensemble", { successfulSwitch: true, stars: 0 })] })
    .get("tico-tico-no-fuba").unlocked, true);
});

test("group and chapter evidence cannot be substituted with duplicate medals or separate songs", () => {
  const separateSongs = [played("lanterna-lago", "group", { role: "melodia" }),
    played("greensleeves", "group", { role: "risposta" })];
  assert.equal(statuses({ performances: separateSongs }).get("danza-dei-korogu").unlocked, false);
  assert.equal(statuses({ performances: [...separateSongs, played("lanterna-lago", "group", { role: "risposta" })] })
    .get("danza-dei-korogu").unlocked, true);
  assert.equal(statuses({ concerts: [{ id: "one", medal: 2 }, { id: "one", medal: 2 }] })
    .get("can-can-galop-infernal").unlocked, false);
  assert.equal(statuses({ concerts: [{ id: "one", medal: 3 }] }).get("can-can-galop-infernal").unlocked, true);
  const chapters = [{ id: "lago", complete: true, medal: 0 }, { id: "deserto", medal: 1 }];
  const performances = [played("il-richiamo-del-vento"), played("tamburi-del-mercato", "solo", { goldenTamburo: true })];
  const entries = statuses({ chapters, performances });
  assert.equal(entries.get("oltre-le-vele").unlocked, true);
  assert.equal(entries.get("guglielmo-tell-finale-dellouverture").unlocked, true);
});

test("imported event evidence merges and earned rewards persist", () => {
  const empty = rewards.emptySnapshot();
  const first = rewards.recordPerformance(empty, played("loceano-infinito", "solo", { family: "arpa", meter: [6, 8] }));
  const second = rewards.recordPerformance(empty, played("la-danza-tarantella-napoletana", "solo",
    { family: "tamburo", meter: [6, 8] }));
  const combined = rewards.mergeSnapshots(first, second);
  assert.equal(combined.performances.length, 2);
  const earned = rewards.award(combined, rewards.evaluate({ snapshot: combined }));
  assert.deepEqual(earned.earned, ["sicilienne-faure"]);
  const restored = { ...rewards.emptySnapshot(), earned: earned.earned };
  assert.equal(statuses({ snapshot: restored }).get("sicilienne-faure").unlocked, true);
  assert.equal(rewards.validateSnapshot({ ...restored, earned: ["unknown"] }), null);
});
