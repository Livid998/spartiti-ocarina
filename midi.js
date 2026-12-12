"use strict";

const OcarinaMidi = (() => {
  const PITCH_NAMES = ["Do", "Do♯", "Re", "Re♯", "Mi", "Fa", "Fa♯", "Sol", "Sol♯", "La", "La♯", "Si"];

  function readMidi(buffer, { dynamics = false } = {}) {
    const data = new DataView(buffer);
    const decoder = new TextDecoder();
    let position = 0;
    let end = data.byteLength;

    function requireBytes(count) {
      if (position + count > end) throw new Error("Il MIDI è incompleto o danneggiato.");
    }

    function number(size) {
      requireBytes(size);
      const value = size === 1 ? data.getUint8(position) :
        size === 2 ? data.getUint16(position) : data.getUint32(position);
      position += size;
      return value;
    }

    function readText(length) {
      requireBytes(length);
      const value = decoder.decode(new Uint8Array(buffer, position, length));
      position += length;
      return value;
    }

    function variableLength() {
      let value = 0;
      for (let index = 0; index < 4; index++) {
        const byte = number(1);
        value = value * 128 + (byte & 127);
        if (byte < 128) return value;
      }
      throw new Error("Il MIDI contiene un valore temporale non valido.");
    }

    if (readText(4) !== "MThd") throw new Error("Seleziona un file MIDI standard (.mid o .midi).");
    const headerLength = number(4);
    requireBytes(headerLength);
    if (headerLength < 6) throw new Error("L’intestazione del MIDI è incompleta.");
    const format = number(2);
    const trackCount = number(2);
    const ticksPerBeat = number(2);
    if (format > 1 || !ticksPerBeat || ticksPerBeat & 0x8000) {
      throw new Error("Sono supportati i MIDI di tipo 0 e 1 con tempo misurato in battiti.");
    }
    position = 8 + headerLength;

    const parts = [];
    const tempoChanges = [];
    let meter;
    for (let track = 1; track <= trackCount;) {
      const type = readText(4);
      const length = number(4);
      requireBytes(length);
      const trackEnd = position + length;
      if (type !== "MTrk") {
        position = trackEnd;
        continue;
      }

      end = trackEnd;
      const active = new Map();
      const channels = new Map();
      let trackName = "";
      let tick = 0;
      let runningStatus = 0;
      while (position < end) {
        tick += variableLength();
        let status = number(1);
        if (status < 128) {
          position--;
          status = runningStatus;
        }
        if (status === 0xff) {
          runningStatus = 0;
          const meta = number(1);
          const size = variableLength();
          requireBytes(size);
          if (meta === 3) {
            trackName = readText(size).trim();
          } else if (meta === 0x51 && size === 3) {
            const microseconds = number(2) * 256 + number(1);
            if (microseconds) tempoChanges.push({ tick, microseconds });
          } else if (meta === 0x58 && size === 4 && tick === 0 && !meter) {
            const numerator = number(1);
            const denominatorPower = number(1);
            position += 2;
            if (numerator > 0 && numerator <= 32 && denominatorPower <= 5) {
              meter = [numerator, 2 ** denominatorPower];
            }
          } else {
            position += size;
          }
          if (meta === 0x2f) break;
          continue;
        }
        if (status === 0xf0 || status === 0xf7) {
          runningStatus = 0;
          const size = variableLength();
          requireBytes(size);
          position += size;
          continue;
        }
        if (status < 0x80 || status >= 0xf0) throw new Error("Il MIDI contiene un evento non valido.");
        runningStatus = status;
        const kind = status >> 4;
        const channel = status & 15;
        const pitch = number(1);
        const velocity = kind === 0xc || kind === 0xd ? 0 : number(1);
        if (pitch >= 128 || velocity >= 128) throw new Error("Il MIDI contiene un evento incompleto.");
        if (channel === 9 || (kind !== 8 && kind !== 9)) continue;

        const key = channel * 128 + pitch;
        const starts = active.get(key) ?? [];
        if (kind === 9 && velocity > 0) {
          starts.push({ tick, velocity });
          active.set(key, starts);
          continue;
        }
        if (!starts.length) continue;
        const attack = starts.shift();
        const start = attack.tick;
        if (!starts.length) active.delete(key);
        if (start === tick) continue;
        const notes = channels.get(channel) ?? [];
        notes.push({ pitch, start, end: tick, ...(dynamics ? { velocity: attack.velocity } : {}) });
        channels.set(channel, notes);
      }

      if (active.size) throw new Error(`La traccia ${track} contiene note senza un evento di fine.`);
      for (const [channel, notes] of channels) {
        const name = trackName ? ` · ${trackName}` : "";
        const channelLabel = channels.size > 1 ? ` · Canale ${channel + 1}` : "";
        parts.push({ label: `Traccia ${track}${name}${channelLabel}`, notes });
      }
      track++;
      position = trackEnd;
      end = data.byteLength;
    }

    if (!parts.length) throw new Error("Il MIDI non contiene tracce melodiche riconoscibili.");
    return { ticksPerBeat, parts, tempoChanges, ...(meter ? { meter } : {}) };
  }

  function melodyIntervals(notes) {
    const points = notes.flatMap((note, id) => [
      { tick: note.start, pick: { ...note, id }, id },
      { tick: note.end, pick: null, id },
    ]).sort((a, b) => a.tick - b.tick);
    const active = new Map();
    const intervals = [];
    let last = 0;
    let current = null;
    let polyphonic = false;

    for (let index = 0; index < points.length;) {
      const tick = points[index].tick;
      const previous = intervals.at(-1);
      if (tick > last) {
        if (previous && previous.note === current) previous.end = tick;
        else intervals.push({ note: current, start: last, end: tick });
      }
      while (index < points.length && points[index].tick === tick) {
        const { id, pick } = points[index++];
        if (pick) active.set(id, pick);
        else active.delete(id);
      }

      polyphonic ||= active.size > 1;
      current = null;
      for (const note of active.values()) {
        if (!current || note.pitch > current.pitch ||
          (note.pitch === current.pitch && note.start > current.start)) current = note;
      }
      last = tick;
    }

    return { intervals, polyphonic };
  }

  function toMelody(notes, ticksPerBeat, stepsPerBeat, transpose) {
    const { intervals, polyphonic } = melodyIntervals(notes);
    let omitted = 0;
    let rounded = false;
    const events = [];
    for (const { note, start, end } of intervals) {
      const firstStep = Math.round(start * stepsPerBeat / ticksPerBeat);
      const lastStep = Math.round(end * stepsPerBeat / ticksPerBeat);
      if (firstStep === lastStep) {
        omitted++;
        continue;
      }
      rounded ||= firstStep * ticksPerBeat !== start * stepsPerBeat ||
        lastStep * ticksPerBeat !== end * stepsPerBeat;
      const pitch = note ? note.pitch + transpose : null;
      if (pitch !== null && (pitch < 0 || pitch > 127)) {
        throw new Error("La trasposizione supera l’estensione MIDI.");
      }
      events.push({ pitch, steps: lastStep - firstStep });
    }
    return { events, rounded, omitted, polyphonic };
  }

  function noteName(pitch) {
    if (pitch === null) return "Pausa";
    return PITCH_NAMES[pitch % 12] + (Math.floor(pitch / 12) - 1);
  }

  function voicePlan(events, calibration) {
    const actions = [];
    let pitch = 60;
    let steps = 4;
    let previousRest = false;
    for (const [index, event] of events.entries()) {
      if (index > 0) {
        actions.push("plus");
        if (!calibration.copyPitch || previousRest) pitch = 60;
        if (!calibration.copyLength) steps = 4;
      }

      previousRest = event.pitch === null;
      const pitchChange = previousRest ? 0 : event.pitch - pitch;
      const lengthChange = event.steps - steps;
      actions.push(...Array(Math.abs(pitchChange)).fill(pitchChange > 0 ? "raise" : "lower"));
      actions.push(...Array(Math.abs(lengthChange)).fill(lengthChange > 0 ? "longer" : "shorter"));
      if (previousRest) actions.push("pause");
      else pitch = event.pitch;
      steps = event.steps;
    }
    return actions;
  }

  function demoMidi() {
    const pitches = [64, 64, 65, 67, 67, 65, 64, 62, 60, 60, 62, 64, 64, 62, 62];
    const track = [];
    for (const [index, pitch] of pitches.entries()) {
      const ticks = index === 12 ? 144 : index === 13 ? 48 : index === 14 ? 192 : 96;
      const delta = ticks < 128 ? [ticks] : [0x81, ticks - 128];
      track.push(0, 0x90, pitch, 72, ...delta, 0x80, pitch, 0);
    }
    track.push(0, 0xff, 0x2f, 0);
    return Uint8Array.of(
      77, 84, 104, 100, 0, 0, 0, 6, 0, 0, 0, 1, 0, 96,
      77, 84, 114, 107, 0, 0, 0, track.length,
      ...track
    ).buffer;
  }

  return { readMidi, melodyIntervals, toMelody, noteName, voicePlan, demoMidi };
})();

if (typeof module !== "undefined") module.exports = OcarinaMidi;
