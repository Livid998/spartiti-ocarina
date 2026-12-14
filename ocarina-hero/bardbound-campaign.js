"use strict";

const BardboundCampaign = (() => {
  const key = "ocarinaHero.bardboundCampaign.v1";
  const difficultyLevels = ["facile", "normale", "esperto"];
  const unlocks = ["initial", "arrival", "first-star"];
  const legacyStages = [0, 1, 3, 4, 5, 6, 6];
  const medalLabels = ["Esibizione completata", "Bronzo", "Argento", "Oro"];
  const maximumSaveLength = 100_000;
  const legacyArrivalFor = (index) => legacyStages[index] ?? 0;

  const programs = [
    {
      id: "bosco", title: "Bosco", family: "ocarina", mentor: "Iva", crest: "bosco",
      skill: "Segui il battito", color: "#315548", patch: "Foglia di quercia",
      intro: "Senti come tira il vento fra i rami? Prendi l’ocarina. Ti do io il tempo.",
      invitation: "La tua melodia si sente fin dall’altra parte del torrente. Scegli due brani e chiudiamo con la lanterna.",
      closing: "Il traghetto ti aspetta. Cuci questa foglia sul mantello e porta la melodia con te.",
      solo: [
        ["martino", "Fra Martino", 0], ["inno", "Inno alla gioia (tema)", 0],
        ["stellina", "Brilla, brilla, stellina", 0], ["scarborough-fair", "Scarborough Fair", 0],
        ["lucciole", "Sentiero delle lucciole", 0], ["greensleeves", "Greensleeves", 0],
        ["il-richiamo-del-vento", "Il richiamo del vento", 0],
      ],
      final: ["lanterna-lago", "Lanterna sul lago", 0, "lanterna-lago-ensemble", ["ocarina", "arpa"]],
    },
    {
      id: "lago", title: "Lago", family: "arpa", mentor: "Neri", crest: "lago",
      skill: "Pizzica e scivola fra le corde", color: "#2b5568", patch: "Lanterna sul molo",
      intro: "Siediti a prua. Passa un dito sulle corde e lascia che sia l’acqua a risponderti.",
      invitation: "Sei pronto per la traversata. Scegli due melodie e, al ritorno, fai cantare insieme arpa e ocarina.",
      closing: "La lanterna è accesa. La vedranno anche le carovane, oltre il lago.",
      solo: [
        ["corde-del-vento", "Le corde del vento", 0, "corde-del-vento-arpa"],
        ["gymnopedie-1", "Gymnopédie n. 1", 0, "gymnopedie-1-arpa"],
        ["carefree", "Carefree", 1], ["arirang", "Arirang", 1, "arirang-arpa"],
        ["canone-in-re", "Canone in Re", 1], ["loceano-infinito", "L’oceano infinito", 2],
        ["clair-de-lune", "Clair de lune", 2, "clair-de-lune-arpa"],
      ],
      final: ["sakura-sakura", "Sakura Sakura", 2, "sakura-sakura-ensemble", ["arpa", "ocarina"]],
    },
    {
      id: "deserto", title: "Deserto", family: "tamburo", mentor: "Mara", crest: "deserto",
      skill: "Alterna il centro e il bordo", color: "#935332", patch: "Sole della carovana",
      intro: "Il centro chiama la carovana. Il bordo le indica quando muoversi. Cominciamo piano.",
      invitation: "Hanno sentito il segnale. Suoniamo ancora due brani e poi chiamiamo la carovana con Danza di fuoco.",
      closing: "Siamo tutti in cammino. Porta questo sole con te fino al Borgo.",
      solo: [
        ["girotondo", "Giro giro tondo", 0, "girotondo-tamburo"],
        ["drunken-sailor", "Drunken Sailor", 0], ["tamburi-del-mercato", "Tamburi del mercato", 1],
        ["when-the-saints-go-marching-in", "When the Saints Go Marching In", 1, "when-the-saints-go-marching-in-tamburo"],
        ["la-cavalcata-delleroe-oltre-lorizzonte", "La cavalcata dell’eroe – Oltre l’orizzonte", 1],
        ["la-danza-tarantella-napoletana", "La danza (Tarantella napoletana)", 2],
        ["stage-1-level-24", "Rame sulle dune", 2],
      ],
      final: ["sangue-dei-gerudo", "Danza di fuoco", 2, "sangue-dei-gerudo-ensemble", ["tamburo", "ocarina"]],
    },
    {
      id: "borgo", title: "Borgo della Festa", family: "fisarmonica", mentor: "Timo", crest: "festa",
      skill: "Sostieni la melodia con il mantice", color: "#8a4731", patch: "Nastro della festa",
      intro: "Io accelero appena vedo i ballerini. Tieni il basso, così stavolta andiamo a tempo.",
      invitation: "La piazza è piena. Scegli tu i primi due brani, poi mettiamo tutta la forza nel finale.",
      closing: "Mi hai aspettato sul cambio. La prossima volta farò lo stesso con te.",
      solo: [
        ["valzer-di-vetro", "Valzer di vetro", 0, "valzer-di-vetro-fisarmonica"],
        ["torna-a-surriento", "Torna a Surriento", 1], ["santa-lucia", "Santa Lucia", 1],
        ["habanera-da-carmen", "Habanera da Carmen", 1], ["el-choclo", "El choclo", 2],
        ["la-paloma", "La Paloma", 2], ["il-banchetto-del-vulcano", "Il banchetto del vulcano", 2],
      ],
      final: ["funiculi-funicula", "Funiculì, Funiculà", 0, "funiculi-funicula-ensemble", ["fisarmonica", "tamburo"]],
    },
    {
      id: "torre", title: "Torre delle Campane", family: "clavicembalo", mentor: "Ofelia", crest: "salotto",
      skill: "Fai dialogare le due mani", color: "#674153", patch: "Campana di rame",
      intro: "Il carillon della torre ha due voci. Una chiama, l’altra risponde. Prova e ascolta il vuoto fra loro.",
      invitation: "Il meccanismo è pronto. Scegli due brani per farlo prendere il ritmo, poi proviamo La Follia.",
      closing: "Sentila. La campana più piccola risponde di nuovo alla grande. Il Passo saprà che stai arrivando.",
      solo: [
        ["minuetto-sol", "Minuetto in Sol", 0, "minuetto-sol-clavicembalo"],
        ["ponte-rame", "Il ponte di rame", 0, "ponte-rame-clavicembalo"],
        ["sneaky-snitch", "Sneaky Snitch", 1], ["danza-della-fata-confetto", "Danza della Fata Confetto", 1],
        ["la-commedia-delle-maschere", "La commedia delle maschere", 2],
        ["shchedryk-carol-of-the-bells", "Shchedryk (Carol of the Bells)", 2],
        ["invenzione-n-1-bwv-772", "Invenzione n. 1 BWV 772", 1],
      ],
      final: ["la-follia", "La Follia", 2, "la-follia-ensemble", ["clavicembalo", "ocarina"]],
    },
    {
      id: "passo", title: "Passo delle Nevi", family: "violoncello", mentor: "Iria", crest: "notturno",
      skill: "Accompagna la frase con l’arco", color: "#3d4266", patch: "Stella sulla neve",
      intro: "Quassù si sente il respiro fra le note. Prova a tenere l’arco in movimento anche quando la frase si fa piano.",
      invitation: "Scegli due melodie per il rifugio. All’ultima, riprenderò io il tuo tema.",
      closing: "Questi canti meritano di tornare al Castello. Vieni, conosco la strada.",
      solo: [
        ["sentiero-delle-stelle", "Il sentiero delle stelle", 0, "sentiero-delle-stelle-violoncello"],
        ["the-skye-boat-song", "The Skye Boat Song", 1],
        ["londonderry-air", "Londonderry Air", 1, "londonderry-air-violoncello"],
        ["hiraeth", "Il filo nella neve", 1], ["il-cigno", "Il cigno", 2], ["the-great-sea", "Corrente sotto il ghiaccio", 2],
        ["preludio-della-suite-i-bwv-1007", "Preludio della Suite I BWV 1007", 2],
      ],
      final: ["air-bach", "Aria sulla quarta corda", 0, "air-bach-ensemble", ["violoncello", "ocarina"]],
    },
    {
      id: "castello", title: "Sale del Castello", family: "pianoforte", mentor: "Leda", crest: "orchestra",
      skill: "Alterna le mani e lascia respirare gli accordi", color: "#766044", patch: "Le sette terre",
      intro: "Il pianoforte è accordato. Suona le prime note che ti ha dato Iva. Le altre voci troveranno il loro posto.",
      invitation: "Il programma è quasi pronto. Scegli due brani, poi invita tutti a suonare la ballata con te.",
      closing: "Quella frase l’ho riconosciuta. L’hai portata fin qui dal Bosco, e adesso la conosciamo tutti.",
      solo: [
        ["first-light", "Prima luce", 0, "first-light-pianoforte"],
        ["per-elisa", "Per Elisa (tema)", 0, "per-elisa-pianoforte"],
        ["al-chiaro-di-luna-i-movimento", "Al chiaro di luna (I movimento)", 1],
        ["sonatina-op-36-n-1", "Sonatina op. 36 n. 1", 1], ["il-valzer-della-principessa", "Il valzer della principessa", 2],
        ["the-long-dark", "La finestra della sala", 2], ["the-entertainer", "The Entertainer", 1, "the-entertainer-pianoforte"],
      ],
      final: ["la-ballata-delle-sette-terre", "La ballata delle sette terre", 2, "la-ballata-delle-sette-terre-ensemble",
        ["pianoforte", "violoncello", "arpa"]],
    },
  ];

  function songEntry([song, title, unlock, edition = song, families], family) {
    return Object.freeze({ song, title, family, unlock: unlocks[unlock], edition,
      families: Object.freeze(families ?? [family]) });
  }

  const chapters = Object.freeze(programs.map(({ solo, final, ...scene }) => Object.freeze({
    ...scene,
    solos: Object.freeze(solo.map((row) => songEntry(row, scene.family))),
    finale: songEntry(final, scene.family),
  })));
  const chapterIndices = new Map(chapters.map((chapter, index) => [chapter.id, index]));
  const songChapters = new Map(chapters.flatMap((chapter) => [...chapter.solos, chapter.finale]
    .map((entry) => [entry.song, { chapter, entry }])));

  const object = (value) => value !== null && typeof value === "object" && !Array.isArray(value);
  const identifier = (value) => typeof value === "string" && /^[a-z0-9][a-z0-9._-]{0,159}$/i.test(value);
  const integer = (value, min, max = Number.MAX_SAFE_INTEGER) => Number.isSafeInteger(value) && value >= min && value <= max;
  const number = (value, min, max) => Number.isFinite(value) && value >= min && value <= max;
  const equal = (left, right) => JSON.stringify(left) === JSON.stringify(right);
  const failure = (reason) => ({ ok: false, saved: false, reason });
  const success = (data) => ({ ok: true, saved: true, ...data });

  function leg(value) {
    if (!object(value) || !identifier(value.song) || !identifier(value.edition) || !identifier(value.revision) ||
        !difficultyLevels.includes(value.level) || !number(value.speed, .5, 1.15)) return null;
    const { song, edition, revision, level, speed } = value;
    return { song, edition, revision, level, speed: Math.round(speed * 1000) / 1000 };
  }

  function result(value) {
    const ref = leg(value);
    if (!ref || !integer(value.stars, 0, 3) || !integer(value.score, 0) ||
        !number(value.coverage, 0, 100) || !number(value.accuracy, 0, 100)) return null;
    const { stars, score, coverage, accuracy } = value;
    return { ...ref, stars, score, coverage, accuracy };
  }

  function qualification(value) {
    if (!object(value) || !identifier(value.song) || !identifier(value.edition) || !identifier(value.revision) ||
        !integer(value.stars, 1, 3)) return null;
    const { song, edition, revision, stars } = value;
    return { song, edition, revision, stars };
  }

  function sameEdition(left, right) {
    return left.song === right.song && left.edition === right.edition;
  }

  function isAvailable(entry, chapterOpen, qualified) {
    return entry.unlock === "initial" || (chapterOpen && (entry.unlock === "arrival" || qualified.length > 0));
  }

  function checkedQualification(rows, chapter) {
    if (!Array.isArray(rows) || rows.length > 3) return null;
    const qualified = [];
    for (const raw of rows) {
      const entry = qualification(raw);
      const expected = entry && chapter.solos.find((solo) => sameEdition(entry, solo));
      if (!expected || qualified.some((item) => item.song === entry.song) || !isAvailable(expected, true, qualified)) return null;
      qualified.push(entry);
    }
    return qualified;
  }

  function checkedLegs(rows, chapter, qualified) {
    if (!Array.isArray(rows) || rows.length !== 3 || qualified.length !== 3) return null;
    const legs = rows.map(leg);
    if (legs.includes(null) || legs[0].song === legs[1].song || !sameEdition(legs[2], chapter.finale)) return null;
    for (const entry of legs.slice(0, 2)) {
      if (qualified.some((item) => item.song === entry.song) ||
          !chapter.solos.some((solo) => sameEdition(entry, solo))) return null;
    }
    return legs;
  }

  function checkedRun(value, chapter) {
    if (!object(value) || !identifier(value.id) || value.chapterId !== chapter.id || !integer(value.updatedAt, 0) ||
        !Array.isArray(value.results) || value.results.length > 3) return null;
    const qualified = checkedQualification(value.qualified, chapter);
    const legs = qualified && checkedLegs(value.legs, chapter, qualified);
    if (!legs) return null;
    const results = [];
    for (const [index, raw] of value.results.entries()) {
      const entry = result(raw);
      if (!entry || !equal(leg(entry), legs[index])) return null;
      results.push(entry);
    }
    return { id: value.id, chapterId: chapter.id, qualified, legs, results, updatedAt: value.updatedAt };
  }

  function summary(run) {
    if (!run || run.results.length !== 3) return null;
    const total = (key) => run.results.reduce((sum, entry) => sum + entry[key], 0);
    const stars = total("stars");
    const every = (minimum) => run.results.every((entry) => entry.stars >= minimum);
    const medal = stars >= 8 && every(2) ? 3 : stars >= 5 && every(1) ? 2 : every(1) ? 1 : 0;
    return { id: run.id, chapterId: run.chapterId, stars, medal, label: medalLabels[medal],
      score: total("score"), coverage: Math.floor(total("coverage") / 3), accuracy: Math.floor(total("accuracy") / 3),
      updatedAt: run.updatedAt };
  }

  function stronger(candidate, previous) {
    if (!candidate) return false;
    if (!previous) return true;
    const left = summary(candidate);
    const right = summary(previous);
    return (left.medal - right.medal || left.stars - right.stars || left.score - right.score ||
      left.accuracy - right.accuracy || left.coverage - right.coverage) > 0;
  }

  function emptyChapter() {
    return { qualified: [], active: null, alternate: null, best: null, latest: null };
  }

  function emptyState() {
    return { version: 1, legacyThrough: null, progress: {} };
  }

  function validateSnapshot(value) {
    if (!object(value) || value.version !== 1 || !object(value.progress) ||
        (value.legacyThrough !== null && !integer(value.legacyThrough, 0, chapters.length - 1))) return null;
    const progress = {};
    const attemptOwners = new Map();
    for (const [id, raw] of Object.entries(value.progress)) {
      const chapter = chapters[chapterIndices.get(id)];
      if (!chapter || !object(raw)) return null;
      const qualified = checkedQualification(raw.qualified, chapter);
      const active = raw.active === null ? null : checkedRun(raw.active, chapter);
      const alternate = raw.alternate == null ? null : checkedRun(raw.alternate, chapter);
      const best = raw.best === null ? null : checkedRun(raw.best, chapter);
      const latest = raw.latest === null ? null : checkedRun(raw.latest, chapter);
      if (!qualified || (raw.active !== null && (!active || active.results.length === 3 || !equal(active.qualified, qualified))) ||
          (raw.alternate != null && (!alternate || alternate.results.length === 3)) ||
          (raw.best !== null && (!best || best.results.length !== 3)) ||
          (raw.latest !== null && (!latest || latest.results.length !== 3)) ||
          (best === null) !== (latest === null) || (active && [alternate, best, latest].some((run) => run?.id === active.id)) ||
          (alternate && [best, latest].some((run) => run?.id === alternate.id))) return null;
      progress[id] = { qualified, active, alternate, best, latest };
      for (const run of [active, alternate, best, latest].filter(Boolean)) {
        const owner = attemptOwners.get(run.id);
        if (owner && (owner.chapterId !== id || !compatible(owner, run))) return null;
        attemptOwners.set(run.id, run);
      }
    }
    const state = { version: 1, legacyThrough: value.legacyThrough, progress };
    for (const id of Object.keys(progress)) {
      if (!chapterUnlocked(state, id)) return null;
    }
    return state;
  }

  function chapterUnlocked(state, id) {
    const index = chapterIndices.get(id);
    return index !== undefined && (index === 0 || index <= (state.legacyThrough ?? 0) ||
      Boolean(state.progress[chapters[index - 1].id]?.best));
  }

  function changed(storage, raw, next) {
    const encoded = JSON.stringify(next);
    if (encoded.length > maximumSaveLength) return failure("limit");
    if (storage.getItem(key) !== raw) return failure("conflict");
    storage.setItem(key, encoded);
    return success();
  }

  function read(storage) {
    if (!storage) return { state: emptyState(), error: "storage" };
    try {
      const raw = storage.getItem(key);
      if (raw === null) return { raw, state: emptyState() };
      if (typeof raw !== "string" || raw.length > maximumSaveLength) return { error: "unsupported" };
      let state = null;
      try { state = validateSnapshot(JSON.parse(raw)); } catch {}
      return state ? { raw, state } : { error: "unsupported" };
    } catch {
      return { error: "storage" };
    }
  }

  function optionalGlobal(name) {
    try { return globalThis[name]; } catch { return undefined; }
  }

  function defaultId(now) {
    const random = globalThis.crypto?.randomUUID?.() ?? Math.random().toString(36).slice(2);
    return "esibizione-" + now.toString(36) + "-" + random;
  }

  function create({ storage = optionalGlobal("localStorage"), coordinator = optionalGlobal("navigator")?.locks, now = Date.now,
    makeId = defaultId, editionAvailable = () => true, writable = () => true } = {}) {
    function snapshot() {
      const { state, error } = read(storage);
      return error === "unsupported" ? null : state ?? emptyState();
    }

    function transact(apply) {
      function work() {
        if (!writable()) return failure("inactive");
        const { raw, state, error } = read(storage);
        if (error) return failure(error);
        const outcome = apply(state);
        if (!outcome.ok || !outcome.state) return outcome;
        const { state: next, ...answer } = outcome;
        try {
          const save = changed(storage, raw, next);
          return save.ok ? answer : save;
        } catch { return failure("storage"); }
      }

      if (!coordinator?.request) return Promise.resolve(work());
      try { return Promise.resolve(coordinator.request(key, work)).catch(() => failure("storage")); }
      catch { return Promise.resolve(failure("storage")); }
    }

    function patch(state, id, progress, answer = {}) {
      return success({ ...answer, state: { ...state, progress: { ...state.progress, [id]: progress } } });
    }

    function view(id) {
      const chapter = chapters[chapterIndices.get(id)];
      if (!chapter) return null;
      const state = snapshot() ?? emptyState();
      const unlocked = chapterUnlocked(state, id);
      const progress = state.progress[id] ?? emptyChapter();
      const qualified = progress.qualified;
      const solos = chapter.solos.map((entry) => ({ ...entry,
        unlocked: unlocked && isAvailable(entry, true, qualified),
        qualified: qualified.some((item) => item.song === entry.song),
      }));
      return { chapter, unlocked, qualified, solos,
        candidates: qualified.length < 3 ? [] : solos.filter((entry) => !entry.qualified),
        finale: { ...chapter.finale, unlocked: unlocked && qualified.length === 3 },
        active: progress.active, alternate: progress.alternate, best: summary(progress.best), latest: summary(progress.latest) };
    }

    function hasCatalogAccess(song) {
      const reference = songChapters.get(song);
      if (!reference) return null;
      const { chapter, entry } = reference;
      const state = snapshot() ?? emptyState();
      return isAvailable(entry, chapterUnlocked(state, chapter.id), state.progress[chapter.id]?.qualified ?? []);
    }

    function recordSolo(id, value) {
      const chapter = chapters[chapterIndices.get(id)];
      const entry = qualification(value);
      const expected = chapter && entry && chapter.solos.find((solo) => sameEdition(entry, solo));
      if (!expected) return Promise.resolve(failure("invalid"));
      return transact((state) => {
        const progress = state.progress[id] ?? emptyChapter();
        if (!chapterUnlocked(state, id) || !isAvailable(expected, true, progress.qualified)) return failure("locked");
        if (progress.qualified.some((item) => item.song === entry.song) || progress.qualified.length === 3) {
          return success({ added: false, qualified: progress.qualified });
        }
        const qualified = [...progress.qualified, entry];
        return patch(state, id, { ...progress, qualified }, { added: true, qualified });
      });
    }

    function qualifyFromRecords(id, entries) {
      const chapter = chapters[chapterIndices.get(id)];
      if (!chapter || !Array.isArray(entries)) return Promise.resolve(failure("invalid"));
      return transact((state) => {
        if (!chapterUnlocked(state, id)) return failure("locked");
        const progress = state.progress[id] ?? emptyChapter();
        const qualified = [...progress.qualified];
        const eligible = entries.map(qualification).flatMap((entry) => {
          const expected = entry && chapter.solos.find((solo) => sameEdition(entry, solo));
          return expected ? [[expected, entry]] : [];
        });
        if (!qualified.length) {
          const first = eligible.find(([expected]) => isAvailable(expected, true, qualified));
          if (first) qualified.push(first[1]);
        }
        for (const [expected, entry] of eligible) {
          if (qualified.length === 3) break;
          if (isAvailable(expected, true, qualified) && !qualified.some((item) => item.song === entry.song)) {
            qualified.push(entry);
          }
        }
        const added = qualified.length - progress.qualified.length;
        return added ? patch(state, id, { ...progress, qualified }, { added, qualified }) :
          success({ added, qualified });
      });
    }

    function migrateLegacy(reachedIndex) {
      if (!integer(reachedIndex, -1, legacyStages.length - 1)) return Promise.resolve(failure("invalid"));
      return transact((state) => {
        if (state.legacyThrough !== null) return success({ migrated: false });
        const legacyThrough = legacyArrivalFor(reachedIndex);
        return success({ migrated: true, state: { ...state, legacyThrough } });
      });
    }

    function start(id, entries) {
      const chapter = chapters[chapterIndices.get(id)];
      if (!chapter) return Promise.resolve(failure("invalid"));
      return transact((state) => {
        if (!chapterUnlocked(state, id)) return failure("locked");
        const progress = state.progress[id] ?? emptyChapter();
        if (progress.active) return { ...failure("exists"), active: progress.active };
        const legs = checkedLegs(entries, chapter, progress.qualified);
        if (!legs || !legs.every(editionAvailable)) return failure("invalid");
        const updatedAt = now();
        const attemptId = makeId(updatedAt);
        if (!integer(updatedAt, 0) || !identifier(attemptId) || findRun(state, attemptId)) return failure("conflict");
        const active = { id: attemptId, chapterId: id, qualified: progress.qualified, legs, results: [], updatedAt };
        return patch(state, id, { ...progress, active }, { active });
      });
    }

    function findRun(state, id) {
      for (const chapter of chapters) {
        const progress = state.progress[chapter.id];
        const found = [progress?.active, progress?.alternate, progress?.latest, progress?.best].find((run) => run?.id === id);
        if (found) return { chapter, progress, found };
      }
      return null;
    }

    function finish(id, index, value) {
      const entry = result(value);
      if (!identifier(id) || !integer(index, 0, 2) || !entry) return Promise.resolve(failure("invalid"));
      return transact((state) => {
        const run = findRun(state, id);
        if (!run) return failure("not-found");
        const { chapter, progress, found } = run;
        if (!equal(leg(entry), found.legs[index])) return failure("invalid");
        if (index > found.results.length) return failure("conflict");
        if (index < found.results.length) {
          if (!equal(found.results[index], entry)) return failure("conflict");
          return success({ duplicate: true, progress: found, summary: summary(found), firstCompletion: false });
        }
        if (progress.active?.id !== id) return failure("inactive");
        const updatedAt = now();
        if (!integer(updatedAt, 0)) return failure("invalid");
        const nextRun = { ...found, results: [...found.results, entry], updatedAt: Math.max(updatedAt, found.updatedAt) };
        const done = summary(nextRun);
        const firstCompletion = Boolean(done && !progress.best);
        const best = stronger(done && nextRun, progress.best) ? nextRun : progress.best;
        const next = { ...progress, active: done ? null : nextRun, best, latest: done ? nextRun : progress.latest };
        return patch(state, chapter.id, next, { progress: nextRun, summary: done, firstCompletion });
      });
    }

    function discard(id) {
      return transact((state) => {
        const run = findRun(state, id);
        if (!run) return failure("not-found");
        const { chapter, progress } = run;
        if (progress.active?.id === id) return patch(state, chapter.id, { ...progress, active: null });
        if (progress.alternate?.id === id) return patch(state, chapter.id, { ...progress, alternate: null });
        return failure("not-found");
      });
    }

    function switchAttempt(id) {
      return transact((state) => {
        const run = findRun(state, id);
        if (!run || run.progress.alternate?.id !== id) return failure("not-found");
        const { chapter, progress, found } = run;
        return patch(state, chapter.id, { ...progress, active: found, alternate: progress.active,
          qualified: found.qualified }, { active: found });
      });
    }

    function restore(value) {
      return transact((state) => {
        const merged = mergeSnapshots(state, value);
        return merged ? success({ state: merged.snapshot, skipped: merged.skipped }) : failure("conflict");
      });
    }

    return { view, hasCatalogAccess, recordSolo, qualifyFromRecords, migrateLegacy, start, finish, discard, switchAttempt,
      snapshot, restore };
  }

  function compatible(left, right) {
    const common = Math.min(left.results.length, right.results.length);
    return equal(left.legs, right.legs) && equal(left.qualified, right.qualified) &&
      equal(left.results.slice(0, common), right.results.slice(0, common));
  }

  function latestRun(left, right) {
    if (!left) return right;
    if (!right) return left;
    return right.updatedAt > left.updatedAt ? right : left;
  }

  function mergeQualification(left, right) {
    const joined = [...left];
    for (const entry of right) {
      if (joined.length === 3) break;
      if (!joined.some((item) => item.song === entry.song)) joined.push(entry);
    }
    return joined;
  }

  function mergeSnapshots(current, backup) {
    const localState = validateSnapshot(current);
    const received = validateSnapshot(backup);
    if (!localState || !received) return null;
    const progress = { ...localState.progress };
    const skipped = [];
    for (const chapter of chapters) {
      const id = chapter.id;
      const incoming = received.progress[id];
      if (!incoming) continue;
      const local = progress[id] ?? emptyChapter();
      const localAttempts = [local.active, local.alternate, local.best, local.latest].filter(Boolean);
      function verified(run) {
        if (!run) return null;
        const match = localAttempts.find((item) => item.id === run.id);
        if (!match || compatible(match, run)) return run;
        skipped.push(id);
        return null;
      }
      const incomingBest = verified(incoming.best);
      const incomingLatest = verified(incoming.latest);
      let best = stronger(incomingBest, local.best) ? incomingBest : local.best;
      if (stronger(incomingLatest, best)) best = incomingLatest;
      const latest = latestRun(local.latest, incomingLatest) ?? best;
      const runs = new Map();
      const completed = [local.best, local.latest, incomingBest, incomingLatest].filter(Boolean);
      for (const run of [local.active, local.alternate, verified(incoming.active), verified(incoming.alternate)].filter(Boolean)) {
        if (completed.some((item) => item.id === run.id)) continue;
        const existing = runs.get(run.id);
        if (!existing || run.results.length > existing.results.length) runs.set(run.id, run);
      }
      const [active = null, alternate = null, extra] = runs.values();
      if (extra) skipped.push(id);
      const qualified = active?.qualified ?? mergeQualification(local.qualified, incoming.qualified);
      progress[id] = { qualified, active, alternate, best, latest };
    }
    const legacyThrough = Math.max(localState.legacyThrough ?? -1, received.legacyThrough ?? -1);
    const snapshot = validateSnapshot({ ...localState, progress, legacyThrough: legacyThrough < 0 ? null : legacyThrough });
    return snapshot ? { snapshot, skipped: [...new Set(skipped)] } : null;
  }

  return { chapters, create, key, validateSnapshot, mergeSnapshots, legacyArrivalFor };
})();

if (typeof module === "object") module.exports = BardboundCampaign;
