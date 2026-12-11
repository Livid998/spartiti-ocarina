"use strict";

const OcarinaHeroAcousticSampler = (() => {
  const ids = new Set([
    "fisarmonica-hohner", "fisarmonica-ircam", "ocarina-freepats", "ocarina-vcsl-small", "ocarina-vcsl-typical",
    "arpa-etherealwinds", "tamburo-vcsl", "clavicembalo-vcsl", "pianoforte-vcsl", "violoncello-karoryfer",
  ]);
  const families = new Set(["ocarina", "arpa", "fisarmonica", "tamburo", "clavicembalo", "pianoforte", "violoncello"]);
  const fallback = id => id.startsWith("fisarmonica-") ? "fisarmonica-noce" :
    id.startsWith("ocarina-") ? "ocarina-rame" : id.startsWith("arpa-") ? "arpa-noce" :
      id.startsWith("tamburo-") ? "tamburo-cornice" : id.split("-")[0];
  const maximumFileBytes = 32 * 1024 * 1024;
  const maximumDecodedBytes = 96 * 1024 * 1024;
  const clamp = (value, minimum, maximum) => Math.min(maximum, Math.max(minimum, value));

  function parseWav(bytes, audio) {
    const view = new DataView(bytes);
    if (view.byteLength < 44 || view.getUint32(0) !== 0x52494646 || view.getUint32(8) !== 0x57415645) {
      throw new Error("Campione WAV non valido.");
    }
    let format;
    let data;
    let loopFrames;
    for (let offset = 12; offset + 8 <= view.byteLength;) {
      const size = view.getUint32(offset + 4, true);
      const start = offset + 8;
      if (size > view.byteLength - start) break;
      const tag = view.getUint32(offset);
      if (tag === 0x666d7420 && size >= 16) format = { start, size };
      if (tag === 0x64617461 && size > 0) data = { start, size };
      if (tag === 0x736d706c && size >= 60 && view.getUint32(start + 28, true) &&
          view.getUint32(start + 40, true) === 0) {
        loopFrames = [view.getUint32(start + 44, true), view.getUint32(start + 48, true) + 1];
      }
      offset = start + size + (size & 1);
    }
    if (!format || !data) throw new Error("Campione WAV incompleto.");
    const at = format.start;
    let encoding = view.getUint16(at, true);
    if (encoding === 0xfffe && format.size >= 40) encoding = view.getUint16(at + 24, true);
    const channels = view.getUint16(at + 2, true);
    const rate = view.getUint32(at + 4, true);
    const blockSize = view.getUint16(at + 12, true);
    const bits = view.getUint16(at + 14, true);
    const frameCount = Math.floor(data.size / blockSize);
    const width = bits / 8;
    if (rate < 8000 || rate > 192000 || channels < 1 || channels > 8 || !Number.isSafeInteger(frameCount) ||
        frameCount < 1 || blockSize < width * channels || frameCount * channels * 4 > maximumDecodedBytes ||
        !((encoding === 1 && [8, 16, 24, 32].includes(bits)) || (encoding === 3 && bits === 32))) {
      throw new Error("Formato WAV PCM non supportato.");
    }
    const numberAt = encoding === 3 ? (offset) => view.getFloat32(offset, true) :
      bits === 8 ? (offset) => (view.getUint8(offset) - 128) / 128 :
      bits === 16 ? (offset) => view.getInt16(offset, true) / 32768 :
      bits === 24 ? (offset) => ((view.getUint8(offset) | view.getUint8(offset + 1) << 8 |
        view.getInt8(offset + 2) << 16) / 8388608) : (offset) => view.getInt32(offset, true) / 2147483648;
    const buffer = audio.createBuffer(channels, frameCount, rate);
    let peak = 0;
    for (let channel = 0; channel < channels; channel++) {
      const values = buffer.getChannelData(channel);
      for (let frame = 0, offset = data.start + channel * width; frame < frameCount; frame++, offset += blockSize) {
        const value = numberAt(offset);
        values[frame] = Number.isFinite(value) ? value : 0;
        peak = Math.max(peak, Math.abs(values[frame]));
      }
    }
    const tailFloor = Math.max(.00005, peak * .015);
    let tailFrame = 0;
    for (let channel = 0; channel < channels; channel++) {
      const values = buffer.getChannelData(channel);
      for (let frame = frameCount - 1; frame > tailFrame; frame -= 3) {
        if (Math.abs(values[frame]) <= tailFloor) continue;
        tailFrame = frame;
        break;
      }
    }
    return { buffer, peak, loopFrames, audibleEnd: (tailFrame + 1) / rate, bytes: frameCount * channels * 4 };
  }

  function matchedLoop(buffer, onset) {
    const rate = buffer.sampleRate;
    const distance = Math.round(rate * .28);
    const search = Math.round(rate * .008);
    const window = 48;
    const channels = Array.from({ length: Math.min(2, buffer.numberOfChannels) }, (_, index) => buffer.getChannelData(index));
    let best;
    let error = .025;
    for (const fraction of [.20, .33, .47, .60]) {
      const start = Math.round((onset + (buffer.duration - onset) * fraction) * rate);
      if (start + distance + search + window >= buffer.length || start < window) continue;
      for (let delta = -search; delta <= search; delta += 2) {
        const end = start + distance + delta;
        let energy = 0;
        let difference = 0;
        for (const samples of channels) {
          for (let step = -window; step < window; step += 2) {
            const before = samples[start + step];
            const after = samples[end + step];
            energy += before * before + after * after;
            difference += (before - after) ** 2;
          }
        }
        if (energy < .001 || difference / energy >= error) continue;
        error = difference / energy;
        best = { loopStart: start / rate, loopEnd: end / rate };
      }
    }
    return best;
  }

  function create(audio) {
    const pending = new Map();
    const banks = new Map();
    const manifests = new Map();
    let decodedBytes = 0;
    const base = document.baseURI;
    const allowedPath = new URL("audio/samples/", base);
    const release = document.querySelector('meta[name="ocarina-build"]')?.dataset.version;

    function fileUrl(file, manifest) {
      if (typeof file !== "string" || !file.toLowerCase().endsWith(".wav")) throw new Error("Campione WAV mancante.");
      const path = file.split("/").map(encodeURIComponent).join("/");
      const url = new URL(path, file.startsWith("audio/samples/") ? base : manifest);
      if (url.origin !== allowedPath.origin || !url.pathname.startsWith(allowedPath.pathname)) {
        throw new Error("File campione fuori dalla banca.");
      }
      return url.href;
    }

    async function readManifest(id) {
      if (manifests.has(id)) return manifests.get(id);
      const manifest = new URL(id + "/manifest.json", allowedPath);
      if (release) manifest.searchParams.set("v", release);
      const response = await fetch(manifest);
      if (!response.ok) throw new Error("Banca acustica non disponibile.");
      const { id: manifestId, family, zones, gain } = await response.json();
      if (manifestId !== id || !families.has(family) || !Array.isArray(zones) || !zones.length || zones.length > 256) {
        throw new Error("Banca acustica non valida.");
      }
      const specs = zones.map((zone, index) => {
        if (!Number.isInteger(zone.root) || zone.root < 0 || zone.root > 127) throw new Error("Nota campionata non valida.");
        return { ...zone, index,
          low: Number.isInteger(zone.low) ? zone.low : 0,
          high: Number.isInteger(zone.high) ? zone.high : 127,
          file: fileUrl(zone.file, manifest),
          releaseFile: zone.releaseFile ? fileUrl(zone.releaseFile, manifest) : null,
        };
      });
      const result = { family, zones: specs, gain: Number.isFinite(gain) ? clamp(gain, 0, 4) : 1 };
      manifests.set(id, result);
      return result;
    }

    function pitchZones(zones, pitch) {
      const inRange = zones.filter(zone => zone.low <= pitch && pitch <= zone.high);
      return inRange.length ? inRange : zones;
    }

    function requestedZones(zones, pitches) {
      if (!pitches?.size) return zones;
      const wanted = new Set();
      for (const pitch of pitches) {
        const candidates = pitchZones(zones, pitch);
        const nearest = Math.min(...candidates.map(zone => Math.abs(zone.root - pitch)));
        for (const zone of candidates) {
          if (Math.abs(zone.root - pitch) === nearest) wanted.add(zone);
        }
      }
      return [...wanted];
    }

    async function readBank(id, pitches) {
      const manifest = await readManifest(id);
      const existing = banks.get(id);
      const bank = existing ?? { ...manifest, notes: new Map(), files: new Map(), bytes: 0 };
      const needed = requestedZones(manifest.zones, pitches).filter(zone => !bank.notes.has(zone.index));
      const paths = new Set(needed.flatMap(zone => [zone.file, zone.releaseFile]).filter(url => url && !bank.files.has(url)));
      const links = [...paths];
      for (let index = 0; index < links.length; index += 4) {
        const block = await Promise.all(links.slice(index, index + 4).map(async url => {
          const sample = await fetch(url);
          if (!sample.ok || Number(sample.headers.get("content-length")) > maximumFileBytes) {
            throw new Error("Campione WAV non disponibile.");
          }
          const bytes = await sample.arrayBuffer();
          if (bytes.byteLength > maximumFileBytes) throw new Error("Campione WAV troppo grande.");
          return [url, parseWav(bytes, audio)];
        }));
        for (const [url, file] of block) {
          while (decodedBytes + file.bytes > maximumDecodedBytes) {
            const oldId = [...banks.keys()].find(candidate => id !== candidate && !pending.has(candidate));
            if (!oldId) throw new Error("Banca acustica troppo grande.");
            decodedBytes -= banks.get(oldId).bytes;
            banks.delete(oldId);
          }
          bank.files.set(url, file);
          bank.bytes += file.bytes;
          decodedBytes += file.bytes;
          banks.set(id, bank);
        }
      }
      for (const zone of needed) {
        const { root, low, high, tune, velocity, articulation } = zone;
        const sound = bank.files.get(zone.file);
        const release = zone.releaseFile ? bank.files.get(zone.releaseFile) : null;
        const seconds = value => Number.isFinite(value) ? Math.max(0, value) / sound.buffer.sampleRate : 0;
        const loopStart = seconds(zone.loopStart ?? sound.loopFrames?.[0]);
        const loopEnd = seconds(zone.loopEnd ?? sound.loopFrames?.[1]);
        const loop = loopEnd > loopStart + .012 && loopEnd <= sound.buffer.duration ? { loopStart, loopEnd } : null;
        const offset = Math.min(sound.buffer.duration * .8, seconds(zone.offset ?? zone.start));
        const inferredLoop = !loop && ["ocarina", "fisarmonica", "violoncello"].includes(bank.family) ?
          matchedLoop(sound.buffer, offset) : null;
        bank.notes.set(zone.index, {
          root, low, high,
          tune: Number.isFinite(tune) ? clamp(tune, -100, 100) : 0,
          velocity: Number.isFinite(velocity) ? clamp(velocity, 0, 1) : .5,
          gain: Number.isFinite(zone.gain) ? clamp(zone.gain, 0, 4) : 1,
          releaseGain: Number.isFinite(zone.releaseGain) ? clamp(zone.releaseGain, 0, 4) : .40,
          releaseTune: Number.isFinite(zone.releaseTune) ? clamp(zone.releaseTune, -100, 100) : null,
          offset,
          releaseOffset: release && Number.isFinite(zone.releaseOffset) ?
            clamp(zone.releaseOffset / release.buffer.sampleRate, 0, release.buffer.duration * .8) : 0,
          articulation, sound, release, loop, inferredLoop,
        });
      }
      banks.set(id, bank);
      return bank;
    }

    function ready(id) {
      const bank = banks.get(id);
      if (bank) {
        banks.delete(id);
        banks.set(id, bank);
      }
      return bank;
    }

    function covers(id, pitches) {
      const bank = ready(id);
      return Boolean(bank && requestedZones(bank.zones, pitches).every(zone => bank.notes.has(zone.index)));
    }

    async function warm(id, signal, pitches) {
      if (!ids.has(id) || signal?.aborted) return;
      while (pending.has(id) && !signal?.aborted) await pending.get(id);
      if (signal?.aborted) return;
      if (covers(id, pitches)) return id;
      if (!pending.has(id)) {
        const job = readBank(id, pitches).catch(() => null).finally(() => pending.delete(id));
        pending.set(id, job);
      }
      const bank = await pending.get(id);
      if (bank && !signal?.aborted && covers(id, pitches)) return id;
    }

    function choose(id, pitch, velocity = .5, articulation, alternate = 0) {
      const bank = ready(id);
      if (!bank || !bank.notes.size) return null;
      const zones = pitchZones([...bank.notes.values()], pitch);
      let minimum = Infinity;
      let candidates = [];
      for (const zone of zones) {
        const distance = Math.abs(zone.root - pitch) * 2 + Math.abs(zone.velocity - velocity) +
          (zone.articulation && zone.articulation !== articulation ? 1 : 0);
        if (distance < minimum - .0001) {
          minimum = distance;
          candidates = [];
        }
        if (distance <= minimum + .0001) candidates.push(zone);
      }
      return { zone: candidates[alternate % candidates.length], family: bank.family, gain: bank.gain };
    }

    return { warm, choose, ready: covers };
  }

  return { create, fallback, supports: id => ids.has(id) };
})();
