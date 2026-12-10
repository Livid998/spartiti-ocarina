"use strict";

const BardboundRewards = (() => {
  const key = "ocarinaHero.bardboundRewards.v1";
  const families = ["ocarina", "arpa", "fisarmonica", "tamburo", "clavicembalo", "violoncello", "pianoforte"];
  const playKinds = ["solo", "ensemble", "group"];
  const roles = ["melodia", "risposta"];
  const maximumPerformances = 6_000;
  const maximumSaveLength = 1_000_000;
  const syncopated = new Set(["the-entertainer", "when-the-saints-go-marching-in", "maple-leaf-rag",
    "solace-joplin", "the-easy-winners", "grace-and-beauty", "the-ragtime-dance"]);
  const travel = new Set(["il-richiamo-del-vento", "loceano-infinito"]);
  const defaultFreeGroups = ["lanterna-lago", "martino", "greensleeves"];

  const levelRows = [
    ["au-clair", "Au clair de la lune", 2, true],
    ["auld-lang-syne", "Auld Lang Syne", 2, true],
    ["mattino", "Il mattino", 3, true],
    ["monkeys-spinning-monkeys", "Monkeys Spinning Monkeys", 3],
    ["vento-rovine", "Vento tra le rovine", 5, true],
    ["a-kind-of-hope", "A Kind Of Hope", 5, true],
    ["eine-kleine-nachtmusik-i-movimento", "Eine kleine Nachtmusik (I movimento)", 7],
    ["primavera-korogu", "Primavera nel bosco antico", 7, true],
    ["marcia-turca", "Marcia turca", 9, true],
    ["the-ragtime-dance", "The Ragtime Dance", 9],
    ["sonata-n5", "Sonata n. 5", 12, true],
    ["primavera-vivaldi", "La primavera", 12, true],
  ];
  const shopRows = [
    ["pioggia", "Pioggia sulle torri", 5, true],
    ["grace-and-beauty", "Grace and Beauty", 5],
    ["la-donna-e-mobile", "La donna è mobile", 5],
    ["pavane-faure", "Pavane", 6, true],
    ["sentiero-del-mare", "Sentiero del mare", 6, true],
    ["solace-joplin", "Solace", 6, true],
    ["the-easy-winners", "The Easy Winners", 6],
    ["the-irish-washerwoman", "The Irish Washerwoman", 6],
    ["arabesque-debussy", "Arabesque n. 1", 8, true],
    ["maple-leaf-rag", "Maple Leaf Rag", 8, true],
  ];

  function requirement(label, value, objective) {
    return { label, current: Math.min(value, objective), objective };
  }

  function countDistinct(rows, predicate) {
    return new Set(rows.filter(predicate).map(({ song }) => song)).size;
  }

  function withStars({ performances }, predicate, stars) {
    return countDistinct(performances, (entry) => entry.stars >= stars && predicate(entry));
  }

  function soloFamily(evidence, family, stars) {
    return withStars(evidence, (row) => row.kind === "solo" && row.family === family, stars);
  }

  function freeGroupRoles({ performances, freeGroupSongs }) {
    const rolesBySong = new Map();
    for (const { song, role, kind } of performances) {
      if (kind !== "group" || !freeGroupSongs.has(song)) continue;
      if (!rolesBySong.has(song)) rolesBySong.set(song, new Set());
      rolesBySong.get(song).add(role);
    }
    return Math.max(0, ...[...rolesBySong.values()].map(({ size }) => size));
  }

  const questRows = [
    ["amazing-grace-new-britain", "Amazing Grace (New Britain)", "Ottieni una stella in due solisti distinti per arpa.",
      (data) => [requirement("Solisti per arpa", soloFamily(data, "arpa", 1), 2)], false, ["corde-del-vento", "gymnopedie-1"]],
    ["tico-tico-no-fuba", "Tico-Tico no Fubá", "Riesci a cambiare strumento in due Ensemble distinti e porta a termine entrambi.",
      ({ performances }) => [requirement("Ensemble con cambio riuscito",
        countDistinct(performances, (row) => row.kind === "ensemble" && row.successfulSwitch), 2)],
      false, ["lanterna-lago", "sakura-sakura"]],
    ["charleston", "Charleston", "Ottieni una stella in due solisti distinti con sincopi.",
      (data) => [requirement("Solisti con sincopi", withStars(data, ({ kind, song }) => kind === "solo" && syncopated.has(song), 1), 2)],
      false, ["the-entertainer", "when-the-saints-go-marching-in"]],
    ["sicilienne-faure", "Sicilienne", "Ottieni una stella in due brani distinti in 6/8.",
      (data) => [requirement("Brani in 6/8", withStars(data, ({ kind, meter }) =>
        kind !== "group" && meter?.[0] === 6 && meter[1] === 8, 1), 2)],
      true, ["loceano-infinito", "la-danza-tarantella-napoletana"]],
    ["danza-dei-korogu", "La danza delle fronde", "Completa Melodia e Risposta dello stesso brano gratuito in modalità In gruppo.",
      (data) => [requirement("Ruoli completati nello stesso brano", freeGroupRoles(data), 2)], true, ["lanterna-lago"]],
    ["estate-gerudo", "Il sole d’Oriente", "Ottieni una stella in due solisti distinti al tamburo.",
      (data) => [requirement("Solisti al tamburo", soloFamily(data, "tamburo", 1), 2)], true, ["girotondo", "drunken-sailor"]],
    ["guglielmo-tell-finale-dellouverture", "Guglielmo Tell (finale dell’ouverture)",
      "Ottieni una medaglia nel Deserto e completa una frase dorata al tamburo.",
      ({ chapters, performances }) => [
        requirement("Medaglia nel Deserto", Number((chapters.get("deserto")?.medal ?? 0) > 0), 1),
        requirement("Frase dorata al tamburo", Number(performances.some(({ goldenTamburo }) => goldenTamburo)), 1),
      ], false, ["tamburi-del-mercato"]],
    ["oltre-le-vele", "Oltre le vele", "Concludi l’Esibizione del Lago e ottieni una stella su un brano di viaggio.",
      (data) => [requirement("Esibizione del Lago", Number(data.chapters.get("lago")?.complete === true), 1),
        requirement("Brano di viaggio", withStars(data, ({ kind, song }) => kind === "solo" && travel.has(song), 1), 1)],
      false, [...travel]],
  ];
  const trophyRows = [
    ["can-can-galop-infernal", "Can-can (Galop infernal)", "Ottieni un oro o due argenti in Concerti distinti a scaletta fissa.",
      ({ concerts }) => {
        const medals = [...concerts.values()];
        const gold = medals.some((medal) => medal === 3);
        const silver = medals.filter((medal) => medal >= 2).length;
        return [requirement(gold ? "Oro in un Concerto" : "Medaglie d’argento o d’oro", gold ? 1 : silver, gold ? 1 : 2)];
      }],
    ["rondo-all-hyruliana", "Rondò dei tre venti", "Ottieni due stelle in tre Ensemble distinti.",
      (data) => [requirement("Ensemble con due stelle", withStars(data, (row) => row.kind === "ensemble", 2), 3)], true],
    ["nellantro-del-re-della-montagna", "Nell’antro del re della montagna", "Ottieni almeno argento in tre Esibizioni di tappa.",
      ({ chapters }) => [requirement("Esibizioni con argento", [...chapters.values()].filter(({ medal }) => medal >= 2).length, 3)]],
    ["danza-ungherese-n-5", "Danza ungherese n. 5", "Ottieni due stelle in tre solisti distinti per fisarmonica.",
      (data) => [requirement("Solisti per fisarmonica", soloFamily(data, "fisarmonica", 2), 3)],
      false, ["valzer-di-vetro", "torna-a-surriento", "santa-lucia"]],
  ];

  const achievementRows = [...questRows, ...trophyRows];
  const checks = new Map(achievementRows.map(([song, , , count]) => [song, count]));
  const rules = Object.freeze([
    ...levelRows.map(([song, title, level, legacy = false]) => ({ song, title, type: "level", level, legacy })),
    ...shopRows.map(([song, title, price, legacy = false]) => ({ song, title, type: "shop", price, legacy })),
    ...[...questRows.map((row) => [row, "quest"]), ...trophyRows.map((row) => [row, "trophy"])]
      .map(([[song, title, details, , legacy = false, examples = []], type]) =>
        ({ song, title, type, details, legacy, examples: Object.freeze(examples) })),
  ].map(Object.freeze));
  const shopSongs = new Set(shopRows.map(([song]) => song));
  const purchaseId = (song) => shopSongs.has(song) ? "brano-" + song : null;
  const prices = Object.freeze(Object.fromEntries(shopRows.map(([song, , price]) => [purchaseId(song), price])));
  const known = (value) => typeof value === "string" && /^[a-z0-9][a-z0-9._-]{0,159}$/i.test(value);
  const object = (value) => value !== null && typeof value === "object" && !Array.isArray(value);
  const integer = (value, min, max = Number.MAX_SAFE_INTEGER) => Number.isSafeInteger(value) && value >= min && value <= max;

  function performance(value) {
    if (!object(value) || !known(value.song) || !known(value.edition) || !playKinds.includes(value.kind) ||
        !integer(value.stars, 0, 3) || value.full === false || (value.family != null && !families.includes(value.family)) ||
        (value.kind === "group" && !roles.includes(value.role)) || (value.revision != null && !known(value.revision))) return null;
    const { song, edition, kind, family, stars, role, revision, successfulSwitch, goldenTamburo, qualifyingSolo } = value;
    const meter = Array.isArray(value.meter) && value.meter.length === 2 &&
      integer(value.meter[0], 1, 24) && [1, 2, 4, 8, 16, 32].includes(value.meter[1]) ? [...value.meter] : undefined;
    return { song, edition, kind, stars, ...(family ? { family } : {}), ...(kind === "group" ? { role } : {}),
      ...(revision ? { revision } : {}), ...(meter ? { meter } : {}),
      ...(kind === "solo" && qualifyingSolo === true ? { qualifyingSolo: true } : {}),
      ...(kind === "ensemble" && successfulSwitch === true ? { successfulSwitch: true } : {}),
      ...(goldenTamburo === true ? { goldenTamburo: true } : {}) };
  }

  function factKey(row) {
    return [row.song, row.edition, row.kind, row.family, row.role, row.revision].join("/");
  }

  function combinePerformances(left, right) {
    const byKey = new Map(left.map((entry) => [factKey(entry), entry]));
    for (const candidate of right) {
      const key = factKey(candidate);
      const previous = byKey.get(key);
      if (!previous) byKey.set(key, candidate);
      else byKey.set(key, { ...previous, ...candidate, stars: Math.max(previous.stars, candidate.stars) });
    }
    return [...byKey.values()];
  }

  function emptySnapshot() {
    return { version: 1, performances: [], earned: [] };
  }

  function validateSnapshot(value) {
    if (!object(value) || value.version !== 1 || !Array.isArray(value.performances) ||
        value.performances.length > maximumPerformances || !Array.isArray(value.earned) ||
        value.earned.length > checks.size) return null;
    const performances = value.performances.map(performance);
    const earned = [...new Set(value.earned)];
    if (performances.includes(null) || earned.some((song) => !checks.has(song))) return null;
    const snapshot = { version: 1, performances: combinePerformances([], performances), earned };
    return JSON.stringify(snapshot).length > maximumSaveLength ? null : snapshot;
  }

  function mergeSnapshots(left, right) {
    const local = validateSnapshot(left);
    const incoming = validateSnapshot(right);
    if (!local || !incoming) return null;
    return validateSnapshot({ version: 1, performances: combinePerformances(local.performances, incoming.performances),
      earned: [...new Set([...local.earned, ...incoming.earned])] });
  }

  function recordPerformance(current, row) {
    const snapshot = validateSnapshot(current);
    const entry = performance(row);
    return snapshot && entry ? mergeSnapshots(snapshot, { ...emptySnapshot(), performances: [entry] }) : null;
  }

  function award(current, evaluation) {
    const snapshot = validateSnapshot(current);
    if (!snapshot || !evaluation?.bySong) return null;
    const earned = [...checks.keys()].filter((song) => evaluation.bySong.get(song)?.completed);
    return validateSnapshot({ ...snapshot, earned: [...new Set([...snapshot.earned, ...earned])] });
  }

  function chapterResults(rows) {
    const output = new Map();
    for (const row of rows) {
      if (!known(row?.id) || !integer(row.medal, 0, 3)) continue;
      const previous = output.get(row.id);
      output.set(row.id, { complete: row.complete === true || previous?.complete === true || row.medal > 0,
        medal: Math.max(row.medal, previous?.medal ?? 0) });
    }
    return output;
  }

  function concertMedals(rows) {
    const output = new Map();
    for (const row of rows) {
      if (!known(row?.id) || !integer(row.medal, 0, 3)) continue;
      output.set(row.id, Math.max(row.medal, output.get(row.id) ?? 0));
    }
    return output;
  }

  function evaluate({ level = 1, balance = 0, purchases = [], legacyAccess = [], chapters = [], concerts = [],
    performances = [], snapshot, freeGroupSongs = defaultFreeGroups } = {}) {
    const saved = validateSnapshot(snapshot) ?? emptySnapshot();
    const purchased = new Set(purchases);
    const inherited = new Set(legacyAccess === true ? [] : legacyAccess);
    const earned = new Set(saved.earned);
    const evidence = { performances: combinePerformances(saved.performances, performances.map(performance).filter(Boolean)),
      chapters: chapterResults(chapters), concerts: concertMedals(concerts), freeGroupSongs: new Set(freeGroupSongs) };
    const bySong = new Map();
    for (const rule of rules) {
      const legacy = inherited.has(rule.song) || (legacyAccess === true && rule.legacy);
      if (rule.type === "level") {
        const completed = level >= rule.level;
        bySong.set(rule.song, { ...rule, details: "Raggiungi il livello " + rule.level + ".",
          unlocked: legacy || completed, completed, ready: completed, progress: [] });
      } else if (rule.type === "shop") {
        const completed = purchased.has(purchaseId(rule.song));
        const unlocked = legacy || completed;
        bySong.set(rule.song, { ...rule, purchaseId: purchaseId(rule.song), details: rule.price + " gettoni",
          unlocked, completed, ready: !unlocked && balance >= rule.price, progress: [] });
      } else {
        const selfExcluded = { ...evidence, performances: evidence.performances.filter((row) => row.song !== rule.song) };
        const progress = checks.get(rule.song)(selfExcluded);
        const completed = progress.every(({ current, objective }) => current >= objective);
        const unlocked = legacy || earned.has(rule.song) || completed;
        bySong.set(rule.song, { ...rule, unlocked, completed, ready: completed, progress });
      }
    }
    return { bySong,
      quests: [...bySong.values()].filter((entry) => entry.type === "quest"),
      trophies: [...bySong.values()].filter((entry) => entry.type === "trophy") };
  }

  return { rules, prices, key, purchaseId, evaluate, emptySnapshot, validateSnapshot, mergeSnapshots, recordPerformance, award };
})();

if (typeof module === "object") module.exports = BardboundRewards;
