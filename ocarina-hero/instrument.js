"use strict";

const OcarinaHeroInstrument = (() => {
  const ATTACK = 0.016;
  const SETTLE = 0.11;
  const PEAK = 0.39;
  const BODY = 0.32;
  const active = new Set();
  let context;
  let wave;
  let latest;

  async function prepare() {
    const Audio = window.AudioContext ?? window.webkitAudioContext;
    if (!Audio) throw new Error("Apri la demo in un browser con supporto per l’audio.");
    if (!context) {
      context = new Audio({ latencyHint: "interactive" });
      // One rounded oscillator, with enough upper harmonics to stay clear on phone speakers.
      const harmonics = Float32Array.of(0, 1, .128, .082, .026, .019, .008);
      wave = context.createPeriodicWave(new Float32Array(harmonics.length), harmonics);
    }
    if (context.state !== "running") await context.resume();
  }

  function note(pitch, when = context.currentTime, duration) {
    const start = Math.max(when, context.currentTime + 0.009);
    latest?.endAt(start);

    const source = context.createOscillator();
    const envelope = context.createGain();
    const frequency = 440 * 2 ** ((pitch - 69) / 12);
    let end = Infinity;

    source.setPeriodicWave(wave);
    source.frequency.value = frequency;
    source.detune.setValueAtTime(-5, start);
    source.detune.linearRampToValueAtTime(0, start + .027);
    source.connect(envelope).connect(context.destination);
    envelope.gain.setValueAtTime(0, start);
    envelope.gain.linearRampToValueAtTime(PEAK, start + ATTACK);
    envelope.gain.linearRampToValueAtTime(BODY, start + SETTLE);

    function endAt(when) {
      const now = context.currentTime;
      const stopAt = Math.max(now, when);
      if (stopAt >= end) return;
      end = stopAt;
      if (stopAt <= start) {
        source.stop(stopAt);
        return;
      }

      const fadeAt = Math.max(now, start, stopAt - .019);
      const gain = envelope.gain;
      if (typeof gain.cancelAndHoldAtTime === "function") {
        gain.cancelAndHoldAtTime(fadeAt);
      } else {
        const age = fadeAt - start;
        const level = age < ATTACK ? PEAK * age / ATTACK
          : age < SETTLE ? PEAK + (BODY - PEAK) * (age - ATTACK) / (SETTLE - ATTACK)
          : BODY;
        gain.cancelScheduledValues(fadeAt);
        gain.setValueAtTime(level, fadeAt);
      }
      gain.linearRampToValueAtTime(0, stopAt);
      source.stop(stopAt);
    }

    const voice = { endAt };
    latest = voice;
    active.add(voice);
    source.onended = () => {
      if (latest === voice) latest = null;
      active.delete(voice);
      source.disconnect();
      envelope.disconnect();
    };
    source.start(start);
    if (duration !== undefined) endAt(start + Math.max(.025, duration));
    return () => endAt(context.currentTime + .025);
  }

  function stop() {
    if (!context) return;
    for (const voice of active) voice.endAt(context.currentTime + .012);
    latest = null;
  }

  return {
    prepare, note, stop,
    get time() { return context?.currentTime ?? 0; },
  };
})();
