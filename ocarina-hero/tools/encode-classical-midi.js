"use strict";

const fs = require("node:fs");
const path = require("node:path");
const { readMidi } = require("../../midi.js");

// Each number is the Mutopia work ID. The suffix is the MIDI's order within its source ZIP.
const scores = {
  "marcia-turca": ["108"],
  "per-elisa": ["931"],
  "sonata-n5": ["778", null, "779"],
  "inno": ["528", null],
  "primavera-vivaldi": ["301-2", "301-0", "301-1"],
  "minuetto-sol": ["75"],
  "nellantro-del-re-della-montagna": ["1888"],
  "invenzione-n-1-bwv-772": ["40"],
  "canone-in-re": ["2047-0"],
  "air-bach": ["1534"],
  "sicilienne-faure": ["636"],
  "pavane-faure": ["2196"],
  "la-follia": ["1633-1"],
};

const directory = process.argv[2];
if (!directory) throw new Error("Indica la cartella dei MIDI numerati dal catalogo Mutopia.");

function pack(file) {
  const buffer = fs.readFileSync(path.join(directory, file + ".mid"));
  const score = readMidi(Uint8Array.from(buffer).buffer, { dynamics: true });
  return {
    ppq: score.ticksPerBeat,
    meter: score.meter,
    tempo: score.tempoChanges.map(({ tick, microseconds }) => [tick, microseconds]),
    staves: score.parts.map(({ notes }) => notes
      .sort((a, b) => a.start - b.start || a.pitch - b.pitch || a.end - b.end)
      .map(({ pitch, start, end, velocity }) => [pitch, start, end, velocity])),
  };
}

function layout({ ppq, meter, tempo, staves }) {
  const header = [`ppq: ${ppq}`, meter && `meter: ${JSON.stringify(meter)}`, `tempo: ${JSON.stringify(tempo)}`]
    .filter(Boolean).join(", ");
  const lines = staves.map((staff) => {
    const chunks = [];
    for (let index = 0; index < staff.length; index += 8) {
      chunks.push("        " + staff.slice(index, index + 8).map((note) => JSON.stringify(note)).join(", ") + ",");
    }
    return "      [\n" + chunks.join("\n") + "\n      ]";
  });
  return `{ ${header}, staves: [\n${lines.join(",\n")}\n    ] }`;
}

const lines = Object.entries(scores).map(([id, files]) => {
  const movements = files.map((name) => "    " + (name ? layout(pack(name)) : "null"));
  return `  ${JSON.stringify(id)}: [\n${movements.join(",\n")}\n  ],`;
});
const output = '"use strict";\n\n// Dati generati da tools/encode-classical-midi.js. Fonti e licenze in CREDITI-MUSICALI.md.\n'
  + "const OcarinaHeroClassicalSourceData = {\n" + lines.join("\n") + "\n};\n"
  + '\nif (typeof module === "object") module.exports = OcarinaHeroClassicalSourceData;\n';
fs.writeFileSync(path.resolve(__dirname, "../classical-source-data.js"), output);
