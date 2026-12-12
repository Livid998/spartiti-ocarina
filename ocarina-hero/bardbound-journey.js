"use strict";

const BardboundJourney = (() => {
  const locations = [
    ["bosco", "#315548"], ["lago", "#2b5568"], ["deserto", "#845435"],
    ["borgo", "#884633"], ["torre", "#674153"], ["passo", "#3d4266"],
    ["castello", "#766044"],
  ];
  const medals = ["Completata", "Bronzo", "Argento", "Oro"];
  const crestPath = (crest) => "assets/kit/locations/" + crest + ".webp";

  function node(tag, className, value) {
    const element = document.createElement(tag);
    if (className) element.className = className;
    if (value) element.textContent = value;
    return element;
  }

  function button(label, onClick, { primary = false, disabled = false } = {}) {
    const control = node("button", "button " + (primary ? "primary" : "secondary"), label);
    control.type = "button";
    control.disabled = disabled;
    control.addEventListener("click", onClick);
    return control;
  }

  function image(src, className, size = 44) {
    const element = node("img", className);
    element.src = src;
    element.alt = "";
    element.width = element.height = size;
    element.draggable = false;
    return element;
  }

  function create({ chapters, elements, capabilities }) {
    const { host, map, scenes, counter, progress, stars } = elements;
    const { view, playerName, setName, scoreInfo, play, listen, trial, start, resume, discard, switchAttempt,
      suggestedSpeed, speedOptions, totalStars, legacyArrival, confirmDiscard } = capabilities;
    let activeChapter;
    let preferTrial = false;
    let order = [];
    const settings = new Map();
    let pending = false;
    let message = "";

    function choose(chapterId, { renderNow = true, toTrial = false } = {}) {
      activeChapter = chapterId;
      preferTrial = toTrial;
      order = [];
      settings.clear();
      message = "";
      if (renderNow) render();
    }

    function renderName() {
      const form = node("form", "bardbound-name-card");
      const label = node("label", "", "Come ti chiami?");
      const field = node("input");
      field.name = "protagonista";
      field.autocomplete = "nickname";
      field.required = true;
      field.maxLength = 28;
      label.append(field);
      const submit = node("button", "button primary", "Inizia il viaggio");
      submit.type = "submit";
      const status = node("p", "meta");
      status.setAttribute("role", "status");
      form.append(node("p", "bardbound-eyebrow", "Bardbound"), label,
        node("p", "meta", "Userai questo nome nei dialoghi e nel Diario."), submit, status);
      form.addEventListener("submit", async (event) => {
        event.preventDefault();
        if (submit.disabled) return;
        submit.disabled = true;
        const saved = await setName(field.value);
        if (saved.ok) {
          render();
          host.querySelector("h2")?.focus({ preventScroll: true });
          return;
        }
        submit.disabled = false;
        status.textContent = saved.message;
      });
      host.replaceChildren(form);
    }

    function artwork(chapter, index, state) {
      const [crest, tone] = locations[index];
      const hero = node("header", "bardbound-zone-art");
      hero.style.setProperty("--scene-tone", tone);
      const scene = image("assets/kit/scene/bardbound-" + chapter.id + ".jpg", "bardbound-zone-scene", 1536);
      scene.height = 1024;
      scene.decoding = "async";
      hero.append(scene);
      hero.append(image(crestPath(crest), "bardbound-zone-crest", 56));
      const title = node("h2", "", chapter.title);
      title.tabIndex = -1;
      const copy = node("div", "bardbound-zone-copy");
      copy.append(node("p", "bardbound-eyebrow", chapter.mentor), title);
      hero.append(copy, node("span", "bardbound-tag", state.best ? medals[state.best.medal]
        : state.unlocked ? state.qualified.length + " / 3" : "Da sbloccare"));
      return hero;
    }

    function renderMap(states, selected) {
      const focused = document.activeElement?.dataset.bardboundZone;
      const scroll = map.scrollLeft;
      progress.max = states.length;
      progress.value = states.filter(({ best }) => best).length;
      counter.textContent = progress.value + " tappe concluse su " + states.length;
      stars.textContent = totalStars() + " stelle";
      const controls = states.map((state, index) => {
        const { chapter, unlocked, best } = state;
        const [crest, tone] = locations[index];
        const control = node("button", "course-map-scene");
        control.type = "button";
        control.dataset.bardboundZone = chapter.id;
        control.dataset.unlocked = String(unlocked);
        control.dataset.complete = String(Boolean(best));
        control.style.setProperty("--scene-tone", tone);
        if (state === selected) control.setAttribute("aria-current", "step");
        const label = best ? medals[best.medal] : unlocked ? state.qualified.length + " brani qualificati su 3" : "Da raggiungere";
        control.setAttribute("aria-label", chapter.title + " · " + label);
        control.append(image(crestPath(crest), "course-crest", 50), node("strong", "", chapter.title));
        control.addEventListener("click", () => choose(chapter.id));
        return control;
      });
      scenes.replaceChildren(...controls);
      const target = controls[states.indexOf(selected)];
      const edge = target.offsetLeft - map.offsetLeft;
      map.scrollLeft = edge < scroll || edge + target.offsetWidth > scroll + map.clientWidth
        ? Math.max(0, edge - (map.clientWidth - target.offsetWidth) / 2) : scroll;
      controls.find((control) => control.dataset.bardboundZone === focused)?.focus({ preventScroll: true });
    }

    function songRow(state, ref, index) {
      const info = scoreInfo(ref);
      const row = node("li", "bardbound-song");
      const copy = node("div", "bardbound-song-copy");
      const title = node("strong", "", ref.title);
      if (info) row.append(image(info.art, "bardbound-song-icon"));
      copy.append(title);
      const detail = ref.qualified ? "Conta per la qualifica" : ref.unlocked ? info?.description ?? "Partitura in preparazione"
        : ref.unlock === "first-star" ? "Ottieni una stella in questa tappa" : "Raggiungi questa tappa";
      copy.append(node("span", "meta", detail));
      row.append(copy);
      if (info) {
        const action = button(ref.unlocked ? "Suona" : "Ascolta", () =>
          ref.unlocked ? play(state.chapter.id, ref) : listen(ref), { primary: ref.unlocked });
        action.dataset.bardboundSong = String(index);
        action.setAttribute("aria-label", action.textContent + " " + ref.title);
        row.append(action);
      }
      return row;
    }

    function editOrder(ref) {
      const position = order.indexOf(ref.song);
      if (position >= 0) order.splice(position, 1);
      else if (order.length < 2) order.push(ref.song);
      if (position < 0 && order.length > 2) order.length = 2;
      message = "";
      render();
      const controls = [...host.querySelectorAll("[data-bardbound-pick]")];
      controls.find((control) => control.dataset.bardboundPick === ref.song)?.focus({ preventScroll: true });
    }

    function scheduleRow(ref, index, configurable) {
      const row = node("li", "bardbound-leg");
      const info = scoreInfo(ref);
      const title = node("strong", "", ref?.title ?? "Scegli un brano");
      row.append(title);
      if (!ref || !info) return row;
      row.append(node("span", "meta", index === 2 ? "Finale Ensemble · " + info.description : info.description));
      if (!configurable) return row;
      const levelName = { facile: "Facile", normale: "Normale", esperto: "Esperto" };
      const levelLabel = node("label", "", "Difficoltà");
      const speedLabel = node("label", "", "Tempo");
      const level = node("select");
      const speed = node("select");
      level.setAttribute("aria-label", "Difficoltà di " + ref.title);
      speed.setAttribute("aria-label", "Tempo di " + ref.title);
      for (const [value, label] of Object.entries(levelName)) level.add(new Option(label, value));
      for (const value of speedOptions) speed.add(new Option(Math.round(value * 100) + "%", String(value)));
      const selected = settings.get(ref.song) ?? { level: "facile", speed: suggestedSpeed(ref, "facile") };
      level.value = selected.level;
      speed.value = String(selected.speed);
      function save(next) {
        settings.set(ref.song, next);
      }
      level.addEventListener("change", () => {
        const nextSpeed = suggestedSpeed(ref, level.value);
        speed.value = String(nextSpeed);
        save({ level: level.value, speed: nextSpeed });
      });
      speed.addEventListener("change", () => save({ level: level.value, speed: Number(speed.value) }));
      levelLabel.append(level);
      speedLabel.append(speed);
      const controls = node("div", "bardbound-leg-controls");
      controls.append(levelLabel, speedLabel, button("Ascolta", () => listen(ref)));
      row.append(controls);
      return row;
    }

    function renderSet(state) {
      const panel = node("section", "bardbound-set");
      const { chapter, candidates, active, alternate, best } = state;
      panel.append(node("h3", "", active ? "Esibizione in corso" : best ? "Prepara il bis" : "Prepara l’Esibizione"));
      if (active) {
        const list = node("ol", "bardbound-lineup");
        for (const [index, leg] of active.legs.entries()) {
          const ref = [...chapter.solos, chapter.finale].find(({ song }) => song === leg.song);
          const row = scheduleRow(ref, index, false);
          row.append(node("small", "meta", index < active.results.length ? "Completato" : index === active.results.length ? "Da riprendere" : "In scaletta"));
          list.append(row);
        }
        const controls = node("div", "bardbound-actions");
        controls.append(button("Abbandona", async () => {
            if (!await confirmDiscard()) return;
            const outcome = await discard(active.id);
            message = outcome.ok ? "" : "La scaletta è cambiata o il salvataggio non è disponibile.";
            render();
            host.querySelector(".bardbound-zone-copy h2")?.focus({ preventScroll: true });
          }));
        panel.append(list, controls);
      } else {
        const selection = order.map((id) => candidates.find(({ song }) => song === id));
        const choices = node("div", "bardbound-picks");
        for (const ref of candidates) {
          const position = order.indexOf(ref.song);
          const control = button(position < 0 ? ref.title : position + 1 + " · " + ref.title,
            () => editOrder(ref), { primary: position >= 0, disabled: !scoreInfo(ref) || (position < 0 && order.length === 2) });
          control.dataset.bardboundPick = ref.song;
          control.setAttribute("aria-pressed", String(position >= 0));
          choices.append(control);
        }
        const list = node("ol", "bardbound-lineup");
        const references = [selection[0], selection[1], chapter.finale];
        list.append(...references.map((ref, index) => scheduleRow(ref, index, true)));
        const ready = selection.length === 2 && references.every((ref) => ref && scoreInfo(ref));
        panel.append(node("p", "meta", "Scegli nell’ordine i due solisti. Il terzo brano è il finale della tappa."),
          choices, list, button("Conferma la scaletta", async () => {
            if (pending) return;
            pending = true;
            const control = panel.querySelector("[data-bardbound-start]");
            control.disabled = true;
            const picks = references.map((ref) => ({
              ...ref, ...(settings.get(ref.song) ?? { level: "facile", speed: suggestedSpeed(ref, "facile") }),
            }));
            const outcome = await start(chapter.id, picks);
            pending = false;
            if (!outcome.ok) {
              message = outcome.message ?? "La scaletta non è stata salvata.";
              render();
            }
          }, { primary: true, disabled: !ready || pending }));
        panel.lastElementChild.dataset.bardboundStart = "";
      }
      if (alternate) panel.append(button("Apri l’altra scaletta salvata", async () => {
        const outcome = await switchAttempt(alternate.id);
        message = outcome.ok ? "" : "Impossibile aprire l’altra scaletta.";
        render();
      }));
      return panel;
    }

    function chapterAction(description, label, action) {
      const section = node("div", "bardbound-next");
      section.append(node("p", "meta", description), button(label, action, { primary: true }));
      return section;
    }

    function render() {
      const name = playerName();
      progress.parentElement.hidden = !name;
      if (!name) {
        map.hidden = true;
        renderName();
        return;
      }
      map.hidden = false;
      const states = chapters.map(({ id }) => view(id));
      const restored = !states.some(({ best }) => best) ? states[legacyArrival()] : null;
      const selected = states.find(({ chapter }) => chapter.id === activeChapter)
        ?? states.find(({ active }) => active) ?? restored ?? states.find(({ unlocked, best }) => unlocked && !best) ?? states.at(-1);
      const { chapter, unlocked, qualified, solos, best, active } = selected;
      const position = states.indexOf(selected);
      const focusedSong = document.activeElement?.dataset.bardboundSong;
      renderMap(states, selected);
      const title = artwork(chapter, position, selected);
      const content = [title];
      const lesson = unlocked && trial(chapter.family);
      let featuredSolo;
      if (!unlocked) {
        const earlier = states.slice(0, position);
        const reachable = earlier.findLast(({ unlocked }) => unlocked);
        const requirement = earlier.at(-1)?.chapter.title;
        if (reachable && requirement) {
          content.push(chapterAction("Completa l’Esibizione di «" + requirement + "» per aprire questa tappa.",
            "Apri " + reachable.chapter.title, () => {
              choose(reachable.chapter.id);
              host.querySelector(".bardbound-next button, .bardbound-spotlight button")?.focus({ preventScroll: true });
            }));
        }
      } else if (active) {
        content.push(chapterAction(active.results.length + " / " + active.legs.length + " brani completati",
          "Riprendi l’Esibizione", () => {
            if (resume(active)) return;
            message = "La partitura di questo checkpoint non è disponibile in questa build.";
            render();
          }));
      } else if (preferTrial && lesson) {
        content.push(chapterAction("Sblocca le varianti originali dello strumento.", "Prova " + lesson.label, lesson.play));
      } else if (qualified.length === 3 && !best) {
        content.push(chapterAction("Hai qualificato tre solisti.", "Prepara l’Esibizione", () => {
          const heading = host.querySelector(".bardbound-set h3");
          if (!heading) return;
          heading.tabIndex = -1;
          heading.focus({ preventScroll: true });
          heading.scrollIntoView({ block: "start" });
        }));
      } else {
        featuredSolo = solos.findIndex((ref) => ref.unlocked && !ref.qualified && scoreInfo(ref));
        if (featuredSolo >= 0) {
          const spotlight = node("ul", "bardbound-songs bardbound-spotlight");
          spotlight.setAttribute("aria-label", "Prossimo brano");
          spotlight.append(songRow(selected, solos[featuredSolo], featuredSolo));
          content.push(spotlight);
        }
      }

      if (unlocked) {
        const line = "«" + name + ", " + chapter.intro[0].toLocaleLowerCase("it") + chapter.intro.slice(1) + "»";
        content.push(node("p", "bardbound-dialogue", line));
      }
      if (lesson && (!preferTrial || active)) content.push(button("Prova " + lesson.label, lesson.play));
      const list = node("ul", "bardbound-songs");
      list.append(...solos.flatMap((ref, index) => index === featuredSolo ? [] : songRow(selected, ref, index)));
      content.push(node("h3", "bardbound-section-title", "Partiture di tappa"), list);
      if (qualified.length === 3 && unlocked) {
        content.push(node("p", "bardbound-dialogue", chapter.invitation));
        content.push(renderSet(selected));
      } else {
        const final = scoreInfo(chapter.finale);
        const finale = node("section", "bardbound-set");
        finale.append(node("h3", "", "Finale · " + chapter.finale.title),
          node("p", "meta", "Ottieni una stella su tre solisti interi della tappa per preparare l’Esibizione."));
        if (final) finale.append(button("Ascolta l’Ensemble", () => listen(chapter.finale)));
        content.push(finale);
      }
      if (best) {
        content.push(node("p", "bardbound-dialogue", chapter.closing));
        const [crest] = locations[states.indexOf(selected)];
        const patch = node("p", "bardbound-eyebrow bardbound-patch");
        patch.append(image(crestPath(crest), "", 38), node("span", "", "Ricamo · " + chapter.patch));
        content.push(patch);
        if (chapter === chapters.at(-1)) content.push(node("p", "bardbound-eyebrow", "La ballata delle sette terre · " + name));
      }
      if (message) {
        const status = node("p", "meta", message);
        status.setAttribute("role", "status");
        content.push(status);
      }
      host.replaceChildren(...content);
      if (focusedSong !== undefined) host.querySelector('[data-bardbound-song="' + focusedSong + '"]')?.focus({ preventScroll: true });
    }

    return { render, choose };
  }

  return { create };
})();
