"use strict";

const OcarinaHeroScoreLink = (({ validScore }) => {
  const maxScoreBytes = 5 * 1024 * 1024;
  const maxLinkCharacters = 65536;
  const fragment = "#spartito=";

  function writeNumber(bytes, number) {
    while (number > 127) {
      bytes.push((number % 128) + 128);
      number = Math.floor(number / 128);
    }
    bytes.push(number);
  }

  function encodeScore(score) {
    if (!validScore(score) || score.parts.length !== 1) {
      throw new Error("Il link richiede uno spartito per una sola voce.");
    }
    const { title, author, palette, ticksPerBeat, tempoChanges, parts: [part] } = score;
    const endTick = part.endTick ?? part.notes.at(-1).end;
    const header = { version: 1, title, author, palette, ticksPerBeat, tempoChanges, endTick,
      meter: part.meter ?? score.meter };
    if (typeof score.attribution === "string" && typeof score.source === "string") {
      header.attribution = score.attribution;
      header.source = score.source;
      if (typeof score.license === "string") header.license = score.license;
      if (typeof score.licenseName === "string") header.licenseName = score.licenseName;
    }
    const bytes = [...new TextEncoder().encode(JSON.stringify(header) + "\n")];
    let previousEnd = 0;
    // Store each note as a gap, a duration and a MIDI pitch, in variable-length integers.
    for (const { start, end, pitch } of part.notes) {
      if (!Number.isSafeInteger(start) || !Number.isSafeInteger(end) || start < previousEnd) {
        throw new Error("Il link richiede note ordinate e prive di sovrapposizioni.");
      }
      writeNumber(bytes, start - previousEnd);
      writeNumber(bytes, end - start);
      writeNumber(bytes, pitch);
      previousEnd = end;
    }
    return Uint8Array.from(bytes);
  }

  async function createLink(score, address) {
    if (typeof CompressionStream !== "function") throw new Error("Per creare un QR serve un browser aggiornato.");
    const bytes = encodeScore(score);
    if (bytes.length > maxScoreBytes) throw new Error("Lo spartito supera i 5 MB.");
    const gzip = new Blob([bytes]).stream().pipeThrough(new CompressionStream("gzip"));
    const compressed = new Uint8Array(await new Response(gzip).arrayBuffer());
    const encoded = btoa(Array.from(compressed, (byte) => String.fromCharCode(byte)).join(""))
      .replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
    if (encoded.length > maxLinkCharacters) throw new Error("Lo spartito è troppo lungo per un QR.");
    const url = new URL(address);
    url.hash = fragment + encoded;
    return url.href;
  }

  function payloadFromHash(hash) {
    return hash.startsWith(fragment) ? hash.slice(fragment.length) : null;
  }

  function decodeScore(bytes, id) {
    const line = bytes.indexOf(10);
    if (line < 0) throw new Error("Il link dello spartito è incompleto.");
    const { version, title, author, palette, ticksPerBeat, tempoChanges, endTick, attribution, source, license, licenseName, meter } =
      JSON.parse(new TextDecoder().decode(bytes.subarray(0, line)));
    if (version !== 1) throw new Error("Questo link richiede una versione più recente di Ocarina Hero.");

    let offset = line + 1;
    function readNumber() {
      let value = 0;
      for (let weight = 1; offset < bytes.length && Number.isSafeInteger(weight); weight *= 128) {
        const byte = bytes[offset++];
        value += (byte & 127) * weight;
        if (!Number.isSafeInteger(value)) break;
        if (byte < 128) return value;
      }
      throw new Error("Il link dello spartito è incompleto.");
    }

    const notes = [];
    let end = 0;
    while (offset < bytes.length) {
      const start = end + readNumber();
      end = start + readNumber();
      notes.push({ start, end, pitch: readNumber() });
    }
    const score = { id, title, author, palette, ticksPerBeat, tempoChanges, parts: [{ label: "Melodia", notes, endTick }] };
    if (meter !== undefined) score.meter = meter;
    if (typeof attribution === "string" && typeof source === "string") Object.assign(score, { attribution, source });
    if (typeof license === "string") score.license = license;
    if (typeof licenseName === "string") score.licenseName = licenseName;
    if (!validScore(score)) throw new Error("Lo spartito nel link non è valido.");
    return score;
  }

  async function readLink(encoded) {
    if (!encoded || encoded.length > maxLinkCharacters || !/^[A-Za-z0-9_-]+$/.test(encoded)) {
      throw new Error("Il link dello spartito è incompleto o troppo grande.");
    }
    if (typeof DecompressionStream !== "function") {
      throw new Error("Per aprire questo link aggiorna il browser oppure usa Importa file in Brani.");
    }

    const compressed = Uint8Array.from(atob(encoded.replace(/-/g, "+").replace(/_/g, "/")), (character) => character.charCodeAt(0));
    const reader = new Blob([compressed]).stream().pipeThrough(new DecompressionStream("gzip")).getReader();
    const chunks = [];
    let length = 0;
    try {
      for (;;) {
        const { done, value } = await reader.read();
        if (done) break;
        length += value.byteLength;
        if (length > maxScoreBytes) {
          await reader.cancel();
          throw new Error("Lo spartito supera i 5 MB.");
        }
        chunks.push(value);
      }
    } finally {
      reader.releaseLock();
    }

    const bytes = new Uint8Array(await new Blob(chunks).arrayBuffer());
    const digest = new Uint8Array(await crypto.subtle.digest("SHA-256", bytes));
    const fingerprint = Array.from(digest, (byte) => byte.toString(16).padStart(2, "0")).join("");
    return decodeScore(bytes, "score-link-" + fingerprint);
  }

  return { encodeScore, createLink, readLink, payloadFromHash };
})(typeof module === "object" ? require("./music.js") : OcarinaHeroMusic);

if (typeof module === "object") module.exports = OcarinaHeroScoreLink;
