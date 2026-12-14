"use strict";

window.BardboundCutscenePlayer = (() => {
  const moduleUrl = document.currentScript?.src || document.baseURI;
  const storyAssets = new URL("assets/story/", moduleUrl).href;
  const kitAssets = new URL("assets/kit/", moduleUrl).href;
  const actorNames = {
    iva: "Iva", neri: "Neri", mara: "Mara", timo: "Timo", lina: "Lina", miro: "Miro",
    ofelia: "Ofelia", iria: "Iria", leda: "Leda", protagonista: "Viandante",
  };
  const crests = {
    bosco: "bosco", "bosco-riva": "bosco", lago: "lago", deserto: "deserto",
    borgo: "festa", torre: "salotto", passo: "notturno", castello: "orchestra", bottega: "festa",
  };
  const rhythmTones = [74, 79, 81, 83];

  const requests = new WeakMap();
  const unavailable = new Set();
  let view;
  let active;

  function filename(name) {
    return typeof name === "string" && /^[a-z0-9][a-z0-9_-]*(?:\.webp)?$/i.test(name)
      ? name.endsWith(".webp") ? name : name + ".webp"
      : "";
  }

  function storyImage(folder, name) {
    const file = filename(name);
    return file ? storyAssets + folder + "/" + file : "";
  }

  function browserImage(source) {
    const img = new Image();
    img.src = source;
    return img.decode();
  }

  function displayImage(node, alternatives, { keep = false } = {}) {
    const paths = [...new Set(alternatives.filter(Boolean))];
    const key = paths.join("|");
    const last = requests.get(node);
    if (last?.key === key) return last.done;
    if (!keep || !paths.length) node.hidden = true;
    const request = { key };
    requests.set(node, request);
    request.done = (async () => {
      for (const source of paths) {
        if (unavailable.has(source)) continue;
        try {
          if (node.getAttribute("src") !== source || !node.complete || !node.naturalWidth) await browserImage(source);
          if (requests.get(node) !== request) return false;
          node.src = source;
          node.hidden = false;
          return true;
        } catch { unavailable.add(source); }
      }
      if (requests.get(node) === request) node.hidden = true;
      return false;
    })();
    return request.done;
  }

  function setup() {
    const dialog = document.createElement("dialog");
    window.addEventListener("online", () => unavailable.clear());
    dialog.id = "bardbound-cutscene";
    dialog.setAttribute("aria-labelledby", "bardbound-cutscene-title");
    dialog.innerHTML = `
      <div class="bardbound-cutscene-frame" data-part="frame">
        <img class="bardbound-cutscene-scenery" data-part="background" alt="" draggable="false" hidden>
        <img class="bardbound-cutscene-effect" data-part="stageEffect" alt="" draggable="false" hidden>
        <div class="bardbound-cutscene-shade" aria-hidden="true"></div>
        <header class="bardbound-cutscene-header">
          <button type="button" class="bardbound-cutscene-top" data-part="leave">
            <i class="bardbound-cutscene-chevron" data-back aria-hidden="true"></i><span data-part="leaveLabel">Percorso</span>
          </button>
          <img class="bardbound-cutscene-clue" data-part="prop" alt="" draggable="false" hidden>
          <button type="button" class="bardbound-cutscene-top" data-part="skip">Salta</button>
          <div class="bardbound-cutscene-heading">
            <img class="bardbound-cutscene-crest" data-part="crest" width="43" height="43" alt="" draggable="false" hidden>
            <div>
              <p class="bardbound-cutscene-place" data-part="place"></p>
              <h2 class="bardbound-cutscene-title" id="bardbound-cutscene-title" data-part="title" tabindex="-1"></h2>
            </div>
          </div>
        </header>
        <div class="bardbound-cutscene-stage" data-part="stage">
          <img class="bardbound-cutscene-set-piece" data-part="setPiece" alt="" draggable="false" hidden>
          <img class="bardbound-cutscene-portrait" data-part="left" data-side="left" width="512" height="512" alt="" draggable="false" hidden>
          <img class="bardbound-cutscene-portrait" data-part="right" data-side="right" width="512" height="512" alt="" draggable="false" hidden>
          <img class="bardbound-cutscene-spola" data-part="spola" width="320" height="320" alt="" draggable="false" hidden>
        </div>
        <section class="bardbound-cutscene-panel" data-part="speech" aria-label="Dialogo">
          <div class="bardbound-cutscene-copy" data-part="copy" tabindex="0" role="region" aria-label="Battuta e scaletta">
          <div aria-live="polite" aria-atomic="true">
            <header class="bardbound-cutscene-linehead">
              <h3 class="bardbound-cutscene-speaker" data-part="speaker"></h3>
              <i class="bardbound-cutscene-rule" aria-hidden="true"></i>
              <span class="bardbound-cutscene-count" data-part="count" aria-hidden="true"></span>
            </header>
            <p class="bardbound-cutscene-words" data-part="words"></p>
          </div>
          <details class="bardbound-cutscene-set" data-part="set" hidden>
            <summary>Scaletta</summary>
            <ol data-part="lineup"></ol>
          </details>
          </div>
          <div class="bardbound-cutscene-controls">
            <button type="button" data-part="previous"><i class="bardbound-cutscene-chevron" data-back aria-hidden="true"></i>Indietro</button>
            <button type="button" class="bardbound-cutscene-primary" data-part="next"><span data-part="nextLabel">Avanti</span><i class="bardbound-cutscene-chevron" aria-hidden="true"></i></button>
            <button type="button" class="bardbound-cutscene-retry" data-part="retry" hidden>Riprova il ritmo</button>
          </div>
        </section>
        <section class="bardbound-cutscene-panel" data-part="rhythm" aria-label="Prova del ritmo" hidden>
          <h3 class="bardbound-cutscene-speaker" data-part="rhythmTitle" tabindex="-1">Quattro battiti</h3>
          <p class="bardbound-cutscene-rhythm-instruction" data-part="rhythmHelp" role="status"></p>
          <ol class="bardbound-cutscene-beats" data-part="beats" aria-hidden="true">
            <li>1</li><li>2</li><li>3</li><li>4</li>
          </ol>
          <div class="bardbound-cutscene-runway" data-part="runway" aria-hidden="true">
            <div><span hidden></span></div><div><span hidden></span></div>
            <div><span hidden></span></div><div><span hidden></span></div>
          </div>
          <div class="bardbound-cutscene-keys" data-part="keys">
            <button type="button" aria-label="Suona Re" data-tone="0">Re</button>
            <button type="button" aria-label="Suona Sol" data-tone="1">Sol</button>
            <button type="button" aria-label="Suona La" data-tone="2">La</button>
            <button type="button" aria-label="Suona Si" data-tone="3">Si</button>
          </div>
          <div class="bardbound-cutscene-controls">
            <button type="button" data-part="leaveRhythm">Torna alle battute</button>
            <button type="button" class="bardbound-cutscene-primary bardbound-cutscene-tap" data-part="tap">Inizia</button>
          </div>
        </section>
      </div>`;
    document.body.append(dialog);
    const nodes = Object.fromEntries([...dialog.querySelectorAll("[data-part]")].map((node) => [node.dataset.part, node]));
    view = { dialog, ...nodes };
    view.leave.addEventListener("click", close);
    view.skip.addEventListener("click", () => finish(true));
    view.previous.addEventListener("click", goBack);
    view.next.addEventListener("click", goForward);
    view.retry.addEventListener("click", openRhythm);
    view.tap.addEventListener("click", () => {
      if (active?.challenge && !active.challenge.running) runRhythm(active, active.challenge);
    });
    for (const [index, control] of [...view.keys.children].entries()) {
      control.addEventListener("click", () => hitRhythm(index));
    }
    view.leaveRhythm.addEventListener("click", returnToDialogue);
    dialog.addEventListener("cancel", (event) => {
      event.preventDefault();
      close();
    });
    dialog.addEventListener("close", () => {
      if (!dialog.open && !active?.challenge?.onField) close();
    });
    dialog.addEventListener("keydown", (event) => {
      event.stopPropagation();
      if (!active || event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) return;
      if (active.challenge) {
        if (!event.repeat && /^[1-4]$/.test(event.key)) {
          event.preventDefault();
          hitRhythm(Number(event.key) - 1);
        }
        return;
      }
      if (event.key === "ArrowRight") {
        event.preventDefault();
        goForward();
      }
      if (event.key === "ArrowLeft") {
        event.preventDefault();
        goBack();
      }
    });
    dialog.addEventListener("keyup", (event) => event.stopPropagation());
  }

  function finish(completed) {
    const state = active;
    if (!state) return;
    active = undefined;
    stopRhythm(state);
    if (view.dialog.open) view.dialog.close();
    if (state.returnFocus?.isConnected && state.returnFocus.getClientRects().length) {
      state.returnFocus.focus({ preventScroll: true });
    }
    state.resolve(completed);
  }

  function close() { finish(false); }

  function knownActor(actor) { return actor === "viandante" ? "protagonista" : actor; }

  function castFor(state, line) {
    const lead = knownActor(line.actor);
    const actors = (line.cast ?? state.scene.cast ?? [lead,
      ...state.scene.lines.slice(0, state.index).reverse().map(({ actor }) => actor),
      ...state.scene.lines.slice(state.index + 1).map(({ actor }) => actor)]).map(knownActor)
      .filter((actor) => Object.hasOwn(actorNames, actor));
    const cast = [...new Set(actors)];
    if (Object.hasOwn(actorNames, lead) && !cast.includes(lead)) cast.unshift(lead);
    const other = cast.find((actor) => actor !== lead);
    if (line.cast?.length === 2) return cast.slice(0, 2);
    if (lead === "protagonista") return [other, lead];
    if (other === "protagonista") return [lead, other];
    if (!other && lead) return [lead, undefined];
    if (!lead || !Object.hasOwn(actorNames, lead)) return cast.slice(0, 2);
    const orderedCast = cast.slice(0, 2);
    return orderedCast.includes(lead) ? orderedCast : [other, lead];
  }

  function portrait(node, actor, line, keep) {
    if (!Object.hasOwn(actorNames, actor)) return displayImage(node, []);
    const speaking = actor === knownActor(line.actor);
    node.toggleAttribute("data-active", speaking);
    node.toggleAttribute("data-mirror", Boolean(line.mirror?.includes(actor)));
    const dir = "portraits/" + actor;
    const gesture = speaking && storyImage(dir, line.specialPose);
    node.toggleAttribute("data-gesture", Boolean(gesture));
    return displayImage(node, [
      gesture,
      storyImage(dir, speaking ? line.pose : line.listeningPose?.[actor]),
      !speaking && storyImage(dir, "ascolta"),
      storyImage(dir, "neutro"),
    ], { keep });
  }

  function renderFrame(state, line) {
    const { scene } = state;
    const background = line.background ?? scene.background;
    view.frame.dataset.background = background ?? "";
    const knownBackground = Object.hasOwn(crests, scene.background);
    const region = scene.background === "bosco-riva" ? "bosco" : scene.background;
    const fallback = knownBackground && kitAssets + (region === "bottega" ? "scene/bottega.webp" : "scene/bardbound-" + region + ".jpg");
    const backdrop = displayImage(view.background, [storyImage("backgrounds", background), storyImage("backgrounds", scene.background), fallback],
      { keep: state.hasFrame });

    displayImage(view.spola, [((line.spola ?? scene.spola) === true) && storyAssets + "spola.webp"], { keep: true });
    view.prop.alt = line.prop?.alt ?? "";
    displayImage(view.prop, [storyImage("props", line.prop?.src)]);
    view.stage.dataset.piece = line.setPiece ?? "";
    view.setPiece.alt = line.setPieceAlt ?? "";
    view.stageEffect.alt = line.stageEffectAlt ?? "";
    displayImage(view.setPiece, [storyImage("props", line.setPiece)], { keep: state.hasFrame });
    displayImage(view.stageEffect, [storyImage("props", line.stageEffect)], { keep: state.hasFrame });
    const [left, right] = castFor(state, line);
    const figures = [portrait(view.left, left, line, state.hasFrame), portrait(view.right, right, line, state.hasFrame)];
    state.hasFrame = true;
    return Promise.all([backdrop, ...figures]);
  }

  function visibleIndices(state) {
    const outcome = state.rhythmResult ?? (state.hasRhythm ? null : "success");
    return state.scene.lines.flatMap((line, index) => !line.when || line.when === outcome ? [index] : []);
  }

  function shouldOpenRhythm(state) {
    return state.hasRhythm && state.rhythmResult === null && state.index >= state.rhythmPoint;
  }

  function renderLine(state) {
    view.copy.scrollTop = 0;
    const line = state.scene.lines[state.index];
    const indices = visibleIndices(state);
    const position = indices.indexOf(state.index);
    const actor = knownActor(line.actor);
    view.speaker.textContent = line.speaker ?? (actor === "protagonista" ? state.name : actorNames[actor]) ?? "";
    view.words.textContent = line.text.replaceAll("{nome}", state.name).replaceAll("{brano}", state.song);
    view.count.textContent = (position + 1) + " / " + indices.length;
    const stopLoading = window.BardboundLoading?.begin({ label: "Preparazione della scena…", target: view.stage });
    const frame = renderFrame(state, line);
    if (stopLoading) frame.then(stopLoading, stopLoading);
    view.previous.disabled = position <= 0;
    view.nextLabel.textContent = shouldOpenRhythm(state) ? "Prova il ritmo"
      : position + 1 === indices.length ? "Concludi" : "Avanti";
    view.retry.hidden = state.rhythmResult !== "retry" || state.index <= state.rhythmPoint;
    state.onLine?.(state.index);
  }

  function goForward() {
    const state = active;
    if (!state || state.challenge) return;
    if (shouldOpenRhythm(state)) { openRhythm(); return; }
    const index = visibleIndices(state).find((candidate) => candidate > state.index);
    if (index === undefined) { finish(true); return; }
    state.index = index;
    renderLine(state);
  }

  function goBack() {
    const state = active;
    if (!state || state.challenge) return;
    const index = visibleIndices(state).findLast((candidate) => candidate < state.index);
    if (index === undefined) return;
    state.index = index;
    renderLine(state);
    if (view.previous.disabled) view.next.focus({ preventScroll: true });
  }

  function resetRhythmLights() {
    for (const beat of view.beats.children) {
      beat.removeAttribute("data-beat");
      beat.removeAttribute("data-hit");
    }
    for (const lane of view.runway.children) {
      const marker = lane.firstElementChild;
      marker.getAnimations().forEach((animation) => animation.cancel());
      marker.hidden = true;
    }
    for (const key of view.keys.children) {
      key.removeAttribute("data-target");
      key.removeAttribute("data-hit");
    }
  }

  function openRhythm() {
    const state = active;
    if (!state?.hasRhythm || state.challenge) return;
    state.challenge = { abort: new AbortController(), timers: [], hits: new Set(), running: false };
    if (typeof state.tutorial === "function") {
      state.challenge.onField = true;
      view.dialog.close();
      void runRhythm(state, state.challenge);
      return;
    }
    view.speech.hidden = true;
    view.rhythm.hidden = false;
    view.tap.textContent = "Inizia";
    view.tap.disabled = false;
    view.rhythmHelp.textContent = "Ascolta quattro battiti. Poi tocca ogni tasto quando la nota raggiunge il bordo.";
    view.runway.hidden = typeof state.tutorial === "function";
    view.keys.hidden = view.runway.hidden;
    for (const key of view.keys.children) key.disabled = true;
    resetRhythmLights();
    view.rhythmTitle.focus({ preventScroll: true });
  }

  function stopRhythm(state) {
    const attempt = state.challenge;
    if (!attempt) return;
    state.challenge = undefined;
    attempt.abort.abort();
    attempt.timers.forEach(clearTimeout);
    resetRhythmLights();
    if (attempt.audio) attempt.audio.close().catch(() => undefined);
  }

  function returnToDialogue() {
    if (!active?.challenge) return;
    stopRhythm(active);
    view.rhythm.hidden = true;
    view.speech.hidden = false;
    view.next.focus({ preventScroll: true });
  }

  function completeRhythm(state, success) {
    if (state.challenge?.onField && !view.dialog.open) {
      try { view.dialog.showModal(); }
      catch { finish(false); return; }
    }
    returnToDialogue();
    state.rhythmResult = success ? "success" : "retry";
    const next = visibleIndices(state).find((index) => index > state.rhythmPoint);
    state.index = next ?? state.rhythmPoint;
    renderLine(state);
    if (!success) view.retry.hidden = false;
  }

  function rhythmSound(context, time, frequency, volume = .052) {
    if (volume <= 0) return;
    const oscillator = context.createOscillator();
    const gain = context.createGain();
    oscillator.frequency.value = frequency;
    gain.gain.setValueAtTime(volume, time);
    gain.gain.exponentialRampToValueAtTime(Math.min(.001, volume * .01), time + .09);
    oscillator.connect(gain).connect(context.destination);
    oscillator.start(time);
    oscillator.stop(time + .1);
    oscillator.onended = () => { oscillator.disconnect(); gain.disconnect(); };
  }

  function showRhythmNote(index, interval) {
    const marker = view.runway.children[index].firstElementChild;
    marker.hidden = false;
    const key = view.keys.children[index];
    key.setAttribute("data-target", "");
    if (marker.animate && !matchMedia("(prefers-reduced-motion: reduce)").matches) {
      marker.animate([{ transform: "translateY(-32px)" }, { transform: "translateY(0)" }],
        { duration: interval * .66, fill: "both", easing: "linear" });
    }
  }

  async function runRhythm(state, attempt) {
    attempt.running = true;
    view.tap.disabled = true;
    if (typeof state.tutorial === "function") {
      try {
        const passed = await state.tutorial({ signal: attempt.abort.signal });
        if (active === state && state.challenge === attempt) {
          if (passed === null) finish(false);
          else completeRhythm(state, passed === true);
        }
      } catch {
        if (active === state && state.challenge === attempt) completeRhythm(state, false);
      }
      return;
    }

    const bpm = Number(state.tutorial?.bpm);
    const interval = 60000 / (bpm >= 54 && bpm <= 120 ? bpm : 84);
    const noteVolume = state.tutorial?.noteVolume ?? 1;
    const beatVolume = state.tutorial?.beatVolume ?? 1;
    attempt.noteVolume = noteVolume;
    try {
      const Engine = window.AudioContext ?? window.webkitAudioContext;
      if (Engine && !state.tutorial?.muted && (beatVolume > 0 || noteVolume > 0)) {
        attempt.audio = new Engine({ latencyHint: "interactive" });
        await Promise.race([
          attempt.audio.resume(),
          new Promise((resolve) => {
            attempt.timers.push(setTimeout(resolve, 180));
            attempt.abort.signal.addEventListener("abort", resolve, { once: true });
          }),
        ]);
      }
    } catch { /* Il ritmo rimane visibile anche senza audio. */ }
    if (active !== state || state.challenge !== attempt) return;

    const lead = 150;
    attempt.interval = interval;
    attempt.first = performance.now() + lead + interval * 4;
    view.tap.textContent = "Quattro battiti";
    const beatHelp = ["uno", "due", "tre", "quattro"];
    for (let beat = -4; beat < 4; beat++) {
      const delay = lead + interval * (beat + 4);
      if (attempt.audio?.state === "running") {
        rhythmSound(attempt.audio, attempt.audio.currentTime + delay / 1000, beat === -4 || beat === 0 ? 740 : 480, .052 * beatVolume);
      }
      if (beat === -3) {
        attempt.timers.push(setTimeout(() => {
          view.rhythmHelp.textContent = "Preparazione · guarda la nota di esempio";
          showRhythmNote(0, interval);
        }, delay + interval * .28));
        attempt.timers.push(setTimeout(() => {
          view.runway.children[0].firstElementChild.hidden = true;
          view.keys.children[0].removeAttribute("data-target");
        }, delay + interval * 1.24));
        if (attempt.audio?.state === "running") {
          rhythmSound(attempt.audio, attempt.audio.currentTime + (delay + interval * .94) / 1000, 587, .075 * noteVolume);
        }
      }
      if (beat >= 0) {
        attempt.timers.push(setTimeout(() => {
          if (beat === 0) {
            for (const key of view.keys.children) key.disabled = false;
            if (document.activeElement === document.body || document.activeElement === view.tap) {
              view.keys.children[0].focus({ preventScroll: true });
            }
          }
          showRhythmNote(beat, interval);
        }, delay - interval * .66));
        attempt.timers.push(setTimeout(() => {
          view.runway.children[beat].firstElementChild.hidden = true;
          view.keys.children[beat].removeAttribute("data-target");
        }, delay + interval * .43));
      }
      attempt.timers.push(setTimeout(() => {
        for (const [index, node] of [...view.beats.children].entries()) {
          node.toggleAttribute("data-beat", index === (beat < 0 ? beat + 4 : beat));
        }
        if (beat < 0) {
          view.rhythmHelp.textContent = "Preparazione · " + beatHelp[beat + 4];
          return;
        }
        if (beat === 0) view.rhythmHelp.textContent = "Tocca il tasto quando la nota raggiunge il bordo.";
      }, delay));
    }
    attempt.timers.push(setTimeout(() => completeRhythm(state, attempt.hits.size >= 3), lead + interval * 7.55));
  }

  function hitRhythm(tone) {
    const attempt = active?.challenge;
    if (!Number.isFinite(attempt?.first)) return;
    const distance = (performance.now() - attempt.first) / attempt.interval;
    const beat = Math.round(distance);
    if (beat !== tone || attempt.hits.has(beat) || Math.abs(distance - beat) > .42) return;
    attempt.hits.add(beat);
    view.beats.children[beat].setAttribute("data-hit", "");
    view.keys.children[beat].setAttribute("data-hit", "");
    if (attempt.audio?.state === "running") {
      rhythmSound(attempt.audio, attempt.audio.currentTime + .004, 440 * 2 ** ((rhythmTones[tone] - 69) / 12), .09 * attempt.noteVolume);
    }
  }

  function renderHeader(state, lineup) {
    const { scene } = state;
    view.place.textContent = scene.chapterLabel ?? "";
    view.place.hidden = !scene.chapterLabel;
    view.title.textContent = scene.title;
    const crest = filename(scene.crest ?? crests[scene.background]);
    displayImage(view.crest, [crest && kitAssets + "locations/" + crest]);
    const songs = Array.isArray(lineup) ? lineup.filter((title) => typeof title === "string" && title.trim()).slice(0, 3) : [];
    view.set.hidden = !songs.length;
    view.set.open = false;
    view.lineup.replaceChildren(...songs.map((title) => {
      const item = document.createElement("li");
      item.textContent = title;
      return item;
    }));
  }

  function play(scene, { name, song, tutorial, startAt = 0, onLine, lineup, leaveLabel } = {}) {
    if (active || !scene?.lines?.length) return Promise.resolve(false);
    if (!view) setup();
    return new Promise((resolve) => {
      const hasRhythm = Boolean(tutorial && (scene.id === "bosco.tutorial" || Number.isInteger(scene.tutorialAt)));
      const rhythmPoint = Math.min(scene.lines.length - 1, scene.tutorialAt ?? 3);
      const state = { scene, name: name || "Viandante", song: song || "questo brano", tutorial, hasRhythm, rhythmPoint,
        rhythmResult: null, resolve, returnFocus: document.activeElement, onLine: typeof onLine === "function" ? onLine : null };
      const indices = visibleIndices(state);
      const limit = hasRhythm ? Math.min(startAt, rhythmPoint) : startAt;
      state.index = indices.findLast((index) => index <= limit) ?? indices[0];
      if (state.index === undefined) { resolve(false); return; }
      active = state;
      view.leaveLabel.textContent = leaveLabel || (document.body.dataset.screen === "profilo" ? "Diario" : "Percorso");
      view.rhythm.hidden = true;
      view.speech.hidden = false;
      renderHeader(state, lineup);
      try { view.dialog.showModal(); } catch { finish(false); return; }
      renderLine(state);
      view.title.focus({ preventScroll: true });
    });
  }

  return { play, isOpen: () => Boolean(active), close };
})();
