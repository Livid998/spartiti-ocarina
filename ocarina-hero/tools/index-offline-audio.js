"use strict";
// Regenerate when bundled samples or recordings change.
const fs = require("node:fs");
const path = require("node:path");
const root = path.resolve(__dirname, "..");
const bytes = (file) => fs.statSync(path.join(root, file)).size;
const banks = {};
const files = {};
for (const entry of fs.readdirSync(path.join(root, "audio/samples"), { withFileTypes: true })) {
  if (!entry.isDirectory()) continue;
  const dir = "audio/samples/" + entry.name;
  const manifest = dir + "/manifest.json";
  const { id, zones } = JSON.parse(fs.readFileSync(path.join(root, manifest)));
  const resources = new Set([manifest]);
  for (const { file, releaseFile } of zones) {
    for (const name of [file, releaseFile].filter(Boolean)) {
      resources.add(name.startsWith("audio/samples/") ? name : dir + "/" + name);
    }
  }
  banks[id] = [...resources];
  for (const resource of resources) files[resource] = bytes(resource);
}
for (const file of fs.readdirSync(path.join(root, "assets/audio")).filter((name) => name.endsWith(".mp3"))) {
  files["assets/audio/" + file] = bytes("assets/audio/" + file);
}
fs.writeFileSync(path.join(root, "audio/offline-index.json"), JSON.stringify({ banks, files }, null, 2) + "\n");
