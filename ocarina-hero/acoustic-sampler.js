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
  const maximumBankLoads = 4;
  const decodeFramesPerCheck = 32768;
  const decodeTimeSlice = 7;
  const clamp = (value, minimum, maximum) => Math.min(maximum, Math.max(minimum, value));

  async function parseWav(bytes, audio, signal) {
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
    let sliceStart = performance.now();
    for (let channel = 0; channel < channels; channel++) {
      const values = buffer.getChannelData(channel);
      let offset = data.start + channel * width;
      for (let block = 0; block < frameCount; block += decodeFramesPerCheck) {
        const end = Math.min(block + decodeFramesPerCheck, frameCount);
        for (let frame = block; frame < end; frame++, offset += blockSize) {
          const value = numberAt(offset);
          values[frame] = Number.isFinite(value) ? value : 0;
          peak = Math.max(peak, Math.abs(values[frame]));
        }
        if (performance.now() - sliceStart < decodeTimeSlice) continue;
        await new Promise(resolve => setTimeout(resolve, 0));
        if (signal.aborted) throw signal.reason;
        sliceStart = performance.now();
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

    async function readManifest(id, signal) {
      if (manifests.has(id)) return manifests.get(id);
      const manifest = new URL(id + "/manifest.json", allowedPath);
      if (release) manifest.searchParams.set("v", release);
      const response = await fetch(manifest, { signal });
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
      const result = { family, zones: specs, nearest: new Map(), gain: Number.isFinite(gain) ? clamp(gain, 0, 4) : 1 };
      manifests.set(id, result);
      return result;
    }

    function pitchZones(zones, pitch) {
      const inRange = zones.filter(zone => zone.low <= pitch && pitch <= zone.high);
      return inRange.length ? inRange : zones;
    }

    function nearestZones(bank, pitch) {
      if (bank.nearest.has(pitch)) return bank.nearest.get(pitch);
      const candidates = pitchZones(bank.zones, pitch);
      const nearest = Math.min(...candidates.map(zone => Math.abs(zone.root - pitch)));
      const matches = candidates.filter(zone => Math.abs(zone.root - pitch) === nearest);
      bank.nearest.set(pitch, matches);
      return matches;
    }

    function requestedZones(bank, pitches) {
      if (!pitches?.size) return bank.zones;
      const wanted = new Set();
      for (const pitch of pitches) {
        for (const zone of nearestZones(bank, pitch)) wanted.add(zone);
      }
      return [...wanted];
    }

    function registerZone(bank, zone) {
      if (bank.notes.has(zone.index)) return;
      const sound = bank.files.get(zone.file);
      const release = zone.releaseFile ? bank.files.get(zone.releaseFile) : null;
      if (!sound || (zone.releaseFile && !release)) return;
      const seconds = value => Number.isFinite(value) ? Math.max(0, value) / sound.buffer.sampleRate : 0;
      const loopStart = seconds(zone.loopStart ?? sound.loopFrames?.[0]);
      const loopEnd = seconds(zone.loopEnd ?? sound.loopFrames?.[1]);
      const loop = loopEnd > loopStart + .012 && loopEnd <= sound.buffer.duration ? { loopStart, loopEnd } : null;
      const offset = Math.min(sound.buffer.duration * .8, seconds(zone.offset ?? zone.start));
      const inferredLoop = !loop && ["ocarina", "fisarmonica", "violoncello"].includes(bank.family) ?
        matchedLoop(sound.buffer, offset) : null;
      bank.notes.set(zone.index, {
        root: zone.root, low: zone.low, high: zone.high,
        tune: Number.isFinite(zone.tune) ? clamp(zone.tune, -100, 100) : 0,
        velocity: Number.isFinite(zone.velocity) ? clamp(zone.velocity, 0, 1) : .5,
        gain: Number.isFinite(zone.gain) ? clamp(zone.gain, 0, 4) : 1,
        releaseGain: Number.isFinite(zone.releaseGain) ? clamp(zone.releaseGain, 0, 4) : .40,
        releaseTune: Number.isFinite(zone.releaseTune) ? clamp(zone.releaseTune, -100, 100) : null,
        offset,
        releaseOffset: release && Number.isFinite(zone.releaseOffset) ?
          clamp(zone.releaseOffset / release.buffer.sampleRate, 0, release.buffer.duration * .8) : 0,
        articulation: zone.articulation, sound, release, loop, inferredLoop,
      });
    }

    function storeFile(id, bank, url, file) {
      while (decodedBytes + file.bytes > maximumDecodedBytes) {
        const oldId = [...banks.keys()].find(candidate => id !== candidate && !pending.has(candidate));
        if (!oldId) throw new Error("Banca acustica troppo grande.");
        decodedBytes -= banks.get(oldId).bytes;
        banks.delete(oldId);
      }
      bank.files.set(url, file);
      bank.bytes += file.bytes;
      decodedBytes += file.bytes;
    }

    async function readBank(id, pitches, job) {
      const { signal } = job.controller;
      const manifest = await readManifest(id, signal);
      if (signal.aborted) return;
      const existing = banks.get(id);
      const bank = existing ?? { ...manifest, notes: new Map(), files: new Map(), bytes: 0 };
      banks.set(id, bank);
      const needed = requestedZones(manifest, pitches).filter(zone => !bank.notes.has(zone.index));
      const dependants = new Map();
      for (const zone of needed) {
        registerZone(bank, zone);
        for (const url of [zone.file, zone.releaseFile]) {
          if (!url || bank.files.has(url)) continue;
          const list = dependants.get(url) ?? new Set();
          list.add(zone);
          dependants.set(url, list);
        }
      }
      const links = [...dependants.keys()];
      let next = 0;
      async function loadFiles() {
        while (next < links.length && !signal.aborted) {
          const url = links[next++];
          try {
            const sample = await fetch(url, { signal });
            if (!sample.ok || Number(sample.headers.get("content-length")) > maximumFileBytes) {
              throw new Error("Campione WAV non disponibile.");
            }
            const bytes = await sample.arrayBuffer();
            if (signal.aborted) return;
            if (bytes.byteLength > maximumFileBytes) throw new Error("Campione WAV troppo grande.");
            const file = await parseWav(bytes, audio, signal);
            storeFile(id, bank, url, file);
            const count = bank.notes.size;
            for (const zone of dependants.get(url)) registerZone(bank, zone);
            if (bank.notes.size > count) for (const update of job.progress) update();
          } catch {
            // A missing file leaves only its own zones unavailable.
          }
        }
      }
      const loads = Array.from({ length: Math.min(maximumBankLoads, links.length) }, loadFiles);
      await Promise.all(loads);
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
      return Boolean(bank && requestedZones(bank, pitches).every(zone => bank.notes.has(zone.index)));
    }

    function beginLoad(id, pitches) {
      const job = { controller: new AbortController(), progress: new Set(), subscribers: 0, finished: false };
      pending.set(id, job);
      job.promise = readBank(id, pitches, job).catch(() => {}).finally(() => {
        job.finished = true;
        pending.delete(id);
      });
      return job;
    }

    function waitForLoad(id, job, signal, pitches) {
      job.subscribers++;
      return new Promise(resolve => {
        let finished = false;
        function settle() {
          if (finished) return;
          finished = true;
          signal?.removeEventListener("abort", settle);
          job.progress.delete(check);
          job.subscribers--;
          if (!job.finished && !job.subscribers) job.controller.abort();
          resolve();
        }
        function check() {
          if (covers(id, pitches)) settle();
        }
        signal?.addEventListener("abort", settle, { once: true });
        job.progress.add(check);
        job.promise.then(settle);
        if (signal?.aborted) settle();
        else check();
      });
    }

    async function warm(id, signal, pitches) {
      if (!ids.has(id)) return;
      while (!signal?.aborted) {
        if (covers(id, pitches)) return id;
        const pendingJob = pending.get(id);
        await waitForLoad(id, pendingJob ?? beginLoad(id, pitches), signal, pitches);
        if (!pendingJob) {
          if (!signal?.aborted && covers(id, pitches)) return id;
          return;
        }
      }
    }

    function choose(id, pitch, velocity = .5, articulation, alternate = 0) {
      const bank = ready(id);
      if (!bank || !bank.notes.size) return null;
      const zones = nearestZones(bank, pitch);
      let minimum = Infinity;
      let candidates = [];
      for (const zone of zones) {
        const recordedVelocity = Number.isFinite(zone.velocity) ? clamp(zone.velocity, 0, 1) : .5;
        const distance = Math.abs(zone.root - pitch) * 2 + Math.abs(recordedVelocity - velocity) +
          (zone.articulation && zone.articulation !== articulation ? 1 : 0);
        if (distance < minimum - .0001) {
          minimum = distance;
          candidates = [];
        }
        if (distance <= minimum + .0001) candidates.push(zone);
      }
      const selected = candidates[alternate % candidates.length];
      const zone = selected && bank.notes.get(selected.index);
      return zone ? { zone, family: bank.family, gain: bank.gain } : null;
    }

    return { warm, choose, ready: covers };
  }

  return { create, fallback, supports: id => ids.has(id) };
})();
