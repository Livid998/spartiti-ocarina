"use strict";

const assert = require("node:assert/strict");
const { readFileSync, statSync } = require("node:fs");
const path = require("node:path");
const test = require("node:test");
const vm = require("node:vm");

const game = path.resolve(__dirname, "..");
const origin = new URL("https://example.test/ocarina-hero/");
const filename = (url) => path.join(game, "..", decodeURIComponent(new URL(url, origin).pathname));
const read = (url) => readFileSync(filename(url), "utf8");

test("the offline package contains each declared asset and every local page dependency", () => {
  const context = vm.createContext({
    URL,
    self: { location: new URL("service-worker.js", origin), addEventListener() {} },
    importScripts(...files) {
      for (const file of files) vm.runInContext(read(file), context, { filename: file });
    },
  });
  vm.runInContext(read("service-worker.js"), context, { filename: "service-worker.js" });
  const assets = vm.runInContext("assets", context);
  for (const url of assets) assert.ok(statSync(filename(url)).isFile(), url);
  for (const page of ["index.html", "scene.html"]) {
    const tags = read(page).matchAll(/<(?:img|script|link)\b[^>]*?\s(?:src|href)="([^"]+)"[^>]*>/gi);
    for (const [, ref] of tags) {
      const url = new URL(ref, origin);
      if (url.origin === origin.origin) assert.ok(assets.has(url.href), page + " → " + ref);
    }
  }
});
