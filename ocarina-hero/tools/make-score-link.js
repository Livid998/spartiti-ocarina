"use strict";

const fs = require("node:fs");
const { gzipSync } = require("node:zlib");
const { encodeScore } = require("../score-link.js");
const { version } = require("../version.json");

try {
  const [file, address = "https://livid998.github.io/spartiti-ocarina/ocarina-hero/"] = process.argv.slice(2);
  if (!file) throw new Error("Uso: node make-score-link.js brano.ocarina.json [URL dell’app]");
  const score = JSON.parse(fs.readFileSync(file, "utf8"));
  const payload = gzipSync(encodeScore(score), { level: 9 }).toString("base64url");
  if (payload.length > 65536) throw new Error("Lo spartito è troppo lungo per un link. Usa il file .ocarina.json.");
  const url = new URL(address);
  url.searchParams.set("v", version);
  url.hash = "spartito=" + payload;
  console.log(url.href);
} catch (error) {
  console.error(error.message);
  process.exitCode = 1;
}
