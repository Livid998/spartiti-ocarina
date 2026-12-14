"use strict";

const OcarinaHeroEnsembleHUD = (() => {
  const gestures = {
    ocarina: "Tocca e tieni le note lunghe",
    arpa: "Scorri sulle sette corde",
    fisarmonica: "Bassi a sinistra, melodia a destra",
    tamburo: "Alterna bordo e tocco",
    clavicembalo: "Arpeggi e accordi a due mani",
    violoncello: "Tieni la corda, poi cambia arco al segnale",
    pianoforte: "Lascia risuonare gli accordi",
  };
  const edge = .00001;
  const switchDuration = .75;

  function firstAfter(list, value, read) {
    let first = 0;
    let last = list.length;
    while (first < last) {
      const middle = Math.floor((first + last) / 2);
      if (read(list[middle]) <= value) first = middle + 1;
      else last = middle;
    }
    return first;
  }

  function beatsUntil(position, ending, beat, beats) {
    const downbeat = firstAfter(beats, ending + edge, Number) - 1;
    if (downbeat >= 2 && Math.abs(beats[downbeat] - ending) <= edge) {
      if (position >= beats[downbeat - 1] - edge) return 1;
      if (position >= beats[downbeat - 2] - edge) return 2;
      return 0;
    }
    const remaining = beat > 0 ? Math.ceil((ending - position - edge) / beat) : 0;
    return remaining === 1 || remaining === 2 ? remaining : 0;
  }

  function create(element, { labelFor, iconFor }) {
    const template = element.ownerDocument.getElementById("ensemble-hud-template");
    element.replaceChildren(template.content.cloneNode(true));
    const currentIcon = element.querySelector("[data-ensemble-current]");
    const nextIcon = element.querySelector("[data-ensemble-next]");
    const arrow = element.querySelector("[data-ensemble-arrow]");
    const title = element.querySelector("[data-ensemble-title]");
    const detail = element.querySelector("[data-ensemble-detail]");
    const announcement = element.querySelector("[data-ensemble-announcement]");
    let lineup = [];
    let lastSections;
    let lastState;
    let lastAnnouncement = "";

    function render({ sections, position, beat, beats = [], entrance, visible }) {
      const index = Math.max(0, firstAfter(sections, position + edge, ({ start }) => start) - 1);
      const current = sections[index]?.family ?? null;
      if (!visible || !current) {
        if (!element.hidden) element.hidden = true;
        lastState = undefined;
        if (lastAnnouncement) {
          lastAnnouncement = "";
          announcement.textContent = "";
        }
        return current;
      }

      if (sections !== lastSections) {
        lineup = [...new Set(sections.map(({ family }) => family))];
        lastSections = sections;
      }
      const next = sections[index + 1];
      const upcoming = next ? beatsUntil(position, next.start, beat, beats) : 0;
      const changed = index > 0 && position - sections[index].start < switchDuration;
      const phase = entrance && lineup.length > 1 ? "entrance" : changed ? "change" : upcoming ? "next" : "active";
      const second = phase === "entrance" ? lineup.find((family) => family !== current) : phase === "next" ? next.family : "";
      const state = [phase, current, second, upcoming, lineup.join(",")].join("|");
      if (state === lastState) return current;
      lastState = state;
      element.hidden = false;
      element.dataset.phase = phase;
      element.dataset.family = current;
      currentIcon.src = iconFor(current);
      nextIcon.hidden = arrow.hidden = !second;
      if (second) nextIcon.src = iconFor(second);
      arrow.textContent = phase === "entrance" ? "+" : "→";
      const inBeats = upcoming === 1 ? "Tra 1 battito" : "Tra 2 battiti";
      const name = labelFor(current);
      const lineupLabel = lineup.map(labelFor).join(" · ");

      title.textContent = phase === "entrance" ? "Ensemble" : phase === "next" ? labelFor(second) :
        phase === "change" ? "Ora " + name : name;
      detail.textContent = phase === "entrance" ? lineupLabel : phase === "next" ? inBeats : gestures[current] ?? "";

      const spoken = phase === "entrance" ? "Ensemble. " + lineupLabel :
        phase === "next" ? "Prossimo strumento, " + labelFor(second) :
        phase === "change" || !lastAnnouncement ? "Ora " + name : "";
      if (spoken && spoken !== lastAnnouncement) {
        announcement.textContent = spoken;
        lastAnnouncement = spoken;
      }
      return current;
    }

    return { render };
  }

  return { create };
})();

if (typeof module !== "undefined") module.exports = OcarinaHeroEnsembleHUD;
