"use strict";

const OcarinaHeroPerformanceEvents = (() => {
  const concertKey = "ocarinaHero.concerts.v1";
  const goalsKey = "ocarinaHero.phraseGoals.v1";
  const personalKey = "ocarinaHero.phraseRecords.v1";
  const challengePrefix = "#sfida=";
  const challengeVersion = 1;
  const maxChallengeLength = 2750;
  let challengeDialogWired = false;
  const concert = {
    id: "concerto-lanterne",
    title: "Concerto delle lanterne",
    legs: [
      { id: "greensleeves", choice: "0", level: "facile" },
      { id: "valzer-di-vetro", choice: "0", level: "facile" },
      { id: "the-entertainer", choice: "0", level: "facile" },
    ],
  };
  const chamberConcert = {
    id: "concerto-da-camera",
    title: "Concerto da camera",
    legs: [
      { id: "la-follia", choice: "0", level: "facile" },
      { id: "air-bach", choice: "0", level: "facile" },
      { id: "first-light", choice: "0", level: "facile" },
    ],
  };
  const pluckedConcert = {
    id: "concerto-pizzico-e-arco",
    title: "Pizzico e arco",
    legs: [
      { id: "corde-del-vento", choice: "0", level: "facile" },
      { id: "canone-in-re", choice: "0", level: "facile" },
      { id: "hiraeth", choice: "0", level: "facile" },
    ],
  };
  const festivalConcert = {
    id: "concerto-festa",
    title: "Festa",
    legs: [
      { id: "funiculi-funicula", choice: "0", level: "facile" },
      { id: "el-choclo", choice: "0", level: "facile" },
      { id: "sangue-dei-gerudo", choice: "0", level: "facile" },
    ],
  };
  const concerts = [concert, chamberConcert, pluckedConcert, festivalConcert];
  const concertEditions = {
    greensleeves: ["greensleeves"],
    "valzer-di-vetro": ["valzer-di-vetro", "valzer-di-vetro-ensemble-completo"],
    "the-entertainer": ["the-entertainer"],
    "la-follia": ["la-follia-clavicembalo", "la-follia-ensemble"],
    "air-bach": ["air-bach-violoncello", "air-bach-ensemble"],
    "first-light": ["first-light-pianoforte"],
    "corde-del-vento": ["corde-del-vento-arpa"],
    "canone-in-re": ["canone-in-re-ensemble"],
    hiraeth: ["hiraeth-ensemble"],
    "funiculi-funicula": ["funiculi-funicula-ensemble"],
    "el-choclo": ["el-choclo"],
    "sangue-dei-gerudo": ["sangue-dei-gerudo-ensemble"],
  };
  const concertSpeeds = [.5, .55, .6, .65, .7, .75, .9, 1, 1.15];
  const medals = ["", "Bronzo", "Argento", "Oro"];
  const goals = {
    "the-entertainer": { id: "entertainer-sincopi", title: "Accenti in levare", hint: "Segui gli attacchi fuori battito.",
      firstBeat: 8, afterBeat: 12, threshold: 88 },
    "valzer-di-vetro": { id: "valzer-legato", title: "Scivola e tieni", hint: "Scorri fra i tasti uniti e accompagna la nota finale.",
      firstBeat: 0, afterBeat: 12, threshold: 84, finalNote: true },
  };

  function percent(value) {
    return Math.max(0, Math.min(100, Math.floor(Number(value) || 0)));
  }

  function readLocal(key, fallback) {
    try { return JSON.parse(localStorage.getItem(key) ?? "null") ?? fallback; } catch { return fallback; }
  }

  function saveLocal(key, value) {
    try { localStorage.setItem(key, JSON.stringify(value)); return true; } catch { return false; }
  }

  function concertResult(legs) {
    if (legs.length !== concert.legs.length) return null;
    const stars = legs.reduce((total, leg) => total + leg.stars, 0);
    const every = (minimum) => legs.every((leg) => leg.stars >= minimum);
    const medal = stars >= 8 && every(2) ? 3 : stars >= 5 && every(1) ? 2 : every(1) ? 1 : 0;
    const score = legs.reduce((total, leg) => total + leg.score, 0);
    const average = (field) => percent(legs.reduce((total, leg) => total + leg[field], 0) / legs.length);
    return { medal, label: medals[medal] || "Concerto completato", stars, score,
      coverage: average("coverage"), accuracy: average("accuracy") };
  }

  function validConcert(entry) {
    if (!entry || !Number.isInteger(entry.medal) || entry.medal < 0 || entry.medal > 3 ||
        !Number.isInteger(entry.stars) || entry.stars < 0 || entry.stars > 9 ||
        !Number.isSafeInteger(entry.score) || entry.score < 0) return null;
    return { medal: entry.medal, label: medals[entry.medal] || "Concerto completato", stars: entry.stars,
      score: entry.score, coverage: percent(entry.coverage), accuracy: percent(entry.accuracy) };
  }

  function concertState() {
    const saved = readLocal(concertKey, {});
    return saved && typeof saved === "object" && !Array.isArray(saved) ? saved : {};
  }

  function loadConcert(id = concert.id) {
    return validConcert(concertState()[id]);
  }

  function loadConcertSummaries() {
    const state = concertState();
    return Object.fromEntries(concerts.flatMap(({ id }) => {
      const summary = validConcert(state[id]);
      return summary ? [[id, summary]] : [];
    }));
  }

  function betterConcert(summary, previous) {
    return !previous || (summary.medal - previous.medal || summary.stars - previous.stars || summary.score - previous.score) > 0;
  }

  function saveConcert(summary, id = concert.id) {
    const previous = loadConcert(id);
    const improved = betterConcert(summary, previous);
    return { improved, saved: !improved || saveLocal(concertKey, { ...concertState(), [id]: summary }),
      best: improved ? summary : previous };
  }

  function validateConcertProgress(value) {
    if (!value || value.version !== 1 || typeof value.id !== "string" ||
        !/^concerto-[\w-]{1,100}$/.test(value.id) ||
        !Number.isSafeInteger(value.updatedAt) || value.updatedAt < 0 ||
        !Array.isArray(value.legs) || value.legs.length !== concert.legs.length ||
        !Array.isArray(value.results) || value.results.length > value.legs.length) return null;
    const definition = value.program === undefined ? concert : concerts.find(({ id }) => id === value.program);
    if (!definition) return null;
    const legs = [];
    for (const [index, reference] of definition.legs.entries()) {
      const leg = value.legs[index];
      if (leg?.id !== reference.id || leg.choice !== reference.choice || leg.level !== reference.level ||
          !concertSpeeds.includes(leg.speed)) return null;
      if (leg.edition !== undefined) {
        if (!concertEditions[leg.id].includes(leg.edition)) return null;
      } else if (value.program !== undefined || (leg.arrangement !== "solo" &&
        !(leg.arrangement === "ensemble" && reference.id === "valzer-di-vetro"))) return null;
      legs.push({ ...reference, speed: leg.speed, ...(leg.edition ? { edition: leg.edition } : { arrangement: leg.arrangement }) });
    }
    const results = [];
    for (const [index, entry] of value.results.entries()) {
      if (!entry || !Number.isInteger(entry.stars) || entry.stars < 0 || entry.stars > 3 ||
          !Number.isSafeInteger(entry.score) || entry.score < 0 || entry.score > Number.MAX_SAFE_INTEGER / legs.length ||
          !Number.isFinite(entry.coverage) || !Number.isFinite(entry.accuracy) || entry.speed !== legs[index].speed) return null;
      results.push({ stars: entry.stars, score: entry.score, speed: entry.speed,
        coverage: percent(entry.coverage), accuracy: percent(entry.accuracy) });
    }
    return { version: 1, id: value.id, ...(value.program ? { program: definition.id } : {}), legs, results, updatedAt: value.updatedAt };
  }

  function pendingConcert(state) {
    const saved = validateConcertProgress(state.progress);
    return saved && saved.results.length < saved.legs.length ? saved : null;
  }

  function loadConcertProgress() {
    return pendingConcert(concertState());
  }

  function startConcertProgress(progress) {
    const state = concertState();
    const previous = pendingConcert(state);
    if (previous) return { progress: previous, saved: true };
    const next = validateConcertProgress(progress);
    if (!next || next.results.length) return null;
    return { progress: next, saved: saveLocal(concertKey, { ...state, progress: next }) };
  }

  function sameConcert(left, right) {
    return left?.id === right.id && left.program === right.program && left.legs.every(({ speed, arrangement, edition }, index) =>
      speed === right.legs[index].speed && arrangement === right.legs[index].arrangement && edition === right.legs[index].edition);
  }

  function mergeConcertProgress(left, right) {
    const results = [...left.results];
    for (const [index, entry] of right.results.entries()) {
      const best = results[index];
      if (!best || (entry.stars - best.stars || entry.score - best.score) > 0) results[index] = entry;
    }
    return { ...left, results, updatedAt: Math.max(left.updatedAt, right.updatedAt) };
  }

  function saveConcertProgress(progress) {
    const state = concertState();
    const previous = pendingConcert(state);
    const incoming = validateConcertProgress(progress);
    if (!incoming || !sameConcert(previous, incoming)) return { saved: false, stale: true };
    const next = mergeConcertProgress(previous, incoming);
    const summary = concertResult(next.results);
    const { progress: oldProgress, ...completed } = state;
    const value = summary ? completed : { ...state, progress: next };
    const id = next.program ?? concert.id;
    if (summary && betterConcert(summary, validConcert(state[id]))) value[id] = summary;
    return { progress: next, summary, saved: saveLocal(concertKey, value) };
  }

  function clearConcertProgress(id) {
    const state = concertState();
    if (pendingConcert(state)?.id !== id) return false;
    const { progress, ...retained } = state;
    return saveLocal(concertKey, retained);
  }

  function getGoal(songId, chart) {
    const goal = goals[songId];
    if (!goal || !chart.beats?.length) return null;
    const start = chart.beats[goal.firstBeat];
    const end = chart.beats[goal.afterBeat];
    if (!Number.isFinite(start) || !Number.isFinite(end) || end <= start) return null;
    return { ...goal, start, end };
  }

  function evaluateGoal(goal, round, speed) {
    if (!goal) return null;
    const inside = round.notes.filter(({ start }) => start * speed >= goal.start - .000001 && start * speed < goal.end - .000001);
    if (!inside.length) return null;
    const hits = inside.filter(({ status }) => status === "played").length;
    const score = percent(100 * hits / inside.length);
    const complete = score >= goal.threshold && (!goal.finalNote || inside.at(-1).status === "played");
    return { hits, total: inside.length, percent: score, complete };
  }

  function validGoals(entries) {
    return Array.isArray(entries) ? [...new Set(entries.filter((id) => Object.values(goals).some((goal) => goal.id === id)))] : [];
  }

  function earnedGoals() {
    return validGoals(readLocal(goalsKey, []));
  }

  function earnedGoal(id) {
    return earnedGoals().includes(id);
  }

  function saveGoal(id) {
    const saved = earnedGoals();
    if (saved.includes(id) || !Object.values(goals).some((goal) => goal.id === id)) return false;
    return saveLocal(goalsKey, [...saved, id]);
  }

  function restoredPerformanceEntries({
    concert: incoming, chamberConcert: chamber, concertSummaries: summaries, concertProgress: incomingProgress, goals: incomingGoals,
  }) {
    const entries = [];
    const state = concertState();
    const restored = { ...state };
    const previousSummaries = [[concert.id, incoming], [chamberConcert.id, chamber]];
    const nextSummaries = concerts.map(({ id }) => [id, summaries?.[id]]);
    for (const [id, entry] of [...previousSummaries, ...nextSummaries]) {
      const summary = validConcert(entry);
      if (summary && betterConcert(summary, validConcert(restored[id]))) restored[id] = summary;
    }
    const progress = pendingConcert({ progress: incomingProgress });
    const local = pendingConcert(state);
    if (progress && !local) restored.progress = progress;
    else if (progress && sameConcert(local, progress)) restored.progress = mergeConcertProgress(local, progress);
    if (JSON.stringify(restored) !== JSON.stringify(state)) entries.push([concertKey, JSON.stringify(restored)]);
    const currentGoals = earnedGoals();
    const mergedGoals = validGoals([...currentGoals, ...validGoals(incomingGoals)]);
    if (mergedGoals.length > currentGoals.length) entries.push([goalsKey, JSON.stringify(mergedGoals)]);
    return entries;
  }

  function chartFingerprint(chart) {
    const notes = chart.targets ?? chart.notes;
    let hash = 0x811c9dc5;
    function add(number) { hash = Math.imul(hash ^ number, 0x01000193); }
    const families = { ocarina: 1, arpa: 2, fisarmonica: 3, tamburo: 4, clavicembalo: 5, pianoforte: 6, violoncello: 7 };
    if (chart.adaptive) add(0x67657331);
    if (chart.sustain) add(0x736f7331);
    if (chart.sustain?.version === 2) add(2);
    if (chart.layoutVersion) add(0x73747230 + chart.layoutVersion);
    add(Math.round(chart.duration * 1e6));
    add(notes.length);
    for (const timing of ["hit", "perfect", "pair", "release", "releaseRatio", "goodPoints"]) {
      add(Math.round((chart.mode?.[timing] ?? 0) * 1e6));
    }
    for (const note of notes) {
      add(note.pitch);
      add(Math.round(note.start * 1e6));
      add(Math.round(note.end * 1e6));
      add(note.hold ? 1 : 0);
      add(note.phrase ?? 0);
      add((note.pads ?? []).reduce((mask, pad) => mask | (1 << pad), 0));
      const family = families[note.family] ?? 0;
      add(chart.adaptive || family <= 3 ? family : 0);
      if (chart.adaptive) {
        add(note.slideFrom ?? -1);
        add(note.pulse ? 1 : 0);
      }
      if (chart.sustain?.version === 2) add(note.letRing ? 1 : 0);
      if (chart.layoutVersion >= 3) add((note.rollFrom ?? -1) + 1);
      if (note.compound) {
        add(0x636f6d70);
        add(({ chord: 1, triplet: 2, ornament: 3, arpeggio: 4 })[note.compound.kind] ?? 0);
        add(note.compound.notes.length);
        for (const component of note.compound.notes) {
          add(component.pitch);
          add(Math.round(component.start * 1e6));
          add(Math.round(component.end * 1e6));
          add(families[component.family] ?? 0);
          add(component.pulse ? 1 : 0);
        }
      }
    }
    return (hash >>> 0).toString(16).padStart(8, "0");
  }

  function phraseStats(round) {
    const phrases = [];
    for (const note of round.notes) {
      const index = note.phrase ?? 0;
      const stats = phrases[index] ??= { hits: 0, total: 0, points: 0 };
      stats.total++;
      if (note.status === "played") {
        stats.hits++;
        stats.points += note.result === "perfect" ? 100 : round.mode.goodPoints;
      }
    }
    return Array.from(phrases, (stats) => stats ? [percent(100 * stats.hits / stats.total),
      stats.hits ? percent(stats.points / stats.hits) : 0] : [0, 0]);
  }

  function validChallenge([version, songId, choice, level, speed, fingerprint, phrases], publicIds) {
    return version === challengeVersion && typeof songId === "string" && /^[a-z0-9-]{1,72}$/.test(songId) &&
      publicIds?.has(songId) && typeof choice === "string" && /^(?:\d{1,2}|arrangement)$/.test(choice) &&
      ["facile", "normale", "esperto"].includes(level) && Number.isInteger(speed) && speed >= 50 && speed <= 115 &&
      typeof fingerprint === "string" && /^[a-f0-9]{8}$/.test(fingerprint) &&
      Array.isArray(phrases) && phrases.length > 0 && phrases.length <= 192 && phrases.every((pair) =>
        Array.isArray(pair) && pair.length === 2 && pair.every((value) => Number.isInteger(value) && value >= 0 && value <= 100));
  }

  function createChallenge({ songId, choice, level, speed, chart, round }, address, publicIds) {
    const data = [challengeVersion, songId, choice, level, Math.round(speed * 100), chartFingerprint(chart), phraseStats(round)];
    if (!validChallenge(data, publicIds)) throw new Error("Il QR è disponibile per i brani pubblici del catalogo.");
    const encoded = btoa(JSON.stringify(data)).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
    if (encoded.length > maxChallengeLength) throw new Error("La sfida supera la capienza del QR.");
    const url = new URL(address);
    if (url.protocol !== "https:" && url.protocol !== "http:") throw new Error("Indirizzo della sfida non valido.");
    const release = url.searchParams.get("v");
    url.username = "";
    url.password = "";
    url.search = "";
    if (/^[a-z0-9-]{1,48}$/.test(release ?? "")) url.searchParams.set("v", release);
    url.hash = challengePrefix + encoded;
    return url.href;
  }

  function readChallenge(hash, publicIds) {
    if (!hash.startsWith(challengePrefix)) return null;
    const encoded = hash.slice(challengePrefix.length);
    if (!encoded || encoded.length > maxChallengeLength || !/^[A-Za-z0-9_-]+$/.test(encoded)) {
      throw new Error("Il codice della sfida è incompleto.");
    }
    let data;
    try { data = JSON.parse(atob(encoded.replace(/-/g, "+").replace(/_/g, "/"))); } catch {}
    if (!Array.isArray(data) || data.length !== 7 || !validChallenge(data, publicIds)) {
      throw new Error("Questa sfida richiede un altro spartito o una versione compatibile del gioco.");
    }
    const [, songId, choice, level, speed, fingerprint, phrases] = data;
    return { songId, choice, level, speed: speed / 100, fingerprint, phrases };
  }

  function personalLinks() {
    const saved = readLocal(personalKey, []);
    return new Map(Array.isArray(saved) ? saved.slice(-128).filter((entry) => Array.isArray(entry) && entry.length === 2 &&
      typeof entry[0] === "string" && typeof entry[1] === "string") : []);
  }

  function personalChallenge(configKey, publicIds) {
    try { return readChallenge(personalLinks().get(configKey) ?? "", publicIds); } catch { return null; }
  }

  function savePersonalChallenge(configKey, link) {
    if (typeof configKey !== "string" || !configKey.length || configKey.length > 200) return false;
    let hash;
    try { hash = new URL(link).hash; } catch { return false; }
    const encoded = hash.slice(challengePrefix.length);
    if (!hash.startsWith(challengePrefix) || encoded.length > maxChallengeLength || !/^[A-Za-z0-9_-]+$/.test(encoded)) return false;
    const links = personalLinks();
    links.delete(configKey);
    links.set(configKey, hash);
    return saveLocal(personalKey, [...links].slice(-128));
  }

  function matchesChallenge(challenge, chart) {
    return challenge.fingerprint === chartFingerprint(chart);
  }

  function compareChallenge(challenge, round) {
    const played = phraseStats(round);
    if (played.length !== challenge.phrases.length) return null;
    const deltas = played.map(([coverage, accuracy], index) => {
      const [referenceCoverage, referenceAccuracy] = challenge.phrases[index];
      return Math.sign(coverage - referenceCoverage || accuracy - referenceAccuracy);
    });
    return { better: deltas.filter((delta) => delta > 0).length,
      tied: deltas.filter((delta) => delta === 0).length, behind: deltas.filter((delta) => delta < 0).length, deltas };
  }

  function showChallenge(link) {
    const element = (id) => document.getElementById(id);
    const dialog = element("challenge-dialog");
    const url = element("challenge-link");
    const image = element("challenge-qr");
    const download = element("challenge-download");
    const status = element("challenge-share-status");
    if (!challengeDialogWired) {
      challengeDialogWired = true;
      element("copy-challenge").addEventListener("click", async () => {
        const value = url.value;
        try {
          await navigator.clipboard.writeText(value);
          if (dialog.open && url.value === value) status.textContent = "Link copiato.";
        } catch {
          if (!dialog.open || url.value !== value) return;
          url.focus();
          url.select();
          status.textContent = "Il link è selezionato. Usa Copia per condividerlo.";
        }
      });
      dialog.addEventListener("close", () => {
        if (dialog.open) return;
        url.value = "";
        image.removeAttribute("src");
        download.removeAttribute("href");
      });
    }
    url.value = link;
    status.textContent = "";
    try {
      image.src = download.href = OcarinaHeroScoreQR.imageForLink(link);
      image.hidden = download.hidden = false;
    } catch {
      image.hidden = download.hidden = true;
      status.textContent = "Puoi condividere questa sfida usando il link.";
    }
    if (!dialog.open) dialog.showModal();
  }

  return { concert, chamberConcert, pluckedConcert, festivalConcert, concerts, concertEditions, concertResult,
    loadConcert, loadConcertSummaries, saveConcert, concertKey, loadConcertProgress, startConcertProgress, chartFingerprint,
    validateConcertProgress, saveConcertProgress, clearConcertProgress, getGoal, evaluateGoal, earnedGoal, earnedGoals, saveGoal,
    restoredPerformanceEntries,
    createChallenge, readChallenge, matchesChallenge, compareChallenge, showChallenge, personalChallenge, savePersonalChallenge };
})();

if (typeof module === "object") module.exports = OcarinaHeroPerformanceEvents;
