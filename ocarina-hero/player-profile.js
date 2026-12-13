"use strict";

const OcarinaHeroProfile = ((resetState) => {
  const key = "ocarinaHero.profile.v1";
  const prices = Object.freeze({ brina: 6, "arpa-miele": 9, "arpa-salice": 8, "arpa-corte": 12,
    "fisarmonica-cantastorie": 7, "fisarmonica-festa": 10, "fisarmonica-notturna": 12,
    ...(typeof BardboundRewards === "undefined" ? {} : BardboundRewards.prices) });
  const payouts = [0, 2, 3, 5];
  const experiencePerLevel = 250;
  const optionalInstruments = ["arpa", "fisarmonica", "tamburo", "clavicembalo", "violoncello", "pianoforte"];
  const milestoneRules = {
    "first-concert": { title: "Primo concerto", detail: "Porta a termine una scaletta di tre brani.", coins: 4 },
    "signature-phrase": { title: "Frase caratteristica", detail: "Centra una frase caratteristica.", coins: 2 },
    "workshop-loop": { title: "Suona con te stesso", detail: "Registra un giro e suona la melodia sopra.", coins: 2 },
    "ear-training": { title: "A orecchio", detail: "Riconosci e ripeti una frase ascoltata.", coins: 2 },
  };
  const ranks = [
    { title: "Apprendista", next: "Completa il Bosco per diventare Musicista." },
    { title: "Musicista", next: "Ottieni tre stelle in tre brani o completa la Festa di paese." },
    { title: "Solista", next: "Completa un concerto o la scena Orchestra per diventare Concertista." },
    { title: "Concertista", next: "Completa tutte le scene del Percorso per diventare Maestro." },
    { title: "Maestro", next: "Hai completato tutte le scene del Percorso." },
  ];

  function price(id) {
    return Object.hasOwn(prices, id) ? prices[id] : undefined;
  }

  function nameText(value) {
    if (typeof value !== "string") return "";
    return value.trim().replace(/\s+/g, " ").slice(0, 28).replace(/[\uD800-\uDBFF]$/, "").trimEnd();
  }

  function normalize(value) {
    const raw = value?.version === 1 ? value : {};
    const stars = new Map();
    for (const pair of Array.isArray(raw.stars) ? raw.stars : []) {
      if (!Array.isArray(pair)) continue;
      const [id, count] = pair;
      if (typeof id !== "string" || !id || !Number.isInteger(count) || count < 1 || count > 3) continue;
      stars.set(id, Math.max(stars.get(id) ?? 0, count));
    }
    const milestones = new Map();
    for (const pair of Array.isArray(raw.milestones) ? raw.milestones : []) {
      if (!Array.isArray(pair)) continue;
      const [id, coins] = pair;
      if (!Object.hasOwn(milestoneRules, id) || !Number.isInteger(coins) || coins < 1) continue;
      milestones.set(id, Math.min(milestoneRules[id].coins, Math.max(milestones.get(id) ?? 0, coins)));
    }
    return {
      version: 1,
      name: nameText(raw.name),
      nameAt: Number.isSafeInteger(raw.nameAt) && raw.nameAt > 0 ? raw.nameAt : 0,
      carriedCoins: Number.isSafeInteger(raw.carriedCoins) && raw.carriedCoins >= 0 ? raw.carriedCoins : 0,
      stars: [...stars].sort(),
      scenes: [...new Set(Array.isArray(raw.scenes) ? raw.scenes.filter((index) =>
        Number.isInteger(index) && index >= 0 && index < 7) : [])].sort(),
      instruments: optionalInstruments.filter((instrument) => Array.isArray(raw.instruments) && raw.instruments.includes(instrument)),
      purchases: Object.keys(prices).filter((id) => Array.isArray(raw.purchases) && raw.purchases.includes(id)),
      milestones: [...milestones].sort(),
    };
  }

  function join(left, right) {
    const later = right.nameAt > left.nameAt || (right.nameAt === left.nameAt && right.name > left.name);
    const newerName = right.name && (!left.name || later) ? right : left;
    return normalize({
      version: 1, name: newerName.name, nameAt: newerName.nameAt,
      carriedCoins: Math.max(left.carriedCoins, right.carriedCoins),
      stars: [...left.stars, ...right.stars],
      scenes: [...left.scenes, ...right.scenes],
      instruments: [...left.instruments, ...right.instruments],
      purchases: [...left.purchases, ...right.purchases],
      milestones: [...left.milestones, ...right.milestones],
    });
  }

  function totals(state) {
    const mastered = state.stars.filter(([, count]) => count === 3).length;
    const earned = state.carriedCoins + state.stars.reduce((sum, [, count]) => sum + payouts[count], 0) +
      state.scenes.length * 3 + state.instruments.length * 2 + state.milestones.reduce((sum, [, coins]) => sum + coins, 0);
    const spent = state.purchases.reduce((sum, id) => sum + prices[id], 0);
    const concertComplete = state.milestones.some(([id]) => id === "first-concert");
    const level = state.scenes.length === 7 ? 5 : state.scenes.includes(5) || concertComplete ? 4 :
      mastered >= 3 || state.scenes.includes(2) ? 3 : state.scenes.includes(0) ? 2 : 1;
    const experience = state.stars.reduce((sum, [, count]) => sum + count * 50, 0) +
      state.scenes.length * 150 + state.instruments.length * 100 + state.milestones.length * 75;
    return {
      level, rank: ranks[level - 1].title, next: ranks[level - 1].next,
      experience, experienceLevel: Math.floor(experience / experiencePerLevel) + 1,
      earned, balance: Math.max(0, earned - spent), completed: state.stars.length, mastered, scenes: state.scenes.length,
    };
  }

  function itemId(key) {
    if (typeof key !== "string") return null;
    if (!key.startsWith("[")) return key;
    try { return JSON.parse(key)[0]; } catch { return null; }
  }

  function achievements({ records, legacy = [], stages, songIds, instruments, milestones = [] }) {
    const stars = [];
    for (const source of [records, ...legacy]) {
      for (const [key, record] of source ?? []) {
        const id = itemId(key);
        if (songIds.has(id)) stars.push([songIds.get?.(id) ?? id, record?.stars]);
      }
    }
    return normalize({
      version: 1, stars, instruments: [...(instruments ?? [])],
      scenes: stages.flatMap(({ complete }, index) => complete ? [index] : []),
      milestones: milestones.map(({ id, coins }) => [id, coins]),
    });
  }

  function create({ onChange = () => {}, root = document, storage, locks, songIds } = {}) {
    const element = (id) => root.getElementById(id);
    const getStorage = () => storage ?? localStorage;
    const coordinator = locks ?? (typeof navigator === "object" ? navigator.locks : undefined);
    const owner = root.defaultView;
    const generation = resetState?.generation(storage);
    const currentProfile = () => !resetState || resetState.isCurrent(generation, storage);

    function canonicalize(value) {
      const state = normalize(value);
      if (!songIds) return state;
      const canonical = normalize({ ...state, stars: state.stars.map(([id, stars]) => [songIds.get(id) ?? id, stars]) });
      canonical.carriedCoins += totals(state).earned - totals(canonical).earned;
      return canonical;
    }

    function read() {
      try { return canonicalize(JSON.parse(getStorage().getItem(key) ?? "null")); }
      catch { return normalize(); }
    }

    let state = read();
    let lastMilestones = "";

    function persist(next) {
      if (!currentProfile()) return false;
      try {
        const area = getStorage();
        const encoded = JSON.stringify(next);
        if (area.getItem(key) !== encoded) area.setItem(key, encoded);
        return true;
      } catch {
        return false;
      }
    }

    function accept(next) {
      const changed = JSON.stringify(state) !== JSON.stringify(next);
      state = next;
      render();
      if (changed) onChange();
    }

    function merge(value) {
      if (!currentProfile()) return totals(state);
      const next = join(join(read(), state), canonicalize(value));
      persist(next);
      accept(next);
      return totals(state);
    }

    function update(input) {
      const previous = totals(state);
      const current = merge(achievements(input));
      return {
        earnedDelta: Math.max(0, current.earned - previous.earned),
        rankChanged: current.level > previous.level, rank: current.rank,
      };
    }

    function render() {
      const { experience, experienceLevel, rank, earned, balance, completed, mastered, scenes } = totals(state);
      const levelProgress = experience % experiencePerLevel;
      for (const [id, value] of Object.entries({
        "profile-level": experienceLevel, "profile-rank": rank,
        "profile-xp-label": levelProgress + " / " + experiencePerLevel + " PE",
        "profile-songs": completed, "profile-mastered": mastered, "profile-scenes": scenes,
        "profile-coins": balance, "profile-earned": earned + " guadagnati",
      })) {
        const target = element(id);
        if (target && target.textContent !== String(value)) target.textContent = value;
      }
      const meter = element("profile-xp");
      if (meter) {
        meter.max = experiencePerLevel;
        meter.value = levelProgress;
      }
      const balanceLabel = balance + (balance === 1 ? " gettone" : " gettoni");
      for (const target of root.querySelectorAll("[data-profile-balance]")) {
        if (target.textContent !== balanceLabel) target.textContent = balanceLabel;
      }
      const name = element("profile-name");
      if (name && root.activeElement !== name) name.value = state.name;
      const list = element("profile-milestones");
      if (!list) return;
      const milestones = [
        ["Prima esecuzione", "Ottieni una stella in un brano del repertorio.", completed > 0],
        ["Il sentiero nel Bosco", "Completa tre brani nella prima scena del Percorso.", state.scenes.includes(0)],
        ["Tre partiture padroneggiate", "Ottieni tre stelle in tre brani diversi.", mastered >= 3],
        ["L’arpa nel Lago", "Completa la prova dell’arpa nel Lago.", state.instruments.includes("arpa")],
        ["La fisarmonica alla Festa", "Completa la prova della fisarmonica alla Festa di paese.", state.instruments.includes("fisarmonica")],
        ["Il giro dell’arazzo", "Completa tutte e sette le scene.", scenes === 7],
      ];
      const discovered = new Set(state.milestones.map(([id]) => id));
      for (const [id, { title, detail }] of Object.entries(milestoneRules)) {
        milestones.push([title, detail, discovered.has(id)]);
      }
      const signature = milestones.map(([, , earned]) => Number(earned)).join("");
      if (lastMilestones === signature) return;
      lastMilestones = signature;
      list.replaceChildren(...milestones.map(([title, detail, earned]) => {
        const row = root.createElement("li");
        const label = root.createElement("strong");
        const status = root.createElement("span");
        const instruction = root.createElement("small");
        row.dataset.achieved = String(earned);
        label.textContent = title;
        status.textContent = earned ? "Ottenuto" : "Da ottenere";
        instruction.textContent = detail;
        row.append(label, status, instruction);
        return row;
      }));
    }

    function purchase(id) {
      const cost = price(id);
      if (!currentProfile()) return { ok: false, reason: "storage", balance: totals(state).balance };
      const latest = join(read(), state);
      const { balance } = totals(latest);
      accept(latest);
      if (cost === undefined) return { ok: false, reason: "unavailable", balance };
      if (latest.purchases.includes(id)) return { ok: true, reason: "owned", balance };
      if (balance < cost) return { ok: false, reason: "funds", balance };
      const next = normalize({ ...latest, purchases: [...latest.purchases, id] });
      if (!persist(next)) return { ok: false, reason: "storage", balance };
      accept(next);
      return { ok: true, reason: "bought", balance: balance - cost };
    }

    async function buy(id) {
      if (!coordinator?.request) return purchase(id);
      try { return await coordinator.request(key, () => purchase(id)); }
      catch { return purchase(id); }
    }

    function saveName(value) {
      if (!currentProfile()) return { ok: false, message: "Il profilo è stato riavviato in un’altra scheda." };
      const name = nameText(value);
      if (!name) return { ok: false, message: "Inserisci il nome del protagonista." };
      const latest = join(read(), state);
      const next = name === latest.name ? latest
        : { ...latest, name, nameAt: Math.max(latest.nameAt + 1, Date.now()) };
      if (!persist(next)) return { ok: false, message: "Il nome non è stato salvato. Riprova." };
      accept(next);
      return { ok: true, name };
    }

    async function setName(name) {
      if (!coordinator?.request) return saveName(name);
      try { return await coordinator.request(key, () => saveName(name)); }
      catch { return saveName(name); }
    }

    element("profile-name")?.addEventListener("change", async (event) => {
      const field = event.currentTarget;
      const outcome = await setName(field.value);
      field.value = state.name;
      const status = element("profile-name-status");
      if (status) status.textContent = outcome.ok ? "" : outcome.message;
    });
    owner?.addEventListener("storage", (event) => {
      if (event.key === key) merge();
    });
    render();

    return {
      update, render, buy, price, merge, setName,
      owns: (id) => state.purchases.includes(id),
      totals: () => totals(state),
      snapshot: () => normalize(state),
    };
  }

  return { create, key, price, itemId, mergeSnapshots: (left, right) => join(normalize(left), normalize(right)) };
})(typeof module === "object" ? require("./bardbound-profile-reset.js") :
  typeof OcarinaHeroProfileReset === "undefined" ? null : OcarinaHeroProfileReset);

if (typeof module === "object") module.exports = OcarinaHeroProfile;
