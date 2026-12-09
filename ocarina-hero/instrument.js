"use strict";

const OcarinaHeroInstrument = (() => {
  const LEVEL = 0.18;
  const active = new Set();
  let context;
  let latest;

  async function prepare() {
    const Audio = window.AudioContext ?? window.webkitAudioContext;
    if (!Audio) throw new Error("Apri la demo in un browser con supporto per l’audio.");
    if (!context) {
      context = new Audio({ latencyHint: "interactive" });
    }
    if (context.state !== "running") await context.resume();
  }

  function note(pitch, when = context.currentTime, duration) {
    const start = Math.max(when, context.currentTime + .004);
    latest?.endAt(start);

    const source = context.createOscillator();
    const envelope = context.createGain();
    const frequency = 440 * 2 ** ((pitch - 69) / 12);
    const length = duration === undefined ? Infinity : Math.max(.02, duration);
    const attack = Math.min(.025, length * .25);
    const decay = length * .9;
    let end = start + length;

    // Same sine tone and envelope as the MIDI converter's preview.
    source.type = "sine";
    source.frequency.value = frequency;
    source.connect(envelope).connect(context.destination);
    envelope.gain.setValueAtTime(0, start);
    envelope.gain.linearRampToValueAtTime(LEVEL, start + attack);
    if (Number.isFinite(length)) envelope.gain.linearRampToValueAtTime(0, start + decay);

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
        const level = age < attack ? LEVEL * age / attack
          : Number.isFinite(decay) ? LEVEL * Math.max(0, (decay - age) / (decay - attack))
          : LEVEL;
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
    if (Number.isFinite(length)) source.stop(end);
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
