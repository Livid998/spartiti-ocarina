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
  };
  const leadWaves = new Map();
  const harpStrikeWaves = new Map();
  const balancedMix = Object.freeze({ ocarina: .85, base: .45 });
  const mix = { ...balancedMix };
  const active = new Set();
  const latest = new Map();
  const pendingAttacks = new Map();
  const harpVoices = new Set();
  const liveAttackGap = .024;
  const liveCrossfade = .009;
  const graceTouchWindow = .022;
  let context;
  let ocarinaBus;
  let harpBus;
  let liveReedBus;
  let backingBus;
  let ensembleBus;
  let clickBus;
  let reedWave;
  let reedUpperWave;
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
      limiter.threshold.value = -6;
      limiter.knee.value = 6;
      limiter.ratio.value = 12;
      limiter.attack.value = .002;
      limiter.release.value = .10;
      limiter.connect(context.destination);

      ocarinaBus = context.createGain();
      ocarinaBus.gain.value = mix.ocarina;
      ocarinaBus.connect(limiter);
      harpBus = context.createWaveShaper();
      harpBus.curve = softHeadroom(.52, .26);
      harpBus.oversample = "2x";
      harpBus.connect(ocarinaBus);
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

      for (const [name, profile] of Object.entries({ ...ocarinas, ...harps })) leadWaves.set(name, wave(profile.harmonics));
      for (const [name, profile] of Object.entries(harps)) harpStrikeWaves.set(name, wave(profile.strike));
      reedWave = wave([0, 1, .46, .64, .29, .38, .14, .21, .075, .102]);
      reedUpperWave = wave([0, .43, 1, .28, .52, .185, .37, .12, .22]);
      pluckWave = wave([0, 1, .38, .20, .09, .055]);
      stringWave = wave([0, 1, .43, .28, .18, .155, .12, .085, .06]);
      bassWave = wave([0, 1, .66, .35, .15, .06]);
      breathBuffer = context.createBuffer(1, Math.ceil(context.sampleRate * .115), context.sampleRate);
      const noise = breathBuffer.getChannelData(0);
      for (let index = 0; index < noise.length; index++) noise[index] = (Math.random() * 2 - 1) * .85;
    }
    if (context.state !== "running") await context.resume();
  }

  function wave(harmonics) {
    return context.createPeriodicWave(new Float32Array(harmonics.length), Float32Array.from(harmonics));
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

    function endAt(when, fade = .020) {
      for (const layer of current.layers) layer.endAt(when, fade);
      const now = context.currentTime;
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

    const current = { start, endAt, layers: [] };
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

  function releaseLead(lead, live, shortFade, naturalFade) {
    return ({ natural = false } = {}) => {
      const fade = natural ? naturalFade : shortFade;
      const minimum = live ? lead.start + liveAttackGap : 0;
      lead.endAt(Math.max(context.currentTime, minimum) + fade, fade);
    };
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
    toneColor.frequency.setValueAtTime(Math.min(9000, tone.frequency.value * harp.bright), start);
    toneColor.frequency.exponentialRampToValueAtTime(Math.min(6200, tone.frequency.value * harp.mellow), start + harp.colorDecay);
    tone.connect(toneColor);
    if (harpVoices.size >= 8) {
      const oldest = harpVoices.values().next().value;
      oldest.endAt(start + .035);
      harpVoices.delete(oldest);
    }
    const ring = voice(tone, harpBus, start,
      [[0, 0], [.008, peak], [.066, peak * harp.body], [length * .65, peak * .17], [length, 0]],
      { nodes: [toneColor] });
    const strike = context.createOscillator();
    strike.setPeriodicWave(harpStrikeWaves.get(name));
    strike.frequency.value = tone.frequency.value;
    strike.detune.value = 6;
    ring.layers.push(voice(strike, harpBus, start, [
      [0, 0], [.003, peak * harp.pluck], [harp.pluckLength * .26, peak * harp.pluck * .45], [harp.pluckLength, 0],
    ]));
    harpVoices.add(ring);
    const release = () => ring.endAt(context.currentTime + harp.release, harp.release);
    release.ringDuration = length;
    return release;
  }

  function reed(pitch, length, volume, start, channel, { upper = false, expressive = false, live = false } = {}) {
    const tone = context.createOscillator();
    tone.setPeriodicWave(upper ? reedUpperWave : reedWave);
    tone.frequency.value = frequency(pitch);
    tone.detune.value = upper ? 8.5 : -1.6;
    const color = context.createBiquadFilter();
    color.type = "lowpass";
    color.Q.value = .56;
    const open = Math.max(1700, Math.min(6500, tone.frequency.value * (upper ? 9 : 6.5)));
    const attack = Math.min(upper ? .035 : .017, length * .31);
    const tail = Math.min(.067, length * .28);
    const body = Math.min(attack + .11, (attack + length - tail) / 2);
    const peak = volume * (upper ? .215 : .61);
    // The bright rank arrives as bellows pressure builds, then the tone settles.
    color.frequency.setValueAtTime(open * .53, start);
    color.frequency.exponentialRampToValueAtTime(open, start + attack);
    color.frequency.exponentialRampToValueAtTime(open * .83, start + body);
    tone.connect(color);
    const shape = [[0, 0], [attack, peak], [body, peak * .88]];
    if (Number.isFinite(length)) shape.push([length - tail, peak * .88], [length, 0]);
    const nodes = [color];
    if (expressive) {
      const bellows = context.createGain();
      color.connect(bellows);
      nodes.push(bellows);
    }
    const lead = voice(tone, live ? liveReedBus : ocarinaBus, start, shape, { nodes, channel });
    if (expressive) {
      const { gain } = nodes.at(-1);
      const range = upper ? .64 : .44;
      lead.expression = (amount) => gain.setTargetAtTime(1 + (amount - .5) * range,
        Math.max(context.currentTime, start), .026);
    }
    return lead;
  }

  function flushGraceAttacks(channel) {
    const pending = pendingAttacks.get(channel);
    if (!pending) return;
    clearTimeout(pending.timer);
    pendingAttacks.delete(channel);
    for (const attack of pending.attacks.sort((a, b) => a.order - b.order)) {
      if (!attack.cancelled) attack.release = playNote(...attack.args);
    }
  }

  function note(pitch, when = context.currentTime, duration, options = {}) {
    const { live, channel = "player", articulation, timbre } = options;
    const grace = live && timbre !== "arpa" && !Object.hasOwn(harps, timbre) ? articulation : undefined;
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
    return (releaseOptions) => {
      if (attack.release) attack.release(releaseOptions);
      else attack.cancelled = true;
    };
  }

  function playNote(pitch, when, duration, { volume = 1, channel = "player", timbre, live = false }) {
    let start = audioStart(when);
    if (timbre === "arpa") timbre = "arpa-noce";
    if (Object.hasOwn(harps, timbre)) {
      duckEnsemble(start, volume, channel);
      return harpNote(pitch, start, duration, volume, timbre);
    }
    const previous = latest.get(channel);
    if (previous && live) {
      // Touches delivered in the same audio frame each get a brief attack.
      // A short overlap joins the old voice to the next attack without a chord.
      start = Math.max(start, previous.start + liveAttackGap);
      previous.endAt(start + liveCrossfade, liveCrossfade);
    } else {
      previous?.endAt(start);
    }
    duckEnsemble(start, volume, channel);
    const length = duration === undefined ? Infinity : Math.max(live ? .035 : .016, duration);
    if (timbre === "fisarmonica" || timbre === "fisarmonica-noce") {
      const expressive = live && channel !== "accordion-bass";
      // The bass, treble and a brief handoff of the previous reed can coincide.
      const reedVolume = live ? volume * .89 : volume;
      const lead = reed(pitch, length, reedVolume, start, channel, { expressive, live });
      const upper = reed(pitch, length, reedVolume, start, undefined, { upper: true, expressive, live });
      lead.layers.push(upper);
      latest.set(channel, lead);
      const release = releaseLead(lead, live, .032, .10);
      if (expressive) release.expression = (amount) => {
        if (!Number.isFinite(amount)) return;
        const pressure = Math.min(1, Math.max(0, amount));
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
    const lead = voice(tone, ocarinaBus, start, shape, { channel });
    latest.set(channel, lead);
    if (channel !== "guide" && volume > 0) {
      const [airLevel, airPosition, airLength] = ocarina.air;
      const breath = context.createBufferSource();
      breath.buffer = breathBuffer;
      const filter = context.createBiquadFilter();
      filter.type = "bandpass";
      filter.frequency.value = Math.max(760, Math.min(4700, tone.frequency.value * airPosition));
      filter.Q.value = .7;
      breath.connect(filter);
      lead.layers.push(voice(breath, ocarinaBus, start,
        [[0, 0], [Math.min(attack * .5, .012), peak * airLevel], [Math.min(airLength, length), 0]], { nodes: [filter] }));
    }
    if (channel !== "guide" && length > .42) {
      const oscillator = context.createOscillator();
      oscillator.frequency.value = ocarina.rate;
      const modulation = [[0, 0], [.13, 0], [.34, ocarina.vibrato]];
      if (Number.isFinite(length)) modulation.push([length - release, ocarina.vibrato], [length, 0]);
      lead.layers.push(voice(oscillator, tone.detune, start, modulation));
    }
    return releaseLead(lead, live, .018, .080);
  }

  function playEnsembleVoice(entry, gain, start, elapsed, destination = ensembleBus) {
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
    voice(tone, destination, start, shape);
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
    for (const { timer } of pendingAttacks.values()) clearTimeout(timer);
    pendingAttacks.clear();
    for (const sound of active) sound.endAt(context.currentTime + .018);
    latest.clear();
    harpVoices.clear();
    ensembleBus.gain.cancelScheduledValues(context.currentTime);
    ensembleBus.gain.setTargetAtTime(1, context.currentTime, .02);
  }

  return {
    prepare, setMix, balancedMix, note, playBacking, playGoldAccent, click, stop,
    get time() { return context?.currentTime ?? 0; },
  };
})();
