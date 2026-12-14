"use strict";

const assert = require("node:assert/strict");
const { test } = require("node:test");
const { forFamily, shortcutsFor } = require("../instrument-layouts.js");

test("the keyboard resolves the visible controls for every instrument layout", () => {
  const families = ["ocarina", "arpa", "fisarmonica", "tamburo", "clavicembalo", "pianoforte", "violoncello"];
  for (const family of families) {
    const { lanes } = forFamily(family);
    const keys = shortcutsFor(lanes);
    assert.deepEqual(keys, lanes.map(({ key }) => key), family);
    assert.equal(new Set(keys).size, lanes.length, family);
    const overrides = [];
    overrides[lanes.at(-1).id] = "Z";
    assert.equal(shortcutsFor(lanes, overrides).at(-1), "Z", family);
  }
});

test("malformed, hidden and duplicate assignments cannot disable a visible lane", () => {
  const { lanes } = forFamily("tamburo");
  assert.deepEqual(shortcutsFor(lanes, ["L"]), ["A", "L"]);
  assert.deepEqual(shortcutsFor(lanes, ["ESC", null, "A"]), ["A", "L"]);
  assert.deepEqual(shortcutsFor(lanes, ["0", "7", "0"]), ["0", "7"]);
});
