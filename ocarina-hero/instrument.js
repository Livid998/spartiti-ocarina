"use strict";

const OcarinaHeroInstrument = (() => {
  const ocarinas = {
    "ocarina-rame": {
      harmonics: [0, 1, .083, .076, .012], attack: .017, peak: .44, body: .87, scoop: -9,
      air: [.13, 1.9, .063], vibrato: 2, rate: 4.2,
    },
    "ocarina-crepuscolo": {
      harmonics: [0, 1, .015, .048, .006, .027], attack: .037, peak: .475, body: .87, scoop: -33,
      air: [.11, 1.6, .086], vibrato: 4.9, rate: 3.7,
    },
    "ocarina-salvia": {
      harmonics: [0, 1, .21, .044, .014], attack: .025, peak: .49, body: .85, scoop: -16,
      air: [.44, 2.6, .106], vibrato: 3.4, rate: 4.6,
    },
    "ocarina-primavera": {
      harmonics: [0, 1, .31, .035, .19, .033, .045], attack: .014, peak: .46, body: .83, scoop: 12,
      air: [.14, 3.3, .051], vibrato: 4.1, rate: 5.4,
    },
    "ocarina-ambra": {
      harmonics: [0, 1, .285, .11, -.028, .009], attack: .028, peak: .51, body: .88, scoop: -22,
      air: [.15, 2.1, .072], vibrato: 2.6, rate: 4.8,
    },
    "ocarina-granata": {
      harmonics: [0, 1, .055, .385, .032, .164, .027], attack: .008, peak: .44, body: .89, scoop: 26,
      air: [.17, 2.9, .042], vibrato: 4.2, rate: 4.3,
    },
    "ocarina-foglia": {
      harmonics: [0, 1, .59, .25, .085, .051, .036], attack: .008, peak: .57, body: .82, scoop: 16,
      air: [.24, 3.7, .049], vibrato: 3.2, rate: 5.6,
    },
    "ocarina-meridiana": {
      harmonics: [0, 1, .031, .014, .014], attack: .011, peak: .444, body: .88, scoop: -27,
      air: [.37, 4.2, .075], vibrato: 4.5, rate: 5.0,
    },
    "ocarina-brina": {
      harmonics: [0, 1, .053, .098, .215, .104, .04], attack: .043, peak: .52, body: .82, scoop: 8,
      air: [.21, 4.8, .10], vibrato: 1.6, rate: 4.1,
    },
  };
  const harps = {
    "arpa-noce": {
      harmonics: [0, 1, .40, .17, .091, .043],
      strike: [0, .30, .67, .92, .63, .37, .22, .13],
      peak: .55, body: .56, ring: .84, release: .29, bright: 7.5, mellow: 2.8, colorDecay: .088,
      pluck: .21, pluckLength: .073,
    },
    "arpa-luna": {
      harmonics: [0, 1, .23, .42, .27, .18, .10, .061],
      strike: [0, .12, .70, .31, .98, .73, .42, .37, .23, .13],
      peak: .614, body: .61, ring: 1.43, release: .48, bright: 13.5, mellow: 5.3, colorDecay: .19,
      pluck: .30, pluckLength: .133,
    },
    "arpa-miele": {
      harmonics: [0, 1, .16, .37, .047, .020],
      strike: [0, .73, .59, .37, .16, .085, .035],
      peak: .50, body: .59, ring: 1.02, release: .36, bright: 5.4, mellow: 1.9, colorDecay: .057,
      pluck: .22, pluckLength: .094,
    },
    "arpa-salice": {
      harmonics: [0, 1, .52, .31, .23, .16, .08, .036],
      strike: [0, .48, .85, .74, .41, .32, .22, .17, .11],
      peak: .57, body: .46, ring: .67, release: .21, bright: 11, mellow: 3.8, colorDecay: .039,
      pluck: .31, pluckLength: .059,
    },
    "arpa-corte": {
      harmonics: [0, 1, .32, .47, .12, .22, .14, .059],
      strike: [0, .39, .53, .88, .29, .57, .41, .18, .092],
      peak: .59, body: .64, ring: 1.86, release: .56, bright: 9.1, mellow: 4.1, colorDecay: .148,
      pluck: .21, pluckLength: .118,
    },
  };
  const reeds = {
    "fisarmonica-noce": {
      harmonics: [0, 1, .46, .64, .29, .38, .14, .21, .075, .102],
      upper: [0, .43, 1, .28, .52, .185, .37, .12, .22],
      attack: .017, upperAttack: .035, tail: .067, body: .88,
      open: 6.5, upperOpen: 9, detune: 8.5, upperLevel: .215, bellows: .44, minCutoff: 1700, maxCutoff: 6500,
    },
    "fisarmonica-cantastorie": {
      harmonics: [0, 1, .61, .38, .32, .17, .18, .12, .072],
      upper: [0, 1, .31, .41, .14, .18, .067],
      attack: .014, upperAttack: .024, tail: .068, body: .83,
      open: 5.2, upperOpen: 8.1, detune: 3.5, upperLevel: .19, bellows: .70,
    },
    "fisarmonica-festa": {
      harmonics: [0, 1, .55, .72, .43, .46, .40, .31, .28, .20, .14],
      upper: [0, 1, .66, .72, .35, .63, .24, .38, .22, .19, .13],
      attack: .009, upperAttack: .018, tail: .042, body: .86,
      open: 11, upperOpen: 14.5, detune: 17, upperLevel: .28, bellows: .63,
    },
    "fisarmonica-notturna": {
      harmonics: [0, 1, .34, .55, .15, .16, .087, .055],
      upper: [0, 1, .21, .16, .13, .065, .04],
      attack: .033, upperAttack: .050, tail: .109, body: .94,
      open: 4.4, upperOpen: 6.5, detune: 5.4, upperLevel: .135, bellows: .77,
    },
  };
  const keyboards = {
    clavicembalo: {
      harmonics: [0, 1, .61, .88, .42, .65, .34, .43, .22, .28, .15, .16],
      attack: .003, decay: .076, bloom: .43, body: .60, ring: 1.24, release: .068,
      bright: 13, mellow: 5.7, peak: .42, wood: .21, inharmonic: .043,
    },
    pianoforte: {
      harmonics: [0, 1, .45, .29, .26, .16, .10, .061, .041, .023],
      attack: .007, decay: .103, bloom: .59, body: .59, ring: 2.45, release: .18,
      bright: 8.4, mellow: 3.1, peak: .38, wood: .15, inharmonic: .21,
    },
  };
  const cello = [0, 1, .61, .81, .49, .31, .46, .23, .19, .17, .12, .108, .081];
  const response = [0, 1, .15, .09, .052, .017];
  const backingProfiles = {
    violino: { harmonics: [0, 1, .68, .53, .40, .31, .27, .23, .18, .16, .12], attack: .05, sustain: .81, release: .092, bow: 5.3 },
    viola: { harmonics: [0, 1, .49, .63, .28, .26, .15, .14, .09, .06], attack: .07, sustain: .86, release: .11, bow: 4.7 },
    violoncello: { harmonics: cello, attack: .061, sustain: .86, release: .12, sample: "violoncello-karoryfer", sampleGain: 1.9 },
    contrabbasso: { harmonics: [0, 1, .73, .42, .24, .12, .075, .05], attack: .073, sustain: .83, release: .13 },
    flauto: { harmonics: [0, 1, .17, .044, .017, .011], attack: .036, sustain: .94, release: .067, modelGain: .32 },
    oboe: { harmonics: [0, 1, .54, .62, .35, .29, .20, .14, .09], attack: .026, sustain: .79, release: .052 },
    clarinetto: { harmonics: [0, 1, .055, .54, .032, .22, .025, .097, .014, .062], attack: .045, sustain: .90, release: .066 },
    fagotto: { harmonics: [0, 1, .81, .45, .16, .21, .075, .035], attack: .045, sustain: .85, release: .085 },
    corno: { harmonics: [0, 1, .38, .21, .10, .052, .028], attack: .09, sustain: .92, release: .14 },
    tromba: { harmonics: [0, 1, .88, .66, .53, .37, .25, .16, .11, .073], attack: .018, sustain: .78, release: .06 },
    trombone: { harmonics: [0, 1, .74, .44, .31, .20, .15, .12, .07], attack: .047, sustain: .83, release: .092 },
    celesta: { harmonics: [0, 1, .07, .16, .02, .10], attack: .004, sustain: .38, release: .13, decay: .17, overtone: 2.76 },
    pianoforte: { harmonics: keyboards.pianoforte.harmonics, attack: .006, sustain: .64, release: .105,
      decay: .31, sample: "pianoforte-vcsl", sampleGain: 2.25, modelGain: .31 },
    arpa: { harmonics: harps["arpa-noce"].harmonics, attack: .009, sustain: .47, release: .145,
      decay: .24, sample: "arpa-etherealwinds", sampleGain: 1.7 },
    clavicembalo: { harmonics: keyboards.clavicembalo.harmonics, attack: .004, sustain: .36, release: .066,
      decay: .18, sample: "clavicembalo-vcsl", sampleGain: 1.55, modelGain: .59 },
    chitarra: { harmonics: [0, 1, .61, .18, .27, .11, .08, .033, .011], attack: .006, sustain: .48,
      release: .104, decay: .20, overtone: 2.012, overtoneGain: .13 },
  };
  const leadWaves = new Map();
  const backingWaves = new Map();
  const harpStrikeWaves = new Map();
  const reedWaves = new Map();
  const balancedMix = Object.freeze({ ocarina: .85, base: .60 });
  const mix = { ...balancedMix };
  const active = new Set();
  const latest = new Map();
  const bellowsPhrases = new Map();
  const pendingAttacks = new Map();
  const validPreparedClips = new WeakSet();
  const harpVoices = new Set();
  const keyVoices = new Set();
  const backingHarpVoices = new Set();
  const backingKeyVoices = new Set();
  const liveAttackGap = .024;
  const liveCrossfade = .009;
  const graceTouchWindow = .022;
  const bellowsConnectionWindow = .045;
  const preparedRate = 24000;
  const preparedPadding = Math.ceil(preparedRate * .012);
  const preparedBatchSamples = preparedRate * 9;
  const preparedMaximumSamples = preparedRate * 216;
  const sustainedSamples = new Set(["ocarina", "fisarmonica", "violoncello"]);
  const articulatedReleases = new Set(["fisarmonica-hohner", "ocarina-vcsl-typical"]);
  const sampleReleaseTails = new Set();
  const sampleAlternates = new Map();
  let preparedCache;
  let preparationQueue = Promise.resolve();
  let sampler;
  let sampleMix = false;
  let context;
  let ocarinaBus;
  let harpBus;
  let keyBus;
  let liveReedBus;
  let backingBus;
  let ensembleBus;
  let clickBus;
  let synthMaster;
  let sampleLeadBus;
  let sampleBackingBus;
  let pluckWave;
  let stringWave;
  let bassWave;
  let responseWave;
  let celloWave;
  let breathBuffer;

  function setMix({ ocarina, base }) {
    if (Number.isFinite(ocarina)) mix.ocarina = Math.min(1, Math.max(0, ocarina));
    if (Number.isFinite(base)) mix.base = Math.min(1, Math.max(0, base));
    if (context) {
      ocarinaBus.gain.setTargetAtTime(mix.ocarina, context.currentTime, .02);
      backingBus.gain.setTargetAtTime(mix.base, context.currentTime, .02);
      sampleLeadBus.gain.setTargetAtTime(mix.ocarina, context.currentTime, .02);
      sampleBackingBus.gain.setTargetAtTime(mix.base, context.currentTime, .02);
    }
  }

  function isSampleTimbre(timbre) {
    return typeof OcarinaHeroAcousticSampler !== "undefined" && OcarinaHeroAcousticSampler.supports(timbre);
  }

  function backingSampleTimbre(role) {
    return Object.hasOwn(backingProfiles, role) ? backingProfiles[role].sample : undefined;
  }

  function setSampleMix(enabled) {
    const next = Boolean(enabled);
    if (sampleMix === next) return;
    sampleMix = next;
    synthMaster?.gain.setTargetAtTime(sampleMix ? .68 : 1, context.currentTime, .025);
  }

  async function prepareSamples(timbres, { signal, pitches } = {}) {
    const ids = [...new Set(timbres ?? [])].filter(isSampleTimbre);
    if (!ids.length || signal?.aborted) return new Set();
    await prepare();
    sampler ??= OcarinaHeroAcousticSampler.create(context);
    for (const id of ids) {
      if (signal?.aborted) return new Set();
      await sampler.warm(id, signal, pitches?.get(id));
    }
    return new Set(signal?.aborted ? [] : ids.filter(id => sampler.ready(id, pitches?.get(id))));
  }

  async function prepare() {
    const Audio = window.AudioContext ?? window.webkitAudioContext;
    if (!Audio) throw new Error("Apri la demo in un browser con supporto per l’audio.");
    if (!context) {
      context = new Audio({ latencyHint: "interactive" });
      const limiter = context.createDynamicsCompressor();
      limiter.threshold.value = -6;
      limiter.knee.value = 6;
      limiter.ratio.value = 12;
      limiter.attack.value = .002;
      limiter.release.value = .10;
      const output = context.createWaveShaper();
      output.curve = softHeadroom(.85, .105);
      output.oversample = "2x";
      synthMaster = context.createGain();
      synthMaster.gain.value = sampleMix ? .68 : 1;
      limiter.connect(output).connect(synthMaster).connect(context.destination);

      const sampleMaster = context.createGain();
      sampleMaster.gain.value = .84;
      sampleMaster.connect(context.destination);
      sampleLeadBus = context.createGain();
      sampleLeadBus.gain.value = mix.ocarina;
      sampleLeadBus.connect(sampleMaster);
      sampleBackingBus = context.createGain();
      sampleBackingBus.gain.value = mix.base;
      sampleBackingBus.connect(sampleMaster);

      ocarinaBus = context.createGain();
      ocarinaBus.gain.value = mix.ocarina;
      ocarinaBus.connect(limiter);
      harpBus = context.createWaveShaper();
      harpBus.curve = softHeadroom(.52, .26);
      harpBus.oversample = "2x";
      harpBus.connect(ocarinaBus);
      keyBus = context.createWaveShaper();
      keyBus.curve = softHeadroom(.60, .26);
      keyBus.oversample = "2x";
      keyBus.connect(ocarinaBus);
      liveReedBus = context.createWaveShaper();
      liveReedBus.curve = softHeadroom(.48, .24);
      liveReedBus.oversample = "2x";
      liveReedBus.connect(ocarinaBus);
      backingBus = context.createGain();
      backingBus.gain.value = mix.base;
      backingBus.connect(limiter);
      ensembleBus = context.createGain();
      ensembleBus.connect(backingBus);
      clickBus = context.createGain();
      clickBus.connect(limiter);

      for (const [name, profile] of Object.entries({ ...ocarinas, ...harps, ...keyboards })) {
        leadWaves.set(name, wave(profile.harmonics));
      }
      for (const [name, profile] of Object.entries(backingProfiles)) backingWaves.set(name, wave(profile.harmonics));
      for (const [name, profile] of Object.entries(harps)) harpStrikeWaves.set(name, wave(profile.strike));
      for (const [name, profile] of Object.entries(reeds)) {
        reedWaves.set(name, { main: wave(profile.harmonics), upper: wave(profile.upper) });
      }
      pluckWave = wave([0, 1, .38, .20, .09, .055]);
      stringWave = wave([0, 1, .43, .28, .18, .155, .12, .085, .06]);
      bassWave = wave([0, 1, .66, .35, .15, .06]);
      responseWave = wave(response);
      celloWave = wave(cello);
      breathBuffer = context.createBuffer(1, Math.ceil(context.sampleRate * .115), context.sampleRate);
      const noise = breathBuffer.getChannelData(0);
      for (let index = 0; index < noise.length; index++) noise[index] = (Math.random() * 2 - 1) * .85;
    }
    if (context.state !== "running") await context.resume();
  }

  function wave(harmonics, audio = context) {
    return audio.createPeriodicWave(new Float32Array(harmonics.length), Float32Array.from(harmonics));
  }

  // Give overlapping lead voices room before they meet the accompaniment.
  function softHeadroom(knee, range) {
    return Float32Array.from({ length: 1025 }, (_, index) => {
      const sample = index / 512 - 1;
      const over = Math.abs(sample) - knee;
      if (over <= 0) return sample;
      return Math.sign(sample) * (knee + range * Math.tanh(over / range));
    });
  }

  function frequency(pitch) {
    return 440 * 2 ** ((pitch - 69) / 12);
  }

  function audioStart(when) {
    return Math.max(when, context.currentTime + .004);
  }

  // All voices share the context clock and the same cancellation path, including
  // backing notes queued ahead of a pause or the end of a phrase.
  function voice(source, bus, start, points, {
    nodes = [], channel, gainPoints, elapsed = 0, writtenDuration,
    audio = context, bufferSlice, onEnded,
  } = {}) {
    const envelope = audio.createGain();
    const gain = envelope.gain;
    let end = points.at(-1)[1] === 0 ? start + points.at(-1)[0] : Infinity;
    const writtenEnd = Number.isFinite(writtenDuration) ? start + writtenDuration : -Infinity;
    let cutAt = Infinity;
    let cutLevel = 0;
    const sceneGain = gainPoints?.length ? audio.createGain() : null;
    (nodes.at(-1) ?? source).connect(envelope);
    if (sceneGain) {
      const after = gainPoints.findIndex(([offset]) => offset > elapsed);
      const before = after < 0 ? gainPoints.length - 1 : Math.max(0, after - 1);
      const [beforeTime, beforeGain] = gainPoints[before];
      let level = beforeGain;
      if (after > 0) {
        const [afterTime, afterGain] = gainPoints[after];
        level += (afterGain - beforeGain) * (elapsed - beforeTime) / (afterTime - beforeTime);
      }
      sceneGain.gain.setValueAtTime(level, start);
      if (after >= 0) {
        for (const [offset, value] of gainPoints.slice(after)) {
          sceneGain.gain.linearRampToValueAtTime(value, start + offset - elapsed);
        }
      }
      envelope.connect(sceneGain).connect(bus);
    } else {
      envelope.connect(bus);
    }
    gain.setValueAtTime(points[0][1], start);
    for (const [offset, level] of points.slice(1)) gain.linearRampToValueAtTime(level, start + offset);

    function levelAt(when) {
      if (when >= cutAt) return cutLevel * Math.max(0, (end - when) / (end - cutAt));
      const age = when - start;
      const next = points.findIndex(([offset]) => offset > age);
      if (next === 0) return 0;
      if (next < 0) return points.at(-1)[1];
      const [before, from] = points[next - 1];
      const [after, to] = points[next];
      return from + (to - from) * (age - before) / (after - before);
    }

    function endAt(when, fade = .020) {
      for (const layer of current.layers) layer.endAt(when, fade);
      const now = audio.currentTime;
      const stopAt = Math.max(now, when);
      if (stopAt >= end) return;
      if (stopAt > start) {
        const fadeAt = Math.max(now, start, stopAt - fade);
        const level = levelAt(fadeAt);
        if (typeof gain.cancelAndHoldAtTime === "function") {
          gain.cancelAndHoldAtTime(fadeAt);
        } else {
          gain.cancelScheduledValues(fadeAt);
          gain.linearRampToValueAtTime(level, fadeAt);
        }
        gain.linearRampToValueAtTime(0, stopAt);
        cutAt = fadeAt;
        cutLevel = level;
      }
      end = stopAt;
      source.stop(stopAt);
    }

    const current = { start, endAt, layers: [], get protectedUntil() { return Math.min(end, writtenEnd); } };
    if (audio === context) active.add(current);
    source.onended = () => {
      if (audio === context) {
        active.delete(current);
        harpVoices.delete(current);
        keyVoices.delete(current);
        backingHarpVoices.delete(current);
        backingKeyVoices.delete(current);
        if (latest.get(channel) === current) latest.delete(channel);
      }
      source.disconnect();
      for (const node of nodes) node.disconnect();
      envelope.disconnect();
      sceneGain?.disconnect();
      onEnded?.();
    };
    if (bufferSlice && Number.isFinite(bufferSlice.length)) source.start(start, bufferSlice.offset, bufferSlice.length);
    else if (bufferSlice) source.start(start, bufferSlice.offset);
    else source.start(start);
    if (Number.isFinite(end)) source.stop(end);
    return current;
  }

  function releaseLead(lead, live, shortFade, naturalFade, musicalLength) {
    return ({ natural = false } = {}) => {
      const currentTime = context.currentTime;
      const musical = musicalLength !== undefined;
      if (natural && Number.isFinite(musicalLength)) return;
      if (musical ? lead.start > currentTime : !live && lead.start > currentTime + .012) {
        lead.endAt(currentTime);
        return;
      }
      const fade = natural ? naturalFade : shortFade;
      const minimum = live && !musical ? lead.start + liveAttackGap : 0;
      lead.endAt(Math.max(currentTime, minimum) + fade, fade);
    };
  }

  function duckEnsemble(start, volume, enabled) {
    if (!enabled || volume <= 0 || mix.ocarina <= 0) return;
    const gain = ensembleBus.gain;
    gain.cancelScheduledValues(start);
    gain.setTargetAtTime(.90, start, .019);
    gain.setTargetAtTime(1, start + .075, .095);
  }

  function makeResonanceRoom(voices, limit, start, fade) {
    if (voices.size < limit) return;
    for (const voice of voices) {
      if (voice.protectedUntil > start) continue;
      voice.endAt(start + fade);
      voices.delete(voice);
      if (voices.size < limit) return;
    }
  }

  function chooseAcoustic(pitch, timbre, options, alternate = 0) {
    const { legato, outgoingLegato, pulse, pressure, strike } = options;
    const dynamic = sustainedSamples.has(timbre.split("-")[0]) ? pressure : strike;
    const velocity = Number.isFinite(dynamic) ? dynamic : .5;
    const articulation = pulse ? "pulse" : legato ? "legato" : typeof strike === "string" ? strike : undefined;
    const choice = sampler?.choose(timbre, pitch, velocity, articulation, alternate);
    return choice && { ...choice, timbre, pitch, legato, outgoingLegato, pulse, acoustic: true };
  }

  function acousticTail(acoustic, start, destination, volume, onEnded) {
    const { zone, pitch } = acoustic;
    const pitchRate = 2 ** ((pitch - zone.root + (zone.releaseTune ?? zone.tune) / 100) / 12);
    const length = (zone.release.buffer.duration - zone.releaseOffset) / pitchRate;
    if (length < .006) return null;
    const source = context.createBufferSource();
    source.buffer = zone.release.buffer;
    source.playbackRate.value = pitchRate;
    const peak = volume * zone.releaseGain;
    const fade = Math.min(.004, length * .25);
    return voice(source, destination, start, [[0, 0], [fade, peak], [length - fade, peak], [length, 0]], {
      bufferSlice: { offset: zone.releaseOffset }, onEnded,
    });
  }

  function releaseHandoff(gap) {
    return gap >= -.075 && gap < .11;
  }

  function softenPreviousRelease(timbre, group, backing, start) {
    if (group == null) return;
    for (const previous of sampleReleaseTails) {
      if (previous.group !== group || previous.timbre !== timbre || previous.backing !== backing ||
          start - previous.start < .018 || !releaseHandoff(start - previous.end)) continue;
      previous.tail.endAt(start + .012, .012);
      sampleReleaseTails.delete(previous);
    }
  }

  function scheduleAcousticRelease(acoustic, start, end, destination, level, {
    releaseGroup, nextOnset, phraseEnd, backing,
  }) {
    const articulated = articulatedReleases.has(acoustic.timbre) && !acoustic.pulse && !phraseEnd;
    if (!articulated) return acousticTail(acoustic, end, destination, level);
    const gap = start + nextOnset - end;
    const gain = Number.isFinite(nextOnset) && nextOnset >= .018 && releaseHandoff(gap) ?
      1 - .5 * (1 - Math.max(0, gap) / .11) : 1;
    if (releaseGroup == null) return acousticTail(acoustic, end, destination, level * gain);
    const entry = { group: releaseGroup, timbre: acoustic.timbre, backing, start, end };
    entry.tail = acousticTail(acoustic, end, destination, level * gain, () => sampleReleaseTails.delete(entry));
    if (entry.tail) sampleReleaseTails.add(entry);
    return entry.tail;
  }

  function playAcoustic(acoustic, when, duration, {
    volume = 1, channel = "player", duck = channel === "player", musical = false,
    backing = false, sampleOffset = 0, live = false, releaseGroup, nextOnset, phraseEnd = false, gainPoints, gainElapsed,
  }) {
    const { zone, family, gain, pitch, legato, outgoingLegato, pulse } = acoustic;
    const start = audioStart(when);
    const pitchRate = family === "tamburo" ? 1 : 2 ** ((pitch - zone.root + zone.tune / 100) / 12);
    const sustained = sustainedSamples.has(family);
    const accordionBass = family === "fisarmonica" && pulse;
    const expression = sustained && live && !pulse ? context.createGain() : null;
    const requested = Number.isFinite(duration) ? Math.max(.006, duration) : Infinity;
    const naturalLength = (zone.sound.buffer.duration - zone.offset) / pitchRate;
    const loop = sustained && !pulse && (zone.loop || (requested > naturalLength ? zone.inferredLoop : null));
    const skip = Number.isFinite(sampleOffset) ? Math.max(0, sampleOffset) : 0;
    let offset = zone.offset + skip * pitchRate;
    if (accordionBass && !skip) offset += Math.min(.024, zone.sound.buffer.duration * .035);
    if (legato && !skip) offset += Math.min(.009, zone.sound.buffer.duration * .04);
    if (loop && offset >= loop.loopEnd) offset = loop.loopStart +
      (offset - loop.loopStart) % (loop.loopEnd - loop.loopStart);
    const available = (zone.sound.buffer.duration - offset) / pitchRate;
    const keyboardDamping = family === "pianoforte" ? .19 : family === "clavicembalo" ? .084 : 0;
    const length = sustained ? Math.min(requested, loop ? Infinity : available) :
      keyboardDamping ? Math.min(available, requested + keyboardDamping) : available;
    if (length <= .005) return null;
    if (articulatedReleases.has(acoustic.timbre) && !pulse) {
      softenPreviousRelease(acoustic.timbre, releaseGroup, backing, start);
    }
    const source = context.createBufferSource();
    source.buffer = zone.sound.buffer;
    source.playbackRate.value = pitchRate;
    if (loop) Object.assign(source, { loop: true, ...loop });
    const destination = backing ? sampleBackingBus : sampleLeadBus;
    const normalization = Math.min(1.7, .45 / Math.max(.05, zone.sound.peak));
    const level = Math.min(volume * gain * zone.gain * normalization, .52 / Math.max(.05, zone.sound.peak));
    const attack = Math.min(skip ? .009 : .004, length * .35);
    const points = [[0, 0], [attack, level]];
    if (Number.isFinite(length)) {
      const damped = keyboardDamping && length < available;
      const releaseFade = accordionBass ? .012 : outgoingLegato ? .009 : .022;
      const fade = Math.min(sustained ? releaseFade : damped ? keyboardDamping : .004, length * .30);
      points.push([length - fade, level * (accordionBass ? .80 : 1)], [length, 0]);
    }
    const color = expression && (family === "violoncello" || family === "fisarmonica") ? context.createBiquadFilter() : null;
    if (color) {
      color.type = "highshelf";
      color.frequency.value = family === "violoncello" ? 1800 : 2400;
      source.connect(color).connect(expression);
    } else if (expression) {
      source.connect(expression);
    }
    const resonances = family === "arpa" ? (backing ? backingHarpVoices : harpVoices) :
      family === "pianoforte" || family === "clavicembalo" ? (backing ? backingKeyVoices : keyVoices) : null;
    if (resonances) makeResonanceRoom(resonances, family === "arpa" ? 8 : 12, start, .030);
    const lead = voice(source, destination, start, points, {
      nodes: color ? [color, expression] : expression ? [expression] : [], writtenDuration: musical ? duration : undefined,
      bufferSlice: { offset }, gainPoints, elapsed: gainElapsed,
    });
    if (resonances) resonances.add(lead);
    duckEnsemble(start, volume, duck);
    if (sustained && zone.release && Number.isFinite(length)) {
      const tail = scheduleAcousticRelease(acoustic, start, start + length, destination, level * (accordionBass ? .55 : 1), {
        releaseGroup, nextOnset, phraseEnd, backing,
      });
      if (tail) lead.layers.push(tail);
    }
    const stop = releaseLead(lead, live, .028, .065, musical ? length : undefined);
    const release = (options = {}) => {
      if (keyboardDamping && !musical && options.natural) {
        lead.endAt(Math.max(context.currentTime, start) + keyboardDamping, keyboardDamping);
        return;
      }
      if (!sustained && options.natural) return;
      if (sustained && zone.release && !Number.isFinite(length) && options.natural && start <= context.currentTime) {
        scheduleAcousticRelease(acoustic, start, context.currentTime + .004, destination, level, {
          releaseGroup, nextOnset, phraseEnd, backing,
        });
      }
      stop(options);
    };
    if (!sustained) release.ringDuration = Math.min(length, Math.max(.005, (zone.sound.audibleEnd - offset) / pitchRate));
    if (expression) {
      release.expression = (amount) => {
        if (!Number.isFinite(amount)) return;
        const pressure = Math.min(1, Math.max(0, amount));
        const now = Math.max(context.currentTime, start);
        expression.gain.setTargetAtTime(.72 + pressure * .56, now, .025);
        color?.gain.setTargetAtTime((pressure - .5) * (family === "violoncello" ? 8 : 5), now, .035);
      };
    }
    return release;
  }

  function harpRingLength(duration, harp, ring = 1) {
    const decay = Number.isFinite(duration) ? Math.min(harp.ring, Math.max(0, duration) * harp.ring) : harp.ring;
    return (.25 + decay) * ring;
  }

  function harpNote(pitch, start, duration, volume, name, {
    destination = harpBus, musical = false, audio = context, waves,
    strike = .5, ring: resonance = 1,
  } = {}) {
    const harp = harps[name];
    const length = harpRingLength(duration, harp, resonance);
    const peak = harp.peak * volume;
    const tone = audio.createOscillator();
    tone.setPeriodicWave(waves?.main ?? leadWaves.get(name));
    tone.frequency.value = frequency(pitch);
    const toneColor = audio.createBiquadFilter();
    toneColor.type = "lowpass";
    toneColor.Q.value = .55;
    toneColor.frequency.setValueAtTime(Math.min(9000, tone.frequency.value * harp.bright * (.85 + .3 * strike)), start);
    toneColor.frequency.exponentialRampToValueAtTime(Math.min(6200, tone.frequency.value * harp.mellow), start + harp.colorDecay);
    tone.connect(toneColor);
    if (audio === context) makeResonanceRoom(harpVoices, 8, start, .035);
    const ring = voice(tone, destination, start,
      [[0, 0], [.008, peak], [.066, peak * harp.body], [length * .65, peak * .17], [length, 0]],
      { nodes: [toneColor], writtenDuration: musical ? duration : undefined, audio });
    const pluck = audio.createOscillator();
    pluck.setPeriodicWave(waves?.strike ?? harpStrikeWaves.get(name));
    pluck.frequency.value = tone.frequency.value;
    pluck.detune.value = 6;
    const pluckLevel = peak * harp.pluck * (.7 + .6 * strike);
    ring.layers.push(voice(pluck, destination, start, [
      [0, 0], [.003, pluckLevel], [harp.pluckLength * .26, pluckLevel * .45], [harp.pluckLength, 0],
    ], { audio }));
    if (audio === context) harpVoices.add(ring);
    const release = () => ring.endAt(audio.currentTime + harp.release, harp.release);
    release.ringDuration = length;
    return release;
  }

  function reed(pitch, length, volume, start, channel, name, {
    upper = false, expressive = false, live = false, musical = false, pulse = false,
    connected = false, outgoingLegato = false, pressure = .5,
    destination = live ? liveReedBus : ocarinaBus, audio = context, waves,
  } = {}) {
    const profile = reeds[name];
    const tone = audio.createOscillator();
    tone.setPeriodicWave((waves ?? reedWaves.get(name))[upper ? "upper" : "main"]);
    tone.frequency.value = frequency(pitch);
    tone.detune.value = upper ? profile.detune : -1.6;
    const color = audio.createBiquadFilter();
    color.type = "lowpass";
    color.Q.value = .56;
    const open = Math.max(profile.minCutoff ?? 1200,
      Math.min(profile.maxCutoff ?? 8200, tone.frequency.value * (upper ? profile.upperOpen : profile.open)));
    const attackTime = upper ? profile.upperAttack : profile.attack;
    const timedReed = musical && !pulse;
    // Keep the body audible in quick phrases and reserve space for each new attack.
    const attack = Math.min(attackTime * (timedReed ? .72 : 1), length * (timedReed ? .23 : .31)) *
      (connected ? .48 : 1);
    const tail = timedReed
      ? Math.min(profile.tail * (outgoingLegato ? .18 : .28), length * (outgoingLegato ? .12 : .18))
      : Math.min(profile.tail * (musical ? .44 : 1), length * .28);
    const body = Math.min(attack + .11, (attack + length - tail) / 2);
    const peak = volume * (upper ? profile.upperLevel : .61);
    // The bright rank arrives as bellows pressure builds, then the tone settles.
    color.frequency.setValueAtTime(open * (connected ? .78 : .53), start);
    color.frequency.exponentialRampToValueAtTime(open, start + attack);
    color.frequency.exponentialRampToValueAtTime(open * .83, start + body);
    tone.connect(color);
    const shape = [[0, 0], [attack, connected ? peak * profile.body : peak], [body, peak * profile.body]];
    if (Number.isFinite(length)) shape.push([length - tail, peak * profile.body], [length, 0]);
    const nodes = [color];
    const range = profile.bellows * (upper ? 1.46 : 1);
    if (expressive) {
      const bellows = audio.createGain();
      bellows.gain.value = 1 + (pressure - .5) * range;
      if (name !== "fisarmonica-noce") color.detune.value = (pressure - .5) * 780;
      color.connect(bellows);
      nodes.push(bellows);
    }
    const lead = voice(tone, destination, start, shape, { nodes, channel, audio });
    if (expressive) {
      const { gain } = nodes.at(-1);
      lead.expression = (amount) => {
        const now = Math.max(audio.currentTime, start);
        gain.setTargetAtTime(1 + (amount - .5) * range, now, .026);
        if (name !== "fisarmonica-noce") color.detune.setTargetAtTime((amount - .5) * 780, now, .035);
      };
    }
    return lead;
  }

  function preparedRecipe({
    pitch, duration, timbre, pulse = false, legato = false, outgoingLegato = false,
    pressure = .5, strike = .5, ring = 1,
  }) {
    if (timbre === "arpa") timbre = "arpa-noce";
    if (timbre === "fisarmonica") timbre = "fisarmonica-noce";
    const harp = Object.hasOwn(harps, timbre);
    if ((!harp && !Object.hasOwn(reeds, timbre)) || !Number.isInteger(pitch) || pitch < 0 || pitch > 127 ||
        !Number.isFinite(duration) || duration <= 0) return null;
    duration = Math.max(.016, Math.round(duration * preparedRate) / preparedRate);
    pressure = harp ? .5 : Math.round(Math.max(0, Math.min(1, Number.isFinite(pressure) ? pressure : .5)) * 100) / 100;
    strike = harp ? Math.round(Math.max(0, Math.min(1, Number.isFinite(strike) ? strike : .5)) * 100) / 100 : .5;
    ring = harp ? Math.round(Math.max(.70, Math.min(1.10, Number.isFinite(ring) ? ring : 1)) * 100) / 100 : 1;
    pulse = !harp && Boolean(pulse);
    legato = !harp && !pulse && Boolean(legato);
    outgoingLegato = !harp && !pulse && Boolean(outgoingLegato);
    const length = harp ? harpRingLength(duration, harps[timbre], ring) : duration;
    const samples = Math.ceil(length * preparedRate);
    if (samples > preparedBatchSamples - preparedPadding * 2) return null;
    const id = [pitch, duration, timbre, pulse, legato, outgoingLegato, pressure, strike, ring].join("/");
    return { id, pitch, duration, timbre, pulse, legato, outgoingLegato, pressure, strike, ring, harp, length, samples };
  }

  function drawPreparedNote(audio, recipe, offset, waveCache) {
    const { pitch, timbre, duration, harp, pressure, strike, ring, pulse, legato, outgoingLegato } = recipe;
    let waves = waveCache.get(timbre);
    if (!waves) {
      const profile = harp ? harps[timbre] : reeds[timbre];
      waves = { main: wave(profile.harmonics, audio) };
      if (harp) waves.strike = wave(profile.strike, audio);
      else waves.upper = wave(profile.upper, audio);
      waveCache.set(timbre, waves);
    }
    const start = offset / preparedRate;
    const destination = audio.destination;
    if (harp) {
      harpNote(pitch, start, duration, 1, timbre, { destination, audio, waves, strike, ring });
    } else {
      const tone = { destination, audio, waves, musical: true, pulse, expressive: !pulse,
        connected: legato, outgoingLegato, pressure };
      reed(pitch, duration, .89, start, undefined, timbre, tone);
      reed(pitch, duration, .89, start, undefined, timbre, { ...tone, upper: true });
    }
  }

  async function renderPreparedNotes(requests, signal) {
    const OfflineAudio = window.OfflineAudioContext ?? window.webkitOfflineAudioContext;
    if (signal?.aborted || !Array.isArray(requests) || requests.length > 2400) return new Map();
    const pitches = new Map();
    for (const request of requests) {
      if (!isSampleTimbre(request?.timbre) || !Number.isInteger(request.pitch)) continue;
      if (!pitches.has(request.timbre)) pitches.set(request.timbre, new Set());
      pitches.get(request.timbre).add(request.pitch);
    }
    await prepareSamples(pitches.keys(), { signal, pitches });
    if (signal?.aborted) return new Map();
    const acoustic = new Map();
    const requestsByKey = new Map();
    const recipes = new Map();
    let totalSamples = 0;
    for (const request of requests) {
      if (request?.key == null) continue;
      if (isSampleTimbre(request.timbre)) {
        const choice = chooseAcoustic(request.pitch, request.timbre, request, acoustic.size);
        if (choice) {
          const clip = Object.freeze(choice);
          validPreparedClips.add(clip);
          acoustic.set(request.key, clip);
        }
        continue;
      }
      const recipe = preparedRecipe(request);
      if (!recipe) continue;
      requestsByKey.set(request.key, recipe.id);
      if (recipes.has(recipe.id)) continue;
      totalSamples += recipe.samples + preparedPadding * 2;
      if (totalSamples > preparedMaximumSamples) return new Map();
      recipes.set(recipe.id, recipe);
    }
    const signature = [...recipes.keys()].sort().join("|");
    const toKeys = (clips) => new Map([...acoustic, ...[...requestsByKey].map(([key, id]) => [key, clips.get(id)])]);
    if (!OfflineAudio || !recipes.size) return acoustic;
    if (preparedCache?.signature === signature) return toKeys(preparedCache.clips);
    const clips = new Map();
    const recipesToRender = [...recipes.values()];
    let index = 0;
    while (index < recipesToRender.length && !signal?.aborted) {
      let samples = preparedPadding;
      const batch = [];
      while (index < recipesToRender.length) {
        const recipe = recipesToRender[index];
        const next = samples + recipe.samples + preparedPadding;
        if (next > preparedBatchSamples) break;
        batch.push({ recipe, offset: samples });
        samples = next;
        index++;
      }
      const audio = new OfflineAudio(1, samples, preparedRate);
      const waveCache = new Map();
      for (const { recipe, offset } of batch) drawPreparedNote(audio, recipe, offset, waveCache);
      const buffer = await audio.startRendering();
      if (signal?.aborted) return new Map();
      for (const { recipe, offset } of batch) {
        const clip = Object.freeze({ ...recipe, buffer, offset: offset / preparedRate });
        validPreparedClips.add(clip);
        clips.set(recipe.id, clip);
      }
    }
    if (signal?.aborted) return new Map();
    preparedCache = { signature, clips };
    return toKeys(clips);
  }

  function prepareNotes(requests, { signal } = {}) {
    const job = preparationQueue.then(() => renderPreparedNotes(requests, signal)).catch(() => new Map());
    preparationQueue = job.then(() => {});
    return job;
  }

  function playPrepared(pitch, when, duration, {
    prepared: clip, sampleOffset = 0, timbre, live = false, pulse = false, volume = 1, channel = "player",
    backing = false, duck = channel === "player",
  }) {
    if (!validPreparedClips.has(clip)) return null;
    if (timbre === "arpa") timbre = "arpa-noce";
    if (timbre === "fisarmonica") timbre = "fisarmonica-noce";
    if (clip.pitch !== pitch || timbre !== clip.timbre || Boolean(pulse) !== clip.pulse) return null;
    const offset = Number.isFinite(sampleOffset) ? Math.max(0, sampleOffset) : 0;
    const available = clip.length - offset;
    const length = clip.harp || !Number.isFinite(duration) ? available : Math.min(duration, available);
    if (length <= .001) return null;
    const start = audioStart(when);
    const source = context.createBufferSource();
    source.buffer = clip.buffer;
    const destination = backing ? ensembleBus : clip.harp ? harpBus : live ? liveReedBus : ocarinaBus;
    const naturalEnd = length >= available - .0001;
    const fade = Math.min(naturalEnd ? .001 : .025, length * .35);
    const attack = Math.min(offset > 0 ? .010 : .001, length * .35);
    const expression = !clip.harp && live && !clip.pulse ? context.createGain() : null;
    const nodes = expression ? [expression] : [];
    if (expression) source.connect(expression);
    if (clip.harp) makeResonanceRoom(harpVoices, 8, start, .035);
    const lead = voice(source, destination, start, [[0, 0], [attack, volume], [length - fade, volume], [length, 0]], {
      nodes, writtenDuration: duration, bufferSlice: { offset: clip.offset + offset, length },
    });
    duckEnsemble(start, volume, duck);
    if (clip.harp) {
      harpVoices.add(lead);
      const fade = harps[clip.timbre].release;
      const release = () => lead.endAt(context.currentTime + fade, fade);
      release.ringDuration = length;
      return release;
    }
    const release = releaseLead(lead, live, .032, .10, length);
    if (expression) {
      const range = reeds[clip.timbre].bellows;
      const recorded = 1 + (clip.pressure - .5) * range;
      release.expression = (amount) => {
        if (!Number.isFinite(amount)) return;
        const pressure = Math.min(1, Math.max(0, amount));
        expression.gain.setTargetAtTime((1 + (pressure - .5) * range) / recorded,
          Math.max(context.currentTime, start), .026);
      };
    }
    return release;
  }

  function noiseStrike(destination, start, length, peak, cutoff, q, automation) {
    const noise = context.createBufferSource();
    noise.buffer = breathBuffer;
    const color = context.createBiquadFilter();
    color.type = "bandpass";
    color.frequency.value = cutoff;
    color.Q.value = q;
    noise.connect(color);
    return voice(noise, destination, start, [[0, 0], [Math.min(.004, length * .25), peak],
      [length * .43, peak * .44], [length, 0]], { nodes: [color], ...automation });
  }

  function keyboardNote(pitch, start, duration, volume, name, live, destination = keyBus, musical = false) {
    const profile = keyboards[name];
    const root = frequency(pitch);
    const resonance = profile.ring * Math.min(1.24, Math.max(.56, (261 / root) ** .26));
    const held = Number.isFinite(duration) ? Math.max(.034, duration) : Infinity;
    const tail = Math.min(resonance, held + profile.release);
    const attack = Math.min(profile.attack, tail * .22);
    const decay = Math.min(profile.decay, tail * .45);
    const bloom = Math.max(decay + .008, tail * profile.bloom);
    const peak = profile.peak * volume;
    makeResonanceRoom(keyVoices, 12, start, .030);

    const tone = context.createOscillator();
    tone.setPeriodicWave(leadWaves.get(name));
    tone.frequency.value = root;
    const color = context.createBiquadFilter();
    color.type = "lowpass";
    color.Q.value = .45;
    color.frequency.setValueAtTime(Math.min(9200, root * profile.bright), start);
    color.frequency.exponentialRampToValueAtTime(Math.min(7800, root * profile.mellow), start + .16);
    tone.connect(color);
    const main = voice(tone, destination, start, [[0, 0], [attack, peak], [decay, peak * profile.body],
      [bloom, peak * .14], [tail, 0]], { nodes: [color], writtenDuration: musical ? duration : undefined });
    // The string's bright partials fade faster than the fundamental. Piano
    // hammers excite a stretched overtone and a more audible soundboard.
    const overtone = context.createOscillator();
    overtone.frequency.value = root * (name === "pianoforte" ? 2.003 : 3.009);
    const overtoneTail = Math.min(tail, name === "pianoforte" ? .69 : .30);
    main.layers.push(voice(overtone, destination, start, [
      [0, 0], [attack + .001, peak * profile.inharmonic],
      [overtoneTail * .38, peak * profile.inharmonic * .36], [overtoneTail, 0],
    ]));
    main.layers.push(noiseStrike(destination, start, name === "pianoforte" ? .032 : .019, peak * profile.wood,
      name === "pianoforte" ? 1580 : 2950, .8));
    keyVoices.add(main);
    return releaseLead(main, live, musical ? Math.min(.035, profile.release) : profile.release,
      profile.release, musical ? held : undefined);
  }

  function celloNote(pitch, start, length, volume, channel, live, legato, destination = ocarinaBus, musical = false) {
    const tone = context.createOscillator();
    const root = frequency(pitch);
    tone.frequency.value = root;
    tone.setPeriodicWave(celloWave);
    const color = context.createBiquadFilter();
    color.type = "lowpass";
    color.Q.value = .64;
    const cutoff = Math.min(4300, Math.max(1100, root * 7.5));
    const attack = Math.min(legato ? .025 : .052, length * .32);
    color.frequency.setValueAtTime(cutoff * .55, start);
    color.frequency.exponentialRampToValueAtTime(cutoff, start + attack);
    tone.connect(color);
    const bow = context.createGain();
    color.connect(bow);
    const peak = volume * .50;
    const release = Math.min(.108, length * .34);
    const body = Math.min(attack + .08, (attack + length - release) / 2);
    const shape = [[0, 0], [attack, peak], [body, peak * .86]];
    if (Number.isFinite(length)) shape.push([length - release, peak * .86], [length, 0]);
    const lead = voice(tone, destination, start, shape, { nodes: [color, bow], channel });
    lead.timbre = "violoncello";
    lead.layers.push(noiseStrike(destination, start, Math.min(legato ? .023 : .079, length),
      peak * (legato ? .12 : .33), Math.min(2400, root * 5), .7));
    if (length > .27) {
      const vibrato = context.createOscillator();
      vibrato.frequency.value = 5.1;
      const movement = [[0, 0], [.12, 0], [Math.min(.31, length - release), 8]];
      if (Number.isFinite(length)) movement.push([length, 0]);
      lead.layers.push(voice(vibrato, tone.detune, start, movement));
    }
    if (!musical) latest.set(channel, lead);
    const stop = releaseLead(lead, live, .043, .115, musical ? length : undefined);
    stop.expression = (amount) => {
      if (!Number.isFinite(amount)) return;
      const pressure = Math.min(1, Math.max(0, amount));
      const now = Math.max(context.currentTime, start);
      bow.gain.setTargetAtTime(.47 + pressure * .95, now, .031);
      color.detune.setTargetAtTime((pressure - .5) * 1000, now, .040);
    };
    return stop;
  }

  function drumNote(pitch, start, volume, { strike, destination = ocarinaBus, automation, live } = {}) {
    const rim = strike ? strike === "rim" : [37, 38, 39, 42].includes(pitch);
    const brush = rim && pitch === 42;
    const peak = volume * (rim ? .415 : .54);
    const duration = rim ? (brush ? .119 : .088) : .282;
    const mode = context.createOscillator();
    const base = rim ? (brush ? 266 : 232) : 113;
    mode.frequency.setValueAtTime(base * (rim ? 1.09 : 1.20), start);
    mode.frequency.exponentialRampToValueAtTime(base, start + duration * .23);
    const main = voice(mode, destination, start, [[0, 0], [.006, peak],
      [duration * .36, peak * .26], [duration, 0]], automation);
    const edge = context.createOscillator();
    edge.frequency.value = base * (rim ? 2.47 : 1.59);
    main.layers.push(voice(edge, destination, start, [[0, 0], [.004, peak * (rim ? .42 : .29)],
      [duration * .27, peak * .08], [duration * .65, 0]], automation));
    main.layers.push(noiseStrike(destination, start, brush ? .107 : rim ? .049 : .087,
      peak * (rim ? 1.06 : .61), brush ? 2680 : rim ? 1690 : 538, rim ? .78 : 1.28, automation));
    // Let a played hit decay. An audition can also cancel a scheduled hit.
    const release = () => {
      if (!live) main.endAt(context.currentTime + .013, .013);
    };
    release.ringDuration = duration;
    return release;
  }

  function flushGraceAttacks(channel) {
    const pending = pendingAttacks.get(channel);
    if (!pending) return;
    clearTimeout(pending.timer);
    pendingAttacks.delete(channel);
    for (const attack of pending.attacks.sort((a, b) => a.order - b.order)) {
      attack.release = playNote(...attack.args);
      if (attack.pressure !== undefined) attack.release.expression?.(attack.pressure);
      if (attack.released) attack.release(attack.releaseOptions);
    }
  }

  function note(pitch, when = context.currentTime, duration, options = {}) {
    if (isSampleTimbre(options.timbre)) {
      const prepared = options.prepared;
      const alternateKey = options.timbre + ":" + pitch;
      const alternate = sampleAlternates.get(alternateKey) ?? 0;
      const acoustic = validPreparedClips.has(prepared) && prepared.acoustic &&
        prepared.timbre === options.timbre && prepared.pitch === pitch ? prepared :
        chooseAcoustic(pitch, options.timbre, options, alternate);
      if (acoustic) {
        sampleAlternates.set(alternateKey, alternate + 1);
        const release = playAcoustic(acoustic, when, duration, options);
        if (release) return release;
      }
      options = { ...options, timbre: OcarinaHeroAcousticSampler.fallback(options.timbre), prepared: undefined };
    }
    if (options.musical) {
      return playPrepared(pitch, when, duration, options) ?? playNote(pitch, when, duration, options);
    }
    const { live, channel = "player", articulation, timbre } = options;
    const percussive = timbre === "arpa" || Object.hasOwn(harps, timbre) ||
      Object.hasOwn(keyboards, timbre) || timbre === "tamburo" || timbre === "tamburo-cornice";
    const grace = live && !percussive ? articulation : undefined;
    let pending = pendingAttacks.get(channel);
    if (pending && (pending.group !== grace?.group || context.currentTime - pending.created > graceTouchWindow)) {
      flushGraceAttacks(channel);
      pending = undefined;
    }
    const length = grace && Number.isFinite(duration)
      ? Math.max(duration, Math.min(.070, grace.space - .012)) : duration;
    const args = [pitch, when, length, options];
    if (!grace || (!pending && grace.waitingFor === undefined)) return playNote(...args);
    if (!pending) {
      pending = {
        group: grace.group, created: context.currentTime, attacks: [],
        timer: setTimeout(() => flushGraceAttacks(channel), graceTouchWindow * 1000),
      };
      pendingAttacks.set(channel, pending);
    }
    const attack = { args, order: grace.order, waitingFor: grace.waitingFor };
    pending.attacks.push(attack);
    if (pending.attacks.every(({ waitingFor }) => waitingFor === undefined ||
        pending.attacks.some(({ order }) => order === waitingFor))) flushGraceAttacks(channel);
    // Only touched notes enter the queue. A missed earlier ornament doesn't
    // invent a pitch or block the touched note beyond this small window.
    const release = (releaseOptions) => {
      if (attack.release) attack.release(releaseOptions);
      else {
        attack.released = true;
        attack.releaseOptions = releaseOptions;
      }
    };
    if (timbre === "violoncello" || timbre === "fisarmonica" || Object.hasOwn(reeds, timbre)) {
      release.expression = (amount) => {
        if (attack.release) attack.release.expression?.(amount);
        else attack.pressure = amount;
      };
    }
    return release;
  }

  function playNote(pitch, when, duration, {
    volume = 1, channel = "player", duck = channel === "player", timbre, live = false, pulse = false, strike, legato, backing = false,
    musical = false, phrase, outgoingLegato,
  } = {}) {
    let start = audioStart(when);
    const destination = backing ? ensembleBus : undefined;
    if (timbre === "arpa") timbre = "arpa-noce";
    if (timbre === "fisarmonica") timbre = "fisarmonica-noce";
    if (Object.hasOwn(harps, timbre)) {
      duckEnsemble(start, volume, duck);
      return harpNote(pitch, start, duration, volume, timbre, { destination, musical });
    }
    if (Object.hasOwn(keyboards, timbre)) {
      duckEnsemble(start, volume, duck);
      return keyboardNote(pitch, start, duration, volume, timbre, live, destination, musical);
    }
    if (timbre === "tamburo" || timbre === "tamburo-cornice") {
      duckEnsemble(start, volume, duck);
      return drumNote(pitch, start, volume, { strike, live, destination });
    }
    const previous = musical ? undefined : latest.get(channel);
    const connectedBow = timbre === "violoncello" && previous?.timbre === timbre;
    if (connectedBow) {
      start = live ? Math.max(start, previous.start + liveAttackGap) : start;
      previous.endAt(start + .037, .037);
    } else if (previous && live) {
      // Touches delivered in the same audio frame each get a brief attack.
      // A short overlap joins the old voice to the next attack without a chord.
      start = Math.max(start, previous.start + liveAttackGap);
      previous.endAt(start + liveCrossfade, liveCrossfade);
    } else {
      previous?.endAt(start);
    }
    duckEnsemble(start, volume, duck);
    const length = duration === undefined ? Infinity : Math.max(live && !musical ? .035 : .016, duration);
    if (timbre === "violoncello") {
      return celloNote(pitch, start, length, volume, channel, live, legato ?? connectedBow, destination, musical);
    }
    if (Object.hasOwn(reeds, timbre)) {
      const expressive = live && !pulse && channel !== "accordion-bass";
      // The bass, treble and a brief handoff of the previous reed can coincide.
      const reedVolume = live ? volume * .89 : volume;
      const tracksBreath = musical && !pulse && phrase != null;
      const previousBreath = tracksBreath ? bellowsPhrases.get(phrase) : undefined;
      const sameBreath = previousBreath && previousBreath.timbre === timbre && previousBreath.end > previousBreath.start &&
        start > previousBreath.start && Math.abs(start - previousBreath.end) <= bellowsConnectionWindow && legato !== false;
      const connected = musical && !pulse &&
        (tracksBreath ? sameBreath && previousBreath.pitch !== pitch : legato === true);
      const pressure = sameBreath ? previousBreath.pressure : .5;
      const breath = tracksBreath ? { pitch, timbre, start, end: start + length, pressure } : null;
      if (breath) bellowsPhrases.set(phrase, breath);
      const tone = { expressive, live, destination, musical, pulse, connected, outgoingLegato, pressure };
      const lead = reed(pitch, length, reedVolume, start, channel, timbre, tone);
      const upper = reed(pitch, length, reedVolume, start, undefined, timbre, { ...tone, upper: true });
      lead.layers.push(upper);
      if (!musical) latest.set(channel, lead);
      const finish = releaseLead(lead, live, .032, .10, musical ? length : undefined);
      const release = breath ? (options = {}) => {
        if (!options.natural) {
          const time = context.currentTime;
          breath.end = Math.min(breath.end, time < start ? time : time + .032);
        }
        finish(options);
      } : finish;
      if (expressive) release.expression = (amount) => {
        if (!Number.isFinite(amount)) return;
        const pressure = Math.min(1, Math.max(0, amount));
        if (breath) breath.pressure = pressure;
        lead.expression(pressure);
        upper.expression(pressure);
      };
      return release;
    }
    const name = Object.hasOwn(ocarinas, timbre) ? timbre : "ocarina-rame";
    const ocarina = ocarinas[name];
    const attack = Math.min(ocarina.attack, length * .31);
    const release = Math.min(.050, length * .32);
    const body = Math.min(attack + .041, (attack + length - release) / 2);
    const peak = ocarina.peak * volume;
    const sustain = peak * ocarina.body;
    const tone = context.createOscillator();
    tone.setPeriodicWave(leadWaves.get(name));
    tone.frequency.value = frequency(pitch);
    tone.detune.setValueAtTime(ocarina.scoop, start);
    tone.detune.linearRampToValueAtTime(0, start + Math.min(length * .62, attack + .016));

    const shape = [[0, 0], [attack, peak], [body, sustain]];
    if (Number.isFinite(length)) shape.push([length - release, sustain], [length, 0]);
    const lead = voice(tone, destination ?? ocarinaBus, start, shape, { channel });
    if (!musical) latest.set(channel, lead);
    if (channel !== "guide" && volume > 0) {
      const [airLevel, airPosition, airLength] = ocarina.air;
      const airEnd = Math.min(airLength, length);
      const airAttack = Math.min(attack, airEnd * .7);
      const airPeak = peak * airLevel * .55;
      const breath = context.createBufferSource();
      breath.buffer = breathBuffer;
      const filter = context.createBiquadFilter();
      filter.type = "bandpass";
      filter.frequency.value = Math.max(760, Math.min(4700, tone.frequency.value * airPosition));
      filter.Q.value = .7;
      breath.connect(filter);
      lead.layers.push(voice(breath, destination ?? ocarinaBus, start,
        [[0, 0], [airAttack * .45, airPeak * .18], [airAttack, airPeak], [airEnd, 0]], { nodes: [filter] }));
    }
    if (channel !== "guide" && length > .42) {
      const oscillator = context.createOscillator();
      oscillator.frequency.value = ocarina.rate;
      const modulation = [[0, 0], [.13, 0], [.34, ocarina.vibrato]];
      if (Number.isFinite(length)) modulation.push([length - release, ocarina.vibrato], [length, 0]);
      lead.layers.push(voice(oscillator, tone.detune, start, modulation));
    }
    return releaseLead(lead, live, .018, .080, musical ? length : undefined);
  }

  function playNamedBacking(entry, profile, gain, start, elapsed, destination) {
    const remaining = entry.duration - elapsed;
    if (remaining <= 0) return;
    const offset = (entry.sampleOffset ?? 0) + elapsed;
    const level = gain * (entry.velocity ?? .8);
    const timbre = profile.sample;
    if (timbre && destination === ensembleBus) {
      const strike = entry.dynamic ?? .5;
      const acoustic = chooseAcoustic(entry.pitch, timbre, { strike, pressure: strike });
      if (acoustic && playAcoustic(acoustic, start, remaining, { volume: level * profile.sampleGain, musical: true, backing: true,
        duck: false, sampleOffset: offset, gainPoints: entry.gainPoints, gainElapsed: elapsed })) return;
    }

    const length = Math.max(.018, remaining);
    const attack = Math.min(offset > 0 ? .008 : profile.attack, length * .31);
    const release = Math.min(profile.release, length * .32);
    const body = Math.min(attack + .075, (attack + length - release) / 2);
    const remainingGain = offset > 0 ? (profile.decay ? Math.exp(-offset / profile.decay) : .81) : 1;
    const peak = level * (profile.modelGain ?? .42) * remainingGain;
    const tail = profile.decay ? profile.sustain * Math.exp(-(length - release - body) / profile.decay) : profile.sustain;
    const tone = context.createOscillator();
    const root = frequency(entry.pitch);
    tone.setPeriodicWave(backingWaves.get(entry.role));
    tone.frequency.value = root;
    const automation = { gainPoints: entry.gainPoints, elapsed };
    const lead = voice(tone, destination, start, [[0, 0], [attack, peak], [body, peak * profile.sustain],
      [length - release, peak * tail], [length, 0]], automation);
    if (profile.bow && length >= .27) {
      const vibrato = context.createOscillator();
      vibrato.frequency.value = profile.bow;
      lead.layers.push(voice(vibrato, tone.detune, start, [[0, 0], [.07, 0], [length * .6, 6], [length, 0]]));
    }
    if (profile.overtone && offset === 0) {
      const bell = context.createOscillator();
      bell.frequency.value = root * profile.overtone;
      const decay = Math.min(length, .21);
      const color = peak * (profile.overtoneGain ?? .25);
      lead.layers.push(voice(bell, destination, start, [[0, 0], [.004, color], [decay * .5, color * .32], [decay, 0]], automation));
    }
  }

  function playEnsembleVoice(entry, gain, start, elapsed, destination = ensembleBus) {
    if (Object.hasOwn(backingProfiles, entry.role)) {
      playNamedBacking(entry, backingProfiles[entry.role], gain, start, elapsed, destination);
      return;
    }
    const length = entry.duration - elapsed;
    if (length < .018 || (elapsed > 0 && ["P", "D"].includes(entry.role))) return;
    const automation = { gainPoints: entry.gainPoints, elapsed };
    if (entry.role === "D") {
      drumNote(entry.pitch, start, gain * (entry.velocity ?? .8), { destination, automation });
      return;
    }
    const reply = entry.role === "R";
    const sustained = reply || entry.role === "S";
    const bass = entry.role === "B";
    const attack = Math.min(sustained ? .056 : bass ? .016 : .008, length * .31);
    const tail = Math.min(sustained ? .15 : .082, length * .32);
    const peak = gain * (entry.velocity ?? .8) * (entry.continued || elapsed > 0 ? .74 : 1);
    const tone = context.createOscillator();
    tone.setPeriodicWave(reply ? responseWave : sustained ? stringWave : bass ? bassWave : pluckWave);
    tone.frequency.value = frequency(entry.pitch);
    const decay = sustained ? .73 : bass ? .46 : .34;
    const body = Math.min(attack + (sustained ? .13 : .055), (attack + length - tail) / 2);
    const shape = [[0, 0], [attack, peak], [
      body, peak * decay],
      [length - tail, peak * decay * (sustained ? .87 : .39)], [length, 0],
    ];
    voice(tone, destination, start, shape, automation);
  }

  function playGoldAccent({ voices }, when = context.currentTime) {
    const level = Math.max(mix.ocarina, mix.base);
    if (!voices?.length || !level) return;
    const start = audioStart(when);
    const gain = .14 * level / Math.sqrt(voices.length);
    for (const entry of voices) playEnsembleVoice(entry, gain, start, 0, clickBus);
  }

  function playBacking({ voices = [], accent = 0, duration, ensemble }, when = context.currentTime, elapsed = 0) {
    const start = audioStart(when);
    if (ensemble) {
      const normalization = 1 / Math.sqrt(Math.max(1, voices.length));
      for (const entry of voices) {
        playEnsembleVoice(entry, .42 * (entry.normalization ?? normalization), start, elapsed);
      }
      return;
    }
    const pluckLevel = .275 / Math.sqrt(Math.max(1, voices.length));
    for (const entry of voices) {
      const length = Math.max(.018, Math.min(.88, entry.duration));
      const attack = Math.min(.007, length * .23);
      const peak = pluckLevel * (entry.velocity ?? .8);
      const tone = context.createOscillator();
      tone.setPeriodicWave(pluckWave);
      tone.frequency.value = frequency(entry.pitch);
      voice(tone, backingBus, start, [[0, 0], [attack, peak], [length * .25, peak * .45], [length, 0]]);
    }
    if (accent > 0) {
      const length = Math.max(.023, Math.min(.135, duration ?? .135));
      const tone = context.createOscillator();
      tone.frequency.setValueAtTime(172, start);
      tone.frequency.exponentialRampToValueAtTime(93, start + Math.min(.061, length));
      voice(tone, backingBus, start, [[0, 0], [.008, .29 * accent], [length, 0]]);
    }
  }

  function click(when = context.currentTime, { accent = false, volume = 1 } = {}) {
    const start = audioStart(when);
    const pulse = context.createOscillator();
    pulse.frequency.setValueAtTime(accent ? 660 : 470, start);
    pulse.frequency.exponentialRampToValueAtTime(accent ? 460 : 350, start + .042);
    voice(pulse, clickBus, start, [[0, 0], [.006, .14 * volume], [.070, 0]]);
  }

  function stop() {
    if (!context) return;
    for (const { timer } of pendingAttacks.values()) clearTimeout(timer);
    pendingAttacks.clear();
    for (const sound of active) sound.endAt(context.currentTime + .018);
    latest.clear();
    bellowsPhrases.clear();
    sampleReleaseTails.clear();
    sampleAlternates.clear();
    harpVoices.clear();
    keyVoices.clear();
    backingHarpVoices.clear();
    backingKeyVoices.clear();
    ensembleBus.gain.cancelScheduledValues(context.currentTime);
    ensembleBus.gain.setTargetAtTime(1, context.currentTime, .02);
  }

  return {
    prepare, prepareSamples, isSampleTimbre, backingSampleTimbre, setSampleMix, prepareNotes, setMix, balancedMix, note, playBacking, playGoldAccent, click, stop,
    get ready() { return context?.state === "running"; },
    get time() { return context?.currentTime ?? 0; },
  };
})();
