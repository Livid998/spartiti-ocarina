"use strict";

const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const { test } = require("node:test");
const { chapters } = require("../bardbound-campaign.js");
require("../bardbound-cutscenes.js");

const { all, assetPaths, chapterIllustrations, get } = globalThis.BardboundCutscenes;

test("each chapter has a scene for its arrival, first two qualifications and concert", () => {
  const stages = ["arrivo", "prima-qualifica", "seconda-qualifica", "preconcerto", "dopoconcerto"];
  const expected = ["prologo.apertura", "bosco.tutorial", "epilogo.panca",
    ...chapters.flatMap(({ id }) => stages.map((stage) => `${id}.${stage}`))];
  assert.deepEqual(all.map(({ id }) => id).sort(), expected.sort());
  for (const scene of all) {
    assert.equal(get(scene.id), scene);
    assert.ok(scene.lines.length >= 3, scene.id);
    for (const line of scene.lines) {
      assert.ok(scene.cast.includes(line.actor), `${scene.id}: ${line.actor}`);
      if (line.cast) assert.ok(line.cast.length === 2 && line.cast.includes(line.actor), `${scene.id}: cut-in`);
      assert.ok(line.text.trim(), scene.id);
      assert.equal(line.art, undefined, scene.id);
    }
  }
});

test("the offline shell can render every staged scene and its alternate portraits", () => {
  const cached = new Set(assetPaths);
  const include = (file) => assert.ok(cached.has(`assets/story/${file}`), file);
  for (const scene of all) {
    include(`backgrounds/${scene.background}.webp`);
    for (const actor of scene.cast) include(`portraits/${actor}/ascolta.webp`);
    for (const { actor, pose, setPiece, specialPose, prop } of scene.lines) {
      include(`portraits/${actor}/${pose}.webp`);
      if (specialPose) include(`portraits/${actor}/${specialPose}.webp`);
      if (prop) include(`props/${prop.src}.webp`);
      if (setPiece) include(`props/${setPiece}.webp`);
    }
  }
  for (const image of Object.values(chapterIllustrations)) include(`art/${image}.webp`);
  for (const file of cached) assert.ok(fs.statSync(path.join(__dirname, "..", file)).isFile(), file);
});

test("the guided exercise branches after the directions", () => {
  const guide = get("bosco.tutorial");
  assert.equal(guide.tutorialAt, 2);
  assert.ok(guide.lines.slice(0, 3).every((line) => !line.when));
  assert.deepEqual(guide.lines.slice(3).map(({ when }) => when), ["success", "retry"]);
});
