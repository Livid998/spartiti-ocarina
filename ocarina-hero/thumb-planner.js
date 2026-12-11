"use strict";

const OcarinaHeroThumbPlanner = (() => {
  const black = new Set([1, 3, 6, 8, 10]);
  const semitone = pitch => (pitch % 12 + 12) % 12;
  const whiteRow = "white";
  const blackRow = "black";
  const rowOf = degree => black.has(degree) ? blackRow : whiteRow;
  const sameTime = (first, second) => Math.abs(first - second) <= .000001;
  const maximumPaths = 16;
  const fingeringPace = .85;

  function geometry(lanes, family) {
    const far = Math.max(1, ...lanes.map(lane => lane.column));
    return new Map(lanes.map(lane => {
      const { id, column, kind } = lane;
      const x = column / far;
      const side = x < .5 ? 0 : x > .5 ? 1 : null;
      const fixed = family === "ocarina" || family === "fisarmonica";
      const hands = fixed ? [id < 3 ? 0 : 1] :
        [0, 1].filter(hand => hand === 0 ? x <= .64 : x >= .36);
      return [id, { ...lane, x, side, hands, y: kind === blackRow ? 1 : 0 }];
    }));
  }

  function pitchGraph(targets) {
    const uses = new Map();
    const transitions = new Map();
    for (const [index, target] of targets.entries()) {
      const degree = semitone(target.pitch);
      uses.set(degree, (uses.get(degree) ?? 0) + 1);
      // Include the second successor as well as the next note: the same thumb
      // frequently handles every other attack in a compact passage.
      for (let nextIndex = index + 1; nextIndex <= index + 2 && nextIndex < targets.length; nextIndex++) {
        const next = targets[nextIndex];
        const nextDegree = semitone(next.pitch);
        const gap = (next.start - target.start) / fingeringPace;
        if (nextDegree === degree || gap > .48 || next.layoutFrom !== target.layoutFrom ||
            next.phrase !== target.phrase && !sameTime(gap, 0)) continue;
        const left = Math.min(degree, nextDegree);
        const right = Math.max(degree, nextDegree);
        const key = left + "/" + right;
        const edge = transitions.get(key) ?? { left, right, pair: 0, quick: 0, second: 0, alternating: 0 };
        if (sameTime(gap, 0)) edge.pair += 1;
        else if (nextIndex === index + 1) {
          edge.quick += Math.max(0, .39 - gap);
          const back = targets[index - 1];
          const returnToFirst = targets[index + 2];
          if (gap < .24 && alternateStep(back, target, nextDegree, gap) &&
              alternateStep(next, returnToFirst, nextDegree, gap, degree)) edge.alternating++;
        }
        else edge.second += Math.max(0, .25 - gap);
        transitions.set(key, edge);
      }
    }
    return { uses, transitions: [...transitions.values()] };
  }

  function alternateStep(before, after, beforeDegree, gap, afterDegree) {
    if (!before || !after || before.compound || after.compound || before.phrase !== after.phrase ||
        before.layoutFrom !== after.layoutFrom || semitone(before.pitch) !== beforeDegree ||
        afterDegree !== undefined && semitone(after.pitch) !== afterDegree) return false;
    const time = (after.start - before.start) / fingeringPace;
    return time >= gap * .67 && time <= gap * 1.5;
  }

  function stablePads(targets, pads) {
    const { uses, transitions } = pitchGraph(targets);
    const byRow = new Map([whiteRow, blackRow].map(row => [row,
      [...pads.values()].filter(pad => pad.kind === row).sort((a, b) => a.column - b.column)]));
    const degrees = [...uses.keys()].sort((a, b) => a - b);
    const degreesByRow = new Map([whiteRow, blackRow].map(row => [row, degrees.filter(degree => rowOf(degree) === row)]));
    const preferred = new Map();
    for (const [row, used] of degreesByRow) {
      const candidates = byRow.get(row);
      used.forEach((degree, index) => {
        const proportion = used.length < 2 ? .5 : index / (used.length - 1);
        preferred.set(degree, candidates[Math.round(proportion * (candidates.length - 1))]);
      });
    }

    function score(layout) {
      let penalty = 0;
      const active = { white: new Set(), black: new Set() };
      for (const degree of degrees) {
        const pad = layout.get(degree);
        const normal = preferred.get(degree);
        penalty += .27 * Math.log2(1 + uses.get(degree)) * Math.abs(pad.column - normal.column);
        active[rowOf(degree)].add(pad.id);
      }
      for (const [row, used] of degreesByRow) {
        penalty += Math.max(0, Math.min(used.length, byRow.get(row).length) - active[row].size) * 1.7;
      }
      for (const { left, right, pair, quick, second, alternating } of transitions) {
        const a = layout.get(left);
        const b = layout.get(right);
        const samePad = a.id === b.id;
        const travel = Math.abs(a.column - b.column) + .75 * Math.abs(a.y - b.y);
        const opposing = a.side !== null && b.side !== null && a.side !== b.side;
        const sharedCentre = a.side === null || b.side === null;
        penalty += pair * (samePad ? 8 : opposing || sharedCentre ? 0 : 3);
        penalty += quick * (samePad ? 10 : opposing ? .15 : sharedCentre ? 1.7 : 3.4 + travel);
        penalty += second * (samePad ? 2.6 : opposing ? .3 : travel * .45);
        penalty += alternating * (samePad ? 12 : opposing ? 0 : sharedCentre ? 1.3 : 4);
      }
      return penalty;
    }

    function improve(layout) {
      let cost = score(layout);
      for (let pass = 0; pass < 9; pass++) {
        let changed = false;
        for (const degree of degrees) {
          let selected = layout.get(degree);
          for (const candidate of byRow.get(rowOf(degree))) {
            if (candidate === selected) continue;
            layout.set(degree, candidate);
            const nextCost = score(layout);
            if (nextCost < cost - .000001) {
              selected = candidate;
              cost = nextCost;
              changed = true;
            }
          }
          layout.set(degree, selected);
        }
        if (!changed) break;
      }
      return { layout, cost };
    }

    let best = improve(new Map(preferred));
    // Alternate starting shapes avoid a same-side solution when both parts of
    // an important motif must move together during the search.
    for (const offset of [1, 2, 3, 4]) {
      const start = new Map(degrees.map((degree, index) => {
        const row = byRow.get(rowOf(degree));
        const normal = row.indexOf(preferred.get(degree));
        return [degree, row[(normal + offset + index % (offset > 2 ? 3 : 1)) % row.length]];
      }));
      const result = improve(start);
      if (result.cost < best.cost) best = result;
    }
    return { primary: best.layout, byRow };
  }

  function cembalo(targets, lanes, speed) {
    const pads = geometry(lanes, "clavicembalo");
    const { primary, byRow } = stablePads(targets, pads);
    const planned = targets.map((note) => ({ ...note, pads: [primary.get(semitone(note.pitch)).id] }));
    const candidates = new Map();
    // Rapid repeated attacks on an outer key may alternate on two contacts.
    // The pitch and the attack pattern stay identical when the motif returns.
    for (let first = 0; first < planned.length;) {
      const start = planned[first];
      let end = first + 1;
      while (planned[end] && !start.compound && !start.hold && !start.pulse &&
          !planned[end].compound && !planned[end].hold && !planned[end].pulse &&
          planned[end].pitch === start.pitch && planned[end].phrase === start.phrase && planned[end].layoutFrom === start.layoutFrom &&
          planned[end].start > planned[end - 1].start && (planned[end].start - planned[end - 1].start) / speed < .16 &&
          targets[end + 1]?.start !== planned[end].start && targets[first - 1]?.start !== start.start &&
          targets[first + 1]?.start !== start.start) end++;
      const base = pads.get(start.pads[0]);
      if (end - first >= 3 && base.hands.length === 1) {
        const alternative = byRow.get(base.kind).filter(pad => pad.side !== base.side && pad.side !== null)
          .sort((a, b) => Math.abs(a.column - base.column) - Math.abs(b.column - base.column))[0];
        if (alternative) for (let index = first + 1; index < end; index += 2) planned[index].pads = [alternative.id];
      }
      first = end;
    }

    for (const [index, note] of planned.entries()) {
      const [id] = note.pads;
      const pad = pads.get(id);
      const others = byRow.get(pad.kind).filter(candidate => candidate.id !== id).sort((a, b) =>
        Math.abs(a.column - pad.column) - Math.abs(b.column - pad.column) || a.id - b.id);
      candidates.set(note.attackId ?? index, [id, ...others.map(candidate => candidate.id)]);
    }
    return { targets: planned, candidates, byPitch: new Map([...primary].map(([degree, pad]) => [degree, pad.id])) };
  }

  function inspect(targets, lanes, speed, family, { mode } = {}) {
    const pads = geometry(lanes, family);
    const hit = mode ?? { release: .19, releaseRatio: .23 };
    let paths = [{ last: [null, null], misses: 0, shortfall: 0, travel: 0 }];

    function compare(a, b) {
      return a.misses - b.misses || a.shortfall - b.shortfall || a.travel - b.travel;
    }

    for (const [index, note] of targets.entries()) {
      for (const id of note.pads ?? []) {
        const pad = pads.get(id);
        if (!pad) continue;
        const possibilities = [];
        const time = note.start / speed;
        const length = (note.end - note.start) / speed;
        const releaseAt = note.hold ? time + length - Math.min(hit.release, length * hit.releaseRatio) : time;
        for (const path of paths) for (const hand of pad.hands) {
          const previous = path.last[hand];
          const other = path.last[1 - hand];
          const current = { index, note, pad, time, releaseAt, hand };
          const distance = previous ? Math.abs(previous.pad.x - pad.x) : 0;
          const rowChange = previous && previous.pad.y !== pad.y;
          const gliding = previous && note.slideFrom !== undefined && note.slideFrom === previous.note.attackId;
          const move = gliding ? .082 + distance * .035 : .105 + distance * .13 + (rowChange ? .028 : 0);
          const delta = previous ? time - previous.releaseAt : Infinity;
          const contact = previous && sameTime(time, previous.time);
          const held = previous?.note.hold && delta < .035;
          const otherSame = other?.pad.id === id && time - other.releaseAt < .047;
          const why = contact ? "simultaneous" : otherSame ? "same-pad" : held ? "hold" : delta < move ? "travel" : null;
          const shortfall = why ? Math.max(.001, move - delta, otherSame ? .047 + other.releaseAt - time : 0) : 0;
          const last = path.last.slice();
          last[hand] = current;
          possibilities.push({ last, misses: path.misses + Number(Boolean(why)), shortfall: path.shortfall + shortfall,
            travel: path.travel + distance + (pad.side !== null && pad.side !== hand ? .12 : 0), current,
            previous: why === "same-pad" ? other : previous,
            why, missingTime: shortfall, parent: path });
        }
        const seen = new Set();
        paths = possibilities.sort(compare).filter(path => {
          const key = path.last.map(contact => contact ? `${contact.index}:${contact.pad.id}` : "").join("|");
          if (seen.has(key)) return false;
          seen.add(key);
          return true;
        }).slice(0, maximumPaths);
      }
    }

    const assignments = [];
    const overloads = [];
    for (let path = paths[0]; path?.current; path = path.parent) {
      const { index, note, pad, time, hand } = path.current;
      assignments.push({ index, attackId: note.attackId, pad: pad.id, time, hand });
      if (path.why) overloads.push({ index, attackId: note.attackId, time, hand, pad: pad.id,
        previousIndex: path.previous?.index, from: path.previous?.note.attackId, fromPad: path.previous?.pad.id,
        reason: path.why, shortfall: path.missingTime });
    }
    return { assignments: assignments.reverse(), overloads: overloads.reverse() };
  }

  return { cembalo, inspect };
})();

if (typeof module === "object") module.exports = OcarinaHeroThumbPlanner;
