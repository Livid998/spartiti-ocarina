"use strict";

const OcarinaHeroPadArticulation = (() => {
  const parts = new WeakMap();
  const plucks = new WeakMap();
  const heldStrings = new Set();
  const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
  let frame = 0;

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
    parts.set(pad, { surface, head, foot, marker });
  }

  function drawString(string, displacement = 0) {
    const { ink, canvas, held } = string;
    const middle = canvas.width / 2;
    ink.clearRect(0, 0, canvas.width, canvas.height);
    ink.beginPath();
    ink.moveTo(middle, 1);
    ink.bezierCurveTo(middle, 37, middle + displacement, 49, middle + displacement, 65);
    ink.bezierCurveTo(middle + displacement, 82, middle, 94, middle, canvas.height - 1);
    ink.lineCap = "round";
    ink.lineWidth = held ? 4.2 : 3.2;
    ink.strokeStyle = held ? "#a46b2d" : "#6f502e";
    ink.stroke();
    ink.lineWidth = held ? 2.4 : 1.8;
    ink.strokeStyle = held ? "#ffe9ba" : "#dab784";
    ink.stroke();
  }

  function tickStrings(time) {
    frame = 0;
    for (const string of heldStrings) {
      if (!string.canvas.isConnected) {
        heldStrings.delete(string);
        continue;
      }
      const vibration = reducedMotion.matches ? 0 : Math.sin(time / 19) * (1.3 + string.pressure * 1.1);
      drawString(string, string.bend + vibration);
    }
    if (heldStrings.size && !reducedMotion.matches) frame = requestAnimationFrame(tickStrings);
  }

  function setCello(pad, visible) {
    const art = parts.get(pad);
    if (visible && !art.string) {
      const canvas = document.createElement("canvas");
      canvas.className = "tone-line";
      canvas.width = 112;
      canvas.height = 128;
      const ink = canvas.getContext("2d");
      if (!ink) return;
      art.surface.prepend(canvas);
      art.string = { canvas, ink, held: false, bend: 0, pressure: .55 };
      drawString(art.string);
    } else if (!visible && art.string) {
      heldStrings.delete(art.string);
      art.string.canvas.remove();
      delete art.string;
    }
  }

  function setHeld(pad, held) {
    const string = parts.get(pad)?.string;
    if (!string || string.held === held) return;
    string.held = held;
    if (held) heldStrings.add(string);
    else heldStrings.delete(string);
    drawString(string, held ? string.bend : 0);
    if (!frame && held && !reducedMotion.matches) frame = requestAnimationFrame(tickStrings);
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
    const string = parts.get(pad)?.string;
    if (string) {
      string.bend = travel * .17;
      string.pressure = pressure;
      if (reducedMotion.matches || !string.held) drawString(string, string.bend);
    }
  }

  function clearBow(pad) {
    for (const property of ["--bow-pressure", "--bow-travel", "--bow-angle"]) {
      pad?.style.removeProperty(property);
    }
    const string = parts.get(pad)?.string;
    if (string) {
      string.bend = 0;
      string.pressure = .55;
      drawString(string);
    }
  }

  function clear(pad) {
    plucks.get(pad)?.forEach(animation => animation.cancel());
    plucks.delete(pad);
    setHeld(pad, false);
    clearBow(pad);
  }

  return { mount, setCello, setHeld, pluck, bow, clearBow, clear };
})();
