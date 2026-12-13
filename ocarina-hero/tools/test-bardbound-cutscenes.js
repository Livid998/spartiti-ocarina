"use strict";

const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const { test } = require("node:test");
const { chapters } = require("../bardbound-campaign.js");
require("../bardbound-cutscenes.js");

const { all, assetPaths, get } = globalThis.BardboundCutscenes;

test("each chapter has a scene for its arrival, first two qualifications and concert", () => {
  const stages = ["arrivo", "prima-qualifica", "seconda-qualifica", "preconcerto", "dopoconcerto"];
  const expected = ["prologo.apertura", "bosco.tutorial", "epilogo.panca",
    ...chapters.flatMap(({ id }) => stages.map((stage) => `${id}.${stage}`))];
  assert.deepEqual(all.map(({ id }) => id).sort(), expected.sort());
  for (const scene of all) {
    assert.equal(get(scene.id), scene);
    assert.ok(scene.lines.length >= 7, scene.id);
    for (const line of scene.lines) {
      assert.ok(scene.cast.includes(line.actor), `${scene.id}: ${line.actor}`);
      if (line.cast) assert.ok(line.cast.length === 2 && line.cast.includes(line.actor), `${scene.id}: cut-in`);
      assert.ok(line.text.trim(), scene.id);
    }
  }
});

test("the offline shell can render every staged scene and its alternate portraits", () => {
  const cached = new Set(assetPaths);
  const include = (file) => assert.ok(cached.has(`assets/story/${file}`), file);
  for (const scene of all) {
    include(`backgrounds/${scene.background}.webp`);
    for (const actor of scene.cast) include(`portraits/${actor}/ascolta.webp`);
    for (const { actor, pose, art, specialPose, prop } of scene.lines) {
      include(`portraits/${actor}/${pose}.webp`);
      if (specialPose) include(`portraits/${actor}/${specialPose}.webp`);
      if (art) include(`art/${art}.webp`);
      if (prop) include(`props/${prop.src}.webp`);
    }
  }
  for (const file of cached) assert.ok(fs.statSync(path.join(__dirname, "..", file)).isFile(), file);
});

test("the guided exercise branches only after the fourth tutorial line", () => {
  const guide = get("bosco.tutorial");
  assert.equal(guide.tutorialAt, 3);
  assert.ok(guide.lines.slice(0, 4).every((line) => !line.when));
  assert.deepEqual(guide.lines.slice(4).map(({ when }) => when), ["success", "success", "retry", "retry"]);
});
