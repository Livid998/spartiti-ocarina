"use strict";

const OcarinaHeroPadArticulation = (() => {
  const parts = new WeakMap();
  const plucks = new WeakMap();
  const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");

  function mount(pad) {
    const surface = document.createElement("span");
    surface.className = "tone-motion";
    surface.setAttribute("aria-hidden", "true");
    const head = document.createElement("i");
    const foot = document.createElement("i");
    const marker = document.createElement("i");
    head.className = "tone-strand tone-strand-head";
    foot.className = "tone-strand tone-strand-foot";
    marker.className = "tone-contact";
    surface.append(head, foot, marker);
    pad.append(surface);
    parts.set(pad, { head, foot, marker });
  }

  function pluck(pad) {
    if (reducedMotion.matches) return;
    const art = parts.get(pad);
    if (!art) return;
    plucks.get(pad)?.forEach(animation => animation.cancel());
    const angles = [-18, 14, -11, 8, -5, 3, 0];
    const timing = { duration: 340, easing: "linear" };
    plucks.set(pad, [
      art.head.animate(angles.map(angle => ({ transform: `skewX(${angle}deg)` })), timing),
      art.foot.animate(angles.map(angle => ({ transform: `skewX(${-angle}deg)` })), timing),
      art.marker.animate([{ opacity: 1, scale: "1.25" }, { opacity: ".55", scale: ".72" },
        { opacity: "0", scale: ".45" }], { duration: 300, easing: "ease-out" }),
    ]);
  }

  function bow(pad, pressure, distance, direction) {
    pad.style.setProperty("--bow-pressure", String(Math.round(pressure * 100) / 100));
    const travel = Math.round(Math.max(-.36, Math.min(.36, distance)) * 100);
    pad.style.setProperty("--bow-travel", travel + "%");
    if (Math.abs(direction) > 2) {
      pad.style.setProperty("--bow-angle", direction > 0 ? "-15deg" : "15deg");
    }
  }

  function clearBow(pad) {
    for (const property of ["--bow-pressure", "--bow-travel", "--bow-angle"]) {
      pad?.style.removeProperty(property);
    }
  }

  function clear(pad) {
    plucks.get(pad)?.forEach(animation => animation.cancel());
    plucks.delete(pad);
    clearBow(pad);
  }

  return { mount, pluck, bow, clearBow, clear };
})();
