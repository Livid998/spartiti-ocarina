"use strict";

const OcarinaHeroEnsembleCards = (() => {
  const instrumentList = new Intl.ListFormat("it", { type: "conjunction" });

  function badge(arrangement, labelForFamily) {
    for (const { sections = [] } of arrangement?.parts ?? []) {
      const families = [...new Set(sections.map(({ family }) => family))];
      if (families.length < 2) continue;

      const instruments = instrumentList.format(families.map(labelForFamily));
      const indicator = document.createElement("span");
      indicator.className = "ensemble-card-badge";
      indicator.textContent = "Ensemble";
      indicator.title = instruments;
      indicator.setAttribute("role", "img");
      indicator.setAttribute("aria-label", "Ensemble · " + instruments);
      return indicator;
    }
    return null;
  }

  return { badge };
})();
