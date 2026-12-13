"use strict";

(() => {
  const { all, get } = globalThis.BardboundCutscenes;
  const player = globalThis.BardboundCutscenePlayer;
  const list = document.getElementById("scene-gallery-list");
  const filter = document.getElementById("scene-gallery-chapter");
  const adjacent = document.getElementById("scene-gallery-next");
  const openPrevious = adjacent.querySelector('[data-step="-1"]');
  const openNext = adjacent.querySelector('[data-step="1"]');
  const chapters = new Map();
  const crests = { prologo: "bosco", bosco: "bosco", lago: "lago", deserto: "deserto", borgo: "festa",
    torre: "salotto", passo: "notturno", castello: "orchestra", epilogo: "bosco" };
  const selectedChapter = (scene) => scene.id.split(".")[0];
  let latest = -1;

  function showChapter(id) {
    filter.value = id;
    for (const [chapter, section] of chapters) section.hidden = Boolean(id && id !== chapter);
  }

  async function open(scene) {
    if (!scene || player.isOpen()) return;
    if (filter.value && filter.value !== selectedChapter(scene)) showChapter(selectedChapter(scene));
    latest = all.indexOf(scene);
    if (location.hash !== "#" + scene.id) history.replaceState(null, "", "#" + scene.id);
    try { await player.play(scene, { leaveLabel: "Elenco" }); }
    finally {
      adjacent.hidden = false;
      openPrevious.disabled = latest === 0;
      openNext.disabled = latest === all.length - 1;
    }
  }

  for (const scene of all) {
    const key = selectedChapter(scene);
    if (!chapters.has(key)) {
      const section = document.createElement("section");
      section.className = "scene-gallery-group";
      const heading = document.createElement("h2");
      const crest = document.createElement("img");
      crest.alt = "";
      crest.width = crest.height = 32;
      crest.src = "assets/kit/locations/" + crests[key] + ".webp";
      const label = key === "prologo" ? "Prologo" : key === "epilogo" ? "Epilogo" : scene.chapterLabel;
      heading.append(crest, label);
      section.append(heading, document.createElement("ul"));
      chapters.set(key, section);
      filter.add(new Option(label, key));
      list.append(section);
    }
    const item = document.createElement("li");
    const button = document.createElement("button");
    button.type = "button";
    button.dataset.sceneId = scene.id;
    button.textContent = scene.title;
    button.addEventListener("click", () => { void open(scene); });
    item.append(button);
    chapters.get(key).lastElementChild.append(item);
  }

  filter.addEventListener("change", () => showChapter(filter.value));
  openPrevious.addEventListener("click", () => { void open(all[latest - 1]); });
  openNext.addEventListener("click", () => { void open(all[latest + 1]); });
  const openHash = () => { void open(get(location.hash.slice(1))); };
  window.addEventListener("hashchange", openHash);
  openHash();
})();
