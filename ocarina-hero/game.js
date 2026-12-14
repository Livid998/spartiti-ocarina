"use strict";

(() => {
  const { makeChart, monophonicTrack, arrangeTrack, makeKeyboard, makePlayChart, practicePhrase, phraseWindows,
    gameKeys, gameModes, gradeLabels, evaluateDifficulty, starsFor, validScore, builtInSongs,
    RhythmRound, formatTime, tempoTimeline } = OcarinaHeroMusic;
  const instrument = OcarinaHeroInstrument;
  const instrumentLayouts = OcarinaHeroLayouts;
  const familyPerformances = OcarinaHeroFamilyPerformances;
  const performanceArrangement = OcarinaHeroPerformanceArrangement;
  const { makeBacking } = OcarinaHeroAccompaniment;
  const { mixedSong, accordionSong, accordionSourceId, lanternSong, lanternSourceId, harpRehearsal,
    legacyMixedId, legacyAccordionId, trials, authoredEditions } = OcarinaHeroEnsemblePlay;
  const performanceEvents = OcarinaHeroPerformanceEvents;
  const { concert: lanternConcert, chamberConcert, pluckedConcert, festivalConcert, concerts, concertEditions } = performanceEvents;
  const groupProgram = "gruppo-lanterne";
  const groupSet = ["lanterna-lago", "danza-dei-korogu", "rondo-all-hyruliana"];
  const groupProgress = OcarinaHeroGroupProgress.create();
  const groupChoices = new Map();
  const groupArrangements = new WeakMap();
  const $ = (id) => document.getElementById(id);
  const screens = ["brani", "brano", "editor", "catalogo", "percorso", "profilo", "ascolta", "suona", "bottega", "inventario", "gioca"];
  const desktopLayout = matchMedia("(min-width: 1000px) and (hover: hover) and (pointer: fine)");
  const release = document.querySelector('meta[name="ocarina-build"]');
  const offlineAudio = BardboundOfflineAudio;
  const build = Number(release.content);
  const bardboundCatalog = typeof BardboundRepertoire !== "undefined" ? BardboundRepertoire : null;
  const profileReset = typeof OcarinaHeroProfileReset === "undefined" ? null : OcarinaHeroProfileReset;
  const profileGeneration = profileReset?.generation();
  const profileCurrent = () => !profileReset || profileReset.isCurrent(profileGeneration);
  const campaign = typeof BardboundCampaign !== "undefined"
    ? BardboundCampaign.create({ editionAvailable: (leg) => Boolean(campaignScore(leg)), writable: profileCurrent }) : null;
  const canVisitShop = () => !campaign || campaign.view("borgo").unlocked;
  const shopOpeningNote = "La Bottega apre quando raggiungi il Borgo della Festa.";
  const inventoryStoryObjects = [
    { event: "prologo.apertura", art: "invito-busta", title: "L’invito del Castello", detail: "La lettera che Leda ha spedito a Iva." },
    { event: "borgo.dopoconcerto", art: "verbale-piegato", title: "Copia del verbale", detail: "La copia con la piega che Timo ti ha affidato." },
    { event: "torre.dopoconcerto", art: "nota-di-prova", title: "Appunto di prova", detail: "Il foglio che Ofelia ha unito al verbale." },
    { event: "castello.dopoconcerto", art: "programma-finale", title: "Il programma del concerto", detail: "Il programma che riporta i nomi dei musicisti." },
  ];
  const bardboundLegacyAccessKey = "ocarinaHero.bardboundLegacyAccess.v1";
  const catalogEntries = new Map(
    [...document.querySelectorAll(".catalog-list a[data-midi]")].map((link) => [
      link.dataset.midi.normalize("NFC").toLowerCase(),
      { title: link.querySelector("strong").textContent, preferredTrack: Number(link.dataset.track ?? 0) },
    ])
  );
  const libraryKey = "ocarinaHero.library.v1";
  const legacyRecordsKey = "ocarinaHero.records.v1";
  const reducedChartRecordsKey = "ocarinaHero.records.v2";
  const recordsKey = "ocarinaHero.records.v3";
  const adaptiveFingering = "adaptive";
  const adaptiveRecordVersion = "gesti-v1";
  const sustainVersion = 2;
  const layoutVersion = 4;
  const compatibleLayouts = [layoutVersion, 3, 2, 1];
  const bowPoints = 25;
  const sustainingFamilies = new Set(["ocarina", "fisarmonica", "violoncello"]);
  const audioKey = "ocarinaHero.audio.v1";
  const keyboardKey = "ocarinaHero.keyboard.v1";
  const looksKey = "ocarinaHero.looks.v1";
  const arrangementsKey = "ocarinaHero.arrangements.v1";
  const editionsKey = "ocarinaHero.editions.v1";
  const legacyHarpKey = "ocarinaHero.legacyHarp.v1";
  const workshopKey = "ocarinaHero.workshop.v1";
  const scrollRateKey = "ocarinaHero.scrollRate.v1";
  const scrollRates = [0.8, 1, 1.25, 1.5];
  const suggestedScrollRate = 1.25;
  const mixVersion = 3;
  const harpPieceId = "corde-del-vento";
  const timbres = {
    ocarina: { label: "Ocarina", image: "assets/ocarina-rame.png", gesture: "Tocca, scorri e tieni le note lunghe." },
    arpa: { label: "Lira", image: "assets/arpa.webp", gesture: "Pizzica una corda o scorri sulle sette corde." },
    fisarmonica: { label: "Fisarmonica", image: "assets/fisarmonica.webp", gesture: "Bassi a sinistra. Tieni un tasto a destra e scorri in verticale per muovere il mantice." },
    tamburo: { label: "Tamburo", gesture: "Colpisci la pelle per il suono grave e il bordo per l’accento secco." },
    clavicembalo: { label: "Clavicembalo", gesture: "Tocca due tasti, uno per mano, per suonare gli accordi." },
    violoncello: { label: "Violoncello", gesture: "Tieni premuta la nota e muovi il dito in verticale per controllare l’arco." },
    pianoforte: { label: "Pianoforte", gesture: "Alterna le mani e lascia risuonare le note degli accordi." },
  };
  const colors = ["#a6d4c9", "#9aced0", "#b3cfb5", "#efd38b", "#edbc81", "#e4a998", "#c3dca5", "#b6c8df"];
  const thumbColors = ["#98ded4", "#f0ca82"];
  const noteMarkOffsets = [-1, 0, 1];
  const tapSlop = 4;
  const slideLead = .065;
  const slideGap = .55;
  const libraryCategories = [
    ["tradizionali", "Tradizionali"],
    ["classica", "Classica"],
    ["contemporanea", "Contemporanea"],
    ["ragtime", "Ragtime"],
    ["originali", "Originali"],
    ["personali", "I miei spartiti"],
  ];
  const spotlightIds = ["danza-dei-korogu", "a-kind-of-hope", "rondo-all-hyruliana", "the-entertainer", "scarborough-fair", "gymnopedie-1"];
  const concertSongs = OcarinaHeroConcert.songs;
  const gradeOrder = { tranquillo: 0, medio: 1, impegnativo: 2 };
  const titleOrder = new Intl.Collator("it", { sensitivity: "base", numeric: true });
  const courseStartKey = "ocarinaHero.courseStart.v1";
  const requiredCourseSongs = 3;
  const courseStages = [
    { title: "Bosco", crest: "bosco", skill: "Segui il battito", color: "#315548", targets: [
      ["martino", "facile"], ["greensleeves", "facile"], ["scarborough-fair", "facile"],
      ["londonderry-air", "facile"], ["lanterna-lago", "facile"],
    ] },
    { title: "Lago", crest: "lago", skill: "Accompagna le note lunghe", color: "#2b5568", instrument: "arpa", targets: [
      ["gymnopedie-1", "facile"], ["air-bach", "facile"], ["a-kind-of-hope", "facile"],
      ["pavane-faure", "facile"], ["mattino", "facile"], [harpPieceId, "facile"],
    ] },
    { title: "Festa di paese", crest: "festa", skill: "Segui gli accenti della danza", color: "#8a4731", instrument: "fisarmonica", extraInstrument: "tamburo", targets: [
      ["girotondo", "normale"], ["funiculi-funicula", "facile"], ["sicilienne-faure", "facile"],
      ["sentiero-del-mare", "normale"], ["danza-dei-korogu", "facile"], ["sangue-dei-gerudo", "facile"],
    ] },
    { title: "Salotto", crest: "salotto", skill: "Alterna i pollici", color: "#674153", warmup: "corde-del-vento", instrument: "clavicembalo", targets: [
      ["ponte-rame", "normale"], ["minuetto-sol", "normale"], ["the-entertainer", "facile"],
      ["solace-joplin", "facile"], ["maple-leaf-rag", "facile"], ["la-follia", "facile"],
    ] },
    { title: "Notturno", crest: "notturno", skill: "Dai respiro alle frasi", color: "#3d4266", instrument: "violoncello", targets: [
      ["first-light", "facile"], ["valzer-di-vetro", "normale"], ["sentiero-delle-stelle", "normale"],
      ["clair-de-lune", "facile"], ["arabesque-debussy", "facile"], ["air-bach", "facile"],
    ] },
    { title: "Orchestra", crest: "orchestra", skill: "Tieni il tempo con l’ensemble", color: "#766044", instrument: "pianoforte", targets: [
      ["inno", "normale"], ["per-elisa", "facile"], ["primavera-vivaldi", "facile"],
      ["estate-gerudo", "normale"], ["primavera-korogu", "normale"], ["first-light", "facile"],
    ] },
    { title: "Concerto", crest: "concerto", skill: "Metti insieme i gesti imparati", color: "#6d343d", targets: [
      ["la-follia", "facile"], ["rondo-all-hyruliana", "normale"], ["sangue-dei-gerudo", "normale"],
      ["marcia-turca", "normale"], ["sonata-n5", "facile", "2"],
    ] },
  ];
  const ratings = {
    perfect: ["Perfetto"], good: ["Bene"], early: ["Bene", "In anticipo"], late: ["Bene", "In ritardo"],
    "too-early": ["Troppo presto"], "too-late": ["Troppo tardi"], hold: ["Tieni premuto"], pair: ["Tocca l’altro tasto"],
    short: ["Rilascio", "Troppo presto"], miss: ["Mancata"], extra: ["Fuori tempo"],
  };
  const freeLanes = makeKeyboard([60, 62, 64, 65, 67, 69, 71, 72]);
  const baseFreeLayouts = Object.fromEntries(Object.keys(timbres).filter((family) => family !== "ocarina")
    .map((family) => [family, instrumentLayouts.forFamily(family)]));
  const legacyGameKeys = gameKeys.map((key, id) => ({ id, key, label: "Tasto " + (id + 1), kind: "pad", column: id }));
  const legacyFreeKeys = freeLanes.map(({ key, pitch }, id) => ({
    id, key, pitch, label: OcarinaMidi.noteName(pitch), kind: "pad", column: id,
  }));
  const legacyPresets = [...builtInSongs(), ...OcarinaHeroGuestScores, ...concertSongs];
  const presets = [...legacyPresets, ...(bardboundCatalog?.presets ?? [])];
  const harpWarmup = harpRehearsal(presets.find(({ id }) => id === harpPieceId));
  const ensembles = new Map([["danza-dei-korogu", mixedSong], [accordionSourceId, accordionSong], [lanternSourceId, lanternSong]].flatMap(([id, arrange]) => {
    const source = presets.find((item) => item.id === id);
    const score = source && arrange(source);
    return score ? [[id, score]] : [];
  }));
  const legacyEnsembles = new Map([["danza-dei-korogu", legacyMixedId], [accordionSourceId, legacyAccordionId]]);
  const repertoire = authoredEditions(presets);
  const editions = new Map(presets.map((source) => {
    const written = repertoire.get(source.id);
    const base = written?.base ?? (source.id === harpPieceId ? harpWarmup : source) ?? source;
    const scoresWithParts = [
      ...OcarinaHeroClassicalPerformances.editionsFor(source),
      ...OcarinaHeroConcertPerformances.editionsFor(source),
      ...OcarinaHeroTraditionalPerformances.editionsFor(source),
    ];
    const scoreList = [base, ...scoresWithParts, ...(base === source ? [] : [source]), ensembles.get(source.id),
      ...(written?.alternatives ?? []), ...(bardboundCatalog?.editionsFor(source) ?? [])].filter(Boolean);
    return [source.id, [...new Map(scoreList.map((score) => [score.id, score])).values()]];
  }));
  const scoreById = new Map();
  const sourceById = new Map();
  for (const source of presets) {
    for (const score of editions.get(source.id)) {
      scoreById.set(score.id, score);
      sourceById.set(score.id, source);
    }
  }
  let storedSongs = readLibrary() ?? [];
  let records = readRecords();
  let courseStart = readCourseStart(records);
  let selectedCourseStage;
  let courseView = groupProgress.concert() || performanceEvents.loadConcertProgress() ? "concerti" : "viaggio";
  let profileReturn;
  let legacyRecords = readRecords(legacyRecordsKey);
  let reducedChartRecords = readRecords(reducedChartRecordsKey);
  const audio = readAudio();
  const keyboardBindings = readKeyboardBindings();
  const looks = readLooks();
  let legacyHarp = readLegacyHarp();
  if (!canSelectTimbre(audio.timbre)) audio.timbre = "ocarina";
  let galleryFamily = audio.timbre;
  let gallerySections = [];
  let galleryPreview = 0;
  let galleryVoices = [];
  let scrollRate = readScrollRate();
  const manuallySetSpeed = new Map();
  const sessionSongs = new Map();
  const library = [...presets, ...storedSongs];
  const inputs = new Map();
  const keyboardDecks = new WeakMap();
  const padTouches = new Map();
  const ringingPads = new Map();
  const padAtlases = new Map();
  const padFrameAnimations = new Map();
  const padReturnFrames = [
    { backgroundPosition: "0% 100%", transform: "translateY(-1px)" },
    { backgroundPosition: "0% 100%", transform: "translateY(0)" },
  ];
  const selectedTracks = new Map();
  const editionSettings = readEditionSettings();
  const trackCharts = new WeakMap();
  const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
  const touchLandscape = window.matchMedia("(orientation: landscape) and (hover: none) and (pointer: coarse)");
  const gameField = makeSurface("lanes");
  const gameBackdrop = makeSurface("lane-backdrop");
  const noteFaces = new Map();
  const noteLabels = Array.from({ length: 128 }, (_, pitch) => OcarinaMidi.noteName(pitch).replace(/-?\d+$/, ""));
  const listenField = makeSurface("listen-roll");
  const goldSteps = [...$("gold-steps").children];
  let screen;
  let song;
  let activeTrack;
  let performanceItem;
  let performanceTrack;
  let ensembleChoice;
  let ensemblePreview;
  let listeningEdition;
  let instrumentTrial;
  let trialReturnSong;
  let equippedLooks;
  let concertRun;
  let campaignRun;
  let campaignSolo;
  let campaignMigration;
  let journey;
  let storyPractice;
  let storyFieldRoute;
  let finishGameLoading;
  let storyResultDelay;
  const storyFieldHash = "#prova-percorso";
  let inheritedCatalog = false;
  const campaignQualificationScans = new Map();
  let concertSelection = lanternConcert.id;
  let groupRun;
  let groupConcert;
  let groupTakeId;
  let groupResult;
  let incomingChallenge;
  let resultChallenge;
  let phraseGoal;
  let chart;
  let listenPitches = [];
  let playChart;
  let phrases = [];
  let suggestedPhrase;
  let calibration;
  let padBounds = [];
  let laneAppearance = -1;
  let session;
  let preparingLead;
  let warmingSamples;
  let preparingPassagePractice;
  let rotationPause;
  let result;
  let loading = false;
  let checkingVersion = false;
  let runToken = 0;
  let importWave;
  let libraryReturnId;
  let libraryPreviewId;
  let frame = 0;
  let renderedJudgment;
  const renderedPadJudgments = [];
  let renderedScore;
  let judgmentAnimation;
  const freePads = makePads("suona", legacyFreeKeys, $("free-pads"));
  const gamePads = makePads("gioca", legacyGameKeys, $("pads"));
  const paintedLayouts = new WeakMap();
  const ensembleHudOptions = { labelFor: (family) => timbres[family].label, iconFor: familyIcon };
  const gameEnsembleHud = OcarinaHeroEnsembleHUD.create($("game-instrument-cue"), ensembleHudOptions);
  const listenEnsembleHud = OcarinaHeroEnsembleHUD.create($("listen-instrument-cue"), ensembleHudOptions);
  const publicSongs = new Set(scoreById.keys());
  const profileSongIds = new Map([...sourceById].map(([id, source]) => [id, source.id]));
  for (const [source, id] of legacyEnsembles) profileSongIds.set(id, source);
  const profile = OcarinaHeroProfile.create({ songIds: profileSongIds, onChange: () => { if (equippedLooks) applyTimbre(); } });
  const shop = OcarinaHeroShop.create({ looks: OcarinaHeroLooks, instrument,
    describe(family, look) {
      const price = profile.price(look.id);
      const missing = !look.sample && !hasInstrument(family) && !canBorrowBaseLook(family, look);
      const trial = missing ? instrumentTrialTarget(family) : null;
      return {
        price, owned: !price || profile.owns(look.id),
        unlocked: !missing && (!look.reward || courseRewards().has(look.id)),
        equipped: audio.timbre === family && activeLook(family).id === look.id,
        balance: profile.totals().balance,
        familyName: timbres[family].label,
        trial,
        requirement: trial ? "Prova dello strumento · " + trial.title : look.reward,
      };
    },
    buy: (id) => canVisitShop() ? profile.buy(id) : { ok: false, reason: "locked" },
  });
  const workshop = OcarinaHeroWorkshop.create({ instrument,
    getTimbre: (family) => equippedLooks[family].timbre,
    getPadArt: (family) => equippedLooks[family].padSrc,
    onComplete: ({ mode, score, total }) => {
      if (!total || score / total < .7) return;
      const progress = new Set(workshopMilestones());
      progress.add(mode);
      try { localStorage.setItem(workshopKey, JSON.stringify([...progress])); } catch {}
      updateProfile();
    },
  });
  let editorTrial;
  const editor = OcarinaHeroEditor({
    onSave: saveEditorScore, onTry: tryEditorScore, onPlay: prepareEditorAudio,
    onPreview: (pitch, when, duration) => playLead(pitch, when, duration, { channel: "editor", releaseGroup: "editor" }),
    onStop: () => { if (screen === "editor") instrument.stop(); },
    now: () => instrument.time,
  });

  function write(id, text) {
    const node = $(id);
    if (node.textContent !== text) node.textContent = text;
  }

  function readLibrary() {
    try {
      const saved = JSON.parse(localStorage.getItem(libraryKey) ?? "[]");
      if (!Array.isArray(saved)) return null;
      return saved.filter((item) => validScore(item) && /^(midi|score|edit)-/.test(item.id));
    } catch {
      return null;
    }
  }

  function readAudio() {
    const defaults = { ...instrument.balancedMix, offset: 0, timbre: "ocarina", mixVersion };
    try {
      const saved = JSON.parse(localStorage.getItem(audioKey) ?? "{}") ?? {};
      const standardBase = (!Number.isFinite(saved.ocarina) || saved.ocarina === defaults.ocarina) &&
        (saved.base === .2 && (saved.mixVersion ?? 0) < 2 || saved.base === .45 && saved.mixVersion === 2);
      return {
        ocarina: Number.isFinite(saved.ocarina) ? Math.min(1, Math.max(0, saved.ocarina)) : defaults.ocarina,
        base: Number.isFinite(saved.base) && !standardBase ? Math.min(1, Math.max(0, saved.base)) : defaults.base,
        offset: Number.isFinite(saved.offset) ? Math.min(.25, Math.max(-.25, saved.offset)) : defaults.offset,
        timbre: Object.hasOwn(timbres, saved.timbre) ? saved.timbre : defaults.timbre,
        mixVersion,
      };
    } catch {
      return defaults;
    }
  }

  function readScrollRate() {
    try {
      const saved = Number(localStorage.getItem(scrollRateKey));
      if (scrollRates.includes(saved)) return saved;
    } catch {}
    return suggestedScrollRate;
  }

  function readLooks() {
    try {
      const saved = JSON.parse(localStorage.getItem(looksKey) ?? "{}");
      return Object.fromEntries(Object.keys(timbres).map((family) => [family, saved?.[family]]));
    } catch {
      return {};
    }
  }

  function readKeyboardBindings() {
    try {
      const saved = JSON.parse(localStorage.getItem(keyboardKey) ?? "{}");
      return new Map(Object.entries(saved ?? {}).filter(([, keys]) => Array.isArray(keys)));
    } catch { return new Map(); }
  }

  function readEditionSettings() {
    try {
      const saved = JSON.parse(localStorage.getItem(editionsKey) ?? "null");
      if (saved) return cleanEditionSettings(saved);
    } catch {}
    let preferences = [];
    try { preferences = JSON.parse(localStorage.getItem(arrangementsKey) ?? "[]"); } catch {}
    const migrated = migrateArrangements(preferences);
    try { localStorage.setItem(editionsKey, JSON.stringify(migrated)); } catch {}
    return migrated;
  }

  function migrateArrangements(preferences, source = records, hadHarp = legacyHarp) {
    const selected = new Set(Array.isArray(preferences) ? preferences : []);
    const choices = [];
    const unlocked = [];
    for (const [id, score] of ensembles) {
      if (selected.has(id)) choices.push([id, score.id]);
      if (selected.has(id) || ensembleFamilies(score).every((family) => family === "ocarina" ||
          (family === "arpa" && hadHarp) || editionStars(source, trials[family]) > 0) ||
          editionStars(source, score) > 0 || editionStars(source, { id: legacyEnsembles.get(id), parts: [{}] }) > 0) {
        unlocked.push(score.id);
      }
    }
    return { choices, unlocked };
  }

  function cleanEditionSettings(saved) {
    const includes = (source, id) => editions.get(source)?.some((score) => score.id === id);
    const choices = Array.isArray(saved.choices) ? saved.choices.filter((pair) =>
      Array.isArray(pair) && includes(pair[0], pair[1])) : [];
    const unlocked = Array.isArray(saved.unlocked) ? saved.unlocked.filter((id) => scoreById.has(id)) : [];
    return { choices: [...new Map(choices)], unlocked: [...new Set(unlocked)] };
  }

  function readLegacyHarp() {
    try {
      if (localStorage.getItem(legacyHarpKey) === "1") return true;
      if (localStorage.getItem(editionsKey) !== null || editionStars(records, trials.arpa) > 0) return false;
      const previousScore = presets.find(({ id }) => id === harpPieceId);
      const known = audio.timbre === "arpa" || Boolean(looks.arpa) || editionStars(records, previousScore) > 0;
      if (known) localStorage.setItem(legacyHarpKey, "1");
      return known;
    } catch {}
    return false;
  }

  function updateProfile() {
    const practice = workshopMilestones();
    const milestones = [
      concerts.some(({ id }) => performanceEvents.loadConcert(id)?.medal > 0) && { id: "first-concert", coins: 4 },
      performanceEvents.earnedGoals().length > 0 && { id: "signature-phrase", coins: 2 },
      practice.includes("loop") && { id: "workshop-loop", coins: 2 },
      practice.includes("ear") && { id: "ear-training", coins: 2 },
    ].filter(Boolean);
    const firstProfileStages = courseProgress().stages;
    const campaignStages = ["bosco", "lago", "borgo", "torre", "passo", "castello", "deserto"];
    const stages = journey && !campaignMigration
      ? campaignStages.map((id) => ({ complete: Boolean(campaign.view(id)?.best) }))
      : firstProfileStages;
    return profile.update({ records, legacy: [legacyRecords, reducedChartRecords], stages,
      songIds: profileSongIds, instruments: Object.keys(trials).filter((family) => hasInstrument(family)), milestones });
  }

  let selectedInventoryLook;

  function renderInventory(focus) {
    $("inventory-shop-link").hidden = !canVisitShop();
    const rewards = courseRewards();
    const filter = $("profile-family-filter").value;
    const active = document.activeElement?.dataset.inventoryLook;
    const equipment = Object.entries(OcarinaHeroLooks).filter(([family]) => !filter || family === filter)
      .flatMap(([family, options]) => options.map((look) => ({ family, look,
        usable: ownsLook(family, look, rewards), equipped: family === audio.timbre && look === equippedLooks[family],
      }))).filter(({ look, usable }) => usable || profile.owns(look.id))
      .sort((left, right) => Number(right.equipped) - Number(left.equipped));
    const selected = equipment.find(({ look }) => look.id === selectedInventoryLook) ?? equipment[0];
    selectedInventoryLook = selected?.look.id;
    $("inventory-selection").hidden = !selected;
    const equip = $("inventory-equip");
    const unlock = $("inventory-unlock");
    equip.onclick = null;
    if (selected) {
      const { family, look, usable, equipped } = selected;
      $("inventory-selection-art").src = look.portraitSrc;
      write("inventory-selection-title", look.title);
      write("inventory-selection-voice", [timbres[family].label, look.voice, look.sample && "Campionato"].filter(Boolean).join(" · "));
      $("inventory-selection-equipped").hidden = !equipped;
      equip.hidden = equipped || !usable;
      equip.setAttribute("aria-label", "Equipaggia " + look.title);
      equip.onclick = () => {
        if (!equipLook(family, look)) return;
        renderInventory(look.id);
        write("inventory-status", look.title + " in uso.");
      };
      unlock.hidden = usable;
      if (!usable) {
        const trial = instrumentTrialTarget(family);
        unlock.href = trial?.href ?? "#percorso";
        unlock.textContent = trial?.available ? "Vai alla prova" : "Sblocca nel Percorso";
      }
    }
    const collection = equipment.map(({ family, look, equipped }) => {
      const row = document.createElement("li");
      const option = document.createElement("button");
      option.type = "button";
      option.className = "inventory-choice";
      option.dataset.inventoryLook = look.id;
      option.toggleAttribute("data-equipped", equipped);
      option.setAttribute("aria-pressed", String(look.id === selectedInventoryLook));
      const art = document.createElement("img");
      art.src = lookIcon(look);
      art.alt = "";
      art.width = art.height = 72;
      art.decoding = "async";
      art.draggable = false;
      const title = document.createElement("strong");
      title.textContent = look.title;
      const detail = document.createElement("small");
      detail.textContent = equipped ? "In uso" : timbres[family].label;
      option.append(art, title, detail);
      option.addEventListener("click", () => {
        selectedInventoryLook = look.id;
        renderInventory(look.id);
        $("inventory-selection").scrollIntoView({ block: "nearest" });
      });
      row.append(option);
      return row;
    });
    if (!collection.length) {
      const empty = document.createElement("li");
      empty.className = "world-empty";
      empty.textContent = "Non hai ancora strumenti di questa famiglia.";
      collection.push(empty);
    }
    $("profile-collection").replaceChildren(...collection);
    if (focus || active) $("profile-collection").querySelector('[data-inventory-look="' + CSS.escape(focus || active) + '"]')?.focus({ preventScroll: true });
    const scenes = journey?.storySnapshot().scenes ?? {};
    const legacyArrival = campaign?.snapshot()?.legacyThrough ?? 0;
    const objects = inventoryStoryObjects.filter(({ event }) => {
      if (scenes[event]) return scenes[event].status === "seen";
      if (!campaign) return false;
      const chapter = event.split(".")[0];
      return chapter === "prologo" ? campaign.view("lago").unlocked
        : Boolean(campaign.view(chapter).best || legacyArrival >
          BardboundCampaign.chapters.findIndex(({ id }) => id === chapter));
    }).map(({ art, title, detail }) => {
      const row = document.createElement("li");
      const image = document.createElement("img");
      image.src = "assets/story/props/" + art + ".webp";
      image.alt = "";
      image.width = image.height = 60;
      image.draggable = false;
      const copy = document.createElement("span");
      const heading = document.createElement("strong");
      heading.textContent = title;
      const text = document.createElement("small");
      text.textContent = detail;
      copy.append(heading, text);
      row.append(image, copy);
      return row;
    });
    if (!objects.length) {
      const empty = document.createElement("li");
      empty.className = "world-empty";
      empty.textContent = "Qui troverai gli oggetti raccolti durante il Viaggio.";
      objects.push(empty);
    }
    $("inventory-story-items").replaceChildren(...objects);
  }

  function renderProfile() {
    renderCampaignDiary();
    const link = $("profile-goal");
    if (journey) {
      const stages = BardboundCampaign.chapters.map(({ id }) => campaign.view(id));
      const target = stages.find(({ active }) => active) ?? stages.find(({ unlocked, best }) => unlocked && !best);
      link.hidden = !target;
      write("profile-next", target ? (target.active ? "Riprendi l’Esibizione · " : "Percorso · ") + target.chapter.title
        : "Hai concluso la Ballata delle sette terre.");
      link.onclick = target ? () => { courseView = "viaggio"; journey.choose(target.chapter.id, { renderNow: false }); } : null;
    } else {
      const progress = courseProgress().stages;
      const goal = progress.findIndex(({ stage }) => stage.instrument && !hasInstrument(stage.instrument));
      const { level, next } = profile.totals();
      link.hidden = goal < 0 && level === 5;
      if (goal < 0) {
        write("profile-next", next);
        link.onclick = () => { selectedCourseStage = undefined; };
      } else {
        const { stage, unlocked } = progress[goal];
        const nextStop = unlocked ? goal : progress.slice(0, goal).findLastIndex((entry) => entry.unlocked);
        const venue = progress[Math.max(0, nextStop)].stage.title;
        write("profile-next", unlocked
          ? "Ottieni una stella nella prova «" + stage.title + "» per sbloccare " + timbres[stage.instrument].label + "."
          : "Completa «" + venue + "» per avvicinarti alla prova «" + stage.title + "».");
        link.onclick = () => { selectedCourseStage = Math.max(0, nextStop); };
      }
    }

    const best = new Map();
    const scores = new Map([...library, ...scoreById.values()].map((item) => [item.id, item]));
    for (const [source, legacyId] of legacyEnsembles) scores.set(legacyId, { ...scores.get(source), id: legacyId });
    for (const [key, record] of [...legacyRecords, ...reducedChartRecords, ...records]) {
      const item = scores.get(OcarinaHeroProfile.itemId(key));
      if (item && record.score > 0 && betterRecord(record, best.get(item))) best.set(item, record);
    }
    const rows = [...best].sort(([, first], [, second]) =>
      second.stars - first.stars || second.score - first.score).slice(0, 3).map(([item, record]) => {
      const row = document.createElement("li");
      const button = document.createElement("a");
      const name = document.createElement("span");
      const stars = document.createElement("strong");
      const points = document.createElement("small");
      button.href = "#brano";
      const source = sourceById.get(item.id) ?? library.find(({ id }) => id === profileSongIds.get(item.id)) ?? item;
      button.addEventListener("click", () => {
        if (source !== item && canPlayEdition(source, item)) selectEdition(source, item);
        else openSong(source);
      });
      name.textContent = songTitle(source) + (source !== item ? " · " +
        (scoreById.has(item.id) ? editionName(source, item) : "Ensemble precedente") : "");
      stars.className = "profile-record-stars";
      stars.setAttribute("aria-label", record.stars + " stelle su 3");
      stars.setAttribute("role", "img");
      for (let index = 0; index < 3; index++) {
        const star = document.createElement("img");
        star.src = "assets/kit/feedback/star.webp";
        star.alt = "";
        star.width = star.height = 19;
        star.draggable = false;
        star.toggleAttribute("data-empty", index >= record.stars);
        stars.append(star);
      }
      points.textContent = scoreText(record.score);
      button.append(name, stars, points);
      row.append(button);
      return row;
    });
    $("profile-records").replaceChildren(...rows);
    $("profile-records-empty").hidden = Boolean(rows.length);
  }

  function renderCampaignDiary() {
    if (!journey) return;
    const name = profile.snapshot().name;
    const host = $("bardbound-diary");
    host.hidden = !name;
    document.querySelector('[data-profile-jump="bardbound-diary-title"]').hidden = !name;
    if (!name) return;
    write("bardbound-diary-title", "Diario di " + name);
    const entries = BardboundCampaign.chapters.flatMap((chapter) => {
      const state = campaign.view(chapter.id);
      if (!state.unlocked) return [];
      const details = document.createElement("details");
      const summary = document.createElement("summary");
      summary.textContent = chapter.title + " · " + chapter.mentor;
      details.append(summary);
      const chaptersScenes = journey.diaryScenes(chapter.id);
      if (chaptersScenes.length) {
        const scenes = document.createElement("ul");
        scenes.className = "bardbound-diary-scenes";
        for (const scene of chaptersScenes) {
          const item = document.createElement("li");
          const action = document.createElement("button");
          action.type = "button";
          action.className = "button secondary bardbound-diary-replay";
          action.textContent = scene.label + " · " + scene.title;
          action.onclick = async () => {
            if (await scene.open() && scene.label === "Riprendi" && screen === "profilo") action.textContent = "Rileggi · " + scene.title;
          };
          item.append(action);
          scenes.append(item);
        }
        details.append(scenes);
      } else {
        const intro = document.createElement("p");
        intro.textContent = "«" + name + ", " + chapter.intro[0].toLocaleLowerCase("it") + chapter.intro.slice(1) + "»";
        details.append(intro);
      }
      if (state.best) {
        const artwork = globalThis.BardboundCutscenes?.chapterIllustrations?.[chapter.id];
        if (artwork) {
          const illustration = document.createElement("img");
          illustration.src = "assets/story/art/" + artwork + ".webp";
          illustration.className = "bardbound-diary-illustration";
          illustration.alt = "";
          illustration.loading = "lazy";
          details.append(illustration);
        }
        const closing = document.createElement("p");
        closing.textContent = chapter.closing;
        const patch = document.createElement("p");
        patch.className = "bardbound-eyebrow";
        patch.textContent = chapter.patch + " · " + state.best.label;
        if (!chaptersScenes.length) details.append(closing);
        details.append(patch);
      }
      if (state.active) {
        const review = document.createElement("a");
        review.href = "#percorso";
        review.textContent = "Vai all’Esibizione in corso";
        review.onclick = () => { courseView = "viaggio"; journey.choose(chapter.id, { renderNow: false }); };
        details.append(review);
      }
      return [details];
    });
    const list = $("bardbound-diary-scenes");
    const open = [...list.querySelectorAll("details")].filter((detail) => detail.open)
      .map((detail) => detail.firstElementChild.textContent);
    for (const entry of entries) entry.open = open.includes(entry.firstElementChild.textContent);
    list.replaceChildren(...entries);
    const rewards = currentRewards();
    $("bardbound-diary-rewards").replaceChildren(...[
      ["Quest", rewards.quests], ["Trofei", rewards.trophies],
    ].map(([label, achievements]) => {
      const section = document.createElement("section");
      const heading = document.createElement("h3");
      heading.textContent = label;
      const list = document.createElement("ul");
      list.className = "bardbound-songs";
      for (const achievement of achievements) {
        const row = document.createElement("li");
        const title = document.createElement("strong");
        title.textContent = achievement.title;
        const progress = document.createElement("p");
        progress.className = "meta";
        progress.textContent = achievement.unlocked ? "Sbloccato" : achievement.details;
        row.append(title, progress);
        for (const step of achievement.progress) {
          const meter = document.createElement("progress");
          meter.max = step.objective;
          meter.value = step.current;
          meter.setAttribute("aria-label", step.label);
          const label = document.createElement("small");
          label.textContent = step.label + " · " + step.current + " / " + step.objective;
          row.append(label, meter);
        }
        list.append(row);
      }
      section.append(heading, list);
      return section;
    }));
  }

  function readRewards() {
    try {
      const raw = localStorage.getItem(BardboundRewards.key);
      return raw ? BardboundRewards.validateSnapshot(JSON.parse(raw)) : BardboundRewards.emptySnapshot();
    } catch { return null; }
  }

  function currentRewards(snapshot = readRewards()) {
    const { experienceLevel: level, balance } = profile.totals();
    const chapters = BardboundCampaign.chapters.map(({ id }) => {
      const best = campaign.view(id).best;
      return { id, complete: Boolean(best), medal: best?.medal ?? 0 };
    });
    const fixedSets = concerts.map(({ id }) => ({ id, medal: performanceEvents.loadConcert(id)?.medal ?? 0 }));
    return BardboundRewards.evaluate({ level, balance, purchases: profile.snapshot().purchases,
      legacyAccess: inheritedCatalog ? true : [], chapters, concerts: fixedSets, snapshot });
  }

  function catalogAccess(item, evaluation) {
    if (!journey || !presets.includes(item)) return { unlocked: true };
    if (inheritedCatalog && legacyPresets.includes(item)) return { unlocked: true };
    const reward = (evaluation ?? currentRewards()).bySong.get(item.id);
    if (reward) return reward;
    const access = campaign.hasCatalogAccess(item.id);
    return { unlocked: access !== false, details: "Raggiungi la tappa o ottieni la prima stella nel Percorso." };
  }

  function renderCatalogDetail() {
    if (!song) return;
    const state = catalogAccess(song);
    const button = $("feature-buy-song");
    const note = $("feature-unlock");
    $("play-song").hidden = !state.unlocked;
    note.hidden = state.unlocked;
    const shopClosed = !state.unlocked && state.purchaseId && !canVisitShop();
    note.textContent = state.unlocked ? "" : shopClosed ? shopOpeningNote : state.details;
    button.hidden = state.unlocked || !state.purchaseId;
    button.disabled = shopClosed || !state.ready;
    write("feature-buy-label", shopClosed ? "Offerta al Borgo" : state.ready ? "Acquista · " + state.price + " gettoni" : "Servono " + state.price + " gettoni");
  }

  function renderShop({ firstVisit = false } = {}) {
    const unlocked = canVisitShop();
    const wasClosed = $("shop-open").hidden;
    $("shop-open").hidden = !unlocked;
    $("shop-closed").hidden = unlocked;
    $("shop-heading-actions").hidden = !unlocked;
    if (!unlocked) {
      shop.leave();
      return;
    }
    shop.enter(audio.timbre);
    shop.refresh();
    renderSongShop();
    if (firstVisit || wasClosed) void journey?.openShopStory?.();
  }

  function renderSongShop() {
    const host = $("bardbound-shop");
    host.hidden = !journey;
    if (!journey) return;
    const evaluation = currentRewards();
    $("bardbound-shop-songs").replaceChildren(...[...evaluation.bySong.values()]
      .filter(({ type }) => type === "shop").map((reward) => {
        const item = presets.find(({ id }) => id === reward.song);
        const row = document.createElement("li");
        row.className = "bardbound-song";
        const cover = document.createElement("img");
        cover.className = "shop-song-cover";
        cover.src = item ? coverPath(item) ?? "assets/kit/pictograms/book.webp" : "assets/kit/pictograms/book.webp";
        cover.alt = "";
        cover.width = cover.height = 56;
        cover.draggable = false;
        const text = document.createElement("div");
        text.className = "bardbound-song-copy";
        const title = document.createElement("strong");
        title.textContent = reward.title;
        const label = document.createElement("small");
        const state = item ? catalogAccess(item, evaluation) : reward;
        row.dataset.shopSongState = item ? state.unlocked ? "owned" : state.ready ? "available" : "locked" : "pending";
        label.textContent = item ? state.unlocked ? "In libreria" : reward.details + (state.ready ? "" : " · Gettoni insufficienti") : "Partitura in preparazione";
        if (item && !state.unlocked) {
          const coin = document.createElement("img");
          coin.src = "assets/kit/feedback/gettone.webp";
          coin.alt = "";
          coin.width = coin.height = 17;
          coin.draggable = false;
          label.prepend(coin);
        }
        text.append(title, label);
        row.append(cover, text);
        if (item) {
          const open = document.createElement("button");
          open.type = "button";
          open.className = "button secondary";
          open.textContent = state.unlocked ? "Apri brano" : "Vedi offerta";
          open.onclick = () => openSong(item);
          row.append(open);
        }
        return row;
      }));
  }

  function saveRewardEvidence(run, entry) {
    if (!journey || run.practice || run.challenge) return;
    const source = run.group?.group.item ?? sourceById.get(run.item.id);
    if (!source) return;
    const families = editionFamilies(run.item);
    const kind = run.group ? "group" : families.length > 1 ? "ensemble" : "solo";
    const successfulSwitch = run.sections.slice(1).some(({ start, family }) => {
      const note = run.round.notes.find((candidate) => candidate.family === family && candidate.start >= start - .001);
      return note?.result === "perfect" || note?.result === "good";
    });
    const data = {
      song: source.id, edition: run.item.id, kind, family: families[0], role: run.group?.role.id, stars: entry.stars,
      meter: run.item.parts[Number(run.choice) || 0]?.meter ?? run.item.meter,
      successfulSwitch, goldenTamburo: families.length === 1 && families[0] === "tamburo" && (run.gold?.summary()?.won ?? 0) > 0,
      qualifyingSolo: kind === "solo" && !run.campaign && !run.fixedConcert && run.choice === "0",
      revision: "score-" + performanceEvents.chartFingerprint(trackChart(run.item, "0").notation),
    };
    const qualification = entry.stars > 0 ? { edition: data.edition, round: run.round } : null;
    saveRewards((snapshot) => BardboundRewards.recordPerformance(snapshot, data)).then((saved) => {
      if (saved && data.qualifyingSolo) scanCampaignQualifications(qualification);
    });
  }

  function saveRewards(update) {
    const writeEvidence = () => {
      if (!profileCurrent()) return false;
      const current = readRewards();
      const updated = current && update(current);
      if (!updated) return false;
      const awarded = BardboundRewards.award(updated, currentRewards(updated));
      if (!awarded) return false;
      try {
        localStorage.setItem(BardboundRewards.key, JSON.stringify(awarded));
        return true;
      } catch { return false; }
    };
    if (navigator.locks?.request) return navigator.locks.request(BardboundRewards.key, writeEvidence).catch(() => false);
    return Promise.resolve(writeEvidence());
  }

  function workshopMilestones() {
    try {
      const saved = JSON.parse(localStorage.getItem(workshopKey) ?? "[]");
      return Array.isArray(saved) ? saved.filter((mode) => mode === "ear" || mode === "loop") : [];
    } catch { return []; }
  }

  function hasInstrument(family, source = records) {
    return family === "ocarina" || (family === "arpa" && legacyHarp) ||
      editionStars(source, trials[family]) > 0;
  }

  function canSelectTimbre(family) {
    return hasInstrument(family) || OcarinaHeroLooks[family]?.some((look) => look.sample && look.id === looks[family]);
  }

  async function prepareSamples(pitches, signal) {
    const timbres = [...pitches.keys()].filter(instrument.isSampleTimbre);
    if (!timbres.length || signal?.aborted) return false;
    const ready = await instrument.prepareSamples(timbres, { pitches, signal });
    if (signal?.aborted) return false;
    if (ready.size !== timbres.length) throw new Error("Un suono campionato non è disponibile. Controlla la connessione e riprova.");
    return true;
  }

  function sampleSchedule(notes, cues, voiceFor) {
    const requests = new Map();
    function add(timbre, pitch, at, lead = false) {
      if (!instrument.isSampleTimbre(timbre) || !Number.isInteger(pitch) || !Number.isFinite(at)) return;
      const key = timbre + ":" + pitch + ":" + Math.floor(at / 12);
      const current = requests.get(key);
      if (!current) requests.set(key, { timbre, pitch, at, leadAt: lead ? at : Infinity });
      else {
        current.at = Math.min(current.at, at);
        if (lead) current.leadAt = Math.min(current.leadAt, at);
      }
    }
    for (const note of notes) {
      add(voiceFor(note.family), note.pitch, note.start, true);
      for (const voice of groupedNotes(note)?.notes ?? []) add(voiceFor(voice.family ?? note.family), voice.pitch, note.start, true);
    }
    for (const cue of cues) {
      if (cue.type === "group-voice") add(cue.timbre ?? voiceFor(cue.family), cue.pitch, cue.start);
      else if (cue.type === "note" || cue.type === "guide") add(cue.timbre, cue.pitch, cue.start, true);
      else if (cue.type === "base") {
        for (const { role, pitch } of cue.voices) add(instrument.backingSampleTimbre(role), pitch, cue.start);
      }
    }
    return [...requests.values()].sort((a, b) => a.at - b.at || a.leadAt - b.leadAt);
  }

  function warmSampleBatch(requests, signal) {
    const pitches = new Map();
    for (const { timbre, pitch } of requests) {
      if (!pitches.has(timbre)) pitches.set(timbre, new Set());
      pitches.get(timbre).add(pitch);
    }
    return instrument.prepareSamples(pitches.keys(), { pitches, signal }).catch(() => undefined);
  }

  async function warmFirstAttack(samples, start) {
    const opening = samples.queue.filter(({ leadAt }) => leadAt <= start + 1.4)
      .sort((a, b) => a.leadAt - b.leadAt).slice(0, 3);
    if (!opening.length) return;
    let timer;
    try {
      await Promise.race([
        warmSampleBatch(opening, samples.controller.signal),
        new Promise((resolve) => { timer = setTimeout(resolve, 360); }),
      ]);
    } finally {
      clearTimeout(timer);
    }
  }

  function warmSamplesAhead(samples, time) {
    if (!samples || samples.pending || samples.controller.signal.aborted) return;
    const { queue } = samples;
    if (samples.next >= queue.length || queue[samples.next].at > time + 18) return;
    const end = Math.min(queue.length, samples.next + 4);
    const batch = [];
    while (samples.next < end && queue[samples.next].at <= time + 18) batch.push(queue[samples.next++]);
    samples.pending = true;
    warmSampleBatch(batch, samples.controller.signal).finally(() => { samples.pending = false; });
  }

  function playLead(pitch, when, duration, options = {}) {
    return instrument.note(pitch, when, duration, { ...options, timbre: options.timbre ?? equippedLooks?.[audio.timbre]?.timbre ?? audio.timbre });
  }

  function playReferenceNote(run, note, when, duration, guide, sampleOffset = 0) {
    const channel = guide ? (note.pulse ? "guide-bass" : "guide") : note.pulse ? "accordion-bass" : "player";
    return playLead(note.pitch, when, duration, {
      channel, musical: true, pulse: note.pulse, volume: guide ? run.guideVolume : 1,
      timbre: note.timbre ?? run.voiceFor(note.family), sampleOffset,
      releaseGroup: note.pulse ? undefined : run,
    });
  }

  function groupedNotes(note) {
    return note.compound ?? (note.ornament?.length > 1 ? { kind: "ornament", notes: note.ornament } : null);
  }

  function musicalStart(run, note) {
    const now = instrument.time;
    const written = run.started + note.start;
    return Math.max(now + .004, Math.min(written, now + .035));
  }

  function musicalDuration(run, note, when) {
    return Math.max(.016, note.hold ? run.started + note.end - when : note.end - note.start);
  }

  function connectedPhrases(notes, mainFamily) {
    const phrases = new WeakMap();
    let previous;
    for (const note of notes) {
      const family = note.family ?? mainFamily;
      if (!sustainingFamilies.has(family) || note.pulse || groupedNotes(note)) {
        if (!note.pulse) previous = undefined;
        continue;
      }
      const gap = previous ? note.start - previous.note.end : Infinity;
      const connected = gap >= -.001 && gap <= .018 && family === previous.family && note.phrase === previous.note.phrase;
      const phrase = connected ? previous.phrase : note;
      phrases.set(note, { phrase, preceding: connected ? previous.note : undefined });
      if (connected) phrases.get(previous.note).following = note;
      previous = { note, phrase, family };
    }
    return phrases;
  }

  function phraseReleaseGroup(run, note) {
    return note.phrase === undefined ? run : (run.releaseGroups[note.phrase] ??= {});
  }

  function playGroup(run, note, group) {
    const when = musicalStart(run, note);
    const chord = group.kind === "chord";
    const chordLead = chord ? group.notes.find((voice) => !voice.pulse) : null;
    const volume = chord ? Math.min(1, 1.18 / Math.sqrt(group.notes.length)) : 1;
    let ring = 0;
    const planned = run.arranged?.targets.get(note);
    const releaseGroup = phraseReleaseGroup(run, note);
    for (const [index, voice] of group.notes.entries()) {
      const prepared = planned?.[index];
      const delay = chord ? 0 : Math.max(0, voice.start - note.start);
      const start = when + delay;
      const duration = musicalDuration(run, voice, start);
      const release = playLead(voice.pitch, start, duration, {
        timbre: run.voiceFor(voice.family ?? note.family),
        channel: voice,
        releaseGroup: !chord || voice === chordLead ? releaseGroup : undefined,
        musical: true,
        duck: !voice.pulse && (!chord || voice === chordLead),
        pulse: voice.pulse,
        prepared: run.arranged?.clips.get(prepared),
        volume: volume * (voice.pulse ? .82 : 1) * (prepared?.volume ?? 1),
      });
      run.playedUntil = Math.max(run.playedUntil, start + Math.max(duration, release.ringDuration ?? 0) - run.started);
      captureGroupVoice(run, voice, start - run.started, duration);
      if (release.ringDuration) ring = Math.max(ring, delay + release.ringDuration);
    }
    return ring || undefined;
  }

  function captureGroupVoice(run, note, start, duration) {
    if (!run.takeEvents || start + duration <= 0 || start >= run.round.duration) return null;
    if (run.takeEvents.length >= 12000) {
      run.takeOverflow = true;
      return null;
    }
    const event = { pitch: note.pitch, start: Math.max(0, start), end: Math.min(start + duration, run.round.duration),
      family: note.family ?? run.family, pulse: Boolean(note.pulse) };
    if (event.end - event.start < .001) return null;
    run.takeEvents.push(event);
    return event;
  }

  function groupBacking(role, counterpart, take, from, duration, speed) {
    const events = role.backing({ from, duration, speed, includePartner: !take });
    const backing = [];
    const partner = [];
    for (const event of events) {
      const voices = [];
      for (const voice of event.voices) {
        if (voice.counterpart && voice.family) {
          partner.push({ ...voice, start: event.start, type: "group-voice" });
        } else voices.push(voice);
      }
      if (voices.length || event.accent) backing.push({ ...event, voices, type: "base" });
    }
    if (take) {
      for (const event of take.events) partner.push({ ...event, family: event.family ?? counterpart.family,
        timbre: event.timbre ?? take.timbre, duration: event.end - event.start, velocity: .92, type: "group-voice" });
    }
    return { backing, partner };
  }

  function playGroupVoice(run, cue, when, since = 0) {
    const length = cue.duration - since;
    if (length <= 0) return;
    playLead(cue.pitch, when, length, { channel: cue, releaseGroup: run.base, musical: true, backing: true, pulse: cue.pulse,
      timbre: cue.timbre ?? run.voiceFor(cue.family), sampleOffset: since, volume: .69 * (cue.velocity ?? 1) });
  }

  function readRecords(key = recordsKey) {
    try {
      const saved = JSON.parse(localStorage.getItem(key) ?? "[]");
      return new Map(saved.filter((entry) => Array.isArray(entry) && typeof entry[0] === "string").filter(([, record]) =>
        Number.isInteger(record?.stars) && record.stars >= 0 && record.stars <= 3 &&
        Number.isSafeInteger(record.score) && record.score >= 0 &&
        Number.isFinite(record.speed) && record.speed > 0));
    } catch {
      return new Map();
    }
  }

  function starText(count) {
    return "★".repeat(count) + "☆".repeat(3 - count);
  }

  function scoreText(points) {
    return points.toLocaleString("it-IT") + " punti";
  }

  function recordKey(item, choice, level, assisted = false) {
    return JSON.stringify(assisted ? [item.id, choice, level, "assistito-v2"] : [item.id, choice, level]);
  }

  function tempoChoiceKey(item, choice) {
    return JSON.stringify([item.id, choice]);
  }

  function tempoRecordKey(key, speed) {
    return JSON.stringify([...JSON.parse(key), "tempo", speed]);
  }

  function adaptiveRecordKey(key) {
    return JSON.stringify([...JSON.parse(key), adaptiveRecordVersion]);
  }

  function sustainRecordKey(key, family, version = sustainVersion) {
    const variant = (sustainingFamilies.has(family) ? "sostegni-v" : "attacchi-v") + version;
    return JSON.stringify([...JSON.parse(key), variant]);
  }

  function layoutRecordKey(key, version = 1) {
    const [item, choice, level, variant] = JSON.parse(key);
    return JSON.stringify([item, choice, level, variant + "-strumenti-v" + version]);
  }

  function updateRecordDisplay() {
    const profiles = Object.entries(gameModes).map(([level, mode]) => ({ level, label: mode.label }));
    profiles.push({ level: "facile", label: "Facile assistito · record precedente", assisted: true });
    const items = profiles.flatMap(({ level, label, assisted }) => {
      const base = recordKey(performanceItem ?? song, performanceChoice(), level, assisted);
      const currentSustain = sustainRecordKey(base, primaryFamily());
      const version = level === $("game-mode").value ? playChart?.layoutVersion :
        compatibleLayouts.find((candidate) => records.has(layoutRecordKey(currentSustain, candidate))) ?? 1;
      const currentKey = assisted ? base : version ? layoutRecordKey(currentSustain, version) : currentSustain;
      const available = assisted ? [base] : [currentKey, ...compatibleLayouts.map((candidate) => layoutRecordKey(currentSustain, candidate)),
        currentSustain, sustainRecordKey(base, primaryFamily(), 1), adaptiveRecordKey(base), base];
      const key = available.find((candidate) => records.has(candidate));
      const record = records.get(key);
      if (!record) return [];
      const row = document.createElement("li");
      const title = document.createElement("span");
      title.textContent = !assisted && key !== currentKey ? label + " · Record precedente" : label;
      const stars = document.createElement("strong");
      stars.className = "feature-rating";
      stars.setAttribute("role", "img");
      stars.setAttribute("aria-label", record.stars + " stelle su 3");
      for (let index = 0; index < 3; index++) {
        stars.append(editionIcon("assets/kit/feedback/star.webp", index < record.stars ? "earned" : "unearned"));
      }
      const detail = document.createElement("small");
      detail.textContent = scoreText(record.score) + " · " + Math.round(record.speed * 100) + "%";
      row.append(title, stars, detail);
      if (!assisted) {
        const results = [...$("game-speed").options].flatMap(({ value }) => {
          const speed = Number(value);
          const entry = records.get(tempoRecordKey(key, speed)) ?? (record.speed === speed ? record : null);
          return entry ? [entry] : [];
        });
        if (results.length > 1) {
          const tempos = document.createElement("details");
          tempos.className = "record-tempos";
          const caption = document.createElement("summary");
          caption.textContent = "Risultati per velocità";
          const list = document.createElement("ul");
          for (const entry of results) {
            const result = document.createElement("li");
            result.textContent = tempoPercent(entry.speed) + " · " + courseStarText(entry.stars) + " · " + scoreText(entry.score);
            list.append(result);
          }
          tempos.append(caption, list);
          row.append(tempos);
        }
      }
      return [row];
    });
    $("feature-records").hidden = !items.length;
    $("feature-records").replaceChildren(...items);
    const choice = $("track").value;
    const oldAssisted = records.get(JSON.stringify([song.id, choice, "facile", "assistito"]));
    const legacy = [...Object.keys(gameModes).map((level) =>
      reducedChartRecords.get(recordKey(song, choice, level))), oldAssisted].filter(Boolean)
      .reduce((best, entry) => betterRecord(entry, best) ? entry : best, legacyRecords.get(song.id));
    const oldEditionId = legacyEnsembles.get(song.id);
    const oldEnsemble = ensembleChoice && oldEditionId && Object.keys(gameModes).map((level) =>
      records.get(recordKey({ id: oldEditionId }, "0", level))).filter(Boolean)
      .reduce((best, entry) => betterRecord(entry, best) ? entry : best, null);
    const historic = oldEnsemble || (!ensembleChoice && legacy);
    $("legacy-record").hidden = !historic;
    $("feature-achievements").hidden = !items.length && !historic;
    if (historic) write("legacy-record", (oldEnsemble ? "Ensemble precedente" : "Record precedente") + " · " +
      starText(historic.stars) + " · " + scoreText(historic.score) + " · " + tempoPercent(historic.speed));
  }

  function betterRecord(entry, best) {
    return !best || entry.stars > best.stars || (entry.stars === best.stars &&
      (entry.score > best.score || (entry.score === best.score && entry.speed > best.speed)));
  }

  function recordCombo(record) {
    return Number.isSafeInteger(record?.bestCombo) ? Math.max(0, record.bestCombo) : 0;
  }

  function mergeRecord(entry, previous) {
    const best = betterRecord(entry, previous) ? entry : previous;
    const bestCombo = Math.max(recordCombo(entry), recordCombo(previous));
    return bestCombo > recordCombo(best) ? { ...best, bestCombo } : best;
  }

  function saveRecord(key, entry) {
    if (!profileCurrent()) return null;
    const current = readRecords();
    let updated = false;
    for (const [id, record] of records) {
      const previous = current.get(id);
      const merged = mergeRecord(record, previous);
      if (merged !== previous) {
        current.set(id, merged);
        updated = true;
      }
    }
    const before = courseProgress(current);
    const instrumentsBefore = new Set(Object.keys(trials).filter((family) => hasInstrument(family, current)));
    const opensEditions = entry.stars > 0 && editions.get(song.id)?.[0] === performanceItem &&
      editions.get(song.id).some((score) => !canPlayEdition(song, score));
    const previous = current.get(key);
    const improved = betterRecord(entry, previous);
    const merged = mergeRecord(entry, previous);
    if (merged !== previous) {
      current.set(key, merged);
      updated = true;
    }
    const tempoKey = tempoRecordKey(key, entry.speed);
    const tempoPrevious = current.get(tempoKey) ?? (previous?.speed === entry.speed ? previous : undefined);
    const tempoBest = mergeRecord(entry, tempoPrevious);
    if (tempoBest !== current.get(tempoKey)) {
      current.set(tempoKey, tempoBest);
      updated = true;
    }
    records = current;
    updateRecordDisplay();
    updateArrangementControls();
    renderLibrary();
    const rank = updateProfile();
    let saved = true;
    if (updated) {
      try {
        localStorage.setItem(recordsKey, JSON.stringify([...records]));
      } catch {
        saved = false;
      }
    }
    const after = courseProgress(current);
    const gained = after.stars - before.stars;
    const opened = after.stages.filter(({ unlocked }, index) => unlocked && !before.stages[index].unlocked);
    const rewardsBefore = courseRewards(before);
    const rewardsAfter = courseRewards(after);
    const ribbon = saved && improved ? "Nuovo record" : "";
    const summary = !saved ? "Record disponibile per questa sessione"
      : improved ? "" : "Record personale · " + scoreText(merged.score);
    const message = [
      summary,
      gained > 0 ? "+" + courseStarText(gained) + " nel Percorso" : "",
      ...(journey ? [] : opened.map(({ stage }) => "Nuova scena " + stage.title)),
      opensEditions ? "Nuove edizioni sbloccate" : "",
      ...Object.keys(trials).filter((family) => hasInstrument(family, current) && !instrumentsBefore.has(family))
        .map((family) => "Nuovo strumento · " + timbres[family].label),
      rank.earnedDelta > 0 ? "+" + rank.earnedDelta + (rank.earnedDelta === 1 ? " gettone" : " gettoni") : "",
      rank.rankChanged ? "Nuovo grado · " + rank.rank : "",
      ...[["meridiana", "Meridiana"], ["arpa-luna", "Arpa di luna"]]
        .filter(([id]) => rewardsAfter.has(id) && !rewardsBefore.has(id))
        .map(([, label]) => "Nuova veste " + label),
    ].filter(Boolean).join(" · ");
    return { ribbon, message };
  }

  function editionStars(source, item, movement) {
    if (!item?.id) return 0;
    const choices = movement === undefined ? item.parts.map((_, index) => String(index)) : [movement];
    if (choices.length > 1 && !item.movements) choices.push("arrangement");
    let best = 0;
    for (const choice of choices) {
      for (const level of Object.keys(gameModes)) {
        const previous = recordKey(item, choice, level);
        best = Math.max(best, source.get(previous)?.stars ?? 0,
          source.get(adaptiveRecordKey(previous))?.stars ?? 0,
          source.get(sustainRecordKey(previous, "ocarina"))?.stars ?? 0,
          source.get(sustainRecordKey(previous, "arpa"))?.stars ?? 0,
          ...compatibleLayouts.flatMap((version) => ["ocarina", "arpa"].map((family) =>
            source.get(layoutRecordKey(sustainRecordKey(previous, family), version))?.stars ?? 0)),
          source.get(sustainRecordKey(previous, "ocarina", 1))?.stars ?? 0,
          source.get(sustainRecordKey(previous, "arpa", 1))?.stars ?? 0,
          source.get(recordKey(item, choice, level, true))?.stars ?? 0);
      }
    }
    return best;
  }

  function bestCourseStars(source, item, movement) {
    if (!item) return 0;
    let best = Math.max(...(editions.get(item.id) ?? [item]).map((score) =>
      editionStars(source, score, score === item ? movement : undefined)));
    const formerId = legacyEnsembles.get(item.id);
    if (formerId) {
      for (const level of Object.keys(gameModes)) best = Math.max(best, source.get(recordKey({ id: formerId }, "0", level))?.stars ?? 0);
    }
    return best;
  }

  function readCourseStart(source) {
    try {
      const saved = localStorage.getItem(courseStartKey);
      if (saved === "0" || saved === "1" || saved === "2") return Number(saved);
    } catch {}

    // The former three scenes opened at 0, 5 and 12 stars.
    const oldSongs = [...builtInSongs(), ...OcarinaHeroGuestScores];
    const stars = oldSongs.reduce((total, item) => total + bestCourseStars(source, item), 0);
    const start = stars >= 12 ? 2 : stars >= 5 ? 1 : 0;
    try {
      localStorage.setItem(courseStartKey, String(start));
    } catch {}
    return start;
  }

  function courseProgress(source = records, startingStage = courseStart) {
    const byId = new Map(presets.map((item) => [item.id, item]));
    let previousCleared = false;
    const mastered = new Set();
    const stages = courseStages.map((stage, index) => {
      const unlocked = index <= startingStage || previousCleared;
      const entries = stage.targets.flatMap(([id, level, movement = "0"]) => {
        const item = byId.get(id);
        if (!item?.parts[Number(movement)]) return [];
        return [{ item, level, movement, stars: bestCourseStars(source, item, movement) }];
      });
      const wins = entries.filter(({ stars }) => stars > 0).length;
      const complete = wins >= requiredCourseSongs;
      previousCleared = unlocked && complete;
      for (const { item, stars } of entries) if (stars === 3) mastered.add(item.id);
      return { stage, entries, unlocked, complete, wins };
    });
    const stars = presets.reduce((total, item) => total + bestCourseStars(source, item), 0);
    return { stages, stars, bestCounts: mastered.size };
  }

  function courseRewards(progress = courseProgress()) {
    const rewards = new Set(["foglia"]);
    if (courseStart >= 1 || progress.stages[0].complete) rewards.add("meridiana");
    if (progress.bestCounts >= 3) rewards.add("arpa-luna");
    return rewards;
  }

  function courseStarText(count) {
    return count + (count === 1 ? " stella" : " stelle");
  }

  function prepareCourseGame(item, movement, level, format) {
    $("game-mode").value = level;
    $("game-format").value = format;
    selectedTracks.set(item.id, movement);
    if (song !== item) {
      selectSong(item);
    } else {
      $("track").value = movement;
      chooseTrack();
    }
    location.hash = "gioca";
  }

  function campaignScore(ref) {
    const score = scoreById.get(ref?.edition);
    const item = sourceById.get(ref?.edition);
    if (!score?.parts[0]?.notes.length || item?.id !== ref?.song) return null;
    const { notation, grade } = trackChart(score, "0");
    const revision = "score-" + performanceEvents.chartFingerprint(notation);
    if (ref.revision && ref.revision !== revision) return null;
    return { item, score, notation, grade, revision };
  }

  function prepareStoryPractice(sceneId, signal) {
    if (signal.aborted || storyPractice || screen !== "percorso" || !profileCurrent()) return Promise.resolve(null);
    const bow = sceneId === "passo.preconcerto";
    const score = scoreById.get(bow ? "air-bach-violoncello" : "il-richiamo-del-vento");
    const family = bow ? "violoncello" : "ocarina";
    if (!score) return Promise.resolve(false);
    const { notation } = trackChart(score, "0", layoutVersion);
    if (notation.notes.length < 4) return Promise.resolve(false);
    const playable = makePlayChart(notation, "facile", { speed: 1, optimizeThumbs: adaptiveFingering,
      layoutVersion, layoutFamily: family, sustainFamily: family, sustainVersion });
    const part = practicePhrase(playable, notation.notes[0].start, notation.notes[4]?.start ?? notation.duration);
    if (part.targets.length < 3) return Promise.resolve(false);
    const title = bow ? "Il cenno di Iria" : "Quattro battiti con Iva";
    const heading = ["game-title", "game-meta", "game-edition"].map((id) => [id, $(id).textContent]);
    const cover = $("game-cover");
    const coverState = { src: cover.getAttribute("src"), emblem: cover.hasAttribute("data-emblem") };
    const hiddenControls = [...$("gioca").querySelectorAll(".game-settings, .game-readout, .game-song-back, #game-instrument-picker")]
      .map((control) => [control, control.hidden]);
    return new Promise((resolve) => {
      const cancel = () => { if (storyPractice?.resolve === resolve) finishStoryPractice(null, false); };
      storyPractice = { score, family, part, title, tempos: bow ? [.75, 1] : [.75], index: 0,
        previousChart: playChart, heading, coverState, hiddenControls, resolve, signal, cancel };
      signal.addEventListener("abort", cancel, { once: true });
      playChart = part;
      const art = coverPath(sourceById.get(score.id) ?? score) ?? familyIcon(family);
      cover.src = art;
      cover.toggleAttribute("data-emblem", art.includes("/instruments/"));
      for (const [control] of hiddenControls) control.hidden = true;
      moveStoryField("gioca");
      if (screen !== "gioca") {
        finishStoryPractice(null, false);
        return;
      }
      void start("gioca");
    });
  }

  function moveStoryField(destination) {
    storyFieldRoute = destination;
    history.replaceState(history.state, "", destination === "gioca" ? storyFieldHash : "#percorso");
    try { route(); }
    finally { storyFieldRoute = undefined; }
  }

  function finishStoryPractice(outcome, returnToCourse = true) {
    if (!storyPractice) return;
    const attempt = storyPractice;
    storyPractice = null;
    attempt.signal.removeEventListener("abort", attempt.cancel);
    reset();
    playChart = attempt.previousChart;
    for (const [id, label] of attempt.heading) write(id, label);
    if (attempt.coverState.src === null) $("game-cover").removeAttribute("src");
    else $("game-cover").setAttribute("src", attempt.coverState.src);
    $("game-cover").toggleAttribute("data-emblem", attempt.coverState.emblem);
    for (const [control, hidden] of attempt.hiddenControls) control.hidden = hidden;
    $("gioca").removeAttribute("data-story-practice");
    $("game-label").classList.add("sr-only");
    if (returnToCourse && screen === "gioca") moveStoryField("percorso");
    attempt.resolve(outcome);
  }

  function finishStoryRound(attempt, round) {
    const passed = round.coverage >= 75;
    if (passed && attempt.index + 1 < attempt.tempos.length) {
      attempt.index++;
      reset();
      write("game-status", "Ora prova la stessa frase al tempo del concerto.");
      refresh();
      $("game-toggle").focus({ preventScroll: true });
      return;
    }
    finishStoryPractice(passed);
  }

  function openCampaignSolo(chapterId, ref) {
    if (!campaign.view(chapterId).solos.some(({ song, unlocked }) => unlocked && song === ref.song)) return;
    const resolved = campaignScore(ref);
    if (!resolved) return;
    campaignRun = null;
    campaignSolo = { chapterId, ref, ...resolved };
    prepareCourseGame(resolved.item, "0", "facile", "intero");
  }

  function prepareCampaignLeg() {
    const leg = campaignRun?.active.legs[campaignRun.index];
    const resolved = campaignScore(leg);
    if (!resolved) return false;
    campaignRun.pending = null;
    campaignRun.review = false;
    campaignRun.summary = null;
    prepareCourseGame(resolved.item, "0", leg.level, "intero");
    return true;
  }

  function resumeCampaign(active) {
    if (!campaignScore(active.legs[active.results.length])) return false;
    campaignSolo = null;
    campaignRun = { active, index: active.results.length };
    return prepareCampaignLeg();
  }

  async function beginCampaign(chapterId, refs) {
    const legs = refs.map((ref) => {
      const resolved = campaignScore(ref);
      return resolved && { song: ref.song, edition: ref.edition, revision: resolved.revision, level: ref.level, speed: ref.speed };
    });
    if (legs.includes(null)) return { ok: false, message: "Una partitura della scaletta è in preparazione." };
    const outcome = await campaign.start(chapterId, legs);
    return outcome.ok && outcome.saved ? { ok: true, active: outcome.active }
      : { ok: false, message: "La scaletta non è stata salvata. Puoi riprovare dal Percorso." };
  }

  function currentCampaignLeg() {
    const leg = campaignRun?.active.legs[campaignRun.index];
    return leg?.song === song?.id ? leg : null;
  }

  function listenCampaign(ref) {
    const resolved = campaignScore(ref);
    if (!resolved) return;
    selectSong(resolved.item);
    listeningEdition = resolved.score;
    chooseTrack();
    location.hash = "ascolta";
  }

  function returnToJourney(chapterId) {
    courseView = "viaggio";
    journey.deferStoryEntrance();
    journey.choose(chapterId, { renderNow: false });
    location.hash = "percorso";
  }

  function storyResultSignal(round) {
    if (!round || result !== round) return undefined;
    storyResultDelay ??= new AbortController();
    return storyResultDelay.signal;
  }

  function scanCampaignQualifications(notification) {
    if (!campaign) return;
    const facts = readRewards()?.performances ?? [];
    for (const chapter of BardboundCampaign.chapters) {
      const state = campaign.view(chapter.id);
      if (!state.unlocked || state.qualified.length === 3) continue;
      const refs = new Map(chapter.solos.map((ref) => [ref.edition, ref]));
      const entries = facts.filter((entry) => entry.qualifyingSolo && entry.stars && refs.get(entry.edition)?.song === entry.song
        && campaignScore(entry));
      if (!entries.length) continue;
      const scanned = JSON.stringify(entries);
      if (campaignQualificationScans.get(chapter.id) === scanned) continue;
      campaignQualificationScans.set(chapter.id, scanned);
      campaign.qualifyFromRecords(chapter.id, entries).then((outcome) => {
        if (!outcome.ok) campaignQualificationScans.delete(chapter.id);
        if (outcome.added && outcome.saved && notification) {
          const position = outcome.qualified.findIndex(({ edition }) => edition === notification.edition);
          const newlySaved = position >= outcome.qualified.length - outcome.added;
          if (newlySaved && position < 2) {
            const title = chapter.solos.find(({ edition }) => edition === notification.edition)?.title;
            void journey.afterQualification(chapter.id, position, title, () => screen === "gioca" && result === notification.round,
              () => returnToJourney(chapter.id), storyResultSignal(notification.round));
          }
        }
        if (outcome.added && outcome.saved && screen === "percorso") renderCourse();
      });
    }
  }

  function importLegacyQualificationRecords(snapshot, source) {
    const refs = new Map(BardboundCampaign.chapters.flatMap(({ solos }) => solos.map((ref) => [ref.edition, ref])));
    const used = new Set();
    for (const [key, result] of source) {
      if (!result.stars || !key.startsWith("[")) continue;
      let edition;
      let movement;
      try { [edition, movement] = JSON.parse(key); } catch { continue; }
      const ref = refs.get(edition);
      if (!ref || movement !== "0" || used.has(edition)) continue;
      const resolved = campaignScore(ref);
      if (!resolved) continue;
      const next = BardboundRewards.recordPerformance(snapshot, { song: ref.song, edition, kind: "solo", family: ref.family,
        stars: result.stars, revision: resolved.revision, qualifyingSolo: true });
      if (!next) return null;
      snapshot = next;
      used.add(edition);
    }
    return snapshot;
  }

  async function saveCampaignRound(active) {
    const completed = result;
    const outcome = await campaign.finish(active.active.id, active.index, active.pending);
    if (outcome.firstCompletion && outcome.saved) {
      updateProfile();
      void journey.afterConcert(active.active.chapterId, () => screen === "gioca" && result === completed && campaignRun === active,
        () => returnToJourney(active.active.chapterId), storyResultSignal(completed));
    }
    if (campaignRun !== active || !result) return;
    const next = $("next-concert");
    next.disabled = false;
    if (!outcome.ok || !outcome.saved) {
      next.textContent = "Riprova il salvataggio";
      write("results-concert", "Il checkpoint non è stato salvato. Puoi riprovare oppure riprendere dal Percorso.");
      return;
    }
    active.active = outcome.progress;
    active.summary = outcome.summary;
    active.pending = null;
    next.textContent = outcome.summary ? "Torna al viaggio" : "Prossimo brano";
    write("results-concert", outcome.summary ? outcome.summary.label + " · Ricamo conquistato"
      : "Esibizione · " + active.active.results.length + " / 3 · Salvata");
  }

  function createJourney() {
    return BardboundJourney.create({
      chapters: BardboundCampaign.chapters,
      elements: { host: $("bardbound-journey"), map: $("course-map"), scenes: $("course-scenes"),
        counter: $("course-next"), progress: $("course-progress"), stars: $("course-stars") },
      capabilities: {
        view: (id) => campaign.view(id),
        playerName: () => profile.snapshot().name,
        setName: (name) => profileCurrent() ? profile.setName(name) : { ok: false, message: "Il profilo è stato azzerato in un’altra finestra." },
        confirmDiscard: () => confirmWorldAction("Abbandonare la scaletta?", "Potrai prepararne una nuova. I risultati già salvati rimangono nel Diario.", "Abbandona scaletta"),
        scoreInfo: (ref) => {
          const resolved = campaignScore(ref);
          if (!resolved) return null;
          const families = editionFamilies(resolved.score);
          const names = families.map((family) => timbres[family].label).join(" e ");
          const loan = families.some((family) => !hasInstrument(family)) ? "in prestito" : "";
          return { art: coverPath(resolved.item) ?? familyIcon(families[0]),
            description: [names, formatTime(resolved.notation.duration), gradeLabels[resolved.grade], loan].filter(Boolean).join(" · ") };
        },
        play: openCampaignSolo, listen: listenCampaign, start: beginCampaign, resume: resumeCampaign,
        discard: (id) => campaign.discard(id), switchAttempt: (id) => campaign.switchAttempt(id),
        trial: (family) => trials[family] && { label: timbres[family].label, play: () => {
          trialReturnSong = song;
          prepareCourseGame(trials[family], "0", "facile", "intero");
        } },
        suggestedSpeed: (ref, level) => recommendedSpeed(campaignScore(ref).score, "0", level),
        speedOptions: [...$("game-speed").options].map(({ value }) => Number(value)),
        totalStars: () => profile.snapshot().stars.reduce((total, [, count]) => total + count, 0),
        legacyArrival: () => campaign.snapshot()?.legacyThrough ?? 0,
        storyAllowed: () => screen === "percorso" && courseView === "viaggio",
        storyCurrent: profileCurrent,
        runStoryPractice: prepareStoryPractice,
      },
    });
  }

  function renderInstrumentTrial(stage, unlocked, previous) {
    const host = $("course-instrument-trial");
    const families = [stage.instrument, stage.extraInstrument].filter((family) => trials[family]);
    host.hidden = !families.length;
    host.replaceChildren(...families.map((family) => {
      const row = document.createElement("article");
      row.className = "instrument-lesson";
      const open = hasInstrument(family);
      const label = timbres[family].label;
      const title = document.createElement("h3");
      title.textContent = open ? label + " · In collezione" : "Prova · " + label;
      const copy = document.createElement("div");
      const detail = document.createElement("p");
      detail.className = "meta";
      detail.textContent = unlocked
        ? timbres[family].gesture + (open ? "" : " Una stella sblocca lo strumento.")
        : "Completa " + previous.stage.title + " per accedere alla prova.";
      copy.append(title, detail);
      const start = document.createElement("button");
      start.type = "button";
      start.className = "button secondary";
      start.disabled = !unlocked;
      start.textContent = open ? "Riprova" : "Prova";
      start.setAttribute("aria-label", start.textContent + " " + label);
      start.onclick = () => {
        trialReturnSong = song;
        prepareCourseGame(trials[family], "0", "facile", "intero");
      };
      row.append(editionIcon(familyIcon(family)), copy, start);
      return row;
    }));
  }

  function courseSongRow({ item, level, movement, stars }, unlocked) {
    const row = document.createElement("li");
    const artwork = document.createElement("span");
    artwork.className = "course-song-art";
    const cover = document.createElement("img");
    cover.src = coverPath(item) ?? "assets/kit/pictograms/notes.webp";
    cover.alt = "";
    cover.width = cover.height = 44;
    cover.draggable = false;
    artwork.append(cover);
    const details = document.createElement("div");
    const label = document.createElement("strong");
    label.textContent = item.title;
    const info = document.createElement("span");
    const base = editions.get(item.id)?.[0] ?? item;
    const track = base.parts[base === item ? Number(movement) : 0];
    const quoted = item.movements || track.label !== "Melodia" ? track.label + " · " : "";
    const { notation } = trackChart(base, base === item ? movement : "0");
    info.textContent = quoted + formatTime(notation.duration) + " · " + gameModes[level].label;
    const illustrations = editionIcons(item);
    if (illustrations) info.append(illustrations);
    const best = document.createElement("span");
    best.className = "course-best";
    best.textContent = starText(stars);
    best.setAttribute("role", "img");
    best.setAttribute("aria-label", courseStarText(stars) + " su 3");
    details.append(label, info, best);
    const action = document.createElement("button");
    action.type = "button";
    action.className = "button " + (unlocked ? "primary" : "secondary");
    action.dataset.courseSong = item.id;
    action.textContent = unlocked ? "Gioca" : "Prova frase";
    action.setAttribute("aria-label", (unlocked ? "Gioca " : "Prova una frase di ") + item.title);
    action.addEventListener("click", () => prepareCourseGame(item, movement, level, unlocked ? "intero" : "frase"));
    row.append(artwork, details, action);
    return row;
  }

  function setCourseArt(element, stage, index) {
    element.style.setProperty("--scene-tone", stage.color);
    element.style.setProperty("--scene-position", (index / (courseStages.length - 1) * 100) + "%");
  }

  function renderCourse() {
    const progress = courseProgress();
    $("course-travel").hidden = courseView !== "viaggio";
    $("course-concerts").hidden = courseView !== "concerti";
    for (const control of document.querySelectorAll("[data-course-view]")) {
      control.setAttribute("aria-pressed", String(control.dataset.courseView === courseView));
    }
    if (journey) {
      $("course-stage").hidden = true;
      $("bardbound-journey").hidden = false;
      if (!profile.snapshot().name) write("course-stars", "");
      if (campaignMigration) campaignMigration.then(scanCampaignQualifications);
      else scanCampaignQualifications();
      if (courseView === "viaggio") journey.render();
      renderConcert(progress);
      return;
    }
    const { stages } = progress;
    const defaultScene = stages.findIndex(({ unlocked, complete }) => unlocked && !complete);
    const index = selectedCourseStage ?? (defaultScene < 0 ? stages.length - 1 : defaultScene);
    const { stage, entries, unlocked, complete, wins } = stages[index];
    const next = stages.find(({ unlocked: open, complete: done }) => open && !done);
    write("course-stars", courseStarText(progress.stars));
    const finished = stages.filter(({ unlocked: open, complete: done }) => open && done).length;
    write("course-next", finished + " scene completate su " + stages.length);
    $("course-progress").max = stages.length;
    $("course-progress").value = finished;

    const map = $("course-map");
    const scroll = map.scrollLeft;
    const focus = document.activeElement?.dataset;
    const sceneButtons = stages.map(({ stage: scene, unlocked: open, complete: done, wins: count }, number) => {
      const button = document.createElement("button");
      button.type = "button";
      button.className = "course-map-scene";
      button.dataset.courseScene = String(number);
      button.dataset.unlocked = String(open);
      button.dataset.complete = String(done && open);
      if (number === index) button.setAttribute("aria-current", "step");
      const crest = document.createElement("img");
      crest.className = "course-crest";
      crest.src = "assets/kit/locations/" + scene.crest + ".webp";
      crest.alt = "";
      crest.width = crest.height = 42;
      crest.draggable = false;
      const name = document.createElement("strong");
      name.textContent = scene.title;
      const detail = document.createElement("small");
      detail.textContent = open ? (done ? "Completata" : count + " su " + scene.targets.length) : "In anteprima";
      button.append(crest, name, detail);
      button.addEventListener("click", () => {
        selectedCourseStage = number;
        renderCourse();
      });
      return button;
    });
    $("course-scenes").replaceChildren(...sceneButtons);
    map.scrollLeft = scroll;
    const selectedButton = sceneButtons[index];
    if (selectedButton.offsetLeft < scroll || selectedButton.offsetLeft + selectedButton.offsetWidth > scroll + map.clientWidth) {
      map.scrollLeft = Math.max(0, selectedButton.offsetLeft - (map.clientWidth - selectedButton.offsetWidth) / 2);
    }

    const panel = $("course-stage");
    panel.dataset.unlocked = String(unlocked);
    panel.dataset.complete = String(complete && unlocked);
    setCourseArt($("course-scene-art"), stage, index);
    $("course-stage-crest").src = "assets/kit/locations/" + stage.crest + ".webp";
    write("course-stage-title", stage.title);
    write("course-skill", stage.skill);
    write("course-stage-status", unlocked ? wins + " brani su " + stage.targets.length : "Scena in anteprima");
    const previous = stages[index - 1];
    write("course-scene-instruction", !unlocked
      ? "Completa " + previous.stage.title + " per suonare questa scena. Puoi già provare le frasi."
      : complete
        ? index === stages.length - 1 && !next ? "Arazzo completato" : "Scena completata"
        : "Completa tre brani a scelta con almeno una stella.");
    const warmup = $("course-warmup");
    const extra = stage.instrument === "arpa" || stage.warmup === harpPieceId ? harpWarmup
      : stage.warmup && presets.find(({ id }) => id === stage.warmup);
    const practice = extra ? { item: extra, movement: "0", level: "facile" } : entries[0];
    warmup.hidden = !unlocked || !practice;
    warmup.onclick = practice ? () => prepareCourseGame(practice.item, practice.movement, practice.level, "frase") : null;
    renderInstrumentTrial(stage, unlocked, previous);
    renderConcert(progress);
    $("course-songs").replaceChildren(...entries.map((entry) => courseSongRow(entry, unlocked)));
    if (focus?.courseScene !== undefined) sceneButtons[Number(focus.courseScene)]?.focus({ preventScroll: true });
    else if (focus?.courseSong) panel.querySelector('button[data-course-song="' + focus.courseSong + '"]')?.focus({ preventScroll: true });
  }

  function renderConcert(progress) {
    renderGroupConcert();
    const card = $("concert-card");
    const saved = performanceEvents.loadConcertProgress();
    const activeGroup = groupProgress.concert();
    const groupCard = $("group-concert");
    if (saved && !activeGroup && card.nextElementSibling !== groupCard) groupCard.before(card);
    if ((!saved || activeGroup) && card.previousElementSibling !== groupCard) groupCard.after(card);
    $("course-concert-paused").hidden = !saved && !activeGroup;
    card.hidden = false;
    const select = $("concert-program");
    const available = (program) => program.legs.every(({ id }) => concertEditions[id].some((edition) => scoreById.has(edition)));
    const programs = concerts.filter((program, index) => index < 2 || saved?.program === program.id || (journey && available(program)));
    const program = programs.find(({ id }) => id === (saved ? saved.program ?? lanternConcert.id : concertSelection)) ?? lanternConcert;
    concertSelection = program.id;
    select.replaceChildren(...programs.map(({ id, title }) => new Option(title, id)));
    select.value = program.id;
    select.disabled = Boolean(saved);
    write("concert-title", program.title);
    const legs = saved?.legs ?? concertLineup(program);
    const next = saved?.results.length;
    const newChapter = program === pluckedConcert ? "lago" : program === festivalConcert ? "borgo" : null;
    const open = available(program) && (Boolean(saved) || (newChapter ? Boolean(campaign?.view(newChapter).best)
      : program === chamberConcert ? progress.stages[5].unlocked : progress.stages[0].complete || courseStart >= 1));
    const best = performanceEvents.loadConcert(program.id);
    const start = $("start-concert");
    const title = (id) => presets.find((item) => item.id === id)?.title ?? bardboundCatalog?.metadataFor(id)?.title ?? id;
    start.disabled = !open;
    start.textContent = saved ? "Riprendi · " + title(legs[next].id) : "Inizia";
    $("discard-concert").hidden = !saved;
    write("concert-status", !available(program) ? "Serve una partitura in preparazione."
      : saved ? (next === 1 ? "1 brano concluso" : next + " brani conclusi") + " su " + legs.length
      : !open && newChapter ? "Completa l’Esibizione di " + campaign.view(newChapter).chapter.title + "."
      : !open ? (program === chamberConcert ? "Raggiungi Orchestra per aprire il concerto." : "Completa il Bosco per aprire il concerto.")
      : best?.medal ? "Medaglia " + best.label + " · " + scoreText(best.score) : "Tre brani · Una medaglia per la scaletta.");
    $("concert-list").replaceChildren(...legs.map(({ id, arrangement, edition }, index) => {
      const row = document.createElement("li");
      const completed = saved?.results[index];
      const score = scoreById.get(edition);
      const label = score ? editionFamilies(score).map((family) => timbres[family].label).join(" + ")
        : arrangement === "ensemble" ? "Ensemble" : "Ocarina";
      row.textContent = title(id) + " · " + label +
        (completed ? " · " + courseStarText(completed.stars) : "");
      if (index === next) row.setAttribute("aria-current", "step");
      return row;
    }));
  }

  function groupArrangement(item, choice = "0") {
    if (!presets.includes(item)) return null;
    let tracks = groupArrangements.get(item);
    if (!tracks) groupArrangements.set(item, tracks = new Map());
    if (tracks.has(choice)) return tracks.get(choice);
    const { track } = trackChart(item, choice);
    const base = editions.get(item.id)?.[0];
    const family = ensembleFamilies(base)[0] ?? "ocarina";
    const arranged = OcarinaHeroGroupScores.arrange({ song: item, track, trackIndex: Number(choice) || 0, family });
    const key = item.id + (choice === "0" ? "" : "-movimento-" + choice);
    const group = arranged && { ...arranged, key, item, choice, roles: arranged.roles.map((role) => ({
      ...role, score: { ...item, id: key + "-gruppo-" + role.id, parts: [role.track] },
    })) };
    tracks.set(choice, group);
    return group;
  }

  function groupRoleLabel(role) {
    return timbres[role.family].label;
  }

  function groupScoreVersion(group, role, version = 1) {
    return role.family === "ocarina" && version === 1 ? group.version : group.version + "-strumenti-v" + version;
  }

  function renderGroupRoles() {
    const group = groupArrangement(song, $("track").value);
    const available = Boolean(group && catalogAccess(song).unlocked);
    $("group-roles").hidden = !available;
    if (!available) return;
    const selected = groupChoices.get(group.key) ?? group.roles[0].id;
    const list = $("group-role-list");
    list.replaceChildren(...group.roles.map((role) => {
      const row = document.createElement("li");
      const card = document.createElement("label");
      card.className = "group-role-card";
      const input = document.createElement("input");
      input.type = "radio";
      input.name = "group-role";
      input.value = role.id;
      input.checked = role.id === selected;
      const icon = document.createElement("img");
      icon.className = "group-role-art";
      icon.src = familyIcon(role.family);
      icon.alt = "";
      const copy = document.createElement("span");
      copy.className = "group-role-copy";
      const name = document.createElement("strong");
      name.textContent = groupRoleLabel(role);
      const title = document.createElement("small");
      title.textContent = role.title + " · " + gradeLabels[trackChart(role.score, "0").grade];
      copy.append(name, title);
      const current = compatibleLayouts.map((version) =>
        groupProgress.record(group.key, role.id, { version: groupScoreVersion(group, role, version) })).find(Boolean);
      const record = current ?? groupProgress.record(group.key, role.id, { version: group.version });
      const state = document.createElement("span");
      state.className = "group-role-state";
      state.textContent = record ? courseStarText(record.stars) + " · " + scoreText(record.score) + (current ? "" : " · Precedente") : "";
      state.hidden = !record;
      card.append(input, icon, copy, state);
      row.append(card);
      return row;
    }));
  }

  function renderGroupConcert() {
    const saved = groupProgress.concert();
    const best = groupProgress.bestConcert(groupProgram);
    $("group-concert").hidden = false;
    write("group-concert-status", saved ? `${saved.results.length} / ${groupSet.length} brani completati`
      : best ? `${best.label} · ${scoreText(best.score)}` : "Scegli una parte per ciascun brano.");
    write("group-concert-action-label", saved ? "Riprendi il concerto" : "Inizia il concerto");
    $("group-concert-discard").hidden = !saved;
    $("group-concert-switch").hidden = !groupProgress.alternateConcert();
    $("group-concert-songs").replaceChildren(...groupSet.map((id, index) => {
      const item = presets.find((entry) => entry.id === id);
      const group = groupArrangement(item);
      const row = document.createElement("li");
      const copy = document.createElement("span");
      copy.className = "group-concert-song";
      const title = document.createElement("strong");
      title.textContent = item.title;
      copy.append(title);
      if (saved?.results[index]) {
        const status = document.createElement("small");
        status.textContent = courseStarText(saved.results[index].stars);
        copy.append(status);
      }
      const select = document.createElement("select");
      select.dataset.groupLeg = id;
      select.setAttribute("aria-label", "Parte per " + item.title);
      for (const role of group.roles) select.add(new Option(groupRoleLabel(role), role.id));
      select.value = saved?.legs[index]?.role ?? groupChoices.get(group.key) ?? group.roles[index ? 1 : 0].id;
      select.disabled = Boolean(saved);
      if (saved?.results.length === index) row.setAttribute("aria-current", "step");
      row.append(copy, select);
      return row;
    }));
  }

  function openGroupRole(group, roleId, { take, leg } = {}) {
    const role = group?.roles.find(({ id }) => id === roleId);
    if (!role) return;
    groupChoices.set(group.key, roleId);
    groupRun = { group, role, leg };
    if (!leg) groupConcert = null;
    groupTakeId = take?.id;
    incomingChallenge = null;
    concertRun = null;
    listeningEdition = null;
    const level = take?.level ?? leg?.level ?? $("game-mode").value;
    if (take) manuallySetSpeed.set(tempoChoiceKey(role.score, "0"), String(take.speed));
    prepareCourseGame(group.item, group.choice, level, "intero");
    if (screen === "gioca") $("game-toggle").focus({ preventScroll: true });
  }

  function startGroupConcert() {
    let progress = groupProgress.concert();
    if (!progress) {
      const legs = [...$("group-concert-songs").querySelectorAll("select")].map((select) => {
        const group = groupArrangement(presets.find(({ id }) => id === select.dataset.groupLeg));
        const role = group.roles.find(({ id }) => id === select.value);
        const level = "facile";
        return { song: group.key, role: role.id, version: group.version, level, speed: recommendedSpeed(role.score, "0", level) };
      });
      const created = groupProgress.startConcert({ id: localId("gruppo"), program: groupProgram, legs });
      progress = created.progress ?? groupProgress.concert();
    }
    if (progress) openGroupLeg(progress);
  }

  function openGroupLeg(progress) {
    const leg = progress.legs[progress.results.length];
    if (!leg) return;
    const group = groupArrangement(presets.find(({ id }) => id === leg.song));
    if (!group || leg.version !== group.version) {
      write("group-concert-status", "Questa scaletta usa un arrangiamento precedente.");
      return;
    }
    groupConcert = { id: progress.id, index: progress.results.length };
    openGroupRole(group, leg.role, { leg });
  }

  function groupTakes(level, speed) {
    if (!groupRun || groupRun.leg) return [];
    const { group, role } = groupRun;
    return groupProgress.compatibleTakes({ song: group.key, version: group.version, role: role.id, level, speed });
  }

  function renderGroupTakeOptions(level, speed) {
    const takes = groupTakes(level, speed);
    const select = $("group-stage-take");
    if (!takes.some(({ id }) => id === groupTakeId)) groupTakeId = undefined;
    select.replaceChildren(new Option("Compagni del gioco", ""), ...takes.map((take) =>
      new Option(take.name, take.id)));
    select.value = groupTakeId ?? "";
    $("group-stage-take-control").hidden = !takes.length;
  }

  function groupFromKey(key) {
    const [id, choice = "0"] = key.split("-movimento-");
    return groupArrangement(presets.find((item) => item.id === id), choice);
  }

  function renderGroupDiary() {
    $("group-diary").hidden = false;
    const list = $("group-diary-list");
    const rows = groupProgress.takes().map((take) => {
      const group = groupFromKey(take.song);
      const role = group?.roles.find(({ id }) => id === take.role);
      const next = group?.roles.find(({ id }) => id !== take.role);
      const row = document.createElement("li");
      const copy = document.createElement("span");
      copy.className = "group-diary-copy";
      const title = document.createElement("strong");
      title.textContent = group?.item.title ?? take.name;
      const meta = document.createElement("small");
      meta.textContent = [role && groupRoleLabel(role), gameModes[take.level]?.label, tempoPercent(take.speed)].filter(Boolean).join(" · ");
      copy.append(title, meta);
      const actions = document.createElement("span");
      actions.className = "group-diary-actions";
      const play = document.createElement("button");
      play.type = "button";
      play.className = "button secondary";
      play.disabled = !next || group.version !== take.version;
      play.textContent = next ? "Suona " + groupRoleLabel(next) : "Suona insieme";
      play.addEventListener("click", () => openGroupRole(group, next.id, { take }));
      const remove = document.createElement("button");
      remove.type = "button";
      remove.className = "button secondary";
      remove.textContent = "Elimina";
      remove.setAttribute("aria-label", "Elimina " + take.name);
      remove.addEventListener("click", async () => {
        const approved = await confirmWorldAction("Eliminare la parte?", "La registrazione «" + take.name + "» sarà rimossa dal Diario.", "Elimina parte");
        if (!approved) return;
        const result = groupProgress.deleteTake(take.id);
        renderGroupDiary();
        const status = $("group-diary-status");
        status.hidden = false;
        status.textContent = result.ok ? (result.saved ? "Parte rimossa." : "Parte rimossa per questa sessione.") : "Impossibile rimuovere la parte. Riprova.";
        $("group-diary-title").focus({ preventScroll: true });
      });
      actions.append(play, remove);
      row.append(copy, actions);
      return row;
    });
    if (!rows.length) {
      const empty = document.createElement("li");
      empty.textContent = "Salva una parte dopo aver suonato in gruppo.";
      rows.push(empty);
    }
    list.replaceChildren(...rows);
  }

  function finishGroupRound(run, entry) {
    const { group, role, leg } = run.group;
    const record = groupProgress.saveRecord(group.key, role.id,
      { ...entry, level: run.level, version: groupScoreVersion(group, role, run.chart.layoutVersion) });
    const concert = leg && groupConcert ? groupConcert.finish ?? groupProgress.finishLeg(groupConcert.id, groupConcert.index, entry) : null;
    if (concert?.ok) groupConcert.finish = concert;
    const name = group.item.title + " · " + groupRoleLabel(role);
    const events = run.takeEvents.filter(({ start, end }) => end - start >= .001);
    const take = events.length && !run.takeOverflow ? {
      name, song: group.key, role: role.id, version: group.version, level: run.level, speed: run.speed,
      duration: run.round.duration, timbre: run.voiceFor(role.family), events,
    } : null;
    groupResult = { take, concert, status: concert && !concert.ok ? "La scaletta è cambiata. Riaprila dal Percorso."
      : concert?.summary ? `${concert.summary.label} · ${scoreText(concert.summary.score)} nel concerto`
      : concert?.ok ? `${concert.progress.results.length} / ${groupSet.length} brani completati` : groupRoleLabel(role) };
    if (record.ok && !record.saved || concert?.ok && !concert.saved) groupResult.status += " · Disponibile in questa sessione";
    return {
      ribbon: record.saved && record.improved ? "Nuovo record per questa parte" : "",
      message: record.improved && !record.saved ? "Record della parte disponibile per questa sessione" : "",
    };
  }

  function renderGroupResult() {
    $("group-result-actions").hidden = !groupResult;
    $("group-save-take").hidden = !groupResult?.take;
    $("group-change-role").hidden = !groupResult || Boolean(groupConcert);
    const next = groupResult?.concert;
    $("group-next-song").hidden = !next?.ok;
    write("group-result-status", groupResult?.status ?? "");
    write("group-next-song", next?.summary ? "Torna al Percorso" : "Prossimo brano");
  }

  function renderGroupCue(run, time) {
    const cue = $("group-stage-cue");
    cue.toggleAttribute("hidden", !groupRun);
    if (!groupRun) return;
    const { role, group, leg } = groupRun;
    const partner = group.roles.find(({ id }) => id !== role.id);
    const position = Math.max(0, time);
    const notes = run?.round.notes;
    const next = notes && firstAfter(notes, position, "start");
    const gap = notes?.[next]?.start - position;
    const previous = notes?.[next - 1];
    const resting = run && gap > .28 && (time < 0 || !previous || previous.end + .14 < position);
    const leadIn = resting && gap <= run.beat * 2.03;
    const phase = leadIn ? "entry" : resting ? "waiting" : "playing";
    if (cue.dataset.phase !== phase) cue.dataset.phase = phase;
    const icon = familyIcon(resting && !leadIn ? partner.family : role.family);
    if ($("group-stage-icon").getAttribute("src") !== icon) $("group-stage-icon").src = icon;
    write("group-stage-role", "Tu · " + groupRoleLabel(role));
    write("group-stage-entry", leadIn ? (gap > run.beat * 1.03 ? "Entri fra 2 battiti" : "Entri al prossimo battito")
      : resting ? "Ascolta " + groupRoleLabel(partner) : leg && groupConcert ? `Brano ${groupConcert.index + 1} / ${groupSet.length}`
        : run?.take ? "Con la tua registrazione" : "Con " + groupRoleLabel(partner));
  }

  function concertLineup(program) {
    return program.legs.map((leg) => {
      const item = presets.find(({ id }) => id === leg.id);
      if (!item) return { ...leg };
      const preferred = preferredEdition(item);
      const allowed = concertEditions[leg.id];
      const score = allowed.includes(preferred.id) ? preferred : allowed.map((id) => scoreById.get(id)).find(Boolean);
      if (!score) return { ...leg };
      const choice = editionChoice(item, score, leg.choice);
      const speed = Number(manuallySetSpeed.get(tempoChoiceKey(score, choice)) ?? recommendedSpeed(score, choice, leg.level));
      return { ...leg, speed, edition: score.id };
    });
  }

  function newConcertProgress() {
    const program = concerts.find(({ id }) => id === concertSelection);
    return { version: 1, id: localId("concerto"), program: program.id, legs: concertLineup(program), results: [], updatedAt: Date.now() };
  }

  function currentConcertLeg() {
    const leg = concertRun?.checkpoint.legs[concertRun.index];
    return leg && leg.id === song?.id ? leg : null;
  }

  function prepareConcertLeg() {
    const leg = concertRun.checkpoint.legs[concertRun.index];
    const item = presets.find(({ id }) => id === leg.id);
    prepareCourseGame(item, leg.choice, leg.level, "intero");
  }

  function addConcertResult(entry) {
    const { checkpoint, index, persisted } = concertRun;
    const results = [...checkpoint.results];
    if (!results[index] || betterRecord(entry, results[index])) results[index] = entry;
    const next = { ...checkpoint, results, updatedAt: Date.now() };
    const update = persisted && !concertRun.completed ? performanceEvents.saveConcertProgress(next) : null;
    if (update?.stale) {
      $("next-concert").hidden = true;
      return "La scaletta è cambiata in un’altra scheda.";
    }
    concertRun.checkpoint = update?.progress ?? next;
    const summary = update?.summary ?? performanceEvents.concertResult(concertRun.checkpoint.results);
    const saved = update ? update.saved : Boolean(summary && (!persisted || concertRun.completed) &&
      performanceEvents.saveConcert(summary, checkpoint.program).saved);
    const saveStatus = saved ? "" : "Progressi disponibili in questa sessione.";
    if (!summary) {
      return ["Concerto " + concertRun.checkpoint.results.length + " / " + checkpoint.legs.length, saveStatus].filter(Boolean).join(" · ");
    }
    concertRun.completed = saved;
    const rank = updateProfile();
    $("next-concert").textContent = "Suona il bis";
    return [summary.medal ? "Medaglia " + summary.label : summary.label, scoreText(summary.score),
      rank.earnedDelta ? "+" + rank.earnedDelta + " gettoni" : "",
      rank.rankChanged ? "Nuovo grado · " + rank.rank : "", saveStatus].filter(Boolean).join(" · ");
  }

  function coverPath(item) {
    if (!item) return null;
    const source = sourceById.get(item.id);
    if (!source) return OcarinaHeroCoverArt.personal(item.id);
    const illustration = OcarinaHeroCoverArt.find(source.id);
    if (illustration) return illustration;
    if (!legacyPresets.includes(source)) return familyIcon(editionFamilies(editions.get(source.id)?.[0] ?? source)[0]);
    return "assets/kit/covers/" + source.id + ".webp";
  }

  function songTitle(item) {
    const source = sourceById.get(item.id) ?? item;
    return bardboundCatalog?.metadataFor(source.id)?.title ?? item.title;
  }

  function searchText(text) {
    return text.normalize("NFD").replace(/\p{M}/gu, "").toLocaleLowerCase("it");
  }

  function trackChoice(item) {
    return selectedTracks.get(item.id) ?? (item.parts.length > 1 && !item.movements ? "arrangement" : "0");
  }

  function editionChoice(source, score, choice) {
    if (score === source) return choice;
    const sameMovements = source?.movements && score?.movements && source.parts.length === score.parts.length;
    return sameMovements && score.parts[Number(choice)] ? choice : "0";
  }

  function trackChart(item, choice, controls = 0) {
    const arranged = Boolean(controls);
    let choices = trackCharts.get(item);
    if (!choices) trackCharts.set(item, choices = new Map());
    const key = arranged ? choice + (controls >= 4 ? "-strumenti-v4" : "-strumenti") : choice;
    if (choices.has(key)) return choices.get(key);
    let track = item.parts[Number(choice)] ?? item.parts[0];
    if (choice === "arrangement") {
      const preferred = item.preferredTrack;
      const primary = Number.isInteger(preferred) && item.parts[preferred] ? preferred
        : Math.max(0, item.parts.findIndex(({ label }) => /melodia|melody|lead|canto|solo/i.test(label)));
      track = arrangeTrack(item.parts, primary, item.ticksPerBeat);
    }
    if (arranged) track = familyPerformances.track(item, track,
      bardboundCatalog?.backingFor(item.id.replace(/-tamburo$/, "")), { layoutVersion: controls });
    const notation = makeChart(track, track.ticksPerBeat ?? item.ticksPerBeat,
      track.tempoChanges ?? item.tempoChanges, track.meter ?? item.meter);
    const result = { track, notation, ...evaluateDifficulty(notation) };
    choices.set(key, result);
    return result;
  }

  function recommendedSpeed(item, choice, level) {
    if (level === "facile") return trackChart(item, choice).suggestedSpeed;
    if (item.id === "sonata-n5" && choice === "1") return .9;
    return gameModes[level].speed;
  }

  function openSong(item) {
    $("game-format").value = "intero";
    if (screen === "brani") libraryReturnId = item.id;
    if (item === song) configureGame();
    else selectSong(item);
    location.hash = songDetailHash(item);
  }

  function songDetailHash(item) {
    return "brano=" + encodeURIComponent(item.id) + ":" + trackChoice(item);
  }

  function leaveForLinkedSong() {
    incomingChallenge = null;
    concertRun = null;
    restoreEnsemblePreview();
    if (editorTrial) restoreAfterEditorTrial();
    if (instrumentTrial && trialReturnSong) {
      selectSong(trialReturnSong);
      trialReturnSong = null;
    }
  }

  function openSongDetail(value) {
    const [encodedId, choice, extra] = value.split(":");
    let id;
    try { id = decodeURIComponent(encodedId); } catch { return false; }
    const item = library.find((entry) => entry.id === id);
    if (!item || extra !== undefined) return false;
    leaveForLinkedSong();
    const validTrack = choice === "arrangement" ? !item.movements && item.parts.length > 1
      : /^\d{1,4}$/.test(choice) && item.parts[Number(choice)];
    if (validTrack) selectedTracks.set(id, choice);
    if (item !== song) selectSong(item);
    else if (validTrack && $("track").value !== choice) {
      $("track").value = choice;
      chooseTrack();
    }
    return true;
  }

  function editionFamilies(score, choice) {
    const written = ensembleFamilies(score, choice);
    return written.length ? [...new Set(written)] : [scoreById.has(score.id) ? "ocarina" : audio.timbre];
  }

  function editionName(item, score, choice) {
    const families = editionFamilies(score, choice);
    if (families.length > 1) return "Ensemble";
    if (score.editionTitle) return score.editionTitle;
    return (editions.get(item.id)?.[0] === score ? "Base · " : "") + timbres[families[0]].label;
  }

  function canPlayEdition(item, score) {
    const base = editions.get(item.id)?.[0];
    if (!base || base === score || score.editionKind || editionSettings.unlocked.includes(score.id)) return true;
    return editionStars(records, base) > 0 || (base !== item && editionStars(records, item) > 0) ||
      [legacyRecords, reducedChartRecords].some((source) => source.get(item.id)?.stars > 0 || editionStars(source, item) > 0);
  }

  function preferredEdition(item) {
    const options = editions.get(item.id);
    if (!options) return item;
    const id = editionSettings.choices.find(([source]) => source === item.id)?.[1];
    const selection = options.find((score) => score.id === id && canPlayEdition(item, score));
    return selection ?? options.find((score) => score.recommended) ?? options[0];
  }

  function selectEdition(item, score) {
    if (!editions.get(item.id)?.includes(score) || !canPlayEdition(item, score)) return;
    const preferences = new Map(editionSettings.choices);
    preferences.set(item.id, score.id);
    editionSettings.choices = [...preferences];
    try { localStorage.setItem(editionsKey, JSON.stringify(editionSettings)); } catch {}
    if (song === item) chooseTrack();
    else openSong(item);
  }

  function libraryEditions(item) {
    const families = new Map();
    let ensemble = null;
    for (const score of editions.get(item.id) ?? []) {
      const instruments = editionFamilies(score);
      const solo = instruments.length === 1;
      const unlocked = canPlayEdition(item, score);
      if (!solo) ensemble = Boolean(ensemble || unlocked);
      for (const family of instruments) {
        const status = families.get(family);
        families.set(family, { solo: solo || Boolean(status?.solo), unlocked: unlocked || Boolean(status?.unlocked) });
      }
    }
    return { families, ensemble };
  }

  function editionIcons({ families, ensemble }, showAccess = true) {
    if (!families.size) return null;
    const container = document.createElement("span");
    container.className = "song-edition-icons";
    for (const [family, { solo, unlocked }] of families) {
      const instrument = editionIcon(familyIcon(family));
      const locked = showAccess && !unlocked;
      const label = timbres[family].label + (solo ? "" : " · Solo in Ensemble") + (locked ? " · Da sbloccare" : "");
      instrument.dataset.family = family;
      instrument.toggleAttribute("data-edition-locked", locked);
      instrument.alt = instrument.title = label;
      container.append(instrument);
    }
    if (ensemble !== null) {
      const marker = editionIcon("assets/kit/pictograms/badge-ensemble.webp", "edition-marker");
      marker.alt = marker.title = !showAccess || ensemble ? "Ensemble" : "Ensemble da sbloccare";
      container.append(marker);
    }
    return container;
  }

  function editionIcon(src, className = "") {
    const img = document.createElement("img");
    img.src = src;
    img.className = className;
    img.alt = "";
    img.width = img.height = 24;
    img.draggable = false;
    return img;
  }

  function showLibraryPreview(entry, evaluation) {
    const pane = $("library-preview");
    pane.hidden = !entry;
    if (!entry) {
      libraryPreviewId = undefined;
      return;
    }
    const { item, score, grade, duration, availableEditions } = entry;
    libraryPreviewId = item.id;
    $("library-preview-cover").src = coverPath(item) ?? "assets/kit/pictograms/notes.webp";
    write("library-preview-title", songTitle(item));
    write("library-preview-author", item.author);
    write("library-preview-meta", [gradeLabels[grade], formatTime(duration)].join(" · "));
    const illustrations = editionIcons(availableEditions);
    $("library-preview-editions").replaceChildren(...(illustrations ? [illustrations] : []));
    const access = catalogAccess(item, evaluation);
    $("library-preview-access").hidden = access.unlocked;
    write("library-preview-access", access.unlocked ? "" : access.details);
    $("library-preview-open").onclick = () => openSong(item);
    $("library-preview-listen").onclick = () => {
      libraryReturnId = item.id;
      selectSong(item);
      listenEdition(score);
    };
    for (const card of $("library").querySelectorAll(".song-card[data-song]")) {
      card.setAttribute("aria-pressed", String(card.dataset.song === item.id));
    }
  }

  function libraryRow(entry, level, evaluation) {
    const { item, score, choice, grade, duration, availableEditions } = entry;
    const row = document.createElement("li");
    const button = document.createElement("button");
    button.type = "button";
    button.className = "song-card";
    button.dataset.song = item.id;
    button.dataset.palette = item.palette ?? "";
    button.dataset.grade = grade;
    button.setAttribute("aria-pressed", String(item === song));

    const symbol = document.createElement("span");
    symbol.className = "song-symbol";
    const cover = document.createElement("img");
    cover.src = coverPath(item) ?? "assets/kit/pictograms/notes.webp";
    cover.alt = "";
    cover.width = cover.height = 128;
    cover.decoding = "async";
    cover.loading = "lazy";
    cover.draggable = false;
    symbol.append(cover);
    const description = document.createElement("span");
    description.className = "song-description";
    const title = document.createElement("strong");
    title.textContent = songTitle(item);
    const author = document.createElement("small");
    author.className = "song-author";
    author.textContent = item.author;
    const metadata = document.createElement("small");
    metadata.className = "song-meta";
    metadata.textContent = [gradeLabels[grade], formatTime(duration)].join(" · ");
    const access = catalogAccess(item, evaluation);
    const footer = document.createElement("span");
    footer.className = "song-card-footer";
    footer.append(metadata);
    const side = document.createElement("span");
    side.className = "song-card-marks";
    const illustrations = editionIcons(availableEditions);
    if (illustrations) side.append(illustrations);
    if (!access.unlocked) {
      const lock = editionIcon("assets/kit/pictograms/edition-lock.webp", "song-lock");
      lock.alt = lock.title = access.details;
      side.append(lock);
    }
    if (side.childElementCount) footer.append(side);
    description.append(title, author, footer);
    const key = recordKey(score, choice, level);
    const family = editionFamilies(score, choice)[0];
    const current = sustainRecordKey(key, family);
    const variants = compatibleLayouts.map((version) => layoutRecordKey(current, version));
    const record = [...variants, current, sustainRecordKey(key, family, 1), adaptiveRecordKey(key), key].map((candidate) => records.get(candidate))
      .reduce((best, entry) => entry && betterRecord(entry, best) ? entry : best, null);
    if (record) {
      const score = document.createElement("span");
      score.className = "song-record";
      score.append(editionIcon("assets/kit/feedback/star.webp"),
        record.stars + "/3 · " + gameModes[level].label);
      score.setAttribute("aria-label", record.stars + " stelle su 3, " + scoreText(record.score));
      description.append(score);
    }
    button.append(symbol, description);
    button.addEventListener("click", () => {
      if (desktopLayout.matches) showLibraryPreview(entry, evaluation);
      else openSong(item);
    });
    row.append(button);
    return row;
  }

  function renderSpotlight(show) {
    const section = $("library-spotlight");
    section.hidden = !show;
    const list = $("spotlight-songs");
    if (!show || list.childElementCount) return;
    for (const id of spotlightIds) {
      const item = presets.find((entry) => entry.id === id);
      if (!item) continue;
      const row = document.createElement("li");
      const button = document.createElement("button");
      button.className = "spotlight-song";
      button.type = "button";
      const art = document.createElement("img");
      art.src = coverPath(item) ?? "assets/kit/pictograms/notes.webp";
      art.alt = "";
      art.decoding = "async";
      art.draggable = false;
      const copy = document.createElement("span");
      copy.className = "spotlight-copy";
      const title = document.createElement("strong");
      title.textContent = songTitle(item);
      copy.append(title);
      const illustrations = editionIcons(libraryEditions(item), false);
      if (illustrations) copy.append(illustrations);
      button.append(art, copy, editionIcon("assets/kit/pictograms/chevron-right.webp", "spotlight-arrow"));
      button.addEventListener("click", () => openSong(item));
      row.append(button);
      list.append(row);
    }
  }

  function renderLibrary() {
    const evaluation = journey ? currentRewards() : null;
    const focused = document.activeElement?.dataset.song;
    const genre = $("genre-filter").value;
    const difficulty = $("grade-filter").value;
    const family = $("instrument-filter").value;
    const readyOnly = Boolean(journey && $("library-ready-only").checked);
    const terms = searchText($("library-search").value).trim().split(/\s+/).filter(Boolean);
    $("library-available").hidden = !journey;
    const filterCount = [genre, difficulty, family, readyOnly].filter(Boolean).length;
    $("library-filter-count").hidden = !filterCount;
    write("library-filter-count", String(filterCount));
    renderSpotlight(!filterCount && !terms.length);
    for (const chip of $("brani").querySelectorAll("[data-genre]")) {
      chip.setAttribute("aria-pressed", String(chip.dataset.genre === genre));
    }
    const groups = new Map(libraryCategories.map(([category]) => [category, []]));
    for (const item of library) {
      const category = presets.includes(item) && groups.has(item.category) ? item.category : "personali";
      if (genre && category !== genre) continue;
      if (readyOnly && !catalogAccess(item, evaluation).unlocked) continue;
      if (terms.length) {
        const searchable = searchText([songTitle(item), item.title, item.author, item.genre].filter(Boolean).join(" "));
        if (!terms.every((term) => searchable.includes(term))) continue;
      }
      const availableEditions = libraryEditions(item);
      const selectedInstrument = availableEditions.families.get(family);
      if (family && (!selectedInstrument || (readyOnly && !selectedInstrument.unlocked))) continue;
      const score = preferredEdition(item);
      const choice = editionChoice(item, score, trackChoice(item));
      const indexed = scoreById.get(score.id) === score && BardboundLibraryIndex[score.id]?.[choice];
      const info = indexed || trackChart(score, choice);
      const { grade, effort } = info;
      if (difficulty && difficulty !== grade) continue;
      groups.get(category).push({ item, score, choice, grade, effort, duration: indexed ? indexed.duration : info.notation.duration, availableEditions });
    }
    const level = $("game-mode").value;
    const sections = [];
    const visibleEntries = [];
    let count = 0;
    let nextFocus;
    for (const [category, label] of libraryCategories) {
      const entries = groups.get(category);
      if (!entries.length) continue;
      entries.sort((a, b) => gradeOrder[a.grade] - gradeOrder[b.grade] ||
        a.effort - b.effort || titleOrder.compare(songTitle(a.item), songTitle(b.item)));
      visibleEntries.push(...entries);
      const section = document.createElement("section");
      section.className = "library-section";
      section.dataset.category = category;
      const heading = document.createElement("h2");
      heading.className = "library-section-title";
      heading.id = "library-section-" + category;
      heading.textContent = label;
      section.setAttribute("aria-labelledby", heading.id);
      const list = document.createElement("ul");
      list.className = "song-list";
      const rows = entries.map((entry) => {
        const row = libraryRow(entry, level, evaluation);
        if (entry.item.id === focused) nextFocus = row.firstElementChild;
        return row;
      });
      list.append(...rows);
      section.append(heading, list);
      sections.push(section);
      count += rows.length;
    }
    sections.splice(1, 0, $("library-spotlight"));
    $("library").replaceChildren(...sections);
    $("library-empty").hidden = Boolean(count);
    const emptyPersonal = genre === "personali" && library.length === presets.length;
    write("library-empty-message", emptyPersonal ? "Qui troverai gli spartiti che crei o importi." : "Nessun brano corrisponde ai filtri.");
    $("library-clear-filters").hidden = emptyPersonal;
    write("library-count", count === 1 ? "1 brano" : count + " brani");
    if (desktopLayout.matches) {
      showLibraryPreview(visibleEntries.find(({ item }) => item.id === libraryPreviewId)
        ?? visibleEntries.find(({ item }) => item === song) ?? visibleEntries[0], evaluation);
    } else {
      $("library-preview").hidden = true;
    }
    nextFocus?.focus({ preventScroll: true });
  }

  function selectSong(item) {
    if (item === song) return;
    song = item;
    const track = $("track");
    const options = song.parts.map(({ label }, index) => new Option(label, index));
    const multiTrack = song.parts.length > 1;
    const arrangement = multiTrack && !song.movements;
    if (arrangement) options.unshift(new Option("Melodia da più tracce", "arrangement"));
    track.replaceChildren(...options);
    track.value = trackChoice(song);
    if (track.selectedIndex < 0) track.selectedIndex = 0;
    $("track-control").hidden = !multiTrack;
    write("track-label", song.movements ? "Versione o movimento" : "Traccia MIDI");
    const trial = song === harpWarmup || Object.values(trials).includes(song);
    $("edit-score").hidden = Boolean(editorTrial || trial);
    write("edit-score-label", song.id.startsWith("edit-") ? "Modifica" : "Modifica una copia");
    $("delete-score").hidden = trial || presets.includes(song);
    $("open-recording").hidden = !(OcarinaHeroGuestScores.includes(song) && song.recordings?.length);
    for (const id of ["feature-title", "listen-title", "game-title"]) write(id, songTitle(song));
    for (const id of ["feature-author", "listen-author"]) write(id, song.author);
    $("feature-cover").src = coverPath(song) ?? familyIcon(audio.timbre);
    chooseTrack();
  }

  function chooseTrack() {
    const choice = $("track").value;
    selectedTracks.set(song.id, choice);
    activeTrack = trackChart(song, choice).track;
    instrumentTrial = Object.keys(trials).find((family) => trials[family] === song);
    const concertLeg = currentConcertLeg();
    const pinned = concertLeg ? (concertLeg.edition ? scoreById.get(concertLeg.edition)
      : concertLeg.arrangement === "ensemble" ? ensembles.get(song.id) : song) : null;
    const campaignScoreId = currentCampaignLeg()?.edition ?? (campaignSolo?.item === song ? campaignSolo.ref.edition : undefined);
    performanceItem = groupRun?.role.score ?? ensemblePreview?.score ?? scoreById.get(incomingChallenge?.songId)
      ?? scoreById.get(campaignScoreId) ?? pinned ?? listeningEdition ?? preferredEdition(song);
    const performanceMovement = performanceChoice();
    ensembleChoice = editionFamilies(performanceItem, performanceMovement).length > 1;
    const { track, notation, grade } = trackChart(performanceItem, performanceMovement, incomingChallenge ? incomingChallenge.layoutVersion ?? 0 : layoutVersion);
    performanceTrack = track;
    chart = notation;
    const goldHelp = $("feature-gold");
    goldHelp.hidden = !isCatalogEdition();
    goldHelp.open = false;
    listenPitches = [...new Set(chart.notes.map(({ pitch }) => pitch))].sort((a, b) => b - a);
    const edition = editionLabel(performanceItem, track);
    const featureEdition = edition === "Edizione giocabile" ? "" : edition;
    write("feature-meta", [formatTime(chart.duration), gradeLabels[grade], featureEdition].filter(Boolean).join(" · "));
    const source = track.source ?? performanceItem.source ?? activeTrack.source ?? song.source;
    const attribution = track.attribution ?? performanceItem.attribution ?? activeTrack.attribution ?? song.attribution;
    const showCredit = typeof attribution === "string" && Boolean(attribution);
    const sourceLink = showCredit && typeof source === "string" && /^https:\/\//.test(source);
    $("edition-source").hidden = !sourceLink;
    $("edition-source-text").hidden = !showCredit || sourceLink;
    if (sourceLink) {
      $("edition-source").href = source;
      write("edition-source", attribution);
    } else write("edition-source-text", showCredit ? attribution : "");
    const license = track.license ?? performanceItem.license ?? activeTrack.license ?? song.license;
    const licenseName = track.licenseName ?? performanceItem.licenseName ?? activeTrack.licenseName ?? song.licenseName;
    const showLicense = typeof licenseName === "string" && typeof license === "string" && /^https:\/\//.test(license);
    $("edition-credit").hidden = !showCredit && !showLicense;
    $("edition-license").hidden = !showLicense;
    if (showLicense) {
      $("edition-license-link").href = license;
      write("edition-license-link", licenseName);
    }
    phrases = phraseWindows(chart);
    const preferred = performanceTrack.practiceFrom ?? 0;
    const preferredIndex = phrases.findIndex(({ end }) => end > preferred);
    const options = phrases.map(({ start }, index) => new Option(
      (preferred > 0 && index === preferredIndex ? "Tema" : "Frase " + (index + 1)) + " · " + formatTime(start), index));
    $("game-phrase").replaceChildren(...options);
    $("game-phrase").value = String(Math.max(0, preferredIndex));
    configureGame();
    updateArrangementControls();
    applyTimbre();
    updateRecordDisplay();
    if (!groupRun) renderGroupRoles();
    renderCatalogDetail();
    renderLibrary();
  }

  function performanceChoice() {
    return incomingChallenge?.choice ?? editionChoice(song, performanceItem, $("track").value);
  }

  function isCatalogEdition() {
    return ensembleChoice || publicSongs.has(performanceItem.id);
  }

  function editionLabel(item, part) {
    const label = part.label?.trim();
    if (item.id === "mattino") return "Estratto · tema di Peer Gynt";
    if (item.id === "la-follia") return "Estratto · tema e prima variazione";
    if (label?.includes("arrangiamento breve")) return "Estratto ensemble · " + label.split(" · ")[0];
    if (label?.startsWith("Selezione")) return label.replace(/^Selezione/, "Estratto");
    return label && label !== "Melodia" ? label : "Edizione giocabile";
  }

  function ensembleFamilies(alternate, choice = "0") {
    const part = alternate?.parts[Number(choice)] ?? alternate?.parts[0];
    return (part?.sections ?? []).map(({ family }) => family);
  }

  function primaryFamily() {
    return storyPractice?.family ?? (performanceItem ? editionFamilies(performanceItem, performanceChoice())[0] : audio.timbre);
  }

  function familyIcon(family) {
    return "assets/kit/instruments/" + family + ".webp";
  }

  function lookIcon(look) {
    return look.iconSrc ?? "assets/kit/variants/" + look.id + ".webp";
  }

  function updateArrangementControls() {
    const scores = editions.get(song.id);
    for (const control of document.querySelectorAll("[data-arrangement-control]")) {
      control.hidden = !scores || Boolean(ensemblePreview || concertRun || campaignRun || campaignSolo || incomingChallenge);
      if (control.id === "feature-arrangement") $("feature-editions").hidden = control.hidden;
      if (control.hidden) continue;
      const focus = control.contains(document.activeElement) ? document.activeElement.dataset.editionSelect : null;
      const ordered = [...scores].sort((a, b) => Number(Boolean(b.recommended)) - Number(Boolean(a.recommended)) ||
        Number(Boolean(b.editionKind)) - Number(Boolean(a.editionKind)));
      control.replaceChildren(...ordered.map(renderEdition));
      if (focus) [...control.querySelectorAll("[data-edition-select]")]
        .find((button) => button.dataset.editionSelect === focus)?.focus({ preventScroll: true });
    }
  }

  function renderEdition(score) {
    const choice = editionChoice(song, score, $("track").value);
    const families = editionFamilies(score, choice);
    const { notation, grade, track } = trackChart(score, choice);
    const available = canPlayEdition(song, score);
    const row = document.createElement("article");
    row.className = "edition-row";
    row.dataset.available = String(available);
    const select = document.createElement("button");
    select.type = "button";
    select.className = "arrangement-version";
    select.dataset.editionSelect = score.id;
    select.disabled = !available;
    select.setAttribute("aria-pressed", String(score === performanceItem));
    const icons = document.createElement("span");
    icons.className = "edition-family-icons";
    for (const family of families) icons.append(editionIcon(familyIcon(family)));
    if (!available) icons.append(editionIcon("assets/kit/pictograms/edition-lock.webp"));
    const text = document.createElement("span");
    const title = document.createElement("strong");
    const badge = OcarinaHeroEnsembleCards.badge(score, (family) => timbres[family].label);
    if (badge) title.append(badge);
    else title.textContent = editionName(song, score, choice);
    const detail = document.createElement("small");
    const status = !available ? "Una stella nella Base" : families.some((family) => !hasInstrument(family)) ? "Strumento in prestito" : "";
    const origin = track.editionKind ?? score.editionKind;
    const kind = origin === "partitura" ? "Parte dalla fonte" : origin === "arrangiamento" ? "Arrangiamento" : "";
    const names = families.length > 1 ? "Cambio strumento · " + families.map((family) => timbres[family].label).join(" / ") : "";
    const meter = track.meter ?? score.meter;
    detail.textContent = [score.recommended ? "Consigliata" : "", kind, names, formatTime(notation.duration), gradeLabels[grade],
      Array.isArray(meter) ? meter.join("/") : "", status].filter(Boolean).join(" · ");
    text.append(title, detail);
    select.append(icons, text);
    select.addEventListener("click", () => {
      selectEdition(song, score);
      if (screen === "brano" && scoreById.has(score.id)) {
        history.replaceState(history.state, "", "#edizione=" + score.id + ":" + choice);
      }
    });
    const actions = document.createElement("div");
    actions.className = "edition-actions";
    const listen = document.createElement("button");
    listen.type = "button";
    listen.className = "button secondary";
    listen.append(editionIcon("assets/polish/icone-aperta/audio.webp"), "Ascolta");
    listen.setAttribute("aria-label", "Ascolta " + editionName(song, score, choice));
    listen.addEventListener("click", () => listenEdition(score));
    actions.append(listen);
    if ((editions.get(song.id)?.length ?? 0) > 1 && (track.preview || !available)) {
      const preview = document.createElement("button");
      preview.type = "button";
      preview.className = "button secondary";
      preview.append(editionIcon("assets/kit/pictograms/notes.webp"), families.length > 1 ? "Prova il cambio" : "Prova una frase");
      preview.addEventListener("click", () => previewEnsemble(score));
      actions.append(preview);
    }
    row.append(select, actions);
    return row;
  }

  function listenEdition(score) {
    restoreEnsemblePreview();
    listeningEdition = score;
    chooseTrack();
    location.hash = "ascolta";
    route();
    start("ascolta");
  }

  function previewEnsemble(score) {
    if (concertRun || campaignRun || campaignSolo || incomingChallenge || ensemblePreview) return;
    const source = song;
    const choice = editionChoice(source, score, $("track").value);
    const { track: part, notation } = trackChart(score, choice);
    const { secondsAt } = tempoTimeline(part.ticksPerBeat ?? score.ticksPerBeat, part.tempoChanges ?? score.tempoChanges);
    const excerpt = part.preview ? { start: secondsAt(part.preview.fromTick), end: secondsAt(part.preview.untilTick) }
      : phraseWindows(notation)[0];
    if (!excerpt) return;
    ensemblePreview = { item: source, score, ...excerpt,
      mode: $("game-mode").value, format: $("game-format").value, phrase: $("game-phrase").value,
      guide: $("game-guide").value, loop: $("game-loop").checked };
    $("game-mode").value = "facile";
    $("game-format").value = "frase";
    $("game-guide").value = "0";
    $("game-loop").checked = false;
    chooseTrack();
    location.hash = "gioca";
    route();
    start("gioca");
  }

  function restoreEnsemblePreview() {
    const previous = ensemblePreview;
    if (!previous) return;
    ensemblePreview = null;
    $("game-mode").value = previous.mode;
    $("game-format").value = previous.format;
    $("game-guide").value = previous.guide;
    $("game-loop").checked = previous.loop;
    if (previous.item === song) {
      chooseTrack();
      if ($("game-phrase").options[Number(previous.phrase)]) {
        $("game-phrase").value = previous.phrase;
        configureGame();
      }
    }
  }

  function configureGame() {
    const level = $("game-mode").value;
    const trial = editorTrial?.item === song ? editorTrial : null;
    const locked = !incomingChallenge && !campaignSolo && !campaignRun && !concertRun && !groupRun && !catalogAccess(song).unlocked;
    if (locked) $("game-format").value = "frase";
    const practice = Boolean(trial || ensemblePreview) || song === harpWarmup || $("game-format").value === "frase";
    const suggestedSpeed = recommendedSpeed(performanceItem, performanceChoice(), level);
    const leg = currentCampaignLeg();
    const chosenTempo = groupRun?.leg?.speed ?? incomingChallenge?.speed ?? leg?.speed ?? currentConcertLeg()?.speed ??
      manuallySetSpeed.get(tempoChoiceKey(performanceItem, performanceChoice()));
    const optimizeThumbs = incomingChallenge?.optimizeThumbs ?? adaptiveFingering;
    const sustainFamily = incomingChallenge ? incomingChallenge.sustainFamily : primaryFamily();
    const options = { optimizeThumbs, sustainFamily,
      layoutVersion: incomingChallenge ? incomingChallenge.layoutVersion : layoutVersion, layoutFamily: primaryFamily(),
      sustainVersion: incomingChallenge ? incomingChallenge.sustainVersion : sustainVersion };
    const fullTempo = chosenTempo === undefined && level === "facile" && !practice
      ? makePlayChart(chart, level, { ...options, speed: 1 }) : null;
    const useFullTempo = fullTempo && !fullTempo.needsSlowerTempo;
    const speed = String(chosenTempo ?? (useFullTempo ? 1 : suggestedSpeed));
    $("game-speed").value = speed;
    const part = useFullTempo ? fullTempo : makePlayChart(chart, level, { ...options, speed: Number(speed) });
    const phrase = trial ? { start: part.notes.find(({ start }) => start >= trial.from - .000001)?.start ?? trial.from, end: trial.until }
      : ensemblePreview ?? phrases[Number($("game-phrase").value)];
    playChart = practice && phrase ? practicePhrase(part, phrase.start, phrase.end) : part;
    phraseGoal = performanceEvents.getGoal(performanceItem.id, chart);
    $("game-phrase-goal").hidden = !phraseGoal || Boolean(ensemblePreview);
    write("game-phrase-goal", phraseGoal ? phraseGoal.title + " · " + phraseGoal.hint : "");
    $("game-challenge").hidden = !incomingChallenge && !concertRun && !campaignRun;
    $("leave-challenge").hidden = !incomingChallenge;
    write("game-challenge", incomingChallenge ? "Sfida · Stesso spartito, livello e velocità."
      : campaignRun ? "Esibizione · " + (campaignRun.index + 1) + " / 3"
      : concertRun ? concerts.find(({ id }) => id === (concertRun.checkpoint.program ?? lanternConcert.id)).title +
        " · " + (concertRun.index + 1) + " / " + concertRun.checkpoint.legs.length : "");
    $("game-format").closest("label").hidden = Boolean(locked || trial || instrumentTrial || ensemblePreview || groupRun?.leg
      || campaignRun || campaignSolo) || song === harpWarmup;
    $("editor-trial-back").hidden = !trial;
    $("editor-trial-result-back").hidden = !trial;
    $("instrument-trial-result-back").hidden = !instrumentTrial;
    $("ensemble-preview-back").hidden = !ensemblePreview;
    $("phrase-control").hidden = Boolean(trial || ensemblePreview) || !practice || $("game-phrase").options.length < 2;
    $("guide-control").hidden = !practice;
    $("loop-control").hidden = !practice;
    const tempo = Math.round(Number(speed) * 100) + "%";
    const slower = part.needsSlowerTempo && !incomingChallenge && !concertRun
      ? [...$("game-speed").options].findLast((option) => Number(option.value) < Number(speed)) : null;
    const hints = [];
    if (playChart.targets.some((note) => note.hold)) hints.push("Tieni le note con la coda fino al lampo.");
    if (playChart.targets.some((note) => note.letRing)) hints.push("La nota con un anello risuona dopo un tocco.");
    if (playChart.targets.some((note) => note.compound)) hints.push("Tessera con simbolo · Un solo tocco.");
    if (playChart.targets.some((note) => note.compound?.kind === "arpeggio")) {
      hints.push("La scaletta suona un passaggio di note con un tocco.");
    }
    if (playChart.targets.some((note) => note.rollFrom !== undefined)) hints.push("Passaggio unito da puntini · Tocca entrambe le tessere.");
    if (playChart.targets.some((note) => note.drumAccent)) hints.push("Due tessere del tamburo alla stessa altezza · Usa entrambi i pollici.");
    if (playChart.layouts?.violoncello) hints.push("Al segnale dell’archetto, sposta il dito di lato mantenendo la corda. Da tastiera, premi Spazio.");
    if (playChart.layouts?.arpa) hints.push("Scorri sulle sette corde per prendere le note a tempo.");
    if (slower) hints.push("Passaggio stretto. Prova il tempo al " + tempoPercent(Number(slower.value)) + ".");
    $("game-fingering-hint").hidden = hints.length === 0;
    write("game-fingering-hint", hints.join(" "));
    const edition = groupRun ? "In gruppo · " + groupRoleLabel(groupRun.role) : editionLabel(performanceItem, performanceTrack);
    $("game-format").options[0].textContent = edition.startsWith("Estratto") ? "Estratto intero" : "Edizione intera";
    write("game-meta", gameModes[level].label + " · Tempo " + tempo);
    write("game-edition", (ensemblePreview && ensembleChoice ? "Prova del cambio" : practice ? "Frase di prova" : edition)
      + " · " + formatTime(playChart.duration / Number(speed)));
    const cover = coverPath(groupRun?.group.item ?? performanceItem ?? song) ?? "assets/kit/locations/concerto.webp";
    if ($("game-cover").getAttribute("src") !== cover) $("game-cover").src = cover;
    if (desktopLayout.matches && $("desktop-game-cover").getAttribute("src") !== cover) $("desktop-game-cover").src = cover;
    $("game-cover").toggleAttribute("data-emblem", cover.includes("/instruments/"));
    renderGroupTakeOptions(level, Number(speed));
    reset();
    refresh();
  }

  function openChallenge(hash) {
    try {
      const challenge = performanceEvents.readChallenge(hash, publicSongs);
      if (!challenge) return false;
      const item = scoreById.get(challenge.songId);
      const source = sourceById.get(challenge.songId);
      const { choice, level, speed } = challenge;
      if (choice === "arrangement" ? item.movements || item.parts.length < 2 : !item.parts[Number(choice)]) {
        throw new Error("La versione di questo spartito non è disponibile.");
      }
      const supportedSpeed = [...$("game-speed").options].some((option) => Number(option.value) === speed);
      const fingering = supportedSpeed ? challengeFingering(challenge, item, choice, editionFamilies(item, choice)[0]) : undefined;
      if (!fingering) {
        throw new Error("La sfida usa una versione diversa dello spartito.");
      }
      restoreEnsemblePreview();
      incomingChallenge = { ...challenge, ...fingering };
      concertRun = null;
      prepareCourseGame(source, editionChoice(item, source, choice), level, "intero");
      return true;
    } catch (error) {
      showLibraryStatus(error.message, true);
      return false;
    }
  }

  function openEditionLink(hash) {
    const [id, choice, extra] = hash.slice("#edizione=".length).split(":");
    const score = scoreById.get(id);
    const source = sourceById.get(id);
    const validTrack = score && (choice === "arrangement" ? !score.movements && score.parts.length > 1
      : /^\d{1,4}$/.test(choice) && score.parts[Number(choice)]);
    if (!validTrack || extra !== undefined) {
      showLibraryStatus("L’edizione specificata nel QR non è disponibile.", true);
      return "brani";
    }
    leaveForLinkedSong();
    $("game-format").value = "intero";
    selectedTracks.set(source.id, editionChoice(score, source, choice));
    if (source !== song) selectSong(source);
    else $("track").value = selectedTracks.get(source.id);
    if (!canPlayEdition(source, score)) {
      listeningEdition = score;
      chooseTrack();
      return "ascolta";
    }
    selectEdition(source, score);
    return "brano";
  }

  function challengeFingering(reference, item, choice, family) {
    const { level, speed } = reference;
    const current = { optimizeThumbs: adaptiveFingering, sustainFamily: family, sustainVersion, layoutVersion, layoutFamily: family };
    const options = [...compatibleLayouts.map((version) => ({ ...current, layoutVersion: version })),
      { optimizeThumbs: adaptiveFingering, sustainFamily: family, sustainVersion },
      { optimizeThumbs: adaptiveFingering, sustainFamily: family },
      ...[adaptiveFingering, true, "v16", false].map((optimizeThumbs) => ({ optimizeThumbs }))];
    return options.find((fingering) => {
      const { notation } = trackChart(item, choice, fingering.layoutVersion);
      return performanceEvents.matchesChallenge(reference, makePlayChart(notation, level, { speed, ...fingering }));
    });
  }

  function localId(prefix) {
    const suffix = globalThis.crypto?.randomUUID?.() ?? Date.now() + "-" + Math.random().toString(36).slice(2);
    return prefix + "-" + suffix;
  }

  function syncLibrary(saved) {
    storedSongs = saved;
    const local = new Map(saved.map((item) => [item.id, item]));
    for (const [id, item] of sessionSongs) local.set(id, item);
    const previousIndex = library.indexOf(song);
    library.splice(presets.length, library.length - presets.length, ...local.values());
    if (editorTrial) {
      renderLibrary();
      return;
    }
    const current = presets.includes(song) ? song : local.get(song.id);
    if (!current) {
      selectedTracks.delete(song.id);
      selectSong(library[Math.min(previousIndex, library.length - 1)] ?? library[0]);
    } else if (current !== song && JSON.stringify(current) !== JSON.stringify(song)) {
      selectSong(current);
    } else {
      song = current;
      renderLibrary();
    }
  }

  function persistLibrary(changes, removedId, { allowSession = true } = {}) {
    const latest = readLibrary() ?? storedSongs;
    const saved = new Map(latest.map((item) => [item.id, item]));
    for (const item of changes) saved.set(item.id, item);
    const removed = saved.delete(removedId);
    try {
      if (changes.length || removed) localStorage.setItem(libraryKey, JSON.stringify([...saved.values()]));
    } catch {
      if (allowSession) {
        for (const item of changes) sessionSongs.set(item.id, item);
        syncLibrary(latest);
      }
      return false;
    }
    for (const item of changes) sessionSongs.delete(item.id);
    sessionSongs.delete(removedId);
    syncLibrary([...saved.values()]);
    return true;
  }

  function diarySnapshot() {
    return {
      version: 1, records: [...records], legacyRecords: [...legacyRecords], reducedChartRecords: [...reducedChartRecords],
      library: library.slice(presets.length), profile: profile.snapshot(),
      settings: { audio, looks, courseStart, legacyHarp, scrollRate,
        workshop: workshopMilestones(), editions: editionSettings },
      concert: performanceEvents.loadConcert(), chamberConcert: performanceEvents.loadConcert(chamberConcert.id),
      concertSummaries: performanceEvents.loadConcertSummaries(),
      concertProgress: performanceEvents.loadConcertProgress(), goals: performanceEvents.earnedGoals(),
      ...(campaign ? { bardboundCampaign: campaign.snapshot(), bardboundRewards: readRewards(), bardboundLegacy: inheritedCatalog } : {}),
      ...(journey ? { bardboundStory: journey.storySnapshot() } : {}),
      ...(OcarinaHeroGroupProgress.readSnapshot ? { group: OcarinaHeroGroupProgress.readSnapshot() } : {}),
    };
  }

  function mergeDiaryRecords(key, current, imported) {
    const merged = readRecords(key);
    for (const [id, entry] of [...current, ...imported]) merged.set(id, mergeRecord(entry, merged.get(id)));
    return merged;
  }

  function writeDiaryEntries(entries) {
    const changed = [];
    try {
      for (const [key, value] of entries) {
        const previous = localStorage.getItem(key);
        if (previous === value) continue;
        localStorage.setItem(key, value);
        changed.push([key, previous]);
      }
    } catch (error) {
      for (const [key, previous] of changed.reverse()) {
        if (previous === null) localStorage.removeItem(key);
        else localStorage.setItem(key, previous);
      }
      throw error;
    }
  }

  function restoreDiary(raw) {
    const lock = navigator.locks;
    const apply = () => applyDiary(raw);
    if (!lock?.request || typeof BardboundCampaign === "undefined") return apply();
    return lock.request(BardboundCampaign.key, () => lock.request(OcarinaHeroProfile.key,
      () => lock.request(BardboundRewards.key, apply)));
  }

  function applyDiary(raw) {
    if (!profileCurrent()) throw new Error("Il profilo è stato azzerato in un’altra finestra.");
    const incoming = OcarinaHeroProfileTransfer.validate(raw, { validScore, looks: OcarinaHeroLooks });
    const settings = incoming.settings;
    const nextRecords = mergeDiaryRecords(recordsKey, records, incoming.records);
    const nextLegacy = mergeDiaryRecords(legacyRecordsKey, legacyRecords, incoming.legacyRecords);
    const nextReduced = mergeDiaryRecords(reducedChartRecordsKey, reducedChartRecords, incoming.reducedChartRecords);
    const songs = new Map(incoming.library.map((item) => [item.id, item]));
    for (const item of (readLibrary() ?? storedSongs)) songs.set(item.id, item);
    for (const [id, item] of sessionSongs) songs.set(id, item);
    const nextLooks = { ...looks, ...settings.looks };
    const nextAudio = { ...audio, ...settings.audio, offset: audio.offset };
    const nextCourseStart = Math.max(courseStart, settings.courseStart ?? 0);
    const nextLegacyHarp = legacyHarp || Boolean(settings.legacyHarp);
    const nextScrollRate = settings.scrollRate ?? scrollRate;
    const previousProfile = profile.snapshot();
    const nextProfile = OcarinaHeroProfile.mergeSnapshots(previousProfile, incoming.profile);
    const nextWorkshop = [...new Set([...workshopMilestones(), ...(settings.workshop ?? [])])];
    const importedEditions = settings.editions ?? (settings.arrangements &&
      migrateArrangements(settings.arrangements, new Map(incoming.records), Boolean(settings.legacyHarp)));
    const nextEditions = cleanEditionSettings({
      choices: [...editionSettings.choices, ...(importedEditions?.choices ?? [])],
      unlocked: [...editionSettings.unlocked, ...(importedEditions?.unlocked ?? [])],
    });
    const nextLibrary = [...songs.values()];
    const extra = [];
    let conflicts = 0;
    const legacyDiary = incoming.bardboundLegacy === undefined && !incoming.bardboundCampaign &&
      Boolean(incoming.profile?.name || incoming.records.length);
    const oldStage = legacyDiary ? courseProgress(nextRecords, nextCourseStart).stages.findLastIndex(({ unlocked }) => unlocked) : -1;
    const importedCampaign = incoming.bardboundCampaign ?? (legacyDiary
      ? { version: 1, legacyThrough: BardboundCampaign.legacyArrivalFor(oldStage), progress: {} } : null);
    if (importedCampaign) {
      const localCampaign = campaign ?? BardboundCampaign.create();
      const merged = BardboundCampaign.mergeSnapshots(localCampaign.snapshot(), importedCampaign);
      if (!merged) throw new Error("Non è stato possibile unire le Esibizioni di Bardbound.");
      conflicts += merged.skipped.length;
      extra.push([BardboundCampaign.key, JSON.stringify(merged.snapshot)]);
    }
    if (incoming.bardboundRewards || legacyDiary) {
      const rewards = readRewards();
      const merged = legacyDiary ? importLegacyQualificationRecords(rewards, incoming.records)
        : BardboundRewards.mergeSnapshots(rewards, incoming.bardboundRewards);
      if (!merged) throw new Error("Non è stato possibile unire quest e trofei.");
      extra.push([BardboundRewards.key, JSON.stringify(merged)]);
    }
    if (journey && incoming.bardboundStory) {
      const merged = BardboundJourney.mergeStory(journey.storySnapshot(), incoming.bardboundStory);
      if (!merged) throw new Error("Non è stato possibile unire le scene del Diario.");
      extra.push([BardboundJourney.storyKey, JSON.stringify(merged)]);
    }
    if (incoming.bardboundLegacy || legacyDiary) extra.push([bardboundLegacyAccessKey, "1"]);
    if (incoming.group) {
      const merged = OcarinaHeroGroupProgress.mergeSnapshots(OcarinaHeroGroupProgress.readSnapshot(), incoming.group);
      const entries = merged && OcarinaHeroGroupProgress.storageEntries(merged.snapshot);
      if (!entries) throw new Error("Non è stato possibile unire i dati delle esecuzioni in gruppo.");
      conflicts += merged.skipped.length;
      extra.push(...entries);
    }
    writeDiaryEntries([
      [recordsKey, JSON.stringify([...nextRecords])], [legacyRecordsKey, JSON.stringify([...nextLegacy])],
      [reducedChartRecordsKey, JSON.stringify([...nextReduced])], [libraryKey, JSON.stringify(nextLibrary)],
      [audioKey, JSON.stringify(nextAudio)], [looksKey, JSON.stringify(nextLooks)],
      [courseStartKey, String(nextCourseStart)], [legacyHarpKey, nextLegacyHarp ? "1" : "0"],
      [scrollRateKey, String(nextScrollRate)], [workshopKey, JSON.stringify(nextWorkshop)],
      [editionsKey, JSON.stringify(nextEditions)],
      [OcarinaHeroProfile.key, JSON.stringify(nextProfile)], ...performanceEvents.restoredPerformanceEntries(incoming), ...extra,
    ]);
    records = nextRecords;
    legacyRecords = nextLegacy;
    reducedChartRecords = nextReduced;
    courseStart = nextCourseStart;
    legacyHarp = nextLegacyHarp;
    scrollRate = nextScrollRate;
    Object.assign(editionSettings, nextEditions);
    Object.assign(looks, nextLooks);
    Object.assign(audio, nextAudio);
    if (!canSelectTimbre(audio.timbre)) audio.timbre = "ocarina";
    $("game-scroll").value = String(scrollRate);
    profile.merge(nextProfile);
    if (incoming.bardboundLegacy || legacyDiary) inheritedCatalog = true;
    updateProfile();
    syncLibrary(nextLibrary);
    applyAudio();
    updateRecordDisplay();
    chooseTrack();
    if (screen === "profilo") renderGroupDiary();
    return ["Copia unita al Diario di questo dispositivo.",
      previousProfile.name !== nextProfile.name ? "Nel Diario ora compare " + nextProfile.name + "." : "",
      conflicts === 1 ? "È stata conservata una voce locale in conflitto."
        : conflicts > 1 ? "Sono state conservate " + conflicts + " voci locali in conflitto." : "",
    ].filter(Boolean).join(" ");
  }

  function showLibraryStatus(text, isError = false, item) {
    const notice = $("library-notification");
    const status = $("file-status");
    const open = $("open-imported-score");
    notice.hidden = !text;
    notice.classList.toggle("is-error", isError);
    $("file-status-icon").src = "assets/kit/pictograms/" + (isError ? "warning" : "notes") + ".webp";
    status.hidden = !text;
    status.textContent = text ?? "";
    open.hidden = !item;
    open.onclick = item ? () => {
      const current = library.find(({ id }) => id === item.id);
      showLibraryStatus("");
      if (current) openSong(current);
    } : null;
  }

  async function checkVersion() {
    if (checkingVersion) return;
    checkingVersion = true;
    try {
      const response = await fetch("version.json", { cache: "no-store" });
      if (!response.ok) return;
      const latest = await response.json();
      if (!Number.isSafeInteger(latest?.build) || latest.build <= build ||
          typeof latest.version !== "string" || !/^[a-z0-9-]+$/.test(latest.version)) return;
      const update = $("app-update");
      const target = new URL(location.href);
      target.searchParams.set("v", latest.version);
      if (!target.hash) target.hash = "#brani";
      update.href = target.href;
      update.hidden = false;
    } catch {
      // The app remains usable when the update check can't reach the server.
    } finally {
      checkingVersion = false;
    }
  }

  async function prepareOffline() {
    if (offlineAudio.desktop) {
      $("offline-ready").hidden = false;
      $("windows-download").hidden = true;
      return;
    }
    if (!("serviceWorker" in navigator) || !("caches" in window)) return;
    try {
      await navigator.serviceWorker.register("./service-worker.js", { updateViaCache: "none" });
    } catch {
      // Some browser sessions disable service workers and can still use the online app.
    }
  }

  function saveEditorScore(draft) {
    const item = { ...draft, id: draft.id ?? localId("edit") };
    const saved = persistLibrary([item], undefined, { allowSession: false });
    if (!saved) return "";
    selectSong(item);
    showLibraryStatus("Spartito salvato nella libreria.", false, item);
    location.hash = "brani";
    return item.id;
  }

  async function prepareEditorAudio(pitches) {
    const token = runToken;
    await instrument.prepare();
    const timbre = equippedLooks[audio.timbre].timbre;
    await prepareSamples(new Map([[timbre, new Set(pitches)]]));
    return screen === "editor" && token === runToken;
  }

  function tryEditorScore(draft, { from, until }) {
    const { secondsAt } = tempoTimeline(draft.ticksPerBeat, draft.tempoChanges);
    const item = { ...draft, id: "editor-trial" };
    editorTrial = {
      item, songId: song.id, from: secondsAt(from), until: secondsAt(until),
      format: $("game-format").value, phrase: $("game-phrase").value,
      guide: $("game-guide").value, loop: $("game-loop").checked,
    };
    $("game-format").value = "frase";
    $("game-guide").value = "0";
    $("game-loop").checked = false;
    selectSong(item);
    location.hash = "gioca";
    route();
    start("gioca");
  }

  function restoreAfterEditorTrial() {
    const trial = editorTrial;
    editorTrial = null;
    $("game-format").value = trial.format;
    $("game-guide").value = trial.guide;
    $("game-loop").checked = trial.loop;
    selectSong(library.find(({ id }) => id === trial.songId) ?? library[0]);
    if ([...$("game-phrase").options].some(({ value }) => value === trial.phrase)) {
      $("game-phrase").value = trial.phrase;
      configureGame();
    }
  }

  function beginImport(message) {
    importWave ??= { pending: 0, results: [] };
    importWave.pending++;
    showLibraryStatus(importWave.pending === 1 ? message : "Importazioni in corso…");
    return importWave;
  }

  function finishImport(wave, message, isError = false, item) {
    wave.results.push({ message, isError, item });
    if (--wave.pending) return;
    importWave = undefined;
    const status = wave.results.map((result) => result.message).join(" ");
    const available = wave.results.find(({ item }) => item);
    showLibraryStatus(status, wave.results.some(({ isError }) => isError), available?.item);
  }

  async function importScores(files) {
    if (!files.length) return;
    const wave = beginImport(files.length === 1 ? "Leggo lo spartito…" : "Leggo " + files.length + " file…");
    const added = [];
    const errors = [];
    for (const file of files) {
      try {
        if (file.size > 5 * 1024 * 1024) throw new Error("Scegli file fino a 5 MB.");
        const data = await file.arrayBuffer();
        const filename = file.name.normalize("NFC").toLowerCase();
        if (filename.endsWith(".json")) {
          const score = JSON.parse(new TextDecoder().decode(data));
          if (!validScore(score)) throw new Error("Il file JSON non è uno spartito Ocarina Hero valido.");
          added.push({ ...score, id: localId("score") });
          continue;
        }
        const catalog = catalogEntries.get(filename);
        const title = file.name.replace(/\.midi?$/i, "").trim() || "MIDI senza titolo";
        added.push({
          id: localId("midi"),
          title: catalog?.title ?? title,
          preferredTrack: catalog?.preferredTrack,
          author: "MIDI importato",
          palette: "blu",
          ...OcarinaMidi.readMidi(data),
        });
      } catch (error) {
        errors.push(error instanceof SyntaxError ? "Il file JSON non è leggibile." : error.message || "Impossibile leggere lo spartito.");
      }
    }
    if (!added.length) {
      finishImport(wave, errors[0] ?? "Non è stato possibile leggere i file.", true);
      return;
    }

    const saved = persistLibrary(added);
    const count = added.length === 1 ? `Spartito «${added[0].title}» aggiunto` : `${added.length} spartiti aggiunti`;
    const detail = errors.length === 1 ? " Un file non è stato letto." : errors.length ? ` ${errors.length} file non sono stati letti.` : "";
    finishImport(wave, `${count} ${saved ? "alla libreria." : "per questa sessione."}${detail}`, false, added[0]);
    if (screen === "catalogo") location.hash = "brani";
  }

  async function importLinkedScore(encoded) {
    const wave = beginImport("Apro lo spartito…");
    try {
      const item = await OcarinaHeroScoreLink.readLink(encoded);
      const existing = library.find(({ id }) => id === item.id);
      if (existing) {
        finishImport(wave, existing.title + " è già nella libreria.", false, existing);
        return;
      }
      const saved = persistLibrary([item]);
      finishImport(wave, saved ? item.title + " aggiunto alla libreria." : item.title + " disponibile per questa sessione.", false, item);
    } catch (error) {
      finishImport(wave, error.message || "Impossibile aprire lo spartito dal link.", true);
    }
  }

  let trialBackTo = "";

  function route() {
    let requested = location.hash.slice(1);
    if (location.hash === storyFieldHash) {
      requested = storyPractice ? "gioca" : "percorso";
      if (!storyPractice) history.replaceState(history.state, "", "#percorso");
    }
    if (location.hash.startsWith("#sfida=")) {
      const hash = location.hash;
      history.replaceState(history.state, "", "#brani");
      requested = openChallenge(hash) ? "gioca" : "brani";
    }
    if (location.hash.startsWith("#edizione=")) {
      requested = openEditionLink(location.hash);
      if (requested === "brani") history.replaceState(history.state, "", "#brani");
    }
    if (location.hash.startsWith("#brano=")) {
      requested = openSongDetail(location.hash.slice("#brano=".length)) ? "brano" : "brani";
      if (requested === "brani") {
        history.replaceState(history.state, "", "#brani");
        showLibraryStatus("Questo spartito non è disponibile nella libreria.", true);
      }
    }
    const scoreLink = OcarinaHeroScoreLink.payloadFromHash(location.hash);
    if (scoreLink !== null) {
      history.replaceState(history.state, "", "#brani");
      requested = "brani";
      importLinkedScore(scoreLink);
    }
    if (requested === "diario") requested = "profilo";
    const trialRoute = /^percorso-trial=([a-z]+)$/.exec(requested);
    if (trialRoute) {
      const family = trialRoute[1];
      const trial = instrumentTrialTarget(family);
      if (["bottega", "inventario", "suona", "profilo", "brano", "gioca"].includes(screen)) trialBackTo = screen;
      if (trial && journey) journey.choose(trial.id, { renderNow: false, toTrial: true });
      else if (trial) selectedCourseStage = trial.index;
      courseView = "viaggio";
      requested = "percorso";
    }
    if (requested !== "percorso" && requested !== "gioca") trialBackTo = "";
    const trialBack = $("course-trial-return");
    trialBack.hidden = requested !== "percorso" || !trialBackTo;
    if (!trialBack.hidden) {
      trialBack.href = "#" + trialBackTo;
      trialBack.setAttribute("aria-label", "Torna a " + trialBackTo);
    }
    const next = requested === "gioco" ? "gioca" : screens.includes(requested) ? requested : "brani";
    scoreQR.close();
    if ($("delete-dialog").open) $("delete-dialog").close("cancel");
    if (next === "brano" && location.hash === "#brano") history.replaceState(history.state, "", "#" + songDetailHash(song));
    if (next === screen) {
      if (trialRoute) renderCourse();
      return;
    }
    const lessonTransition = storyFieldRoute === next;
    if (!lessonTransition) {
      if (storyPractice) finishStoryPractice(null, false);
      if (journey?.closeStory() && next === "percorso") journey.deferStoryEntrance();
    }
    workshop.close();
    if (screen === "brani") {
      $("library-add").open = false;
      $("library-refine").open = false;
    }
    if ($("challenge-dialog").open) $("challenge-dialog").close();
    if (screen === "editor") editor.leave();
    if (screen === "bottega") shop.leave();
    if (next !== "ascolta" && listeningEdition) {
      listeningEdition = null;
      chooseTrack();
    }
    if (next !== "gioca" && ensemblePreview) restoreEnsemblePreview();
    if (next !== "gioca" && editorTrial) restoreAfterEditorTrial();
    if (next !== "gioca" && instrumentTrial && trialReturnSong) {
      selectSong(trialReturnSong);
      trialReturnSong = null;
    }
    if (next !== "gioca" && groupRun) {
      groupRun = null;
      groupConcert = null;
      groupTakeId = undefined;
      chooseTrack();
    }
    if (next !== "gioca" && (campaignRun || campaignSolo)) {
      campaignRun = null;
      campaignSolo = null;
      chooseTrack();
    }
    if (next !== "gioca" && (incomingChallenge || concertRun)) {
      const previous = concertRun?.returnSong;
      incomingChallenge = null;
      concertRun = null;
      if (previous && previous !== song) selectSong(previous);
      else chooseTrack();
    }
    if ($("audio-settings").open) $("audio-settings").close();
    if ($("keyboard-settings").open) $("keyboard-settings").close();
    if ($("instrument-gallery").open) $("instrument-gallery").close();
    if ($("recording-dialog").open) $("recording-dialog").close();
    if ($("profile-backup-dialog").open) $("profile-backup-dialog").close();
    if (screen === "profilo") closeProfilePage({ restoreFocus: false });
    if ($("discard-concert-dialog").open) $("discard-concert-dialog").close("cancel");
    if ($("world-action-dialog").open) $("world-action-dialog").close("cancel");
    reset();
    if (next === "inventario") $("inventory-back").href = "#" + (screen || "profilo");
    screen = next;
    document.body.dataset.screen = screen;
    const tab = screen === "gioca" && (storyPractice || concertRun || groupConcert || campaignRun || campaignSolo) ? "percorso"
      : ["catalogo", "editor", "brano", "ascolta", "gioca"].includes(screen) ? "brani"
        : screen === "inventario" ? "profilo"
        : screen;
    for (const id of screens) $(id).hidden = id !== screen;
    for (const link of document.querySelectorAll(".navigation a")) {
      if (link.hash === "#" + tab) link.setAttribute("aria-current", "page");
      else link.removeAttribute("aria-current");
    }
    window.scrollTo(0, 0);
    if (screen === "brani" && libraryReturnId) {
      const previous = $("library").querySelector("[data-song=" + CSS.escape(libraryReturnId) + "]");
      (previous ?? $("library-title")).focus({ preventScroll: true });
      libraryReturnId = undefined;
    } else if (screen === "brani") $("library-title").focus({ preventScroll: true });
    if (screen === "brano") $("feature-title").focus({ preventScroll: true });
    if (screen === "editor") {
      editor.enter();
      $("editor-heading").focus({ preventScroll: true });
    }
    if (screen === "percorso") {
      renderCourse();
      $("course-title").focus({ preventScroll: true });
      if (!campaignMigration && !lessonTransition) journey?.enter();
    }
    if (screen === "profilo") {
      updateProfile();
      renderProfile();
      renderGroupDiary();
      $("diary-title").focus({ preventScroll: true });
    }
    if (screen === "suona") {
      applyTimbre();
      $("free-title").focus({ preventScroll: true });
    }
    if (screen === "inventario") {
      write("inventory-status", "");
      renderInventory();
      $("inventory-title").focus({ preventScroll: true });
    }
    if (screen === "bottega") {
      $("bottega-title").focus({ preventScroll: true });
      renderShop({ firstVisit: true });
    }
    resizeGame();
    resize(listenField);
    refresh();
  }

  function reset() {
    runToken++;
    storyResultDelay?.abort();
    storyResultDelay = null;
    finishGameLoading?.();
    finishGameLoading = null;
    preparingLead?.abort();
    preparingLead = null;
    warmingSamples?.abort();
    warmingSamples = null;
    cancelAnimationFrame(frame);
    cancelRotationResume();
    instrument.stop();
    instrument.setSampleMix(false);
    inputs.clear();
    padTouches.clear();
    clearPadMotion();
    loading = false;
    session = null;
    preparingPassagePractice = null;
    if ($("practice-checkpoint").open) $("practice-checkpoint").close("reset");
    result = null;
    resultChallenge = null;
    groupResult = null;
    write("practice-message", "");
    write("listen-status", "");
    write("game-status", "Tocca a tempo o scorri fra i tasti collegati.");
    write("free-status", "Tocca o scorri sui tasti.");
  }

  function refresh() {
    const playRun = session?.mode === "gioca" ? session : null;
    const listenRun = session?.mode === "ascolta" ? session : null;
    const playing = playRun?.paused === null;
    const listening = listenRun?.paused === null;
    const practice = playRun?.passagePractice ?? preparingPassagePractice;
    const lesson = screen === "gioca" ? storyPractice : null;
    document.body.dataset.round = playing ? "live" : playRun ? "paused" : result ? "result" : "ready";
    $("gioca").toggleAttribute("data-passage-practice", Boolean(practice));
    $("gioca").toggleAttribute("data-story-practice", Boolean(lesson));
    $("practice-progress").hidden = !practice && !lesson;
    if (lesson) {
      const progress = lesson.tempos.length > 1 ? "Passaggio " + (lesson.index + 1) + " di " + lesson.tempos.length + " · " : "Prova guidata · ";
      write("game-title", lesson.title);
      write("game-meta", "");
      write("game-edition", "");
      write("practice-progress", progress + tempoPercent(lesson.tempos[lesson.index]));
    }
    if (practice) write("practice-progress", "Passaggio " + (practice.index + 1) + " · " +
      tempoPercent(practice.speed) + " · " + practice.cleanPasses + "/2 giri puliti");
    $("game-label").classList.toggle("sr-only", !lesson || Boolean(playRun));
    const lessonStart = lesson?.index > 0 ? "Prova al tempo del concerto" : "Inizia la prova";
    write("game-label", playing ? "Pausa" : playRun ? "Riprendi" : result ? "Rigioca" : lesson ? lessonStart : "Inizia");
    write("listen-label", listening ? "Pausa" : listenRun ? "Riprendi" : "Riproduci");
    $("game-icon").src = playing ? "assets/kit/pictograms/pause.webp" : "assets/kit/pictograms/play.webp";
    $("listen-icon").src = "assets/kit/pictograms/" + (listening ? "pause" : "play") + ".webp";
    $("listen-toggle").disabled = loading || !chart.notes.length;
    $("listen-restart").disabled = loading || !listenRun;
    $("game-stop").hidden = lesson ? Boolean(playRun) : Boolean(playRun) || (!preparingPassagePractice && !preparingLead);
    const stopLabel = lesson ? "Torna al Percorso" : practice ? "Esci dall’allenamento" : "Ferma";
    $("game-stop").setAttribute("aria-label", stopLabel);
    $("game-stop").title = stopLabel;
    $("game-paused").hidden = !playRun || playing;
    $("game-resume").disabled = loading;
    $("game-pause-editor-back").hidden = !playRun || playing || editorTrial?.item !== song;
    if (playRun && !playing) write("game-paused-song", $("game-title").textContent);
    const pauseStatus = loading ? "Preparazione dell’audio…" : $("game-status").textContent;
    $("game-pause-detail").hidden = !pauseStatus || pauseStatus === "In pausa";
    write("game-pause-detail", pauseStatus);
    write("game-pause-stop-label", lesson ? "Torna al Percorso" : practice ? "Esci dalla prova" : "Termina");
    $("replay").disabled = loading || Boolean(campaignRun?.review);
    $("results").hidden = !result;
    $("results-back").hidden = Boolean(campaignRun || concertRun || groupConcert || incomingChallenge);
    const showResultExits = Boolean(result && !(editorTrial || instrumentTrial || concertRun || groupConcert || campaignRun));
    $("results-song").hidden = !showResultExits;
    $("results-catalog").hidden = !showResultExits;
    renderGroupResult();
    if (result) renderResultAction();
    for (const control of $("gioca").querySelectorAll(".game-settings select, .game-settings input")) {
      control.disabled = Boolean(playRun) || loading ||
        Boolean((concertRun || groupConcert || campaignRun || incomingChallenge || ensemblePreview)
          && ["game-mode", "game-speed", "game-format"].includes(control.id));
    }
    const performanceStyle = $("game-performance-style");
    performanceStyle.hidden = !performanceItem || !performanceArrangement.supports(performanceItem.id, primaryFamily());
    performanceStyle.disabled = Boolean(playRun) || loading;
    $("listen-speed").disabled = Boolean(listenRun) || loading;
    $("game-instrument-picker").disabled = Boolean(playRun) || loading || Boolean(instrumentTrial);
    $("open-loop").disabled = !hasInstrument("arpa");
    $("workshop-lock").hidden = !$("open-loop").disabled;
    renderGameOrientation();
    paintPads();
    render();
  }

  function elapsed(run) {
    return run.paused ?? instrument.time - run.started;
  }

  function renderResultAction() {
    const actions = ["group-next-song", "next-concert", "editor-trial-result-back", "instrument-trial-result-back",
      "leave-concert", "retry-phrase", "replay"].map($);
    const main = actions.find((button) => !button.hidden);
    for (const button of actions) {
      button.classList.toggle("primary", button === main);
      button.classList.toggle("secondary", button !== main);
    }
    if (main && main.parentElement.firstElementChild !== main) main.parentElement.prepend(main);
  }

  function renderGameOrientation() {
    const landscape = screen === "gioca" && touchLandscape.matches;
    const countdown = screen === "gioca" && !landscape && Boolean(rotationPause?.timer || rotationPause?.resuming);
    const game = $("gioca");
    const panel = $("game-orientation");
    $("game-toggle").disabled = loading || !playChart.notes.length || landscape || countdown;
    panel.hidden = !landscape && !countdown;
    if (panel.hidden) {
      delete game.dataset.gameOrientation;
      return;
    }
    game.dataset.gameOrientation = landscape ? "rotate" : "countdown";
    write("game-orientation-title", landscape ? "Raddrizza il dispositivo" : "Si riparte");
    const orientationHelp = session?.mode === "gioca" ? "La partita è in pausa." : "Tieni il dispositivo in verticale per giocare.";
    write("game-orientation-detail", landscape ? orientationHelp : "Tre battiti e riprendi da dove eri.");
    $("game-orientation-count").hidden = landscape;
    $("game-orientation-cancel").hidden = landscape;
  }

  function stopRotationCountdown() {
    if (!rotationPause?.timer) return;
    clearTimeout(rotationPause.timer);
    rotationPause.timer = 0;
    instrument.stop();
  }

  function cancelRotationResume() {
    if (!rotationPause) return;
    stopRotationCountdown();
    if (rotationPause.resuming) loading = false;
    rotationPause = null;
  }

  function countInAfterRotation(state) {
    let remaining = 3;
    function beat() {
      state.timer = 0;
      if (state !== rotationPause || state.run !== session || document.hidden || touchLandscape.matches) return;
      if (remaining === 0) {
        state.resuming = true;
        resume(state);
        return;
      }
      write("game-orientation-count", String(remaining));
      instrument.click(instrument.time + .018, { accent: remaining === 3, volume: .55 });
      remaining--;
      state.timer = setTimeout(beat, 350);
      renderGameOrientation();
    }
    beat();
  }

  function syncGameOrientation() {
    if (screen !== "gioca") return;
    if (touchLandscape.matches) {
      stopRotationCountdown();
      if (session?.mode === "gioca" && session.paused === null) {
        rotationPause = { run: session, timer: 0 };
        pause("In pausa · dispositivo ruotato");
        return;
      }
    } else if (rotationPause && !rotationPause.timer && !loading && !document.hidden) {
      countInAfterRotation(rotationPause);
    }
    renderGameOrientation();
  }

  async function toggle(mode) {
    if (loading || (mode === "gioca" && touchLandscape.matches)) return;
    if (session?.mode === mode) {
      if (session.paused === null) pause();
      else await resume();
      return;
    }
    await start(mode);
  }

  function musicalRests(notes, beat) {
    const minimum = Math.max(2.4, beat * 3);
    const rests = [];
    let tail = 0;
    for (const [index, note] of notes.entries()) {
      if (note.start - tail >= minimum) {
        rests.push({ start: tail, end: note.start, label: index === 0 ? "Introduzione" : "Interludio" });
      }
      tail = Math.max(tail, note.end);
    }
    return rests;
  }

  async function prepareArrangedLead(round, part, family, speed, voiceFor) {
    const arrangement = performanceArrangement.create({ editionId: performanceItem.id, family, notes: round.notes,
      beats: chart.beats, beatsPerMeasure: chart.beatsPerMeasure, speed, scoreFrom: part.from ?? 0 });
    if (!arrangement) return null;
    const controller = new AbortController();
    preparingLead = controller;
    write("game-status", "Preparo la parte arrangiata…");
    refresh();
    try {
      const requests = arrangement.voices.map((note) => ({
        key: note, pitch: note.pitch, duration: Math.max(.016, note.duration), timbre: voiceFor(note.family),
        pulse: note.pulse, legato: note.articulation === "legato", outgoingLegato: note.outgoingLegato,
        pressure: note.pressure, strike: note.strike, ring: note.ring,
      }));
      const clips = await instrument.prepareNotes(requests, { signal: controller.signal });
      if (controller.signal.aborted) return null;
      if (clips.size !== requests.length) throw new Error("Parte arrangiata non disponibile. Puoi scegliere Suona dal vivo.");
      return { targets: arrangement.targets, clips };
    } finally {
      if (preparingLead === controller) preparingLead = null;
    }
  }

  async function start(mode, { previousCoverage = null, passagePractice = null } = {}) {
    if (mode !== screen || (mode === "gioca" && (campaignRun?.review || (touchLandscape.matches && !passagePractice)))) return;
    const lesson = mode === "gioca" ? storyPractice : null;
    if (mode === "gioca" && !lesson && $("game-format").value !== "frase" && !campaignSolo && !campaignRun && !concertRun &&
        !groupRun && !incomingChallenge && !catalogAccess(song).unlocked) return;
    if (mode === "gioca" && !lesson && !passagePractice && !incomingChallenge && playChart.sustain?.family !== primaryFamily()) configureGame();
    reset();
    const part = mode === "gioca" ? lesson?.part ?? passagePractice?.part ?? playChart : chart;
    if (!part?.notes.length) {
      refresh();
      return;
    }
    loading = true;
    preparingPassagePractice = passagePractice;
    refresh();
    const token = runToken;
    const status = mode === "gioca" ? "game-status" : "listen-status";
    write(status, "Preparazione del suono…");
    const doneLoading = mode === "gioca" ? globalThis.BardboundLoading?.begin({
      label: lesson ? "Preparazione della prova" : "Preparazione del brano", target: $("gioca").querySelector(".stage"),
    }) : null;
    finishGameLoading = doneLoading;
    let audioTimeout;
    try {
      const audioReady = instrument.prepare();
      if (lesson) {
        const prepared = await Promise.race([audioReady.then(() => true),
          new Promise((resolve) => { audioTimeout = setTimeout(() => resolve(false), 1800); })]);
        if (!prepared && token === runToken) {
          loading = false;
          write(status, "Tocca Inizia la prova per attivare l’audio.");
          refresh();
          $("game-toggle").focus({ preventScroll: true });
          return;
        }
      } else await audioReady;
      if (token !== runToken) return;
      const playing = mode === "gioca";
      if (playing && touchLandscape.matches && !passagePractice) {
        loading = false;
        refresh();
        return;
      }
      const speed = lesson?.tempos[lesson.index] ?? passagePractice?.speed ?? Number($(playing ? "game-speed" : "listen-speed").value);
      const round = playing ? new RhythmRound(part, speed, { offset: audio.offset }) : {
        duration: part.duration / speed,
        notes: part.notes.map((note) => ({ ...note, start: note.start / speed, end: note.end / speed })),
      };
      const level = lesson ? "facile" : $("game-mode").value;
      const changeTrial = playing && Boolean(ensemblePreview);
      const practice = playing && (Boolean(lesson || passagePractice) || changeTrial || song === harpWarmup ||
        $("game-format").value === "frase" || editorTrial?.item === song);
      const repeat = previousCoverage !== null;
      const guide = !practice || repeat || lesson ? "0" : passagePractice ? (passagePractice.heard ? "0" : "1") : $("game-guide").value;
      const guideVolume = guide === "1" ? .75 : guide === "2" ? .44 : 0;
      const guided = guideVolume > 0;
      const beat = Math.min(1.25, Math.max(.22, ((part.beats?.[1] - part.beats?.[0]) || part.beatDuration) / speed));
      const beatsIn = lesson ? 4 : repeat || passagePractice ? 2 : Math.max(1, Math.min(8, part.beatsPerMeasure || 4));
      const lead = playing ? Math.max(part.mode.look / scrollRate + .12, beat * beatsIn + .12) : .15;
      const previewFrom = guided ? -lead - round.duration - .42 : 0;
      const from = practice ? part.from ?? 0 : 0;
      const family = primaryFamily();
      const looksAtStart = equippedLooks;
      const voiceFor = (voiceFamily) => looksAtStart[voiceFamily ?? family].timbre;
      const sections = part.sections?.map((section) => ({ ...section, start: section.start / speed })) ?? [];
      const playingGroup = playing ? groupRun : null;
      const counterpart = playingGroup?.group.roles.find(({ id }) => id !== playingGroup.role.id);
      const take = playingGroup && !practice && groupTakes(level, speed).find(({ id }) => id === groupTakeId);
      const companions = playingGroup ? groupBacking(playingGroup.role, counterpart, take, from, part.duration, speed) : null;
      const ticksPerBeat = performanceTrack.ticksPerBeat ?? performanceItem.ticksPerBeat;
      const tempos = performanceTrack.tempoChanges ?? performanceItem.tempoChanges;
      const drumStrokes = playing && !companions ? part.targets.filter((note) => note.drumBacking) : [];
      let backingTrack = performanceTrack;
      if (drumStrokes.length) {
        const { tickAt } = tempoTimeline(ticksPerBeat, tempos);
        backingTrack = { ...performanceTrack, playerDrums: drumStrokes.map(({ start }) => Math.round(tickAt(from + start))) };
      }
      const backing = lesson ? [] : companions?.backing ?? makeBacking({
        songId: performanceItem.id, trackIndex: Number(performanceChoice()), track: backingTrack,
        ticksPerBeat, tempoChanges: tempos,
        duration: part.duration, from, speed,
      }).map((event) => ({ ...event, type: "base" }));
      const backingAccents = [];
      if (playing) {
        for (const cue of backing) {
          const accent = cue.accent > 0 || cue.voices.some(({ role, mixRole = role, continued }) => mixRole === "B" && !continued);
          if (accent && cue.start - (backingAccents.at(-1)?.start ?? -Infinity) >= .28) backingAccents.push(cue);
        }
      }
      const band = companions ? [...backing, ...companions.partner].sort((a, b) => a.start - b.start) : backing;
      const base = guided ? [...band.map((cue) => ({ ...cue, start: previewFrom + cue.start })), ...band] : band;
      const cues = [...base];
      if (!playing || guided) {
        const onset = guided ? previewFrom : 0;
        const guideNotes = guided && part.layoutVersion >= 4 && part.layouts?.tamburo ? [
          ...part.notes.filter((note) => (note.family ?? family) !== "tamburo"),
          ...part.targets.filter((note) => (note.family ?? family) === "tamburo").flatMap((note) => note.compound?.notes ?? [note]),
        ] : part.notes;
        cues.push(...guideNotes.map((note) => ({
          type: guided ? "guide" : "note", pitch: note.pitch,
          family: note.family ?? family, timbre: voiceFor(note.family), pulse: note.pulse,
          start: onset + note.start / speed, duration: (note.end - note.start) / speed,
        })));
      }
      if (playing) {
        for (let index = 0; index < beatsIn; index++) {
          cues.push({ type: "click", start: (index - beatsIn) * beat, accent: index === 0 });
        }
      }
      cues.sort((a, b) => a.start - b.start);
      const queue = sampleSchedule(round.notes, cues, voiceFor);
      const sampleMix = queue.length > 0;
      const samples = sampleMix ? { queue, next: 0, pending: false, controller: new AbortController() } : null;
      if (samples) {
        warmingSamples = samples.controller;
        await warmFirstAttack(samples, guided ? previewFrom : 0);
      }
      if (token !== runToken) return;
      const arranged = playing && !lesson && $("game-performance-arranged").checked && performanceArrangement.supports(performanceItem.id, family)
        ? await prepareArrangedLead(round, part, family, speed, voiceFor) : null;
      if (token !== runToken) return;
      if (playing && touchLandscape.matches && !passagePractice) {
        samples?.controller.abort();
        if (warmingSamples === samples?.controller) warmingSamples = null;
        loading = false;
        refresh();
        return;
      }
      instrument.setSampleMix(sampleMix);
      instrument.setMix(audio);
      session = {
        mode, round, speed, lead, beat, from, started: instrument.time + (guided ? -previewFrom + .14 : lead), paused: null,
        connectedPhrases: playing ? connectedPhrases(round.notes, family) : null, playedUntil: -Infinity,
        phrasedVoices: playing ? new WeakMap() : null, releaseGroups: [],
        family, voiceFor, arranged, samples, sampleMix, sections, beats: sections.length ? part.beats.map((start) => start / speed) : [],
        bowed: new WeakSet(), bowBonus: 0, goldBonus: 0,
        goal: practice ? null : phraseGoal, challenge: incomingChallenge, chart: part,
        group: playingGroup, campaign: playing && !practice ? campaignRun : null, fixedConcert: Boolean(concertRun),
        counterpart, take, takeEvents: playingGroup && !practice ? [] : null,
        takeHolds: playingGroup && !practice ? new Map() : null,
        gold: playing && !practice && isCatalogEdition()
          ? OcarinaHeroGoldPhrases.create(performanceItem.id, part, round, speed, { backing, notation: chart }) : null,
        item: lesson?.score ?? performanceItem, choice: performanceChoice(), level,
        rests: playing && !practice && isCatalogEdition() ? musicalRests(round.notes, beat) : [],
        cues, base, backingAccents, nextCue: 0, crossed: 0, voices: new Map(), timing: [], practice, changeTrial, guided, guideVolume, previewFrom, beatsIn,
        passagePractice, storyPractice: lesson, loop: practice && !lesson && !passagePractice && $("game-loop").checked, previousCoverage,
        phraseIndex: passagePractice?.index ?? Number($("game-phrase").value),
        record: playing && !playingGroup && !practice && (!incomingChallenge || (catalogAccess(song).unlocked && canPlayEdition(song, performanceItem))) ?
          performanceRecordKey(level) : null,
      };
      if (passagePractice && guided) passagePractice.heard = true;
      loading = false;
      preparingPassagePractice = null;
      write(status, mode === "gioca" ? "Preparati" : "Ascolto in corso");
      refresh();
      if (playing && touchLandscape.matches) syncGameOrientation();
      else tick();
    } catch (error) {
      if (token !== runToken) return;
      warmingSamples?.abort();
      warmingSamples = null;
      loading = false;
      if (passagePractice) {
        returnFromPassagePractice(passagePractice);
        write("practice-message", error.message || "Riproduzione audio non disponibile.");
        return;
      }
      write(status, error.message || "Riproduzione audio non disponibile.");
      refresh();
    } finally {
      clearTimeout(audioTimeout);
      doneLoading?.();
      if (finishGameLoading === doneLoading) finishGameLoading = null;
    }
  }

  function isPreview(run, time) {
    return run.guided && time < -run.lead;
  }

  function performanceRecordKey(level) {
    const key = recordKey(performanceItem, performanceChoice(), level);
    if (playChart.sustain) {
      const sustain = sustainRecordKey(key, playChart.sustain.family, playChart.sustain.version ?? 1);
      return playChart.layoutVersion ? layoutRecordKey(sustain, playChart.layoutVersion) : sustain;
    }
    return incomingChallenge?.optimizeThumbs === adaptiveFingering ? adaptiveRecordKey(key) : key;
  }

  function pause(message = "In pausa") {
    if (!session || session.paused !== null) return;
    const time = elapsed(session);
    session.paused = time;
    session.playedUntil = Math.min(session.playedUntil, time);
    if (session.mode === "gioca") session.round.suspend(time);
    if (session.phrasedVoices) session.phrasedVoices = new WeakMap();
    for (const event of session.takeHolds?.values() ?? []) event.end = Math.min(event.end, time);
    session.takeHolds?.clear();
    cancelAnimationFrame(frame);
    instrument.stop();
    session.voices.clear();
    inputs.clear();
    padTouches.clear();
    clearPadMotion();
    write(session.mode === "gioca" ? "game-status" : "listen-status", message);
    refresh();
  }

  async function resume(rotation = null) {
    const run = session;
    if (!run || run.paused === null || (run.mode === "gioca" && (touchLandscape.matches || rotationPause?.timer))) return;
    loading = true;
    refresh();
    try {
      await instrument.prepare();
      if (run !== session || (rotation && rotation !== rotationPause)) return;
      if (document.hidden || (run.mode === "gioca" && touchLandscape.matches)) {
        if (rotation) rotation.resuming = false;
        loading = false;
        refresh();
        return;
      }
      instrument.setSampleMix(run.sampleMix);
      const time = run.paused;
      run.started = instrument.time - time;
      run.paused = null;
      run.nextCue = firstAfter(run.cues, time - .025, "start");
      for (const cue of run.base) {
        if (cue.start >= time - .025) break;
        if (cue.type === "group-voice" && cue.start + cue.duration > time) {
          playGroupVoice(run, cue, instrument.time, time - cue.start);
        } else if (cue.ensemble && cue.start + cue.duration > time) {
          instrument.playBacking(cue, instrument.time, time - cue.start);
        }
      }
      if (run.mode === "ascolta" || isPreview(run, time)) {
        const preview = run.mode === "gioca";
        const position = preview ? time - run.previewFrom : time;
        const source = preview ? run.chart.notes : run.round.notes;
        const speed = preview ? run.speed : 1;
        for (const note of source) {
          if (note.start / speed >= position - .025) break;
          if (note.end / speed <= position || (note.family ?? run.family) === "arpa") continue;
          playReferenceNote(run, note, instrument.time, note.end / speed - position, preview, position - note.start / speed);
        }
      }
      cancelRotationResume();
      loading = false;
      write(run.mode === "gioca" ? "game-status" : "listen-status", run.mode === "gioca" ? "" : "Ascolto in corso");
      refresh();
      tick();
    } catch (error) {
      if (run !== session || (rotation && rotation !== rotationPause)) return;
      cancelRotationResume();
      loading = false;
      write(run.mode === "gioca" ? "game-status" : "listen-status", error.message || "Errore audio.");
      refresh();
    }
  }

  function tick() {
    const run = session;
    if (!run || run.paused !== null) return;
    const time = elapsed(run);
    warmSamplesAhead(run.samples, time);
    const notes = run.round.notes;
    const listening = run.mode === "ascolta";
    while (run.nextCue < run.cues.length && run.cues[run.nextCue].start <= time + .14) {
      const cue = run.cues[run.nextCue++];
      const when = run.started + Math.max(time, cue.start);
      if (cue.type === "click" && cue.start >= time - .055) {
        instrument.click(when, { accent: cue.accent, volume: .55 });
      } else if (cue.type === "base") {
        const late = time - cue.start;
        if (late <= .055) instrument.playBacking(cue, when);
        else if (cue.ensemble && late < cue.duration) instrument.playBacking(cue, when, late);
      } else if (cue.type === "group-voice") {
        playGroupVoice(run, cue, when, Math.max(0, time - cue.start));
      } else if ((cue.type === "note" || cue.type === "guide") && cue.start + cue.duration > time) {
        const late = Math.max(0, time - cue.start);
        const release = playReferenceNote(run, cue, when, cue.duration - late, cue.type === "guide", late);
        if (listening && cue.family === "arpa" && instrument.isSampleTimbre(cue.timbre)) {
          run.playedUntil = Math.max(run.playedUntil, when - run.started + (release.ringDuration ?? 0));
        }
      }
    }
    if (listening) {
      while (run.crossed < notes.length && notes[run.crossed].start <= time) run.crossed++;
    } else {
      const reference = isPreview(run, time);
      if (!reference) {
        playBufferedSlides(run, time);
        run.round.advance(time);
        for (const { at, accent, points } of run.gold?.advance(time) ?? []) {
          run.goldBonus += points;
          instrument.playGoldAccent(accent, Math.max(instrument.time + .012, run.started + at));
        }
      }
      for (const note of run.voices.keys()) if (note.status !== "held") run.voices.delete(note);
      const position = time - run.round.offset;
      const rest = run.rests[firstAfter(run.rests, position, "end")];
      run.interlude = position >= 0 && rest && position >= rest.start && rest.end - position > .9 ? rest.label : "";
      write("game-status", reference ? "Ascolta la frase" : time < 0 ? "Preparati" : run.interlude);
    }

    const finish = Math.max((listening ? run.round.duration : run.round.completeAt) + .25, run.playedUntil);
    if (time > finish) {
      if (!profileCurrent()) {
        reset();
        return;
      }
      if (run.storyPractice) {
        finishStoryRound(run.storyPractice, run.round);
        return;
      }
      if (run.passagePractice) {
        repeatPassagePractice(run);
        return;
      }
      if (run.loop) {
        start("gioca", { previousCoverage: Math.floor(run.round.coverage) });
        return;
      }
      reset();
      if (run.mode === "gioca") {
        result = run.round;
        result.sourceChart = run.chart;
        result.sourceSpeed = run.speed;
        const stars = starsFor(result.accuracy ?? 0, result.coverage);
        const scored = result.coverage > 0;
        write("results-title", !scored ? "Nessun gesto riuscito" : run.changeTrial ? "Cambio completato" :
          instrumentTrial ? "Prova completata" : run.practice ? "Frase completata" : "Brano completato");
        write("results-song-title", $("game-title").textContent);
        const name = journey ? profile.snapshot().name : "";
        $("results-player").hidden = !name;
        write("results-player", name);
        const resultStars = $("results-stars");
        resultStars.setAttribute("aria-label", stars + " stelle su 3");
        for (const [index, star] of [...resultStars.children].entries()) {
          const earned = index < stars;
          star.toggleAttribute("data-earned", earned);
          star.src = earned ? "assets/kit/feedback/star.webp" : "assets/kit/feedback/star-empty.webp";
        }
        const resultCover = $("results-cover");
        const cover = coverPath(run.group?.group.item ?? run.item) ?? "assets/kit/locations/concerto.webp";
        resultCover.src = cover;
        resultCover.toggleAttribute("data-emblem", cover.includes("/instruments/"));
        const completedLabel = result.notes.some((note) => note.compound) ? "gesti riusciti" : "note riuscite";
        write("results-summary", `Precisione ${Math.floor(result.accuracy ?? 0)}% · ${Math.floor(result.coverage)}% ${completedLabel}`);
        result.bonusPoints = run.bowBonus + run.goldBonus;
        const total = result.score + result.bonusPoints;
        write("results-points", scoreText(total));
        const previousCombo = run.record ? recordCombo(records.get(run.record)) : 0;
        write("results-series", "Serie migliore " + result.bestCombo +
          (previousCombo > 0 && result.bestCombo > previousCombo ? " · Prima " + previousCombo : "") +
          (run.bowBonus ? " · Archetto +" + run.bowBonus : ""));
        const entry = {
          stars, score: total, speed: run.speed, bestCombo: result.bestCombo,
          coverage: result.coverage, accuracy: result.accuracy ?? 0,
        };
        const improved = run.record && betterRecord(entry, records.get(run.record));
        const comparison = finishPerformance(run, entry, improved);
        const record = run.group && !run.practice ? finishGroupRound(run, entry) : run.record ? saveRecord(run.record, entry) : null;
        const ribbon = scored ? record?.ribbon ?? "" : "";
        const message = scored ? record?.message ?? "" : "";
        $("results-record-ribbon").hidden = !ribbon;
        write("results-record-ribbon", ribbon);
        write("results-record", message);
        if (!scored) $("share-challenge").hidden = true;
        $("results-record").toggleAttribute("data-tokens", /\bgetton[ei]\b/u.test(message));
        showPhrases(run, comparison?.deltas);
        saveRewardEvidence(run, entry);
      } else {
        write("listen-status", "Ascolto concluso.");
      }
      refresh();
      if (result) {
        $("result-review").open = false;
        $("results").querySelector(".result-scroll").scrollTop = 0;
        $("results-title").focus({ preventScroll: true });
      }
      return;
    }
    render();
    frame = requestAnimationFrame(tick);
  }

  function renderStrikeFeedback(run, time, last, rating, preview, count) {
    const judgment = $("judgment");
    const embroidery = $("game-embroidery");
    const active = last && time - last.time < .5;
    const [label = "", timing = ""] = active ? ratings[rating] ?? [] : [];
    const displayedRating = active ? rating : "";
    if (judgment.dataset.rating !== displayedRating) judgment.dataset.rating = displayedRating;
    judgment.toggleAttribute("hidden", !label);
    write("judgment-label", label);
    write("judgment-timing", timing);

    const succeeded = last?.rating === "perfect" || last?.rating === "good";
    if (active && succeeded && last !== renderedJudgment) {
      if (last.pads.some((lane) => lane < 3)) run.leftStitchAt = time;
      if (last.pads.some((lane) => lane >= 3)) run.rightStitchAt = time;
      const size = last.combo;
      if (size === 10 || size === 25 || (size > 0 && size % 50 === 0)) run.milestoneAt = time;
      if (!reducedMotion.matches) {
        judgmentAnimation?.cancel();
        judgmentAnimation = judgment.animate([
          { transform: "translateY(2px) scale(.96)" },
          { transform: "translateY(0) scale(1.045)", offset: .36 },
          { transform: "translateY(0) scale(1)" },
        ], { duration: 155, easing: "ease-out" });
      }
    }

    embroidery.toggleAttribute("data-left", Boolean(run && time - run.leftStitchAt < .16));
    embroidery.toggleAttribute("data-right", Boolean(run && time - run.rightStitchAt < .16));
    const accents = run?.backingAccents;
    const accent = accents?.[firstAfter(accents, time, "start") - 1];
    embroidery.toggleAttribute("data-accent",
      Boolean(accent && run.paused === null && time - accent.start < .15 && !reducedMotion.matches));
    const combo = $("combo-display");
    const hideCombo = !run?.round.combo || preview || Boolean(count);
    combo.toggleAttribute("hidden", hideCombo);
    combo.toggleAttribute("data-milestone", !hideCombo && time - run.milestoneAt < .7);
    const beatDisplay = $("beat-display");
    const renderedCount = String(count);
    if (beatDisplay.dataset.count !== renderedCount) {
      beatDisplay.dataset.count = renderedCount;
      write("beat-display", count ? "● ".repeat(count) + "○ ".repeat(run.beatsIn - count) : "");
    }
  }

  function render() {
    if (screen === "ascolta") {
      const run = session?.mode === "ascolta" ? session : null;
      const time = run ? elapsed(run) : 0;
      const duration = run?.round.duration ?? chart.duration / Number($("listen-speed").value);
      const note = run?.round.notes[run.crossed - 1];
      const family = listenEnsembleHud.render({ sections: run?.sections ?? [], position: time, beat: run?.beat,
        beats: run?.beats, entrance: time < 1.65, visible: Boolean(run) });
      paintInstrumentArt("listen-instrument", family ?? primaryFamily());
      updateProgress("listen", time, duration);
      write("listen-pitch", note && time < note.end ? OcarinaMidi.noteName(note.pitch) : "");
      drawListening(run ? Math.max(0, time * run.speed) : 0, note?.pitch);
    } else if (screen === "gioca") {
      const run = session?.mode === "gioca" ? session : null;
      const time = run ? elapsed(run) : result?.duration ?? 0;
      const round = run?.round ?? result;
      const duration = round?.duration ?? playChart.duration / Number($("game-speed").value);
      renderInstrumentCue(run, time);
      renderGroupCue(run, time);
      renderPhraseGoal(run, time, renderGold(run, time));
      updateProgress("game", time, duration);
      const bonus = run ? run.bowBonus + run.goldBonus : result?.bonusPoints ?? 0;
      const score = (round?.score ?? 0) + bonus;
      if (renderedScore !== score) {
        renderedScore = score;
        write("score", score.toLocaleString("it-IT"));
      }
      write("combo", "×" + (round?.combo ?? 0));
      write("accuracy", round?.accuracy != null ? `${Math.round(round.accuracy)}%` : "—");
      const last = run?.round.last;
      const rating = last?.judgment ?? last?.rating ?? "";
      const preview = run && isPreview(run, time);
      const prelude = run && time < 0 && time >= -run.beat * run.beatsIn;
      const count = prelude ? (run.beatsIn + 1 - Math.ceil(-time / run.beat)) : 0;
      renderStrikeFeedback(run, time, last, rating, preview, count);
      const repeat = run?.previousCoverage != null && time < 0;
      const held = run ? [...run.round.held] : [];
      const bowCue = held.some((note) => canChangeBow(run, note, time));
      const bowDone = run && time - run.bowAt < .65;
      $("guide-badge").toggleAttribute("hidden", !preview && !repeat && !run?.interlude && !bowCue && !bowDone);
      write("guide-badge", preview ? "Ascolta la frase" : repeat ? run.previousCoverage + "% note riuscite · Ripeti"
        : bowDone ? "Archetto · +" + bowPoints : bowCue ? "Cambia arco ↔" : run?.interlude ?? "");
      const pending = run ? [...run.round.pending.keys()] : [];
      const calibrated = run ? time - run.round.offset : time;
      for (const [lane, pad] of gamePads.entries()) {
        const waiting = pending.some((note) => note.pads.includes(lane) && run.round.pending.get(note).pad !== lane);
        const laneJudgment = run?.round.lastByPad?.[lane] ?? (last?.pads.includes(lane) ? last : null);
        const feedback = waiting ? "pair" : laneJudgment && time - laneJudgment.time < .29
          ? laneJudgment.judgment ?? laneJudgment.rating : "";
        if (pad.dataset.feedback !== feedback) pad.dataset.feedback = feedback;
        const hold = held.find((note) => note.pads.includes(lane));
        pad.toggleAttribute("data-bow-cue", Boolean(hold && canChangeBow(run, hold, time)));
        pad.classList.toggle("is-bowing", Boolean(hold && bowDone && run.bowed.has(hold)));
        pad.toggleAttribute("data-release-ready", Boolean(hold && calibrated >= run.round.releaseAt(hold)));
        if (run?.paused === null && feedback === "perfect" && laneJudgment !== renderedPadJudgments[lane] &&
            !pad.hidden && !reducedMotion.matches) {
          const strike = pad.querySelector(".pad-strike");
          for (const animation of strike.getAnimations()) animation.cancel();
          strike.animate([
            { opacity: 1, transform: "scale(.98)" },
            { opacity: .7, transform: "scale(1)", offset: .37 },
            { opacity: 0, transform: "scale(1)" },
          ], { duration: 176, easing: "ease-out" });
        }
        renderedPadJudgments[lane] = laneJudgment;
      }
      renderedJudgment = last;
      drawGame(run ? time : -.4);
    }
  }

  function showPhrases(run, deltas) {
    const navigation = $("results-phrases");
    const report = new Map();
    for (const note of run.round.notes) {
      const index = run.practice ? run.phraseIndex : note.phrase;
      if (!phrases[index]) continue;
      if (!report.has(index)) report.set(index, { total: 0, hits: 0 });
      const stats = report.get(index);
      stats.total++;
      if (note.status === "played") stats.hits++;
    }
    let weakest = Infinity;
    suggestedPhrase = undefined;
    const buttons = [...report].map(([index, { total, hits }]) => {
      const percent = Math.floor(hits / total * 100);
      if (percent < weakest) {
        weakest = percent;
        suggestedPhrase = index;
      }
      const thumbnail = document.createElement("button");
      thumbnail.className = "result-phrase";
      thumbnail.type = "button";
      thumbnail.dataset.grade = percent >= 95 ? "strong" : percent >= 70 ? "steady" : "retry";
      thumbnail.style.setProperty("--phrase-coverage", percent + "%");
      if (deltas?.[index]) thumbnail.dataset.challenge = deltas[index] > 0 ? "ahead" : "behind";
      thumbnail.textContent = String(index + 1);
      thumbnail.title = formatTime(phrases[index].start) + " · " + percent + "%";
      const comparison = deltas?.[index] === 1 ? " · Avanti" : deltas?.[index] === -1 ? " · Indietro"
        : deltas ? " · Pari" : "";
      thumbnail.disabled = !canRetryResultPhrase();
      thumbnail.setAttribute("aria-label", (thumbnail.disabled ? "Frase " : "Riprova frase ") +
        `${index + 1}, da ${formatTime(phrases[index].start)}, ${percent}% di note riuscite` + comparison);
      thumbnail.addEventListener("click", () => retryPhrase(index, thumbnail));
      return thumbnail;
    });
    navigation.replaceChildren(...buttons);
    navigation.hidden = buttons.length < 2;
    $("result-passages").hidden = navigation.hidden;
    write("result-review-label", run.group ? "Dettagli e parte suonata"
      : navigation.hidden ? "Dettagli della partita" : "Passaggi e dettagli");
    $("retry-phrase").hidden = run.practice || !canRetryResultPhrase() || weakest === 100 || suggestedPhrase === undefined;
    const offsets = run.timing.filter(Number.isFinite).sort((a, b) => a - b);
    const median = offsets[Math.floor(offsets.length / 2)];
    const consistent = offsets.length >= 8 && Math.abs(median) > .045 &&
      offsets.filter((offset) => Math.sign(offset) === Math.sign(median)).length >= offsets.length * .72;
    write("results-timing", consistent ? median > 0 ? "Tocchi spesso in ritardo" : "Tocchi spesso in anticipo" : "");
  }

  function tempoPercent(speed) {
    return Math.round(speed * 100) + "%";
  }

  function fasterPracticeSpeed(speed) {
    const options = $("game-speed").options;
    const maximum = Number(options[options.length - 1].value);
    return Math.min(maximum, (Math.round(speed * 100) + 5) / 100);
  }

  function repeatPassagePractice(run) {
    const practice = run.passagePractice;
    const { coverage, accuracy } = run.round;
    practice.cleanPasses = coverage === 100 && starsFor(accuracy ?? 0, coverage) === 3 ? practice.cleanPasses + 1 : 0;
    if (practice.cleanPasses < 2) {
      start("gioca", { previousCoverage: Math.floor(coverage), passagePractice: practice });
      return;
    }

    pause("Due giri puliti");
    const faster = fasterPracticeSpeed(practice.speed);
    $("practice-faster").hidden = faster === practice.speed;
    write("practice-faster", "Prova al " + tempoPercent(faster));
    write("practice-stay", "Resta al " + tempoPercent(practice.speed));
    write("practice-summary", "Hai suonato tutte le note con almeno il 92% di precisione al " + tempoPercent(practice.speed) + ".");
    openPracticeCheckpoint();
  }

  function renderPracticeOrientation() {
    if (!$("practice-checkpoint").open) return;
    const rotated = touchLandscape.matches;
    $("practice-faster").disabled = rotated;
    $("practice-stay").disabled = rotated;
    $("practice-orientation").hidden = !rotated;
    if (rotated && document.activeElement?.disabled) $("practice-exit").focus({ preventScroll: true });
  }

  function openPracticeCheckpoint() {
    const dialog = $("practice-checkpoint");
    dialog.returnValue = "";
    dialog.showModal();
    renderPracticeOrientation();
    $(touchLandscape.matches ? "practice-exit" : "practice-stay").focus({ preventScroll: true });
  }

  function returnFromPassagePractice(practice) {
    reset();
    result = practice.result;
    resultChallenge = practice.challenge;
    refresh();
    practice.button.focus();
  }

  function passageChart(part, phrase) {
    const origin = part.from ?? 0;
    return practicePhrase(part, Math.max(0, phrase.start - origin), phrase.end - origin);
  }

  function retryPhrase(index, button) {
    const phrase = phrases[index];
    if (!result || !phrase || loading || !canRetryResultPhrase()) return;
    const passagePractice = {
      index, part: passageChart(result.sourceChart, phrase), speed: result.sourceSpeed, cleanPasses: 0,
      result, challenge: resultChallenge, button,
    };
    start("gioca", { passagePractice });
  }

  function canRetryResultPhrase() {
    return !(campaignRun || concertRun || groupConcert || incomingChallenge);
  }

  function applyAudio() {
    instrument.setMix(audio);
    applyTimbre();
    for (const [channel, control] of [["ocarina", "ocarina-volume"], ["base", "base-volume"]]) {
      const value = Math.round(audio[channel] * 100);
      $(control).value = String(value);
      renderVolume(control);
    }
  }

  function renderVolume(control) {
    const slider = $(control);
    const level = slider.value + "%";
    slider.style.setProperty("--mix-level", level);
    write(control + "-value", level);
  }
  function applyTimbre() {
    const rewards = courseRewards();
    equippedLooks = Object.fromEntries(Object.keys(timbres).map((family) => [family, activeLook(family, rewards)]));
    const freeFamily = audio.timbre;
    const family = primaryFamily();
    for (const section of chart?.sections ?? []) {
      const look = equippedLooks[section.family];
      if (look?.padSrc) loadPadAtlas(look.padSrc);
    }
    for (const id of ["free-timbre", "audio-timbre"]) $(id).value = audio.timbre;
    if (song && performanceItem && performanceTrack && chart) {
      offlineAudio.select({
        recordings: song.recordings ?? [],
        banks() {
          const families = editionFamilies(performanceItem, performanceChoice());
          const needed = new Set(families.map((name) => equippedLooks[name]?.timbre));
          const backing = makeBacking({
            songId: performanceItem.id, trackIndex: Number(performanceChoice()), track: performanceTrack,
            ticksPerBeat: performanceTrack.ticksPerBeat ?? performanceItem.ticksPerBeat,
            tempoChanges: performanceTrack.tempoChanges ?? performanceItem.tempoChanges, duration: chart.duration,
          });
          for (const cue of backing) for (const voice of cue.voices) needed.add(instrument.backingSampleTimbre(voice.role));
          return [...needed].filter(instrument.isSampleTimbre);
        },
      });
    }
    paintInstrumentArt("free-instrument", freeFamily);
    paintInstrumentArt("listen-instrument", family);
    paintInstrumentArt("results-instrument", family);
    for (const picker of document.querySelectorAll("[data-open-instruments]")) {
      const showsEnsemble = ensembleChoice && picker.id !== "open-instrument-gallery" && picker.id !== "profile-instrument-picker";
      const current = picker.id === "open-instrument-gallery" || picker.id === "profile-instrument-picker" ? freeFamily : family;
      const look = equippedLooks[current];
      const portrait = picker.querySelector("[data-instrument-thumb]");
      const source = picker.id === "profile-instrument-picker" ? look.portraitSrc : lookIcon(look);
      if (portrait.getAttribute("src") !== source) portrait.src = source;
      picker.querySelector("[data-instrument-name]").textContent = showsEnsemble ? "Ensemble" : timbres[current].label;
      picker.querySelector("[data-instrument-detail]").textContent = showsEnsemble
        ? editionFamilies(performanceItem, performanceChoice()).map((family) => timbres[family].label).join(" · ") : look.title;
    }
    paintPadKeyboard($("free-pads"), freeFamily, equippedLooks[freeFamily], freeFamily === "fisarmonica", baseFreeLayouts[freeFamily]);
    $("harp-practice").hidden = freeFamily !== "arpa";
    if (screen === "suona") write("free-status", timbres[freeFamily].gesture);
    if (screen === "profilo") renderProfile();
  }

  function paintInstrumentArt(id, family) {
    const art = $(id);
    const look = equippedLooks[family];
    const source = id === "results-instrument" ? lookIcon(look) : look.portraitSrc;
    if (art.getAttribute("src") !== source) art.src = source;
    if (art.dataset.family !== family) art.dataset.family = family;
    if (id !== "results-instrument") {
      const label = timbres[family].label + " · " + look.title;
      if (art.alt !== label) art.alt = label;
    }
  }

  function activeLook(family, rewards = courseRewards()) {
    const options = OcarinaHeroLooks[family];
    return options.find((look) => look.id === looks[family] && (!look.reward || rewards.has(look.id)) &&
      (!profile.price(look.id) || profile.owns(look.id))) ?? options[0];
  }

  function freePitch(lane) {
    return freeControl(lane)?.pitch;
  }

  function freeControl(lane) {
    return baseFreeLayouts[audio.timbre]?.lanes.find(({ id }) => id === lane) ??
      (audio.timbre === "ocarina" ? legacyFreeKeys[lane] : undefined);
  }

  function layoutForGame(family, part = playChart) {
    if (part?.layoutVersion) return part.layouts[family];
    return family === "pianoforte" || family === "clavicembalo" ? baseFreeLayouts[family] : null;
  }

  function paintPadKeyboard(element, family, look, split = false, layout = null) {
    const changed = element.dataset.family !== family || element.hasAttribute("data-split") !== split ||
      paintedLayouts.get(element) !== layout;
    if (changed) {
      paintedLayouts.set(element, layout);
      element.dataset.family = family;
      element.toggleAttribute("data-split", split);
      element.toggleAttribute("data-compact-manual", Boolean(layout?.compact));
      if (layout && layout.id !== "ocarina") element.dataset.layout = layout.id;
      else delete element.dataset.layout;
      element.setAttribute("aria-label", split ? "Fisarmonica · bassi a sinistra, melodia a destra"
        : family === "arpa" ? "Lira · " + (layout ? "sette" : "sei") + " corde" : timbres[family].label + " · tasti");
      const playing = element.id === "pads";
      const controls = layout?.lanes ?? (playing ? legacyGameKeys : legacyFreeKeys);
      for (const [id, pad] of (playing ? gamePads : freePads).entries()) {
        const lane = controls.find((control) => control.id === id);
        pad.hidden = !lane;
        OcarinaHeroPadArticulation.setCello(pad, Boolean(lane) && family === "violoncello");
        if (!lane) {
          pad.removeAttribute("aria-keyshortcuts");
          continue;
        }
        const { key, kind, column } = lane;
        const label = playing && layout?.compact ? (kind === "white" ? "Bianco " + (id + 1) : "Nero " + (id - 3)) :
          playing && !layout && family === "arpa" ? "Corda " + (id + 1) : lane.label;
        pad.dataset.keyKind = kind;
        pad.style.setProperty("--key-column", column);
        pad.dataset.controlLabel = label;
        pad.dataset.defaultKey = key;
        pad.toggleAttribute("data-bass", split && id < 3);
      }
      syncKeyboardBindings(element);
      if (playing) laneAppearance = -1;
    }
    if (element.dataset.look !== look.id) {
      clearPadMotion(element);
      element.dataset.look = look.id;
      element.removeAttribute("data-pad-atlas");
      element.removeAttribute("data-polish-atlas");
      loadPadAtlas(look.padSrc).then((source) => {
        if (!source || element.dataset.look !== look.id) return;
        element.style.setProperty("--pad-atlas", `url("${source}")`);
        element.setAttribute("data-pad-atlas", "");
        element.toggleAttribute("data-polish-atlas", source.startsWith("assets/polish/"));
      });
    }
    return changed;
  }

  function keyboardContext(element) {
    const playing = element.id === "pads";
    return {
      family: element.dataset.family,
      key: (playing ? "gioca:" : "suona:") + element.dataset.family,
      keys: $(playing ? "game-keyboard-keys" : "free-keyboard-keys"),
      pads: (playing ? gamePads : freePads).filter((pad) => !pad.hidden && pad.dataset.defaultKey),
    };
  }

  function syncKeyboardBindings(element) {
    const { family, key, keys, pads } = keyboardContext(element);
    const controls = pads.map((pad) => ({ id: Number(pad.dataset.lane), key: pad.dataset.defaultKey }));
    const shortcuts = instrumentLayouts.shortcutsFor(controls, keyboardBindings.get(key));
    keyboardDecks.set(element, new Map(controls.map(({ id }, index) => [shortcuts[index], id])));
    const legend = pads.map((pad, index) => {
      const label = pad.dataset.controlLabel;
      const shortcut = shortcuts[index];
      pad.setAttribute("aria-label", label + ", scorciatoia " + shortcut);
      pad.setAttribute("aria-keyshortcuts", shortcut);
      pad.title = label + " · " + shortcut;
      const hint = document.createElement("kbd");
      hint.textContent = shortcut;
      hint.title = label;
      hint.dataset.keyKind = pad.dataset.keyKind;
      return hint;
    });
    if (family === "violoncello" && element.id === "pads") {
      const bow = document.createElement("kbd");
      bow.textContent = "Spazio · arco";
      legend.push(bow);
    }
    keys.replaceChildren(...legend);
  }

  function renderKeyboardSettings(element) {
    const { family, key, pads } = keyboardContext(element);
    write("keyboard-heading", "Tastiera · " + timbres[family].label);
    write("keyboard-status", "");
    const rows = pads.map((pad) => {
      const row = document.createElement("label");
      row.textContent = pad.dataset.controlLabel;
      const field = document.createElement("input");
      field.type = "text";
      field.autocomplete = "off";
      field.spellcheck = false;
      field.maxLength = 1;
      const shortcut = () => pad.getAttribute("aria-keyshortcuts");
      field.value = shortcut();
      field.addEventListener("focus", () => field.select());
      field.addEventListener("keydown", (event) => {
        if (event.key !== "Enter") return;
        event.preventDefault();
        field.blur();
      });
      field.addEventListener("change", () => {
        const value = field.value.trim().toUpperCase();
        const taken = pads.find((other) => other !== pad && other.getAttribute("aria-keyshortcuts") === value);
        if (!/^[A-Z0-9]$/.test(value) || taken) {
          field.value = shortcut();
          write("keyboard-status", taken ? "Il tasto " + value + " è già assegnato a " + taken.dataset.controlLabel + "."
            : "Scegli una lettera da A a Z o una cifra da 0 a 9.");
          return;
        }
        const current = [];
        for (const other of pads) current[Number(other.dataset.lane)] = other === pad ? value : other.getAttribute("aria-keyshortcuts");
        keyboardBindings.set(key, current);
        storeKeyboardBindings();
        syncKeyboardBindings(element);
        field.value = shortcut();
        write("keyboard-status", pad.dataset.controlLabel + " assegnato a " + value + ".");
      });
      row.append(field);
      return row;
    });
    $("keyboard-fields").replaceChildren(...rows);
  }

  function storeKeyboardBindings() {
    try { localStorage.setItem(keyboardKey, JSON.stringify(Object.fromEntries(keyboardBindings))); } catch {}
  }

  function loadPadAtlas(source) {
    if (!padAtlases.has(source)) {
      const image = new Image();
      image.src = source;
      padAtlases.set(source, image.decode().then(() =>
        image.naturalWidth === 240 && image.naturalHeight === 400 ? source : null).catch(() => null));
    }
    return padAtlases.get(source);
  }

  function cancelPadFrame(pad) {
    padFrameAnimations.get(pad)?.cancel();
    padFrameAnimations.delete(pad);
  }

  function animatePadFace(pad, frames, duration) {
    cancelPadFrame(pad);
    if (reducedMotion.matches) return;
    const animation = pad.querySelector(".pad-face").animate(frames, { duration });
    padFrameAnimations.set(pad, animation);
    animation.onfinish = () => {
      if (padFrameAnimations.get(pad) === animation) padFrameAnimations.delete(pad);
    };
  }

  function clearPadMotion(keyboard) {
    for (const [pad, timer] of ringingPads) {
      if (keyboard && pad.parentElement !== keyboard) continue;
      clearTimeout(timer);
      pad.classList.remove("is-ringing");
      ringingPads.delete(pad);
    }
    for (const [pad] of padFrameAnimations) {
      if (!keyboard || pad.parentElement === keyboard) cancelPadFrame(pad);
    }
    const keyboards = keyboard ? [keyboard] : [$("pads"), $("free-pads")];
    for (const element of keyboards) {
      delete element.dataset.bellows;
      delete element.dataset.bow;
      for (const pad of element.children) OcarinaHeroPadArticulation.clear(pad);
    }
  }

  function ringPad(pad, duration) {
    clearTimeout(ringingPads.get(pad));
    pad.style.setProperty("--ring-seconds", duration + "s");
    OcarinaHeroPadArticulation.pluck(pad);
    pad.classList.add("is-ringing");
    ringingPads.set(pad, setTimeout(() => {
      pad.classList.remove("is-ringing");
      ringingPads.delete(pad);
    }, duration * 1000));
  }

  function renderInstrumentCue(run, time) {
    const sections = run?.sections ?? playChart.sections ?? [];
    const preview = run && isPreview(run, time);
    const position = preview ? time - run.previewFrom : time - (run?.round.offset ?? 0);
    const countIn = run ? -run.beat * run.beatsIn : 0;
    const current = gameEnsembleHud.render({
      sections, position, beat: run?.beat ?? playChart.beatDuration, beats: run?.beats ?? playChart.beats,
      entrance: Boolean(run && !preview && time >= countIn && time < 0 && time < countIn + 2),
      visible: Boolean(!result && (run || instrumentTrial || ensemblePreview)),
    }) ?? primaryFamily();
    const pads = $("pads");
    const layout = layoutForGame(current, run?.chart ?? playChart);
    const changedFamily = pads.dataset.family !== current;
    if (run && changedFamily) {
      for (const id of inputs.keys()) lift(id, time);
      padTouches.clear();
    }
    if (paintPadKeyboard(pads, current, equippedLooks[current], current === "fisarmonica" && (Boolean(layout) || sections.length > 0), layout)) {
      resizeGame();
    }
    const playingReed = current === "fisarmonica" && run?.paused === null && !preview;
    const bellows = playingReed && time - run.bellowsAt < .16 && run.bellowsAt >= (run.bellowsReleaseAt ?? -Infinity) ? "opening"
      : playingReed && [...run.round.held].some((note) => !note.pulse) ? "held"
        : playingReed && time - run.bellowsReleaseAt < .17 ? "closing" : "";
    if (bellows && pads.dataset.bellows !== bellows) pads.dataset.bellows = bellows;
    if (!bellows && pads.hasAttribute("data-bellows")) delete pads.dataset.bellows;
  }

  function renderGold(run, time) {
    const hud = $("gold-hud");
    const progress = run?.gold?.state(time);
    const phase = progress?.won ? "won" : progress?.failed ? "missed" : progress ? "playing" : "idle";
    hud.toggleAttribute("hidden", !run?.gold);
    if (hud.dataset.phase !== phase) hud.dataset.phase = phase;
    const label = progress ? progress.won ? "Frase dorata · +" + scoreText(progress.bonus)
      : "Frase dorata " + progress.hits + "/" + progress.total : "";
    if ($("gold-progress").textContent !== label) {
      write("gold-progress", label);
      for (const [index, step] of goldSteps.entries()) {
        step.toggleAttribute("hidden", !progress || index >= progress.total);
        step.classList.toggle("is-lit", index < progress?.hits);
      }
    }
    return Boolean(progress);
  }

  function renderPhraseGoal(run, time, showingGold) {
    const goal = run?.goal;
    const cue = $("phrase-goal-cue");
    const position = run ? (time - run.round.offset) * run.speed + run.from : 0;
    const seeing = goal && !showingGold && !isPreview(run, time) && position >= Math.max(0, goal.start - .55) && position < goal.end;
    cue.toggleAttribute("hidden", !seeing);
    if (seeing) write("phrase-goal-cue", goal.title);
  }

  function finishPerformance(run, entry, improved) {
    const gold = run.gold?.summary();
    $("results-gold").hidden = !gold;
    write("results-gold", gold ? "Frasi dorate " + gold.won + " / " + gold.total +
      (gold.points ? " · +" + scoreText(gold.points) + " bonus" : "") : "");
    const goal = run.record && performanceEvents.evaluateGoal(run.goal, run.round, run.speed);
    if (goal?.complete) performanceEvents.saveGoal(run.goal.id);
    write("results-phrase-goal", goal ? run.goal.title + " · " + (goal.complete ? "Frase conquistata" : goal.percent + "%") : "");

    const concert = !run.practice && concertRun;
    const active = run.campaign;
    $("next-concert").hidden = !concert && !active;
    $("leave-concert").hidden = !concert && !active;
    $("next-concert").disabled = Boolean(active);
    $("next-concert").textContent = "Prossimo brano";
    write("results-concert", concert ? addConcertResult(entry) : active ? "Salvataggio dell’Esibizione…" : "");
    if (active) {
      active.pending = { ...active.active.legs[active.index], ...entry };
      active.review = true;
      saveCampaignRound(active);
    }

    let comparison;
    let personal = false;
    if (!run.practice && publicSongs.has(run.item.id)) {
      const version = run.chart.layoutVersion;
      const key = JSON.stringify([run.item.id, run.choice, run.level, run.speed, ...(version ? ["strumenti-v" + version] : [])]);
      const reference = run.challenge ?? performanceEvents.personalChallenge(key, publicSongs);
      personal = !run.challenge;
      const comparable = reference && performanceEvents.matchesChallenge(reference, run.chart);
      if (comparable) {
        comparison = performanceEvents.compareChallenge(reference, run.round);
      }
      try {
        resultChallenge = performanceEvents.createChallenge({ songId: run.item.id, choice: run.choice,
          level: run.level, speed: run.speed, chart: run.chart, round: run.round },
          new URL("./?v=" + release.dataset.version, offlineAudio.shareBase), publicSongs);
        if ((!run.challenge || run.challenge.sustainVersion === sustainVersion) && (improved || !comparable)) {
          performanceEvents.savePersonalChallenge(key, resultChallenge);
        }
      } catch {}
    }
    $("share-challenge").hidden = !resultChallenge;
    write("results-challenge", comparison ? (personal ? "Contro il tuo record" : "Sfida") + " · " +
      comparison.better + " avanti · " + comparison.tied + " pari · " + comparison.behind + " indietro" : "");
    return comparison;
  }

  function stopInstrumentPreview() {
    galleryPreview++;
    for (const releaseVoice of galleryVoices) releaseVoice?.();
    galleryVoices = [];
    instrument.setSampleMix(session?.sampleMix ?? false);
  }

  async function previewInstrument(family, look) {
    stopInstrumentPreview();
    const token = galleryPreview;
    const notes = {
      fisarmonica: [48, 64, 67, 72], tamburo: [36, 38, 36, 42], clavicembalo: [55, 60, 64, 67],
      violoncello: [43, 48, 55, 59], pianoforte: [48, 60, 64, 67],
    }[family] ?? [60, 64, 67, 72];
    try {
      await instrument.prepare();
      if (token !== galleryPreview || !$("instrument-gallery").open) return;
      if (look.sample) {
        write("gallery-status", "Caricamento dei campioni…");
        const pitches = new Map([[look.timbre, new Set(notes)]]);
        const ready = await instrument.prepareSamples([look.timbre], { pitches });
        if (token !== galleryPreview || !$("instrument-gallery").open) return;
        if (!ready.has(look.timbre)) throw new Error("Campioni audio non disponibili");
      }
      instrument.setSampleMix?.(Boolean(look.sample));
      const start = instrument.time + .025;
      const releaseGroup = {};
      galleryVoices = notes.map((pitch, index) => playLead(pitch, start + index * .25,
        index === notes.length - 1 ? .55 : .22, { timbre: look.timbre, releaseGroup, channel: "guide", volume: .8 }));
      write("gallery-status", "Ascolta · " + look.title);
    } catch {
      if (token === galleryPreview) write("gallery-status", look.sample ? "Campioni audio non disponibili. Riprova." : "Audio non disponibile.");
    }
  }

  function ownsLook(family, look, rewards = courseRewards()) {
    return look.sample || (hasInstrument(family) && (!look.reward || rewards.has(look.id)) &&
      (!profile.price(look.id) || profile.owns(look.id)));
  }

  function canBorrowBaseLook(family, look) {
    return look === OcarinaHeroLooks[family][0] && (activeLook(family).sample ||
      (screen === "gioca" || screen === "brano" || screen === "ascolta") && editionFamilies(performanceItem, performanceChoice()).includes(family));
  }

  function instrumentTrialTarget(family) {
    if (!trials[family]) return null;
    const scene = journey ? BardboundCampaign.chapters.find((chapter) => chapter.family === family)
      : courseStages.find(({ instrument, extraInstrument }) => [instrument, extraInstrument].includes(family));
    if (!scene) return null;
    const index = courseStages.indexOf(scene);
    const available = journey ? campaign.view(scene.id).unlocked : Boolean(courseProgress().stages[index]?.unlocked);
    return { id: scene.id, title: scene.title, index, available, href: "#percorso-trial=" + family };
  }

  function confirmWorldAction(title, description, label) {
    const dialog = $("world-action-dialog");
    if (dialog.open) return Promise.resolve(false);
    write("world-action-title", title);
    write("world-action-description", description);
    write("world-action-confirm", label);
    dialog.returnValue = "cancel";
    return new Promise((resolve) => {
      dialog.addEventListener("close", () => resolve(dialog.returnValue === "confirm"), { once: true });
      dialog.showModal();
    });
  }

  function renderGallery(focus) {
    const dialog = $("instrument-gallery");
    const rewards = courseRewards();
    const selected = activeLook(galleryFamily, rewards);
    const familyAvailable = hasInstrument(galleryFamily);
    const familyStatus = $("gallery-family-status");
    familyStatus.hidden = familyAvailable;
    const trial = instrumentTrialTarget(galleryFamily);
    write("gallery-family-status", trial ? "Supera la prova a " + trial.title + " per sbloccare le varianti originali." : "");
    const trialLink = $("gallery-trial-link");
    trialLink.href = trial?.href ?? "#percorso";
    trialLink.hidden = familyAvailable || !trial;
    trialLink.textContent = trial?.available ? "Vai alla prova" : "Come si sblocca";
    trialLink.onclick = () => dialog.close();
    for (const button of dialog.querySelectorAll("[data-gallery-timbre]")) {
      const current = button.dataset.galleryTimbre === galleryFamily;
      button.setAttribute("aria-pressed", String(current));
      if (current) {
        $("gallery-family-icon").src = button.querySelector("img").src;
        write("gallery-family-label", button.querySelector("span").textContent);
      }
    }
    const activeFamily = audio.timbre === galleryFamily || gallerySections.includes(galleryFamily);
    const collection = OcarinaHeroLooks[galleryFamily].filter((look, index) => !index || ownsLook(galleryFamily, look, rewards));
    const rows = collection.map((look) => {
      const active = activeFamily && look.id === selected.id;
      const row = document.createElement("li");
      const button = document.createElement("button");
      row.className = "gallery-row";
      button.type = "button";
      button.className = "gallery-look";
      button.dataset.look = look.id;
      button.disabled = !ownsLook(galleryFamily, look, rewards) && !canBorrowBaseLook(galleryFamily, look);
      button.setAttribute("aria-pressed", String(active));
      const art = document.createElement("img");
      art.src = lookIcon(look);
      art.alt = "";
      art.width = art.height = 50;
      art.draggable = false;
      const copy = document.createElement("span");
      copy.className = "gallery-look-copy";
      const title = document.createElement("strong");
      title.textContent = look.title;
      copy.append(title);
      if (look.sample) {
        const badge = document.createElement("span");
        badge.className = "shop-sample-label";
        badge.textContent = "Audio campionato";
        copy.append(badge);
      }
      if (active) {
        const equipped = document.createElement("span");
        equipped.className = "gallery-equipped";
        equipped.textContent = "In uso";
        copy.append(equipped);
      }
      button.append(art, copy);
      button.addEventListener("click", () => {
        stopInstrumentPreview();
        if (!equipLook(galleryFamily, look)) return;
        write("gallery-status", look.title + " in uso");
        renderGallery(look.id);
      });
      const preview = document.createElement("button");
      preview.type = "button";
      preview.className = "button secondary gallery-preview";
      preview.setAttribute("aria-label", "Ascolta " + look.title);
      const play = document.createElement("img");
      play.src = "assets/kit/pictograms/play.webp";
      play.alt = "";
      play.width = play.height = 24;
      play.draggable = false;
      preview.append(play);
      preview.addEventListener("click", () => previewInstrument(galleryFamily, look));
      row.append(button, preview);
      return row;
    });
    const list = $("gallery-looks");
    list.replaceChildren(...rows);
    if (focus) list.querySelector('[data-look="' + focus + '"]')?.focus({ preventScroll: true });
    else list.parentElement.scrollTop = 0;
  }

  function equipLook(family, look) {
    if (!ownsLook(family, look) && !canBorrowBaseLook(family, look)) return false;
    looks[family] = look.id;
    try { localStorage.setItem(looksKey, JSON.stringify(looks)); } catch {}
    changeTimbre(canSelectTimbre(family) ? family : canSelectTimbre(audio.timbre) ? audio.timbre : "ocarina");
    return true;
  }

  function changeTimbre(value) {
    if (!canSelectTimbre(value)) return;
    const previousFamily = primaryFamily();
    audio.timbre = value;
    applyTimbre();
    if (!session && !loading && !incomingChallenge && previousFamily !== primaryFamily()) {
      configureGame();
      updateRecordDisplay();
    }
    updateArrangementControls();
    storeAudio();
    if (screen === "suona") warmFreePitches();
    render();
  }

  function warmFreePitches() {
    const timbre = equippedLooks[audio.timbre].timbre;
    if (!instrument.isSampleTimbre(timbre)) return;
    const pitches = new Set(freePads.flatMap((_, lane) => {
      const pitch = freePitch(lane);
      return pitch === undefined ? [] : pitchesForFreeControl(audio.timbre, lane, pitch);
    }));
    prepareSamples(new Map([[timbre, pitches]])).catch(() => {});
  }

  function storeAudio() {
    try { localStorage.setItem(audioKey, JSON.stringify(audio)); } catch {}
  }

  function stopCalibration() {
    if (!calibration) return;
    clearTimeout(calibration.timer);
    calibration = null;
    instrument.stop();
    $("calibrate").disabled = false;
    $("calibration-tap").hidden = true;
  }

  function calibrationResult() {
    if (!audio.offset) return "Correzione a 0 ms";
    return "Correzione salvata · " + Math.round(audio.offset * 1000) + " ms";
  }

  async function startCalibration() {
    if (calibration || loading) return;
    const trial = { samples: new Map(), beats: [] };
    calibration = trial;
    $("calibrate").disabled = true;
    write("calibration-status", "Preparazione dei battiti…");
    try {
      await instrument.prepare();
      if (calibration !== trial) return;
      const start = instrument.time + .6;
      trial.beats = Array.from({ length: 10 }, (_, index) => start + index * .56);
      for (const [index, time] of trial.beats.entries()) {
        instrument.click(time, { accent: index % 4 === 0, volume: .52 });
      }
      $("calibration-tap").hidden = false;
      $("calibration-tap").focus();
      write("calibration-status", "Tocca insieme ai battiti · 0/10");
      trial.timer = setTimeout(() => {
        const samples = [...trial.samples.values()].sort((a, b) => a - b);
        stopCalibration();
        if (samples.length < 5) {
          write("calibration-status", "Tocca almeno cinque battiti per misurare la correzione.");
          return;
        }
        const center = samples[Math.floor(samples.length / 2)];
        const steady = samples.filter((offset) => Math.abs(offset - center) <= .075);
        if (steady.length < 5) {
          write("calibration-status", "Riprova seguendo il battito più regolare che puoi.");
          return;
        }
        audio.offset = Math.max(-.25, Math.min(.25, steady[Math.floor(steady.length / 2)]));
        if (Math.abs(audio.offset) < .02) audio.offset = 0;
        storeAudio();
        write("calibration-status", calibrationResult());
      }, (trial.beats.at(-1) - instrument.time + .35) * 1000);
    } catch {
      stopCalibration();
      write("calibration-status", "Audio non disponibile per la sincronizzazione.");
    }
  }

  function calibrationTap() {
    if (!calibration?.beats.length) return;
    const time = instrument.time;
    const index = Math.round((time - calibration.beats[0]) / .56);
    const offset = time - calibration.beats[index];
    if (!Number.isFinite(offset) || Math.abs(offset) > .27 || calibration.samples.has(index)) return;
    calibration.samples.set(index, offset);
    write("calibration-status", `Tocca insieme ai battiti · ${calibration.samples.size}/10`);
  }

  function updateProgress(id, time, duration) {
    const at = Math.min(duration, Math.max(0, time));
    write(id + "-elapsed", formatTime(at));
    write(id + "-duration", formatTime(duration));
    const bar = $(id + "-progress");
    const value = duration ? at / duration : 0;
    if (bar.value !== value && (value === 0 || value === 1 || Math.abs(bar.value - value) >= 1 / 480)) {
      bar.value = value;
    }
  }

  function makePads(mode, lanes, element) {
    element.style.setProperty("--columns", lanes.length || 1);
    const pads = Array.from({ length: 12 }, (_, lane) => {
      const control = lanes[lane];
      const button = document.createElement("button");
      button.type = "button";
      button.className = "pad";
      button.hidden = !control;
      button.dataset.lane = lane;
      button.style.setProperty("--lane", mode === "gioca" ? thumbColors[lane < 3 ? 0 : 1] : colors[lane % colors.length]);
      const face = document.createElement("span");
      face.className = "pad-face";
      face.setAttribute("aria-hidden", "true");
      button.append(face);
      OcarinaHeroPadArticulation.mount(button);
      if (mode === "gioca") {
        const strike = document.createElement("span");
        strike.className = "pad-strike";
        strike.setAttribute("aria-hidden", "true");
        button.append(strike);
        button.addEventListener("contextmenu", (event) => event.preventDefault());
      }
      if (control) {
        button.setAttribute("aria-label", control.label + ", tasto " + control.key);
        button.setAttribute("aria-keyshortcuts", control.key);
      }
      button.addEventListener("click", (event) => {
        if (event.detail !== 0) return;
        const id = Symbol();
        press(mode, lane, id);
        setTimeout(() => lift(id), 160);
      });
      return button;
    });
    element.replaceChildren(...pads);
    const surface = mode === "gioca" ? $("gioca") : element;
    if (mode === "gioca") {
      for (const type of ["selectstart", "dragstart"]) {
        surface.addEventListener(type, (event) => event.preventDefault());
      }
    }
    surface.addEventListener("pointerdown", (event) => {
      if (event.button !== 0 || mode !== screen) return;
      const { pointerId, clientX, clientY } = event;
      const exact = pads.indexOf(event.target.closest(".pad"));
      const touch = event.pointerType === "touch";
      const run = mode === "gioca" && session?.paused === null ? session : null;
      const time = run ? elapsed(run) : undefined;
      const lane = touch && run && !isPreview(run, time)
        ? touchLane(exact, clientX, clientY, element, pads, run, time)
        : exact;
      if (lane < 0) return;
      event.preventDefault();
      element.setPointerCapture(pointerId);
      const id = "p" + pointerId;
      const note = press(mode, lane, id, touch, { time });
      if ((touch || mode === "suona" && audio.timbre !== "ocarina") && inputs.has(id)) {
        padTouches.set(pointerId, { mode, lane, origin: lane, note, x: clientX, y: clientY, originX: clientX, originY: clientY, time,
          layout: element.dataset.layout, area: element.getBoundingClientRect(),
          bounds: pads.map((pad) => pad.hidden ? null : pad.getBoundingClientRect()) });
      }
    });
    element.addEventListener("pointermove", (event) => {
      const touch = padTouches.get(event.pointerId);
      if (mode !== screen || !touch) return;
      if (mode === "gioca" || audio.timbre === "arpa") {
        followPadGesture(event, touch);
      } else {
        moveFreeTouch(event, element, pads, touch);
      }
    });
    for (const type of ["pointerup", "pointercancel", "lostpointercapture"]) {
      element.addEventListener(type, (event) => {
        const id = "p" + event.pointerId;
        const touch = padTouches.get(event.pointerId);
        if (type === "pointerup" && touch && screen === mode && (mode === "gioca" || audio.timbre === "arpa")) {
          followPadGesture(event, touch);
        }
        const known = padTouches.delete(event.pointerId) || inputs.has(id);
        if (!known) return;
        if (type !== "pointerup" && mode === "gioca" && session?.paused === null) {
          if (touchLandscape.matches) syncGameOrientation();
          else pause("Tocco interrotto · Riprendi quando sei pronto");
          return;
        }
        if (mode === "suona" && type === "pointerup") inputs.get(id)?.activateAudio?.();
        lift(id, undefined, { cancelled: type !== "pointerup" });
        paintPads();
      });
    }
    return pads;
  }

  function insidePad(rect, x, y, margin = 0) {
    return rect && x >= rect.left - margin && x <= rect.right + margin &&
      y >= rect.top - margin && y <= rect.bottom + margin;
  }

  function touchLane(exact, x, y, row, pads, run, time) {
    if (row.dataset.layout === "pianoforte" || row.dataset.layout === "clavicembalo") return exact;
    const area = row.getBoundingClientRect();
    if (x < area.left || x > area.right || y < area.top - tapSlop || y > area.bottom + tapSlop) return exact;
    if (exact >= 0) {
      const rect = pads[exact].getBoundingClientRect();
      if (insidePad(rect, x, y, -tapSlop) || run.round.activeTarget(exact, time) ||
          run.round.pressed.has(exact) || run.round.suspendedOnPad(exact, time)) {
        return exact;
      }
    }
    let nearest = exact;
    let distance = Infinity;
    for (const [lane, button] of pads.entries()) {
      if (button.hidden) continue;
      const rect = button.getBoundingClientRect();
      if (!insidePad(rect, x, y, tapSlop) || !run.round.activeTarget(lane, time)) continue;
      const gap = Math.hypot(x - (rect.left + rect.right) / 2, y - (rect.top + rect.bottom) / 2);
      if (gap < distance) {
        nearest = lane;
        distance = gap;
      } else if (gap === distance) {
        nearest = exact;
      }
    }
    return nearest;
  }

  function adjacentPads(from, to) {
    return Math.abs(from - to) === 1 && Math.floor(from / 3) === Math.floor(to / 3);
  }

  function linkedSlide(from, to, gap = slideGap, family = to?.family) {
    if (to?.attackId !== undefined) return to.slideFrom !== undefined && to.slideFrom === from?.attackId;
    return from?.pads.length === 1 && to?.pads.length === 1 && !from.hold &&
      from.family === to.family && to.start > from.start &&
      to.start - from.start <= gap * (family === "arpa" ? 1.25 : 1) &&
      (family === "arpa" ? Math.abs(from.pads[0] - to.pads[0]) === 1 : adjacentPads(from.pads[0], to.pads[0]));
  }

  function padCrossings(event, touch, roundTime) {
    const bounds = touch.bounds;
    const crossings = [];
    const wall = performance.now();
    const add = (lane, time) => {
      if (lane === touch.lane) return;
      crossings.push({ lane, time, from: touch.lane });
      touch.lane = lane;
    };
    const samples = event.getCoalescedEvents?.() ?? [];
    for (const { clientX: x, clientY: y, timeStamp } of [...samples, event]) {
      const age = (wall - timeStamp) / 1000;
      const time = Math.max(touch.time ?? -Infinity, roundTime - (age >= 0 && age < .2 ? age : 0));
      const fromTime = Math.max(touch.time ?? time, time - .05);
      const dx = x - touch.x;
      if (dx) {
        const passed = bounds.flatMap((rect, lane) => {
          if (!rect) return [];
          const progress = (rect.left + rect.width / 2 - touch.x) / dx;
          const crossingY = touch.y + (y - touch.y) * progress;
          return progress > 0 && progress <= 1 && crossingY >= rect.top && crossingY <= rect.bottom
            ? [{ lane, progress }] : [];
        }).sort((a, b) => a.progress - b.progress);
        for (const { lane, progress } of passed) add(lane, fromTime + (time - fromTime) * progress);
      }
      const lane = bounds.findIndex((rect) => insidePad(rect, x, y, -2));
      if (lane >= 0) add(lane, time);
      else if (!insidePad(touch.area, x, y, 10)) add(-1, time);
      touch.x = x;
      touch.y = y;
      touch.time = time;
    }
    return crossings;
  }

  function canChangeBow(run, note, time) {
    if (!run?.chart.layoutVersion || (note.family ?? run.family) !== "violoncello" ||
        note.status !== "held" || note.end - note.start < .94 || run.bowed.has(note)) return false;
    const midpoint = (note.start + note.end) / 2;
    return Math.abs(time - run.round.offset - midpoint) <= Math.min(.25, (note.end - note.start) * .22);
  }

  function changeBow(run, note, time) {
    if (!canChangeBow(run, note, time)) return false;
    run.bowed.add(note);
    run.bowBonus += bowPoints;
    run.bowAt = time;
    run.voices.get(note)?.expression?.(.76);
    return true;
  }

  function followPadGesture(event, touch) {
    const playing = touch.mode === "gioca";
    const run = playing ? session : null;
    const time = run ? elapsed(run) : 0;
    if (playing && (!run || run.paused !== null || touchLandscape.matches || isPreview(run, time))) return;
    const id = "p" + event.pointerId;
    const input = playing ? inputs.get(id) : null;
    if (input?.hold) {
      const { clientX, clientY } = event;
      const bounds = touch.bounds[input.lane];
      const hold = input.hold;
      if ((hold.family ?? run.family) === "violoncello" && hold.status === "held" && bounds) {
        const horizontal = touch.layout === "violoncello";
        const distance = horizontal ? clientX - touch.originX : touch.originY - clientY;
        const amount = Math.max(.12, Math.min(1, .55 + distance / ((horizontal ? bounds.width : bounds.height) * 1.4)));
        run.voices.get(hold)?.expression?.(amount);
        OcarinaHeroPadArticulation.bow(gamePads[input.lane], amount, distance / bounds.width, clientX - touch.x);
        if (canChangeBow(run, hold, time)) {
          touch.bowX ??= touch.x;
          if (Math.abs(clientX - touch.bowX) >= 13 && changeBow(run, hold, time)) navigator.vibrate?.(16);
        } else touch.bowX = undefined;
      }
      touch.lane = input.lane;
      touch.x = clientX;
      touch.y = clientY;
      touch.time = time;
      return;
    }
    if (["tamburo", "violoncello", "clavicembalo", "pianoforte"].includes(touch.layout)) return;
    const crossings = padCrossings(event, touch, time);
    if (touch.buffer && (crossings.length || !insidePad(touch.bounds[touch.lane], touch.x, touch.y, tapSlop))) {
      touch.buffer = null;
      paintPads();
    }
    for (const [index, { lane, time: contact, from }] of crossings.entries()) {
      lift(id, contact);
      if (lane < 0) {
        touch.note = null;
        continue;
      }
      if (!playing) {
        press("suona", lane, id, true, { pluckDelay: Math.min(.075, index * .012) });
        continue;
      }
      const target = run.round.peekTarget(lane, contact, slideLead);
      const harp = (target?.family ?? $("pads").dataset.family) === "arpa";
      const lyra = harp && touch.layout === "lira";
      const adjacent = adjacentPads(from, lane) && Math.floor(lane / 3) === Math.floor(touch.origin / 3);
      const previous = touch.note;
      const allowedLink = linkedSlide(previous, target);
      if (!lyra && ((!harp && !adjacent) || (target?.attackId !== undefined && !allowedLink))) {
        touch.note = null;
        continue;
      }
      touch.note = press("gioca", lane, id, true, { slide: true, harp, time: contact });
      if (touch.note?.hold) {
        touch.lane = lane;
        break;
      }
      const opens = target ? target.windowStart + run.round.offset : -Infinity;
      if (!touch.note && index === crossings.length - 1 && opens > contact && (harp || allowedLink)) {
        touch.buffer = { target, opens, harp };
      }
    }
    if (crossings.length) paintPads();
  }

  function moveBellows(element, touch, id, y) {
    const input = inputs.get(id);
    if (!input) return;
    const movement = touch.originY - y;
    const amount = Math.max(0, Math.min(1, .5 + movement / 104));
    input.expression = amount;
    input.release?.expression?.(amount);
    const state = movement > 4 ? "opening" : movement < -4 ? "closing" : "held";
    if (audio.timbre === "violoncello") element.dataset.bow = state;
    else element.dataset.bellows = state;
  }

  function moveFreeTouch(event, element, pads, touch) {
    const { pointerId, clientX, clientY } = event;
    const id = "p" + pointerId;
    // Capture keeps delivering movement to the first button. Hit-test the actual finger.
    const button = document.elementFromPoint(clientX, clientY)?.closest(".pad");
    const lane = pads.indexOf(button);
    const previousX = touch.x;
    touch.x = clientX;
    touch.y = clientY;
    if (touch.layout === "violoncello" && inputs.has(id)) {
      const input = inputs.get(id);
      const width = Math.max(1, pads[input.lane].getBoundingClientRect().width);
      const amount = Math.max(.12, Math.min(1, .5 + (clientX - touch.originX) / width));
      input.expression = amount;
      input.release?.expression?.(amount);
      OcarinaHeroPadArticulation.bow(pads[input.lane], amount, (clientX - touch.originX) / width, clientX - previousX);
      element.dataset.bow = amount > .55 ? "opening" : amount < .45 ? "closing" : "held";
      return;
    }
    if ((audio.timbre === "violoncello" || audio.timbre === "fisarmonica" && touch.lane >= 3) && inputs.has(id)) {
      const bounds = pads[touch.lane].getBoundingClientRect();
      if (clientX >= bounds.left - 4 && clientX <= bounds.right + 4) {
        moveBellows(element, touch, id, clientY);
        return;
      }
    }
    if (lane === -1) {
      const row = element.getBoundingClientRect();
      const margin = 10;
      if (clientY < row.top - margin || clientY > row.bottom + margin ||
          clientX < row.left - margin || clientX > row.right + margin) {
        touch.lane = -1;
        lift(id);
        paintPads();
      }
      return;
    }
    if (lane === touch.lane) return;
    const bounds = button.getBoundingClientRect();
    const inset = Math.min(5, bounds.width * .08);
    if (clientX < bounds.left + inset || clientX > bounds.right - inset) return;

    touch.lane = lane;
    touch.originY = clientY;
    lift(id);
    press("suona", lane, id, true);
    paintPads();
  }

  function playBufferedSlides(run, time) {
    for (const [pointerId, touch] of padTouches) {
      const buffer = touch.buffer;
      if (!buffer || time < buffer.opens) continue;
      touch.buffer = null;
      const target = buffer.harp ? run.round.activeTarget(touch.lane, time) : run.round.slideTarget(touch.lane, time);
      if (time <= buffer.opens + slideLead && target === buffer.target &&
          insidePad(touch.bounds[touch.lane], touch.x, touch.y, tapSlop)) {
        touch.note = press("gioca", touch.lane, "p" + pointerId, true, { slide: true, harp: buffer.harp, time });
      }
      paintPads();
    }
  }

  function paintPads() {
    const presses = [...inputs.values()];
    const live = presses.at(-1);
    write("free-pitch", screen === "suona" && live ? freeControl(live.lane)?.label ?? "" : "");
    const pads = screen === "gioca" ? gamePads : freePads;
    const touched = [...padTouches.values()].filter((touch) => touch.mode === screen);
    const keyboard = screen === "gioca" ? $("pads") : $("free-pads");
    const hasRebound = keyboard.dataset.family === "ocarina" && keyboard.hasAttribute("data-pad-atlas");
    for (const [index, pad] of pads.entries()) {
      const pressed = presses.some(({ lane }) => lane === index) || touched.some(({ lane }) => lane === index);
      if (pad.classList.contains("is-pressed") !== pressed) {
        pad.classList.toggle("is-pressed", pressed);
        OcarinaHeroPadArticulation.setHeld(pad, pressed);
        if (hasRebound && !pressed) animatePadFace(pad, padReturnFrames, 82);
        if (hasRebound && pressed) cancelPadFrame(pad);
      }
      pad.toggleAttribute("data-armed", touched.some(({ lane, buffer }) => lane === index && buffer));
    }
  }

  function pitchesForFreeControl(family, lane, pitch) {
    return family === "fisarmonica" ? familyPerformances.freeNotes(lane, pitch) : [pitch];
  }

  function press(mode, lane, id, touch = false, { slide = false, harp = false, time, pluckDelay = 0 } = {}) {
    if (mode !== screen || inputs.has(id) || loading || (session && session.paused !== null)) return;
    if (mode === "gioca" && (touchLandscape.matches || result || [...inputs.values()].some((input) => input.lane === lane))) return;
    if (session?.mode === "gioca" && isPreview(session, elapsed(session))) return;
    if (slide && session?.mode === "gioca" &&
        !(harp ? session.round.activeTarget(lane, time) : session.round.canSlideTo(lane, time))) return;
    if ((mode === "gioca" ? gamePads : freePads)[lane]?.hidden !== false) return;
    const pitch = mode === "suona" ? freePitch(lane) : null;
    if (pitch === undefined) return;
    const input = { lane, pitch };
    inputs.set(id, input);
    paintPads();
    if (session?.mode === "gioca") {
      time ??= elapsed(session);
      const round = session.round;
      const suspended = round.suspendedOnPad(lane, time);
      const note = round.press(lane, time, id);
      if (!note) return;
      if (note.hold) {
        for (const contact of inputs.values()) {
          if (note.pads.includes(contact.lane)) contact.hold = note;
        }
      }
      if (suspended !== note && round.last?.note === note) session.timing.push(round.last.offset);
      const family = note.family ?? session.family;
      const group = groupedNotes(note);
      let ring;
      if (group) {
        ring = playGroup(session, note, group);
      } else {
        const when = musicalStart(session, note);
        const duration = musicalDuration(session, note, when);
        const phrase = session.connectedPhrases.get(note);
        const earlierEnd = phrase?.preceding && session.phrasedVoices.get(phrase.preceding);
        const joined = earlierEnd !== undefined && phrase.preceding.status !== "missed" && Math.abs(when - earlierEnd) <= .045;
        const legato = joined ? (note.pitch === phrase.preceding.pitch ? undefined : true) : false;
        const outgoingLegato = family === "fisarmonica" && phrase?.following && note.pitch !== phrase.following.pitch;
        const prepared = session.arranged?.targets.get(note)?.[0];
        const sampleOffset = suspended === note ? Math.max(0, when - session.started - note.start) : 0;
        const release = playLead(note.pitch, when, duration, { live: true, musical: true, timbre: session.voiceFor(note.family),
          channel: note, legato, outgoingLegato, phrase: phrase?.phrase, releaseGroup: phraseReleaseGroup(session, note),
          prepared: session.arranged?.clips.get(prepared), sampleOffset,
          duck: !note.pulse, pulse: note.pulse, volume: (note.pulse ? .82 : 1) * (prepared?.volume ?? 1) });
        session.playedUntil = Math.max(session.playedUntil, when + Math.max(duration, release.ringDuration ?? 0) - session.started);
        if (phrase) session.phrasedVoices.set(note, when + duration);
        ring = release.ringDuration;
        const event = captureGroupVoice(session, note, when - session.started, duration);
        if (event && note.hold) session.takeHolds.set(note, event);
        if (note.hold && family !== "arpa") session.voices.set(note, release);
      }
      if (family === "arpa") {
        for (const position of note.pads) ringPad(gamePads[position], ring ?? .65);
      }
      if (family === "fisarmonica" && !note.pulse) {
        session.bellowsAt = time;
        input.reed = true;
      }
      if (touch) navigator.vibrate?.(round.last?.rating === "perfect" ? 15 : 9);
      return note;
    } else if (mode === "suona") {
      const token = runToken;
      const family = audio.timbre;
      const timbre = equippedLooks[family].timbre;
      const bass = family === "fisarmonica" && lane < 3;
      const pitches = pitchesForFreeControl(family, lane, pitch);
      if (family === "fisarmonica" && !bass) $("free-pads").dataset.bellows = "held";
      const sound = () => {
        if (input.sounded || token !== runToken || screen !== mode || session || document.hidden ||
            equippedLooks[audio.timbre].timbre !== timbre) return;
        const held = inputs.get(id) === input;
        if (!held && !(performance.now() - input.releasedAt < 160)) return;
        input.sounded = true;
        const when = instrument.time + pluckDelay;
        const options = { live: true, timbre, ...(bass ? { channel: "accordion-bass", volume: .82 } : { releaseGroup: "free" }) };
        const length = family === "arpa" ? undefined : bass ? .22 : family === "tamburo" ? .2 : held ? undefined : .12;
        if (bass) {
          for (const [voice, tone] of pitches.entries()) {
            playLead(tone, when, length, { ...options, pulse: true, volume: .82 / Math.sqrt(pitches.length), channel: "accordion-bass-" + voice });
          }
        } else {
          const release = playLead(pitch, when, length, options);
          if (family === "arpa") ringPad(freePads[lane], release.ringDuration ?? .8);
          else if (held) {
            input.release = release;
            if (input.expression !== undefined) release.expression?.(input.expression);
          }
        }
        if (instrument.isSampleTimbre(timbre)) {
          void prepareSamples(new Map([[timbre, new Set(pitches)]])).catch(() => {});
        }
      };
      input.activateAudio = () => {
        if (input.sounded) return;
        if (instrument.ready) {
          sound();
          return;
        }
        instrument.prepare().then(sound).catch(() => {
          if (token === runToken && screen === mode) write("free-status", "Audio non disponibile.");
        });
      };
      // Some touch browsers grant audio activation only when this contact ends.
      if (instrument.ready || !touch || navigator.userActivation?.hasBeenActive !== false) input.activateAudio();
    }
  }

  function lift(id, time, { cancelled = false } = {}) {
    const input = inputs.get(id);
    if (!input) return;
    if (!cancelled) input.releasedAt = performance.now();
    inputs.delete(id);
    input.release?.({ natural: true });
    OcarinaHeroPadArticulation.clearBow((screen === "suona" ? freePads : gamePads)[input.lane]);
    if (screen === "suona" && !inputs.size) delete $("free-pads").dataset.bow;
    if (screen === "suona" && audio.timbre === "fisarmonica" && ![...inputs.values()].some(({ lane }) => lane >= 3)) {
      delete $("free-pads").dataset.bellows;
    }
    if (session?.mode === "gioca" && session.paused === null) {
      const releaseTime = time ?? elapsed(session);
      if (input.reed) session.bellowsReleaseAt = releaseTime;
      session.round.release(input.lane, releaseTime, id);
      for (const [note, release] of session.voices) {
        if (!note.pads.includes(input.lane)) continue;
        release?.({ natural: note.status === "played" });
        const event = session.takeHolds?.get(note);
        if (event && note.status !== "played") event.end = Math.min(event.end, releaseTime);
        session.takeHolds?.delete(note);
        session.voices.delete(note);
      }
    }
    paintPads();
  }

  function makeSurface(id) {
    const canvas = $(id);
    return { canvas, pen: canvas.getContext("2d"), width: 0, height: 0, ratio: 0 };
  }

  function resize(surface) {
    const { canvas, pen } = surface;
    const { width, height } = canvas.getBoundingClientRect();
    if (!width || !height) return;
    const ratio = Math.min(window.devicePixelRatio || 1, 2);
    if (width === surface.width && height === surface.height && ratio === surface.ratio) return;
    canvas.width = Math.round(width * ratio);
    canvas.height = Math.round(height * ratio);
    surface.width = width;
    surface.height = height;
    surface.ratio = ratio;
    pen.setTransform(ratio, 0, 0, ratio, 0, 0);
    return true;
  }

  function firstAfter(notes, time, field) {
    let first = 0;
    let end = notes.length;
    while (first < end) {
      const middle = Math.floor((first + end) / 2);
      if (notes[middle][field] <= time) first = middle + 1;
      else end = middle;
    }
    return first;
  }

  const gameNoteEnds = new WeakMap();

  function visibleGameNotes(notes, expires, horizon) {
    let index = gameNoteEnds.get(notes);
    if (!index) {
      let size = 1;
      while (size < notes.length) size *= 2;
      const ends = new Float64Array(size * 2).fill(-Infinity);
      notes.forEach((note, position) => { ends[size + position] = note.end; });
      for (let node = size - 1; node > 0; node--) ends[node] = Math.max(ends[node * 2], ends[node * 2 + 1]);
      index = { size, ends };
      gameNoteEnds.set(notes, index);
    }
    const limit = firstAfter(notes, horizon, "start");
    const visible = [];
    // Visit only blocks with a sounding note and an onset inside the viewport.
    function collect(node, from, until) {
      if (from >= limit || index.ends[node] <= expires) return;
      if (until - from === 1) {
        visible.push(notes[from]);
        return;
      }
      const middle = (from + until) / 2;
      collect(node * 2, from, middle);
      collect(node * 2 + 1, middle, until);
    }
    collect(1, 0, index.size);
    return visible;
  }

  function rounded(pen, x, y, width, height, radius) {
    pen.beginPath();
    if (typeof pen.roundRect === "function") pen.roundRect(x, y, width, height, radius);
    else pen.rect(x, y, width, height);
  }

  const groupNames = { triplet: "Terzina", chord: "Accordo", ornament: "Abbellimento", arpeggio: "Passaggio" };

  function drawGroupMark(pen, x, y, kind, size = 12) {
    pen.save();
    rounded(pen, x - size / 2, y - size / 2, size, size, 3);
    pen.fillStyle = "#212d32";
    pen.fill();
    pen.strokeStyle = "#edca8d";
    pen.stroke();
    const unit = size / 12;
    if (kind === "triplet") {
      pen.font = `800 ${Math.max(7, size - 2)}px system-ui, sans-serif`;
      pen.textAlign = "center";
      pen.textBaseline = "middle";
      pen.fillStyle = "#f8eacd";
      pen.fillText("3", x, y);
    } else {
      pen.beginPath();
      pen.lineWidth = Math.max(1, unit * 1.3);
      pen.lineCap = "round";
      if (kind === "chord") {
        for (const shift of [-2.5, 0, 2.5]) {
          pen.moveTo(x - 2.8 * unit, y + shift * unit);
          pen.lineTo(x + 2.8 * unit, y + shift * unit);
        }
      } else if (kind === "arpeggio") {
        pen.moveTo(x - 3 * unit, y + 3 * unit);
        pen.lineTo(x - 3 * unit, y + 1 * unit);
        pen.lineTo(x, y + 1 * unit);
        pen.lineTo(x, y - 1 * unit);
        pen.lineTo(x + 3 * unit, y - 1 * unit);
        pen.lineTo(x + 3 * unit, y - 3 * unit);
      } else {
        pen.moveTo(x - 3.5 * unit, y + unit);
        pen.lineTo(x - 1.7 * unit, y - 2 * unit);
        pen.lineTo(x, y + 2 * unit);
        pen.lineTo(x + 1.7 * unit, y - 2 * unit);
        pen.lineTo(x + 3.5 * unit, y + unit);
      }
      pen.stroke();
    }
    pen.restore();
  }

  function noteSeal(pen, x, y, width, height) {
    const cut = Math.min(6, height * .36);
    const right = x + width;
    const bottom = y + height;
    pen.beginPath();
    pen.moveTo(x + cut, y);
    pen.lineTo(right - cut, y);
    pen.lineTo(right, y + cut);
    pen.lineTo(right, bottom - cut);
    pen.lineTo(right - cut, bottom);
    pen.lineTo(x + cut, bottom);
    pen.lineTo(x, bottom - cut);
    pen.lineTo(x, y + cut);
    pen.closePath();
  }

  function noteFace(width, height, tint, gold, guide, blackKey) {
    const ratio = gameField.ratio;
    const w = Math.round(width * 4) / 4;
    const h = Math.round(height * 4) / 4;
    const goldBlack = Boolean(gold && blackKey);
    const key = [ratio, w, h, tint, gold, guide, goldBlack].join(",");
    const cached = noteFaces.get(key);
    if (cached) return cached;

    const canvas = document.createElement("canvas");
    canvas.width = Math.round((w + 4) * ratio);
    canvas.height = Math.round((h + 4) * ratio);
    const pen = canvas.getContext("2d");
    pen.setTransform(canvas.width / (w + 4), 0, 0, canvas.height / (h + 4), 0, 0);
    const face = pen.createLinearGradient(0, 2, 0, h + 2);
    face.addColorStop(0, goldBlack ? "#ebdbff" : gold ? "#ffedbb" : "#f4e7c7");
    face.addColorStop(.33, gold && !goldBlack ? "#ffdb86" : tint);
    face.addColorStop(.91, gold && !goldBlack ? "#edac3d" : tint);
    face.addColorStop(1, goldBlack ? "#9c7dba" : gold ? "#b77635" : "#9c937d");
    if (gold) noteSeal(pen, 2, 2, w, h);
    else rounded(pen, 2, 2, w, h, 5);
    pen.fillStyle = face;
    pen.fill();
    pen.strokeStyle = guide ? "#ebf9ff" : gold ? "#fff0a5" : "#ffffe6b0";
    pen.lineWidth = gold ? 1.65 : 1;
    pen.stroke();
    if (h >= 12 && w >= 18) {
      pen.lineWidth = gold ? 1 : .65;
      pen.strokeStyle = gold ? "#84552ab5" : "#27464940";
      if (gold) noteSeal(pen, 4.5, 4.5, w - 5, h - 5);
      else rounded(pen, 4.5, 4.5, w - 5, h - 5, 3);
      pen.stroke();
    }

    if (noteFaces.size >= 192) noteFaces.delete(noteFaces.keys().next().value);
    noteFaces.set(key, canvas);
    return canvas;
  }

  function drawGoldNoteDiamond(pen, x, y, radius) {
    pen.beginPath();
    pen.moveTo(x, y - radius);
    pen.lineTo(x + radius * 1.25, y);
    pen.lineTo(x, y + radius);
    pen.lineTo(x - radius * 1.25, y);
    pen.closePath();
    pen.fillStyle = "#fff8d8";
    pen.fill();
    pen.strokeStyle = "#865023";
    pen.stroke();
  }

  function drawListening(time, pitch) {
    const { pen, width, height } = listenField;
    pen.clearRect(0, 0, width, height);
    if (width < 70 || height < 50 || !listenPitches.length) return;
    const ruler = 23;
    const gutter = 42;
    const rows = Math.min(listenPitches.length, Math.max(1, Math.floor((height - ruler) / 20)));
    const focus = listenPitches.indexOf(pitch ?? chart.notes[0].pitch);
    const firstRow = Math.max(0, Math.min(listenPitches.length - rows, focus - Math.floor(rows / 2)));
    const pitches = listenPitches.slice(firstRow, firstRow + rows);
    const rowHeight = (height - ruler) / rows;
    const seconds = Math.max(3, Math.min(8, (width - gutter) / 68));
    const from = Math.max(0, Math.min(time - seconds * .28, chart.duration - seconds));
    const to = from + seconds;
    const toX = (at) => gutter + (at - from) * (width - gutter) / seconds;

    pen.fillStyle = "#12262a";
    pen.fillRect(0, 0, gutter, height);
    pen.fillRect(gutter, 0, width - gutter, ruler);
    pen.textBaseline = "middle";
    pen.font = "12px system-ui, sans-serif";
    for (const [row, tone] of pitches.entries()) {
      const top = ruler + row * rowHeight;
      if (row % 2 === 0) {
        pen.fillStyle = "#92cabc0e";
        pen.fillRect(gutter, top, width - gutter, rowHeight);
      }
      pen.fillStyle = "#c7a77334";
      pen.fillRect(0, Math.round(top), width, 1);
      pen.fillStyle = "#f2e6c6";
      pen.textAlign = "right";
      pen.fillText(OcarinaMidi.noteName(tone), gutter - 7, top + rowHeight / 2, gutter - 9);
    }
    pen.textAlign = "left";
    for (let mark = Math.ceil(from); mark < to; mark++) {
      const x = Math.round(toX(mark));
      pen.fillStyle = "#c7a77333";
      pen.fillRect(x, ruler, 1, height - ruler);
      pen.fillStyle = "#d3d5bf";
      if (x + 31 < width) pen.fillText(formatTime(mark), x + 5, ruler / 2);
    }

    const brickHeight = Math.min(24, rowHeight - 5);
    for (let index = firstAfter(chart.notes, from, "end"); index < chart.notes.length; index++) {
      const note = chart.notes[index];
      if (note.start >= to) break;
      const row = pitches.indexOf(note.pitch);
      if (row === -1) continue;
      const x = Math.max(gutter, toX(note.start));
      const length = Math.min(width - x, Math.max(2, toX(note.end) - x - 2));
      const y = ruler + (row + .5) * rowHeight;
      rounded(pen, x, y - brickHeight / 2, length, brickHeight, Math.min(4, length / 2));
      const playing = time >= note.start && time < note.end;
      pen.fillStyle = playing ? "#ffdb94" : "#96c9b9";
      pen.fill();
      if (length >= 35) {
        pen.fillStyle = "#162e35";
        pen.fillText(OcarinaMidi.noteName(note.pitch), x + 5, y, length - 10);
      }
    }
    const head = Math.min(width - 1, Math.max(gutter, toX(time)));
    pen.fillStyle = "#f2c573";
    pen.fillRect(head, 0, 2, height);
  }

  let laneRuler;
  let rackGeometry;
  let splitBounds = [];
  let boundsByLayout = new WeakMap();

  function resizeGame() {
    resize(gameField);
    resize(gameBackdrop);
    const field = gameField.canvas.getBoundingClientRect();
    const pads = $("pads");
    const rack = pads.getBoundingClientRect();
    if (rack.width && !laneRuler) {
      laneRuler = document.createElement("div");
      laneRuler.className = "game-pads game-lane-ruler";
      laneRuler.setAttribute("aria-hidden", "true");
      for (let lane = 0; lane < 6; lane++) {
        const key = document.createElement("span");
        key.className = "pad";
        laneRuler.append(key);
      }
      pads.parentElement.append(laneRuler);
    }
    const measure = (pad) => {
      const { left, width } = pad.getBoundingClientRect();
      return { x: left - field.left + width / 2, width };
    };
    rackGeometry = { left: rack.left - field.left, width: rack.width, round: document.body.dataset.round };
    padBounds = gamePads.map(measure);
    splitBounds = laneRuler ? Array.from(laneRuler.children, measure) : padBounds;
    boundsByLayout = new WeakMap();
    laneAppearance = -1;
  }

  function layoutBounds(layout) {
    if (!layout) return padBounds;
    if (layout.id === "ocarina" || layout.id === "fisarmonica") return splitBounds;
    if (boundsByLayout.has(layout)) return boundsByLayout.get(layout);
    const manual = layout.id === "clavicembalo" || layout.id === "pianoforte";
    const columns = layout.columns ?? (manual ? 7 : layout.lanes.length);
    const width = (rackGeometry?.width ?? 0) / columns;
    const left = rackGeometry?.left ?? 0;
    const blackWidth = layout.id === "pianoforte" ? .9 : layout.compact ? .86 : .7;
    const result = [];
    for (const { id, column, kind, label } of layout.lanes) {
      const black = kind === "black";
      result[id] = { x: left + (column + .5) * width, width: manual && black ? width * blackWidth : width,
        kind, black, label };
    }
    boundsByLayout.set(layout, result);
    return result;
  }

  function runwayColor(family, lane, bounds) {
    if (bounds.kind === "black") return "#cfb5f0";
    if (bounds.kind === "white") return "#efcf97";
    if (bounds.kind === "drum") return lane === 0 ? "#efbb7f" : "#b0d7b6";
    if (bounds.kind === "string") return family === "arpa" ? "#c6b8eb" : "#e4b58a";
    return thumbColors[lane < 3 ? 0 : 1];
  }

  const recoveryByRun = new WeakMap();

  function beatRecovery(run, time, preview) {
    if (!run || preview || run.paused !== null || time < 0) {
      if (run) recoveryByRun.delete(run);
      return null;
    }
    const round = run.round;
    const position = time - round.offset;
    let recovery = recoveryByRun.get(run);
    if (!recovery || time < recovery.time - .01 || time - recovery.time > 1.2) {
      recoveryByRun.set(run, {
        time, cursor: round.cursor, hits: round.hits, last: round.last, miss: -Infinity,
        beats: (run.chart.beats ?? []).map((start) => ({ start: start / run.speed })),
        pulses: [], until: -Infinity, cooldown: -Infinity,
      });
      return null;
    }
    recovery.time = time;
    const reentered = recovery.hits !== round.hits || round.last !== recovery.last && round.last?.rating === "hold";
    recovery.hits = round.hits;
    recovery.last = round.last;
    if (reentered) {
      recovery.pulses = [];
      recovery.until = -Infinity;
      recovery.miss = -Infinity;
      recovery.cursor = round.cursor;
      return null;
    }
    if (position > recovery.until) recovery.pulses = [];
    if (recovery.cursor === round.cursor) return recovery.pulses.length ? recovery : null;

    const { beats } = recovery;
    const next = firstAfter(beats, position + .015, "start");
    const measure = run.chart.beatsPerMeasure || 4;
    const priorBeat = Math.max(0, next - 1);
    const earlierBeat = beats[priorBeat - measure];
    const laterBeat = beats[priorBeat + measure];
    const bar = earlierBeat ? beats[priorBeat].start - earlierBeat.start
      : laterBeat ? laterBeat.start - beats[priorBeat].start : measure * run.beat;
    while (recovery.cursor < round.cursor) {
      const missed = round.deadlines[recovery.cursor++];
      if (missed.result !== "miss") continue;
      const at = missed.windowEnd;
      if (!recovery.pulses.length && position >= recovery.cooldown && at - recovery.miss <= bar) {
        recovery.pulses = beats.slice(next, next + 2);
        recovery.until = (recovery.pulses.at(-1)?.start ?? position) + .18;
        recovery.cooldown = recovery.until + Math.min(run.beat, .6);
      }
      recovery.miss = at;
    }
    return recovery.pulses.length ? recovery : null;
  }

  function drawRecoveryPulse(pen, width, height, position, recovery) {
    if (!recovery) return;
    const pulse = recovery.pulses.find(({ start }) => position >= start && position < start + .18);
    if (!pulse) return;
    pen.globalAlpha = .92 - (position - pulse.start) / .20;
    pen.fillStyle = "#ffe2a6";
    pen.fillRect(1, height - 3, width - 2, 3);
    pen.globalAlpha = 1;
  }

  function drawRunway(run, time, imminent, guideNotes, boundsList, family, recoveryTarget) {
    const states = [];
    for (const [lane, pad] of gamePads.entries()) {
      const visible = Boolean(boundsList[lane]?.width) && !pad.hidden;
      const last = visible ? run?.round.lastByPad?.[lane] ?? run?.round.last : undefined;
      const age = last ? time - last.time : Infinity;
      const hit = age < .23 && (last.rating === "perfect" || last.rating === "good");
      const failed = age < .36 && (last.rating === "miss" || last.rating === "short");
      const affected = last?.pads.includes(lane);
      const next = visible && imminent.find((note) => note.pads.includes(lane));
      const cue = Boolean(next);
      const goldCue = cue && Boolean(run?.gold?.has(next));
      pad.toggleAttribute("data-cued", cue);
      pad.toggleAttribute("data-guide", visible && guideNotes.some((note) => note.pads.includes(lane)));
      pad.toggleAttribute("data-gold-target", goldCue);
      pad.toggleAttribute("data-recovery-target", visible && Boolean(recoveryTarget?.pads.includes(lane)));
      const group = next && groupedNotes(next);
      const description = group ? `${groupNames[group.kind]}. ${group.notes.map(({ pitch }) => OcarinaMidi.noteName(pitch)).join(", ")}. Un tocco.` : null;
      if (description !== pad.getAttribute("aria-description")) {
        if (description) pad.setAttribute("aria-description", description);
        else pad.removeAttribute("aria-description");
      }
      states.push((affected && hit ? 1 : 0) | (affected && failed ? 2 : 0) | (cue ? 4 : 0) | (goldCue ? 8 : 0));
    }
    const appearance = family + ":" + states.join(",");
    if (laneAppearance === appearance) return;
    laneAppearance = appearance;
    const { pen, width, height } = gameBackdrop;
    pen.clearRect(0, 0, width, height);
    for (const [lane, bounds] of boundsList.entries()) {
      if (!bounds?.width) continue;
      const state = states[lane];
      const flash = state & 1;
      const missed = state & 2;
      const cue = state & 4;
      const goldCue = state & 8;
      const tint = runwayColor(family, lane, bounds);
      const light = goldCue ? "#ffdc8d" : tint;
      const laneGlow = pen.createLinearGradient(0, 0, 0, height);
      laneGlow.addColorStop(0, tint + "04");
      laneGlow.addColorStop(.85, light + (flash ? "30" : cue ? "24" : "12"));
      laneGlow.addColorStop(1, light + (flash ? "71" : cue ? "52" : "1b"));
      const left = bounds.x - bounds.width / 2;
      pen.fillStyle = laneGlow;
      pen.fillRect(left, 0, bounds.width, height);
      pen.fillStyle = tint + "15";
      pen.fillRect(left, 0, 1, height);
      pen.fillRect(left + bounds.width - 1, 0, 1, height);
      if (cue || flash) {
        pen.fillStyle = light + "bf";
        pen.fillRect(left, height - 2, bounds.width, 2);
      }
      if (missed) {
        pen.strokeStyle = "#ffb5a7";
        pen.setLineDash([3, 3]);
        rounded(pen, bounds.x - bounds.width * .35, height - 14, bounds.width * .7, 11, 3);
        pen.stroke();
        pen.setLineDash([]);
      }
    }
  }

  function drawGame(time) {
    if (rackGeometry?.round !== document.body.dataset.round) resizeGame();
    const run = session?.mode === "gioca" ? session : null;
    const preview = run && isPreview(run, time);
    const recovery = beatRecovery(run, time, preview);
    const { pen, width, height } = gameField;
    if (!width || !height || !rackGeometry?.width) return;
    const part = run?.chart ?? playChart;
    const notes = run?.round.notes ?? part.targets;
    const initialFamily = run?.family ?? primaryFamily();
    const activeFamily = $("pads").dataset.family ?? initialFamily;
    const layouts = new Map();
    const geometry = (family) => {
      if (!layouts.has(family)) layouts.set(family, layoutBounds(layoutForGame(family, part)));
      return layouts.get(family);
    };
    const noteFamily = (note) => note.family ?? initialFamily;
    const usesFamily = (note) => !part.layoutVersion || noteFamily(note) === activeFamily;
    const position = preview ? time - run.previewFrom : run ? time - run.round.offset : time;
    const expires = preview ? position : position - .28;
    const line = height;
    const look = playChart.mode.look / scrollRate;
    const visible = visibleGameNotes(notes, expires, position + look + .32);
    const guideNotes = preview ? visible.filter((note) => note.start <= position && usesFamily(note)) : [];
    const upcoming = (note) => note.status === "waiting" && note.start >= position - .015;
    const recoveryTarget = recovery ? visible.find((note) => upcoming(note) && note.start <= recovery.until && usesFamily(note)) : null;
    const focus = run && !preview && visible.length > 5 ? visible.filter(upcoming).slice(0, 2) : [];
    const travel = (line - 8) / look;
    const visibleSlideGap = slideGap * (run ? 1 : Number($("game-speed").value));
    pen.clearRect(0, 0, width, height);

    let imminent;
    if (run && !preview) {
      let distance = .22;
      for (let index = firstAfter(notes, position - .15, "start"); notes[index]?.start < position + distance; index++) {
        const candidate = notes[index];
        const gap = Math.abs(candidate.start - position);
        if (candidate.status !== "waiting" || gap >= distance || !usesFamily(candidate)) continue;
        imminent = candidate;
        distance = gap;
      }
    }
    const arriving = imminent ? notes.slice(firstAfter(notes, imminent.start - .000001, "start"),
      firstAfter(notes, imminent.start + .000001, "start")).filter((note) => note.status === "waiting" && usesFamily(note)) : [];
    drawRunway(run, time, arriving, guideNotes, geometry(activeFamily), activeFamily, recoveryTarget);
    drawRecoveryPulse(pen, width, height, position, recovery);

    const labels = [];
    const previousByThumb = [];
    const previousByAttack = new Map();
    let previousArpa;
    for (let index = firstAfter(notes, position - visibleSlideGap * 1.25, "start"); index < notes.length; index++) {
      const to = notes[index];
      if (to.start > position + look) break;
      const family = noteFamily(to);
      const thumb = Math.floor(to.pads[0] / 3);
      const rolled = previousByAttack.get(to.rollFrom);
      const linked = to.attackId !== undefined ? previousByAttack.get(to.slideFrom)
        : family === "arpa" ? previousArpa : previousByThumb[thumb];
      const from = rolled ?? linked;
      if (to.attackId !== undefined) previousByAttack.set(to.attackId, to);
      previousArpa = family === "arpa" ? to : undefined;
      for (const lane of to.pads) previousByThumb[Math.floor(lane / 3)] = to;
      if (to.status === "played" || to.status === "missed" || from?.status === "missed" ||
          (!rolled && !linkedSlide(from, to, visibleSlideGap, family))) continue;
      const [left] = from.pads;
      const [right] = to.pads;
      const bounds = geometry(family);
      if (!bounds[left]?.width || !bounds[right]?.width) continue;
      pen.strokeStyle = rolled ? "#f6ce8edb"
        : run?.gold?.has(from) && run.gold.has(to) ? "#ffcb688f" : runwayColor(family, left, bounds[left]) + "85";
      pen.lineWidth = rolled ? 1.8 : 3;
      if (rolled) pen.setLineDash([2, 4]);
      pen.beginPath();
      pen.moveTo(bounds[left].x, Math.min(line - 3, line - (from.start - position) * travel - 5));
      pen.lineTo(bounds[right].x, line - (to.start - position) * travel - 5);
      pen.stroke();
      if (rolled) pen.setLineDash([]);
    }
    pen.lineWidth = 1;
    for (const note of visible) {
      if (note.status === "played" || note.status === "missed") continue;
      const guide = preview && note.start <= position && note.end > position;
      const head = note.status === "held" || guide ? line : line - (note.start - position) * travel;
      const tail = Math.max(-11, line - (note.end - position) * travel);
      if (head < 0 || head > height + 24) continue;
      const family = noteFamily(note);
      const bounds = geometry(family);
      if (note.pads.some((lane) => !bounds[lane]?.width)) continue;
      const padWidth = Math.min(...note.pads.map((lane) => bounds[lane].width));
      const spacing = note.spacing * travel / (run?.speed ?? 1);
      const brickHeight = Math.max(4, Math.min(24, padWidth * .64, spacing - 2));
      const brickWidth = Math.min(padWidth * .82, 54);
      const center = head - brickHeight / 2;
      const pair = note.pads.length === 2;
      const gold = Boolean(run?.gold?.has(note));
      const blackKey = Boolean(bounds[note.pads[0]].black);
      const foreground = focus.includes(note);
      const distance = note.start - position;
      const contrast = focus.length && !foreground && !gold && !guide && note.status !== "held"
        ? Math.max(.65, .89 - Math.max(0, distance) * .19) : 1;
      const group = groupedNotes(note)?.kind;
      const chip = Boolean(group) || pair || brickHeight < (gold ? 21 : 16);
      const labelX = note.pads.reduce((sum, lane) => sum + bounds[lane].x, 0) / note.pads.length;
      const labelOffset = group && gold ? -brickHeight / 2 - 7 : !chip && brickHeight >= 21 ? 3 : 0;
      const labelY = Math.max(8, Math.min(height - 8, center + labelOffset));
      const name = family === "tamburo" ? bounds[note.pads[0]].label ?? (note.pitch === 36 ? "Pelle" : note.pitch === 38 ? "Bordo" : "Tocco")
        : noteLabels[note.pitch];
      const labelWidth = Math.min(blackKey ? Math.max(brickWidth, 24) : brickWidth,
        name.length * 6.7 + (group ? 20 : 7));
      const fits = head >= 10 && head <= height + 2 && !labels.some((label) =>
        Math.abs(label.x - labelX) < (label.width + labelWidth) / 2 + 2 && Math.abs(label.y - labelY) < 14);
      if (fits) labels.push({ x: labelX, y: labelY, name, width: labelWidth, chip, gold, guide, group, blackKey });
      if (pair) {
        const [left, right] = note.pads.map((lane) => bounds[lane].x);
        pen.strokeStyle = gold ? "#ffe596" : "#f4dbaebc";
        pen.lineWidth = Math.max(2, brickHeight * .16);
        pen.setLineDash([4, 6]);
        pen.beginPath();
        pen.moveTo(left, center);
        pen.lineTo(right, center);
        pen.stroke();
        pen.setLineDash([]);
        pen.lineWidth = 1;
      }
      for (const lane of note.pads) {
        const { x, kind, black } = bounds[lane];
        const tint = guide ? "#c1e3ff" : note.pulse ? "#efc477" :
          kind ? runwayColor(family, lane, bounds[lane]) : family === "arpa" ? "#c6b8eb" : lane < 3 ? thumbColors[0] : "#d5977b";
        const top = head - brickHeight;
        const left = x - brickWidth / 2;
        if (note.hold && tail < center) {
          const ribbon = gold ? "#ffcc67" : tint;
          const gradient = pen.createLinearGradient(0, tail, 0, center);
          gradient.addColorStop(0, ribbon + "2c");
          gradient.addColorStop(1, ribbon + "d6");
          const trailWidth = brickWidth * (gold ? .52 : .44);
          rounded(pen, x - trailWidth / 2, tail, trailWidth, center - tail + 1, 5);
          pen.fillStyle = gradient;
          pen.fill();
          if (tail >= 0) {
            pen.fillStyle = ribbon + "ae";
            pen.fillRect(x - trailWidth / 2, tail, trailWidth, 2);
          }
          if (gold) {
            pen.fillStyle = "#fff3c07d";
            pen.fillRect(x - 1, tail + 2, 2, Math.max(0, center - tail - 1));
          }
        }
        const face = noteFace(brickWidth, brickHeight, tint, gold, guide, black);
        pen.globalAlpha = contrast;
        pen.drawImage(face, left - 2, top - 2, brickWidth + 4, brickHeight + 4);
        pen.globalAlpha = 1;
        if (note === recoveryTarget || (foreground && !gold && distance < .9)) {
          pen.strokeStyle = note === recoveryTarget ? "#ffe3aae0" : "#fff0cfa0";
          rounded(pen, left + .5, top + .5, brickWidth - 1, brickHeight - 1, Math.min(5, brickHeight / 3));
          pen.stroke();
        }
        const labelOnBrick = fits && !chip;
        if (gold) {
          const diamondY = labelOnBrick ? top + 5.5 : center;
          const diamond = Math.min(labelOnBrick ? 2.8 : 5, brickHeight * .3);
          const diamondX = black ? x + brickWidth * .28 : x;
          if (black) {
            const markWidth = Math.min(10, brickWidth * .28);
            const markHeight = Math.max(1, Math.min(2.5, brickHeight * .24));
            pen.fillStyle = "#38294d";
            rounded(pen, x - brickWidth * .13 - markWidth / 2, diamondY - markHeight / 2,
              markWidth, markHeight, 1);
            pen.fill();
          }
          drawGoldNoteDiamond(pen, diamondX, diamondY, diamond);
        } else if (!group && !note.letRing && brickHeight >= 8 && (!labelOnBrick || brickHeight >= 21)) {
          const inset = x + (family === "arpa" || kind ? 0 : noteMarkOffsets[lane % 3] * brickWidth * .25);
          const insetWidth = Math.min(14, brickWidth * .28);
          const insetHeight = labelOnBrick ? 2 : Math.min(4, brickHeight * .33);
          const insetY = labelOnBrick ? head - brickHeight + 4 : center;
          pen.fillStyle = "#192b32";
          rounded(pen, inset - insetWidth / 2, insetY - insetHeight / 2, insetWidth, insetHeight, 2);
          pen.fill();
        }
        if (note.letRing) {
          const radius = Math.max(1.5, Math.min(3.2, brickHeight * .26));
          pen.beginPath();
          pen.arc(x + brickWidth * .34, center, radius, 0, Math.PI * 2);
          pen.strokeStyle = gold ? "#744c26" : "#263842";
          pen.stroke();
        }
        if (group && !fits) drawGroupMark(pen, x - (gold ? brickWidth * .28 : 0), center, group, Math.min(11, brickHeight + 4));
      }
    }
    pen.font = "700 10.5px system-ui, sans-serif";
    pen.textAlign = "center";
    pen.textBaseline = "middle";
    for (const label of labels) {
      if (label.chip) {
        rounded(pen, label.x - label.width / 2, label.y - 7, label.width, 14, 4);
        pen.fillStyle = label.gold && label.blackKey ? "#523f70" : label.gold ? "#432f20" : "#20343f";
        pen.fill();
        pen.strokeStyle = label.guide ? "#c1e3ff" : label.gold ? "#ffe290" : label.group ? "#dbc2f4" : "#f4dbaebc";
        pen.stroke();
        if (label.gold && label.blackKey) {
          pen.fillStyle = "#bfa3ec";
          pen.fillRect(label.x - label.width / 2 + 3, label.y + 4.5, 6, 1.5);
          drawGoldNoteDiamond(pen, label.x + label.width / 2 - 2, label.y - 5, 2.4);
        }
      }
      const badgeWidth = label.group ? 13 : 0;
      if (label.group) drawGroupMark(pen, label.x - label.width / 2 + 7, label.y, label.group, 11);
      pen.fillStyle = label.chip ? "#fff3d4" : "#192b32";
      pen.fillText(label.name, label.x + badgeWidth / 2, label.y, label.width - badgeWidth - 4);
    }
  }

  for (const button of document.querySelectorAll("[data-import-file]")) {
    button.addEventListener("click", () => $("midi-file").click());
  }
  $("close-library-notification").addEventListener("click", () => {
    showLibraryStatus("");
    if (screen === "brani") $("library-title").focus({ preventScroll: true });
  });
  $("midi-file").addEventListener("change", (event) => {
    importScores([...event.target.files]);
    event.target.value = "";
  });
  $("new-score").addEventListener("click", () => editor.load());
  $("edit-score").addEventListener("click", () => editor.load(song, {
    copy: !song.id.startsWith("edit-"), part: activeTrack, choice: $("track").value,
  }));
  const deleteDialog = $("delete-dialog");
  let pendingDelete;
  $("delete-score").addEventListener("click", () => {
    pendingDelete = song;
    write("delete-description", "«" + song.title + "» verrà rimosso dalla libreria di questo dispositivo.");
    deleteDialog.showModal();
  });
  deleteDialog.addEventListener("close", () => { if (!deleteDialog.open) pendingDelete = null; });
  $("delete-form").addEventListener("submit", (event) => {
    if (event.submitter?.value !== "delete" || !pendingDelete) return;
    event.preventDefault();
    const { id, title } = pendingDelete;
    const removed = persistLibrary([], id);
    deleteDialog.close();
    if (removed) {
      selectedTracks.delete(id);
      libraryReturnId = undefined;
      $("genre-filter").value = "personali";
      $("grade-filter").value = "";
      $("instrument-filter").value = "";
      $("library-search").value = "";
      $("library-ready-only").checked = false;
      $("brani").scrollTop = 0;
      renderLibrary();
      location.hash = "brani";
      requestAnimationFrame(() => { if (screen === "brani") $("library-title").focus({ preventScroll: true }); });
    }
    showLibraryStatus(removed ? "«" + title + "» eliminato dalla libreria." : "Impossibile eliminare lo spartito.", !removed);
  });
  const scoreQR = OcarinaHeroScoreQR.wire({
    getShareScore: () => ({
      ...song, preferredTrack: undefined,
      ticksPerBeat: activeTrack.ticksPerBeat ?? song.ticksPerBeat,
      tempoChanges: activeTrack.tempoChanges ?? song.tempoChanges,
      meter: activeTrack.meter ?? song.meter,
      source: activeTrack.source ?? song.source,
      attribution: activeTrack.attribution ?? song.attribution,
      license: activeTrack.license ?? song.license,
      licenseName: activeTrack.licenseName ?? song.licenseName,
      title: song.movements && song.parts.length > 1 ? song.title + " · " + activeTrack.label : song.title,
      parts: [monophonicTrack(activeTrack)],
    }),
    shareAddress: new URL("./?v=" + release.dataset.version, offlineAudio.shareBase),
    getEditionLink() {
      if (!scoreById.has(performanceItem?.id)) return null;
      const url = new URL("./?v=" + release.dataset.version, offlineAudio.shareBase);
      url.hash = "edizione=" + performanceItem.id + ":" + performanceChoice();
      return url.href;
    },
    editionLabel: () => scoreById.has(performanceItem?.id) ? editionName(song, performanceItem, performanceChoice()) : "",
    onScan: importLinkedScore,
    onChallenge: openChallenge,
    onEdition: (hash) => { location.hash = hash; },
  });
  OcarinaHeroBackup.create({ getSnapshot: diarySnapshot, applySnapshot: restoreDiary });
  $("concert-program").addEventListener("change", (event) => {
    concertSelection = event.target.value;
    renderConcert(courseProgress());
  });
  $("start-concert").addEventListener("click", () => {
    if ($("start-concert").disabled) return;
    const saved = performanceEvents.loadConcertProgress();
    if (saved) concertSelection = saved.program ?? lanternConcert.id;
    const resumed = saved ? { progress: saved, saved: true } : performanceEvents.startConcertProgress(newConcertProgress());
    if (!resumed) {
      write("concert-status", "Non è stato possibile preparare la scaletta.");
      return;
    }
    incomingChallenge = null;
    concertRun = { checkpoint: resumed.progress, index: resumed.progress.results.length,
      persisted: resumed.saved, returnSong: song };
    prepareConcertLeg();
  });
  $("discard-concert").addEventListener("click", () => {
    const saved = performanceEvents.loadConcertProgress();
    if (!saved) return;
    const dialog = $("discard-concert-dialog");
    dialog.dataset.concertId = saved.id;
    dialog.returnValue = "";
    dialog.showModal();
  });
  $("discard-concert-dialog").addEventListener("close", (event) => {
    const dialog = event.currentTarget;
    if (dialog.returnValue !== "discard") return;
    const cleared = performanceEvents.clearConcertProgress(dialog.dataset.concertId);
    renderConcert(courseProgress());
    if (!cleared && performanceEvents.loadConcertProgress()) {
      write("concert-status", "La scaletta è ancora disponibile per riprendere.");
    }
    $("start-concert").focus();
  });
  $("next-concert").addEventListener("click", () => {
    if (campaignRun) {
      if (campaignRun.pending) {
        $("next-concert").disabled = true;
        write("results-concert", "Salvataggio dell’Esibizione…");
        saveCampaignRound(campaignRun);
      } else if (campaignRun.summary) {
        location.hash = "percorso";
      } else {
        campaignRun.index = campaignRun.active.results.length;
        if (prepareCampaignLeg()) $("game-toggle").focus({ preventScroll: true });
        else write("results-concert", "La partitura successiva non è disponibile in questa build.");
      }
      return;
    }
    if (!concertRun) return;
    const { legs, results } = concertRun.checkpoint;
    if (results.length < legs.length) {
      concertRun.index = results.length;
      prepareConcertLeg();
    } else {
      concertRun = null;
      const { id, choice, level } = legs[0];
      prepareCourseGame(presets.find((item) => item.id === id), choice, level, "frase");
    }
    $("game-toggle").focus({ preventScroll: true });
  });
  $("leave-concert").addEventListener("click", () => { location.hash = "percorso"; });
  $("leave-challenge").addEventListener("click", () => {
    incomingChallenge = null;
    chooseTrack();
  });
  $("share-challenge").addEventListener("click", () => {
    if (resultChallenge) performanceEvents.showChallenge(resultChallenge);
  });
  for (const mode of ["ear", "loop"]) {
    $("open-" + mode).addEventListener("click", () => {
      if (mode === "loop" && !hasInstrument("arpa")) return;
      reset();
      refresh();
      workshop.open(mode);
    });
  }
  $("track").addEventListener("change", () => {
    chooseTrack();
    if (screen === "brano") history.replaceState(history.state, "", "#" + songDetailHash(song));
  });
  $("group-role-list").addEventListener("change", (event) => {
    if (event.target.name !== "group-role") return;
    const group = groupArrangement(song, $("track").value);
    if (group) groupChoices.set(group.key, event.target.value);
  });
  $("group-play").addEventListener("click", () => {
    if (!catalogAccess(song).unlocked) return;
    const group = groupArrangement(song, $("track").value);
    if (group) openGroupRole(group, groupChoices.get(group.key) ?? group.roles[0].id);
  });
  $("group-concert-songs").addEventListener("change", (event) => {
    if (event.target.dataset.groupLeg) groupChoices.set(event.target.dataset.groupLeg, event.target.value);
  });
  $("group-concert-start").addEventListener("click", startGroupConcert);
  $("group-concert-discard").addEventListener("click", async () => {
    const progress = groupProgress.concert();
    if (!progress || !await confirmWorldAction("Abbandonare il concerto?", "Perderai la posizione nella scaletta. I tuoi record rimangono nel Diario.", "Abbandona concerto")) return;
    const outcome = groupProgress.discardConcert(progress.id);
    renderCourse();
    if (!outcome.ok) write("group-concert-status", "Impossibile abbandonare questa scaletta. Riprova.");
    $("group-concert-start").focus({ preventScroll: true });
  });
  $("group-concert-switch").addEventListener("click", () => {
    const alternate = groupProgress.alternateConcert();
    if (!alternate) return;
    const outcome = groupProgress.switchConcert(alternate.id);
    renderGroupConcert();
    if (!outcome.ok) write("group-concert-status", "Impossibile aprire l’altra scaletta.");
  });
  for (const control of document.querySelectorAll("[data-course-view]")) {
    control.addEventListener("click", () => {
      courseView = control.dataset.courseView;
      renderCourse();
      if (!campaignMigration && courseView === "viaggio") journey?.enter();
    });
  }
  function openProfilePage(control) {
    const id = control.dataset.profileJump;
    if (id === "profile-sync") {
      $("profile-backup-dialog").showModal();
      $("profile-backup-title").focus({ preventScroll: true });
      return;
    }
    const notebook = $("profile-notebook");
    profileReturn = { control, scroll: $("profilo").scrollTop };
    for (const page of notebook.querySelectorAll("[data-profile-page]")) {
      page.hidden = page.dataset.profilePage !== id;
    }
    $("profile-overview").hidden = true;
    notebook.hidden = false;
    $("profilo").scrollTop = 0;
    $(id).focus({ preventScroll: true });
  }

  function closeProfilePage({ restoreFocus = true } = {}) {
    if ($("profile-notebook").hidden) return;
    $("profile-notebook").hidden = true;
    $("profile-overview").hidden = false;
    $("profilo").scrollTop = restoreFocus ? profileReturn?.scroll ?? 0 : 0;
    if (restoreFocus) (profileReturn?.control ?? $("diary-title")).focus({ preventScroll: true });
    profileReturn = undefined;
  }

  for (const control of document.querySelectorAll("[data-profile-jump]")) {
    control.addEventListener("click", () => openProfilePage(control));
  }
  $("profile-back").addEventListener("click", () => closeProfilePage());
  $("profile-family-filter").addEventListener("change", () => {
    selectedInventoryLook = undefined;
    renderInventory();
  });
  for (const button of document.querySelectorAll("[data-inventory-view]")) {
    button.addEventListener("click", () => {
      for (const tab of document.querySelectorAll("[data-inventory-view]")) {
        tab.setAttribute("aria-pressed", String(tab === button));
        $(tab.getAttribute("aria-controls")).hidden = tab !== button;
      }
    });
  }
  $("group-stage-take").addEventListener("change", (event) => { groupTakeId = event.target.value || undefined; });
  $("group-change-role").addEventListener("click", () => { location.hash = "brano"; });
  $("group-next-song").addEventListener("click", () => {
    if (groupResult?.concert?.summary) location.hash = "percorso";
    else {
      const progress = groupProgress.concert();
      if (progress?.id === groupConcert?.id) openGroupLeg(progress);
      else location.hash = "percorso";
    }
  });
  $("group-save-take").addEventListener("click", () => {
    const take = groupResult?.take;
    if (!take) return;
    const saved = groupProgress.saveTake({ ...take, id: localId("parte") });
    if (saved.ok) {
      groupResult.take = null;
      groupResult.status = saved.saved ? "Parte salvata nel Diario" : "Parte disponibile in questa sessione";
    } else groupResult.status = saved.reason === "limit" ? "Diario pieno. Elimina una registrazione per fare spazio."
      : "Impossibile salvare questa parte.";
    renderGroupResult();
  });
  desktopLayout.addEventListener("change", () => {
    if (screen === "brani") renderLibrary();
    const cover = $("game-cover").getAttribute("src");
    if (desktopLayout.matches && cover) $("desktop-game-cover").src = cover;
  });
  const libraryMenus = [$("library-add"), $("library-refine")];
  for (const menu of libraryMenus) {
    menu.addEventListener("toggle", () => {
      if (menu.open) for (const other of libraryMenus) if (other !== menu) other.open = false;
    });
    menu.addEventListener("keydown", (event) => {
      if (event.key !== "Escape" || !menu.open) return;
      menu.open = false;
      menu.querySelector("summary").focus();
    });
  }
  $("library-search").addEventListener("input", renderLibrary);
  function revealLibraryGenre() {
    const chip = $("brani").querySelector("[data-genre][aria-pressed=true]");
    if (!chip) return;
    const rail = chip.parentElement;
    const { left, right } = chip.getBoundingClientRect();
    const bounds = rail.getBoundingClientRect();
    rail.scrollLeft += left < bounds.left ? left - bounds.left : Math.max(0, right - bounds.right + 20);
  }

  $("library-clear-filters").addEventListener("click", () => {
    $("genre-filter").value = "";
    $("grade-filter").value = "";
    $("instrument-filter").value = "";
    $("library-search").value = "";
    $("library-ready-only").checked = false;
    renderLibrary();
    revealLibraryGenre();
    $("library-search").focus({ preventScroll: true });
  });
  for (const chip of $("brani").querySelectorAll("[data-genre]")) {
    chip.addEventListener("click", () => {
      $("genre-filter").value = chip.dataset.genre;
      renderLibrary();
      revealLibraryGenre();
    });
  }
  $("genre-filter").addEventListener("change", () => {
    renderLibrary();
    revealLibraryGenre();
  });
  $("grade-filter").addEventListener("change", renderLibrary);
  $("instrument-filter").addEventListener("change", renderLibrary);
  $("library-ready-only").addEventListener("change", renderLibrary);
  $("game-mode").addEventListener("change", () => {
    const tempo = $("game-speed").value;
    if (tempo) manuallySetSpeed.set(tempoChoiceKey(performanceItem, performanceChoice()), tempo);
    configureGame();
    renderLibrary();
  });
  $("game-format").addEventListener("change", configureGame);
  $("game-phrase").addEventListener("change", configureGame);
  $("play-song").addEventListener("click", (event) => {
    if (!catalogAccess(song).unlocked) {
      event.preventDefault();
      return;
    }
    $("game-format").value = "intero";
    configureGame();
  });
  $("feature-buy-song").addEventListener("click", async (event) => {
    const button = event.currentTarget;
    const item = song;
    const state = catalogAccess(item);
    if (!canVisitShop() || !state.purchaseId || state.unlocked || !state.ready) return;
    button.disabled = true;
    const outcome = await profile.buy(state.purchaseId);
    if (item === song) {
      configureGame();
      renderCatalogDetail();
      renderGroupRoles();
      if (!outcome.ok) write("feature-unlock", outcome.reason === "funds" ? "Gettoni insufficienti." : "Acquisto non salvato. Riprova.");
    }
    renderSongShop();
    renderLibrary();
  });
  $("try-phrase").addEventListener("click", () => {
    $("game-format").value = "frase";
    $("game-extra-settings").open = true;
    configureGame();
  });
  $("game-speed").addEventListener("change", () => {
    manuallySetSpeed.set(tempoChoiceKey(performanceItem, performanceChoice()), $("game-speed").value);
    configureGame();
  });
  $("game-scroll").value = String(scrollRate);
  $("game-scroll").addEventListener("change", () => {
    const value = Number($("game-scroll").value);
    if (!scrollRates.includes(value)) return;
    scrollRate = value;
    try { localStorage.setItem(scrollRateKey, String(value)); } catch {}
    render();
  });
  for (const id of ["free-timbre", "audio-timbre"]) {
    $(id).addEventListener("change", (event) => {
      if (screen === "suona") reset();
      changeTimbre(event.target.value);
      if (screen === "suona") refresh();
    });
  }
  for (const picker of document.querySelectorAll("[data-open-instruments]")) {
    picker.addEventListener("click", () => {
      if (inputs.size) {
        reset();
        refresh();
      }
      gallerySections = screen === "gioca" || screen === "brano" ? editionFamilies(performanceItem, performanceChoice()) : [];
      galleryFamily = gallerySections[0] ?? audio.timbre;
      $("gallery-family-picker").open = false;
      write("gallery-status", "");
      renderGallery();
      $("instrument-gallery").showModal();
    });
  }
  $("instrument-gallery").addEventListener("click", (event) => {
    const tab = event.target.closest("[data-gallery-timbre]");
    if (!tab) return;
    stopInstrumentPreview();
    galleryFamily = tab.dataset.galleryTimbre;
    $("gallery-family-picker").open = false;
    renderGallery();
    $("gallery-family-picker").querySelector("summary").focus({ preventScroll: true });
  });
  $("instrument-gallery").addEventListener("close", stopInstrumentPreview);
  $("harp-practice").addEventListener("click", () => {
    prepareCourseGame(harpWarmup, "0", "facile", "frase");
  });
  $("listen-speed").addEventListener("change", () => { reset(); refresh(); });
  $("listen-toggle").addEventListener("click", () => toggle("ascolta"));
  $("listen-restart").addEventListener("click", () => {
    if (session?.mode === "ascolta" && session.paused === null) {
      start("ascolta");
      return;
    }
    reset();
    refresh();
  });
  $("game-toggle").addEventListener("click", async () => {
    await toggle("gioca");
    if (!$("game-paused").hidden) $("game-resume").focus({ preventScroll: true });
  });
  $("game-resume").addEventListener("click", async () => {
    await toggle("gioca");
    if ($("game-paused").hidden && session?.mode === "gioca" && session.paused === null) {
      $("game-toggle").focus({ preventScroll: true });
    }
  });
  $("game-pause-stop").addEventListener("click", () => $("game-stop").click());
  $("game-orientation-cancel").addEventListener("click", () => {
    cancelRotationResume();
    write("game-status", "In pausa");
    refresh();
    $("game-toggle").focus({ preventScroll: true });
  });
  $("game-stop").addEventListener("click", () => {
    if (storyPractice) {
      finishStoryPractice(null);
      return;
    }
    const practice = session?.passagePractice ?? preparingPassagePractice;
    if (practice) {
      returnFromPassagePractice(practice);
      return;
    }
    reset();
    refresh();
    $("game-toggle").focus({ preventScroll: true });
  });
  // iOS can start a browser gesture before delivering a pointer move.
  const preventPlaySurfaceGesture = (event) => {
    if (event.cancelable && session?.mode === "gioca" && session.paused === null) event.preventDefault();
  };
  for (const surface of $("gioca").querySelectorAll(".stage, .game-floor")) {
    surface.addEventListener("touchstart", preventPlaySurfaceGesture, { passive: false });
    surface.addEventListener("touchmove", preventPlaySurfaceGesture, { passive: false });
  }
  $("results-back").addEventListener("click", () => {
    reset();
    refresh();
    $("game-mode").focus();
  });
  $("results-catalog").addEventListener("click", () => { libraryReturnId = song.id; });
  $("result-review").addEventListener("toggle", (event) => {
    const review = event.currentTarget;
    if (review.open && !$("results").hidden) review.querySelector("summary").scrollIntoView({ block: "start" });
  });
  $("replay").addEventListener("click", () => start("gioca"));
  $("retry-phrase").addEventListener("click", (event) => retryPhrase(suggestedPhrase, event.currentTarget));
  $("practice-checkpoint").addEventListener("close", (event) => {
    const choice = event.currentTarget.returnValue;
    const practice = session?.passagePractice;
    if (!practice || screen !== "gioca" || choice === "reset") return;
    if (choice !== "faster" && choice !== "stay") {
      returnFromPassagePractice(practice);
      return;
    }
    if (touchLandscape.matches) {
      openPracticeCheckpoint();
      return;
    }
    if (choice === "faster") {
      practice.speed = fasterPracticeSpeed(practice.speed);
      practice.heard = false;
    }
    practice.cleanPasses = 0;
    start("gioca", { passagePractice: practice });
  });
  for (const button of document.querySelectorAll("[data-open-audio]")) {
    button.addEventListener("click", () => {
      if (loading) return;
      if (session?.paused === null) pause();
      applyAudio();
      write("calibration-status", calibrationResult());
      $("audio-settings").showModal();
    });
  }
  for (const [channel, control] of [["ocarina", "ocarina-volume"], ["base", "base-volume"]]) {
    $(control).addEventListener("input", () => {
      audio[channel] = Number($(control).value) / 100;
      instrument.setMix(audio);
      renderVolume(control);
    });
    $(control).addEventListener("change", storeAudio);
  }
  $("balanced-mix").addEventListener("click", () => {
    Object.assign(audio, instrument.balancedMix);
    applyAudio();
    storeAudio();
  });
  $("calibrate").addEventListener("click", startCalibration);
  $("calibration-tap").addEventListener("pointerdown", (event) => {
    if (event.button === 0) calibrationTap();
  });
  $("calibration-tap").addEventListener("click", (event) => {
    if (event.detail === 0) calibrationTap();
  });
  $("calibration-reset").addEventListener("click", () => {
    stopCalibration();
    audio.offset = 0;
    storeAudio();
    write("calibration-status", calibrationResult());
  });
  $("audio-settings").addEventListener("close", stopCalibration);

  let editingKeyboard;
  for (const button of document.querySelectorAll("[data-open-keyboard]")) {
    button.addEventListener("click", () => {
      if (loading) return;
      if (session?.paused === null) pause();
      editingKeyboard = $(screen === "gioca" ? "pads" : "free-pads");
      renderKeyboardSettings(editingKeyboard);
      $("keyboard-settings").showModal();
    });
  }
  $("keyboard-reset").addEventListener("click", () => {
    if (!editingKeyboard) return;
    keyboardBindings.delete(keyboardContext(editingKeyboard).key);
    storeKeyboardBindings();
    syncKeyboardBindings(editingKeyboard);
    renderKeyboardSettings(editingKeyboard);
    write("keyboard-status", "Tasti ripristinati.");
  });
  $("keyboard-settings").addEventListener("close", () => { editingKeyboard = undefined; });

  let recordingMixer;
  let useRecordingWebAudio = true;
  let nativeRecordingGainWorks = false;

  function connectRecordingMixer(player) {
    const Audio = window.AudioContext ?? window.webkitAudioContext;
    if (!Audio?.prototype.createMediaElementSource) return;
    let context;
    try {
      context = new Audio();
      const gain = context.createGain();
      gain.connect(context.destination);
      context.createMediaElementSource(player).connect(gain);
      recordingMixer = { context, gain, resuming: false };
    } catch {
      useRecordingWebAudio = false;
      context?.close().catch(() => {});
    }
  }

  function disconnectRecordingMixer() {
    if (!recordingMixer) return;
    const { context } = recordingMixer;
    recordingMixer = null;
    const player = $("song-recording");
    // Connecting a media element reroutes its output for the lifetime of that element.
    // A new element restores the native path when the mix is unavailable or unnecessary.
    const replacement = player.cloneNode(false);
    replacement.removeAttribute("src");
    player.pause();
    player.replaceWith(replacement);
    context.close().catch(() => {});
  }

  function resumeRecordingMixer() {
    const mixer = recordingMixer;
    if (!mixer || mixer.resuming || mixer.context.state === "running") return;
    mixer.resuming = true;
    mixer.context.resume().catch(() => {
      if (recordingMixer !== mixer) return;
      useRecordingWebAudio = false;
      disconnectRecordingMixer();
      if ($("recording-dialog").open) playRecordingVersion();
    }).finally(() => { mixer.resuming = false; });
  }

  function playRecordingVersion() {
    if (!OcarinaHeroGuestScores.includes(song)) return;
    const version = song.recordings?.[Number($("recording-version").value)];
    if (!version) return;
    const matched = song.recordings.some(({ gain }) => gain !== undefined);
    if (!matched) disconnectRecordingMixer();
    const player = $("song-recording");
    const level = version.gain ?? 1;
    if (matched && !recordingMixer && useRecordingWebAudio) connectRecordingMixer(player);
    if (recordingMixer) {
      recordingMixer.gain.gain.setValueAtTime(level, recordingMixer.context.currentTime);
      resumeRecordingMixer();
    } else {
      player.volume = level;
      if (level !== 1) nativeRecordingGainWorks = Math.abs(player.volume - level) < .001;
    }
    $("recording-balance").hidden = !matched || !(recordingMixer || nativeRecordingGainWorks);
    if (player.getAttribute("src") !== version.src) player.setAttribute("src", version.src);
    player.play().catch(() => {});
  }

  $("open-recording").addEventListener("click", () => {
    if (!OcarinaHeroGuestScores.includes(song) || !song.recordings?.length) return;
    const versions = $("recording-version");
    versions.replaceChildren(...song.recordings.map(({ label }, index) => new Option(label, index)));
    versions.value = "0";
    $("recording-version-control").hidden = song.recordings.length < 2;
    write("recording-title", song.title + " · " + song.author);
    $("recording-credit").href = song.source;
    write("recording-credit", song.attribution);
    $("recording-dialog").showModal();
    playRecordingVersion();
  });
  $("recording-version").addEventListener("change", playRecordingVersion);
  $("recording-dialog").addEventListener("play", resumeRecordingMixer, true);
  $("recording-dialog").addEventListener("close", () => {
    if (recordingMixer) {
      disconnectRecordingMixer();
      return;
    }
    $("song-recording").pause();
    $("song-recording").currentTime = 0;
  });
  const keyboardField = "input, select, textarea, [contenteditable], [role='textbox'], dialog";
  window.addEventListener("keydown", (event) => {
    if (screen !== "gioca" && screen !== "suona") return;
    if (event.defaultPrevented || event.isComposing || event.ctrlKey || event.altKey || event.metaKey ||
      event.target.closest?.(keyboardField) || document.querySelector("dialog[open]") || workshop.opened) return;
    const key = event.key.toUpperCase();
    if (event.code === "Space" && screen === "gioca" && session?.paused === null) {
      const time = elapsed(session);
      const bow = [...session.round.held].find((note) => canChangeBow(session, note, time));
      if (bow) {
        event.preventDefault();
        if (!event.repeat) changeBow(session, bow, time);
        return;
      }
    }
    const deck = $(screen === "gioca" ? "pads" : "free-pads");
    const lane = keyboardDecks.get(deck)?.get(key);
    if (lane === undefined) return;
    event.preventDefault();
    if (!event.repeat) press(screen, lane, "k" + (event.code || key));
  });
  window.addEventListener("keyup", (event) => lift("k" + (event.code || event.key.toUpperCase())));
  document.addEventListener("focusin", (event) => {
    if (!event.target.closest?.(keyboardField)) return;
    for (const id of inputs.keys()) {
      if (typeof id === "string" && id.startsWith("k")) lift(id, undefined, { cancelled: true });
    }
  });
  window.addEventListener("blur", () => {
    if (screen === "gioca" && touchLandscape.matches) {
      syncGameOrientation();
      return;
    }
    if (rotationPause) {
      cancelRotationResume();
      write("game-status", "In pausa");
      refresh();
    }
    padTouches.clear();
    if (session?.mode === "gioca" && session.paused === null) pause();
    else for (const key of inputs.keys()) lift(key, undefined, { cancelled: true });
  });
  document.addEventListener("visibilitychange", () => {
    if (document.hidden && screen === "editor") editor.stop();
    if (document.hidden && rotationPause) {
      cancelRotationResume();
      write("game-status", "In pausa");
      refresh();
    }
    if (document.hidden && calibration) {
      stopCalibration();
      write("calibration-status", calibrationResult());
    }
    if (!document.hidden) checkVersion();
    else if (session) pause();
    else if (inputs.size || loading) {
      reset();
      refresh();
    }
  });
  touchLandscape.addEventListener("change", syncGameOrientation);
  touchLandscape.addEventListener("change", renderPracticeOrientation);
  window.addEventListener("pageshow", checkVersion);
  window.addEventListener("storage", (event) => {
    if (profileReset && event.key === profileReset.key) {
      journey?.closeStory();
      reset();
      if (screen === "editor") editor.leave();
      if (profileReset.isCommitted(event.newValue)) profileReset.reloadToStart(window);
      return;
    }
    if (!profileCurrent()) return;
    if (campaign && event.key === BardboundCampaign.key) {
      if (screen === "percorso") renderCourse();
      if (screen === "inventario") renderInventory();
      if (screen === "bottega") renderShop();
      if (screen === "brano") renderCatalogDetail();
    }
    if (journey && event.key === BardboundJourney.storyKey) {
      if (screen === "percorso") renderCourse();
      if (screen === "profilo") renderCampaignDiary();
      if (screen === "inventario") renderInventory();
    }
    if (journey && (event.key === BardboundRewards.key || event.key === OcarinaHeroProfile.key)) {
      renderCatalogDetail();
      if (screen === "profilo") renderCampaignDiary();
      if (screen === "bottega") renderShop();
      if (screen === "inventario") renderInventory();
      renderLibrary();
    }
    const groupKeys = OcarinaHeroGroupProgress.keys;
    if (screen === "percorso" && (event.key === groupKeys.concerts || event.key === null)) renderGroupConcert();
    if (screen === "profilo" && (event.key === groupKeys.takes || event.key === null)) renderGroupDiary();
    if (screen === "brano" && (event.key === groupKeys.records || event.key === null)) renderGroupRoles();
    if (event.key === performanceEvents.concertKey) {
      updateProfile();
      if (screen === "percorso") renderConcert(courseProgress());
    }
    if (event.key === recordsKey || event.key === reducedChartRecordsKey || event.key === legacyRecordsKey || event.key === null) {
      records = readRecords();
      legacyRecords = readRecords(legacyRecordsKey);
      reducedChartRecords = readRecords(reducedChartRecordsKey);
      updateProfile();
      applyTimbre();
      updateRecordDisplay();
      updateArrangementControls();
      renderLibrary();
      if (screen === "percorso") renderCourse();
    }
    if (event.key === editionsKey) {
      Object.assign(editionSettings, readEditionSettings());
      if (!session && !loading && ["brano", "brani"].includes(screen)) chooseTrack();
    }
    if (event.key !== libraryKey && event.key !== null) return;
    const saved = readLibrary();
    if (saved) syncLibrary(saved);
  });

  if (campaign) {
    try {
      const legacy = localStorage.getItem(bardboundLegacyAccessKey);
      inheritedCatalog = legacy === "1" || (legacy === null && (records.size > 0 || Boolean(profile.snapshot().name)));
      if (legacy === null) localStorage.setItem(bardboundLegacyAccessKey, inheritedCatalog ? "1" : "0");
    } catch {}
    const legacyReached = courseProgress().stages.findLastIndex(({ unlocked }) => unlocked);
    const pending = inheritedCatalog && campaign.snapshot()?.legacyThrough === null
      ? saveRewards((snapshot) => importLegacyQualificationRecords(snapshot, records)) : Promise.resolve(true);
    campaignMigration = pending.then((saved) => saved && campaign.migrateLegacy(legacyReached)).then(() => {
      campaignMigration = null;
      if (screen === "percorso") {
        renderCourse();
        journey.enter();
      }
    });
    journey = createJourney();
  }
  updateProfile();
  applyAudio();
  selectSong(library[0]);
  function openInitialRoute() {
    window.addEventListener("hashchange", route);
    route();
  }
  if (window.BardboundLoading) void window.BardboundLoading.appReady().then(openInitialRoute);
  else {
    const startup = $("bardbound-startup");
    if (startup) startup.hidden = true;
    openInitialRoute();
  }
  prepareOffline();
  const resizeObserver = new ResizeObserver(() => {
    resizeGame();
    resize(listenField);
    if (session?.mode !== "gioca" || session.paused !== null) render();
  });
  resizeObserver.observe(gameField.canvas);
  resizeObserver.observe($("pads"));
  resizeObserver.observe(listenField.canvas);
})();
