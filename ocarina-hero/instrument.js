"use strict";

const OcarinaHeroInstrument = (() => {
  const ocarinas = {
    "ocarina-rame": { harmonics: [0, 1, .055, .074, .008], attack: .021, peak: .44, body: .84, breath: .027, vibrato: 1.8, rate: 4.2 },
    "ocarina-crepuscolo": { harmonics: [0, 1, .023, .034, .005], attack: .028, peak: .41, body: .87, breath: .039, vibrato: 2.7, rate: 4 },
    "ocarina-salvia": { harmonics: [0, 1, .143, .040, .015], attack: .019, peak: .44, body: .83, breath: .060, vibrato: 2.1, rate: 4.6 },
    "ocarina-primavera": { harmonics: [0, 1, .228, .045, .032, .012], attack: .013, peak: .45, body: .82, breath: .024, vibrato: 2.8, rate: 5.3 },
    "ocarina-ambra": { harmonics: [0, 1, .095, .147, .023], attack: .025, peak: .46, body: .82, breath: .044, vibrato: 2.2, rate: 4.8 },
    "ocarina-granata": { harmonics: [0, 1, .065, .219, .039, .017], attack: .012, peak: .45, body: .81, breath: .031, vibrato: 3.5, rate: 4.3 },
    "ocarina-foglia": { harmonics: [0, 1, .251, .118, .042, .021], attack: .011, peak: .47, body: .80, breath: .033, vibrato: 2.6, rate: 5.1 },
    "ocarina-meridiana": { harmonics: [0, 1, .072, .051, .012], attack: .016, peak: .43, body: .87, breath: .059, vibrato: 4.1, rate: 4.7 },
    "ocarina-brina": { harmonics: [0, 1, .086, .036, .081, .012], attack: .023, peak: .45, body: .86, breath: .048, vibrato: 1.5, rate: 4.1 },
  };
  const harps = {
    "arpa-noce": {
      harmonics: [0, 1, .48, .29, .17, .082, .040, .025],
      peak: .64, body: .52, ring: .98, release: .34, bright: 9, mellow: 2.9, cutoff: 6300,
    },
    "arpa-luna": {
      harmonics: [0, 1, .57, .41, .26, .165, .11, .073, .057, .042],
      peak: .69, body: .54, ring: 1.27, release: .42, bright: 15, mellow: 4.4, cutoff: 8500,
    },
    "arpa-miele": {
      harmonics: [0, 1, .30, .40, .12, .071, .036, .020],
      peak: .64, body: .57, ring: 1.09, release: .37, bright: 10, mellow: 2.5, cutoff: 5900,
    },
  };
  const leadWaves = new Map();
  const balancedMix = Object.freeze({ ocarina: .85, base: .45 });
  const mix = { ...balancedMix };
  const active = new Set();
  const latest = new Map();
  const harpVoices = new Set();
  let context;
  let ocarinaBus;
  let backingBus;
  let ensembleBus;
  let clickBus;
  let reedWave;
  let pluckWave;
  let stringWave;
  let bassWave;
  let breathBuffer;

  function setMix({ ocarina, base }) {
    if (Number.isFinite(ocarina)) mix.ocarina = Math.min(1, Math.max(0, ocarina));
    if (Number.isFinite(base)) mix.base = Math.min(1, Math.max(0, base));
    if (context) {
      ocarinaBus.gain.setTargetAtTime(mix.ocarina, context.currentTime, .02);
      backingBus.gain.setTargetAtTime(mix.base, context.currentTime, .02);
    }
  }

  async function prepare() {
    const Audio = window.AudioContext ?? window.webkitAudioContext;
    if (!Audio) throw new Error("Apri la demo in un browser con supporto per l’audio.");
    if (!context) {
      context = new Audio({ latencyHint: "interactive" });
      const limiter = context.createDynamicsCompressor();
      limiter.threshold.value = -5;
      limiter.knee.value = 6;
      limiter.ratio.value = 12;
      limiter.attack.value = .002;
      limiter.release.value = .10;
      limiter.connect(context.destination);

      ocarinaBus = context.createGain();
      ocarinaBus.gain.value = mix.ocarina;
      ocarinaBus.connect(limiter);
      backingBus = context.createGain();
      backingBus.gain.value = mix.base;
      backingBus.connect(limiter);
      ensembleBus = context.createGain();
      ensembleBus.connect(backingBus);
      clickBus = context.createGain();
      clickBus.connect(limiter);

      for (const [name, profile] of Object.entries({ ...ocarinas, ...harps })) leadWaves.set(name, wave(profile.harmonics));
      reedWave = wave([0, 1, .59, .46, .225, .209, .096, .075, .049]);
      pluckWave = wave([0, 1, .38, .20, .09, .055]);
      stringWave = wave([0, 1, .43, .28, .18, .155, .12, .085, .06]);
      bassWave = wave([0, 1, .66, .35, .15, .06]);
      breathBuffer = context.createBuffer(1, Math.ceil(context.sampleRate * .09), context.sampleRate);
      const noise = breathBuffer.getChannelData(0);
      for (let index = 0; index < noise.length; index++) noise[index] = (Math.random() * 2 - 1) * .85;
    }
    if (context.state !== "running") await context.resume();
  }

  function wave(harmonics) {
    return context.createPeriodicWave(new Float32Array(harmonics.length), Float32Array.from(harmonics));
  }

  function frequency(pitch) {
    return 440 * 2 ** ((pitch - 69) / 12);
  }

  function audioStart(when) {
    return Math.max(when, context.currentTime + .004);
  }

  // All voices share the context clock and the same cancellation path, including
  // backing notes queued ahead of a pause or the end of a phrase.
  function voice(source, bus, start, points, { nodes = [], channel } = {}) {
    const envelope = context.createGain();
    const gain = envelope.gain;
    let end = points.at(-1)[1] === 0 ? start + points.at(-1)[0] : Infinity;
    let cutAt = Infinity;
    let cutLevel = 0;
    (nodes.at(-1) ?? source).connect(envelope).connect(bus);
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

    function endAt(when) {
      for (const layer of current.layers) layer.endAt(when);
      const now = context.currentTime;
      const stopAt = Math.max(now, when);
      if (stopAt >= end) return;
      if (stopAt > start) {
        const fadeAt = Math.max(now, start, stopAt - .020);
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

    const current = { endAt, layers: [] };
    active.add(current);
    source.onended = () => {
      active.delete(current);
      harpVoices.delete(current);
      source.disconnect();
      for (const node of nodes) node.disconnect();
      envelope.disconnect();
      if (latest.get(channel) === current) latest.delete(channel);
    };
    source.start(start);
    if (Number.isFinite(end)) source.stop(end);
    return current;
  }

  function duckEnsemble(start, volume, channel) {
    if (channel !== "player" || volume <= 0 || mix.ocarina <= 0) return;
    const gain = ensembleBus.gain;
    gain.cancelScheduledValues(start);
    gain.setTargetAtTime(.90, start, .019);
    gain.setTargetAtTime(1, start + .075, .095);
  }

  function harpNote(pitch, start, duration, volume, name) {
    const harp = harps[name];
    const length = Number.isFinite(duration) ? .25 + Math.min(harp.ring, Math.max(0, duration) * harp.ring) : .25 + harp.ring;
    const peak = harp.peak * volume;
    const tone = context.createOscillator();
    tone.setPeriodicWave(leadWaves.get(name));
    tone.frequency.value = frequency(pitch);
    const toneColor = context.createBiquadFilter();
    toneColor.type = "lowpass";
    toneColor.Q.value = .55;
    toneColor.frequency.setValueAtTime(Math.min(harp.cutoff, tone.frequency.value * harp.bright), start);
    toneColor.frequency.exponentialRampToValueAtTime(Math.min(harp.cutoff * .55, tone.frequency.value * harp.mellow), start + .12);
    tone.connect(toneColor);
    if (harpVoices.size >= 8) {
      const oldest = harpVoices.values().next().value;
      oldest.endAt(start + .035);
      harpVoices.delete(oldest);
    }
    const ring = voice(tone, ocarinaBus, start,
      [[0, 0], [.006, peak], [.071, peak * harp.body], [length * .63, peak * .10], [length, 0]],
      { nodes: [toneColor] });
    harpVoices.add(ring);
    return () => ring.endAt(context.currentTime + harp.release);
  }

  function reed(pitch, detune, length, volume, start, channel) {
    const tone = context.createOscillator();
    tone.setPeriodicWave(reedWave);
    tone.frequency.value = frequency(pitch);
    tone.detune.value = detune;
    const color = context.createBiquadFilter();
    color.type = "lowpass";
    color.frequency.value = Math.max(1500, Math.min(5200, tone.frequency.value * 7.5));
    color.Q.value = .56;
    tone.connect(color);
    const attack = Math.min(.027, length * .31);
    const body = Math.min(attack + .090, length * .68);
    const shape = [[0, 0], [attack, volume], [body, volume * .86]];
    if (Number.isFinite(length)) shape.push([length - Math.min(.064, length * .32), volume * .86], [length, 0]);
    return voice(tone, ocarinaBus, start, shape, { nodes: [color], channel });
  }

  function note(pitch, when = context.currentTime, duration, { volume = 1, channel = "player", timbre } = {}) {
    const start = audioStart(when);
    duckEnsemble(start, volume, channel);
    if (timbre === "arpa") timbre = "arpa-noce";
    if (Object.hasOwn(harps, timbre)) return harpNote(pitch, start, duration, volume, timbre);
    latest.get(channel)?.endAt(start);
    const length = duration === undefined ? Infinity : Math.max(.016, duration);
    if (timbre === "fisarmonica" || timbre === "fisarmonica-noce") {
      const lead = reed(pitch, -3.7, length, .39 * volume, start, channel);
      lead.layers.push(reed(pitch, 5.2, length, .245 * volume, start));
      latest.set(channel, lead);
      return () => lead.endAt(context.currentTime + .042);
    }
    const name = Object.hasOwn(ocarinas, timbre) ? timbre : "ocarina-rame";
    const ocarina = ocarinas[name];
    const attack = Math.min(ocarina.attack, length * .31);
    const release = Math.min(.050, length * .32);
    const body = Math.min(attack + .052, length - release);
    const peak = ocarina.peak * volume;
    const sustain = peak * ocarina.body;
    const tone = context.createOscillator();
    tone.setPeriodicWave(leadWaves.get(name));
    tone.frequency.value = frequency(pitch);

    const shape = [[0, 0], [attack, peak], [body, sustain]];
    if (Number.isFinite(length)) shape.push([length - release, sustain], [length, 0]);
    const lead = voice(tone, ocarinaBus, start, shape, { channel });
    latest.set(channel, lead);
    if (channel !== "guide" && length > .05 && volume > 0) {
      const breath = context.createBufferSource();
      breath.buffer = breathBuffer;
      const filter = context.createBiquadFilter();
      filter.type = "bandpass";
      filter.frequency.value = Math.max(820, Math.min(2600, tone.frequency.value * 2.45));
      filter.Q.value = .9;
      breath.connect(filter);
      lead.layers.push(voice(breath, ocarinaBus, start,
        [[0, 0], [attack, peak * ocarina.breath], [Math.min(.070, length), 0]], { nodes: [filter] }));
    }
    if (channel !== "guide" && length > .42) {
      const oscillator = context.createOscillator();
      oscillator.frequency.value = ocarina.rate;
      const modulation = [[0, 0], [.13, 0], [.34, ocarina.vibrato]];
      if (Number.isFinite(length)) modulation.push([length - release, ocarina.vibrato], [length, 0]);
      lead.layers.push(voice(oscillator, tone.detune, start, modulation));
    }
    return () => lead.endAt(context.currentTime + .025);
  }

  function playEnsembleVoice(entry, gain, start, elapsed) {
    const length = entry.duration - elapsed;
    if (length < .018 || (elapsed > 0 && entry.role === "P")) return;
    const sustained = entry.role === "S";
    const bass = entry.role === "B";
    const attack = Math.min(sustained ? .056 : bass ? .016 : .008, length * .31);
    const tail = Math.min(sustained ? .15 : .082, length * .32);
    const peak = gain * (entry.velocity ?? .8) * (entry.continued || elapsed > 0 ? .74 : 1);
    const tone = context.createOscillator();
    tone.setPeriodicWave(sustained ? stringWave : bass ? bassWave : pluckWave);
    tone.frequency.value = frequency(entry.pitch);
    const decay = sustained ? .73 : bass ? .46 : .34;
    const body = Math.min(attack + (sustained ? .13 : .055), (attack + length - tail) / 2);
    const shape = [[0, 0], [attack, peak], [
      body, peak * decay],
      [length - tail, peak * decay * (sustained ? .87 : .39)], [length, 0],
    ];
    voice(tone, ensembleBus, start, shape);
  }

  function playBacking({ voices = [], accent = 0, duration, ensemble }, when = context.currentTime, elapsed = 0) {
    const start = audioStart(when);
    if (ensemble) {
      const gain = .42 / Math.sqrt(Math.max(1, voices.length));
      for (const entry of voices) playEnsembleVoice(entry, gain, start, elapsed);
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
    for (const sound of active) sound.endAt(context.currentTime + .018);
    latest.clear();
    harpVoices.clear();
    ensembleBus.gain.cancelScheduledValues(context.currentTime);
    ensembleBus.gain.setTargetAtTime(1, context.currentTime, .02);
  }

  return {
    prepare, setMix, balancedMix, note, playBacking, click, stop,
    get time() { return context?.currentTime ?? 0; },
  };
})();
