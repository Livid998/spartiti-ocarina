"use strict";

const OcarinaHeroInstrument = (() => {
  const attack = 0.018;
  const strength = 0.74;
  const active = new Set();
  let context;
  let output;
  let readyBank;
  let samples;

  async function prepare() {
    const Audio = window.AudioContext ?? window.webkitAudioContext;
    if (!Audio) throw new Error("Apri la demo in un browser con supporto per l’audio.");
    if (!context) {
      context = new Audio({ latencyHint: "interactive" });
      output = context.createDynamicsCompressor();
      output.threshold.value = -17;
      output.ratio.value = 3;
      output.connect(context.destination);
    }

    const resumed = context.state === "running" ? Promise.resolve() : context.resume();
    readyBank ??= Promise.all(OcarinaHeroSamples.map(async ({ pitch, loopStart, loopEnd, wave }) => {
      const bytes = Uint8Array.from(atob(wave), (character) => character.charCodeAt(0));
      const buffer = await context.decodeAudioData(bytes.buffer);
      return { pitch, loopStart, loopEnd, buffer };
    })).then((decoded) => {
      samples = decoded;
    }).catch((error) => {
      readyBank = null;
      throw error;
    });

    await Promise.all([resumed, readyBank]);
  }

  function note(pitch, when = context.currentTime, duration) {
    const sample = samples.reduce((best, item) =>
      Math.abs(item.pitch - pitch) < Math.abs(best.pitch - pitch) ? item : best
    );
    const source = context.createBufferSource();
    const envelope = context.createGain();
    const start = Math.max(when, context.currentTime);
    let releaseAt = Infinity;
    source.buffer = sample.buffer;
    source.playbackRate.value = 2 ** ((pitch - sample.pitch) / 12);
    source.loop = true;
    source.loopStart = sample.loopStart;
    source.loopEnd = sample.loopEnd;
    source.connect(envelope).connect(output);
    envelope.gain.setValueAtTime(0, start);
    envelope.gain.linearRampToValueAtTime(strength, start + attack);

    function release(at = context.currentTime, fade = 0.085) {
      const time = Math.max(at, context.currentTime);
      if (time >= releaseAt) return;
      releaseAt = time;
      const level = strength * Math.min(1, Math.max(0, (time - start) / attack));
      if (context.state === "running" && releaseAt >= start && typeof envelope.gain.cancelAndHoldAtTime === "function") {
        envelope.gain.cancelAndHoldAtTime(time);
      } else {
        envelope.gain.cancelScheduledValues(time);
        envelope.gain.setValueAtTime(level, time);
      }
      envelope.gain.linearRampToValueAtTime(0, time + fade);
      source.stop(time + fade + 0.005);
    }

    active.add(release);
    source.onended = () => {
      active.delete(release);
      source.disconnect();
      envelope.disconnect();
    };
    source.start(start);
    if (duration !== undefined) release(start + Math.max(.02, duration));
    return release;
  }

  function stop() {
    for (const release of active) release(context.currentTime, 0.015);
  }

  return {
    prepare, note, stop,
    get time() { return context?.currentTime ?? 0; },
  };
})();
