"use strict";

const OcarinaHeroGroupProgress = (() => {
  const keys = Object.freeze({
    records: "ocarinaHero.groupRoleRecords.v1",
    concerts: "ocarinaHero.groupConcerts.v1",
    takes: "ocarinaHero.groupTakes.v1",
  });
  const roles = ["melodia", "risposta"];
  const levels = ["facile", "normale", "esperto"];
  const families = ["ocarina", "arpa", "fisarmonica", "tamburo", "clavicembalo", "violoncello", "pianoforte"];
  const medals = ["Concerto completato", "Bronzo", "Argento", "Oro"];
  const maxRecords = 6000;
  const maxConcerts = 32;
  const maxTakes = 24;
  const maxTakeNotes = 12000;
  const maxTakeLength = 30 * 60;
  const maxTakeCharacters = 1000000;
  const maxRecordCharacters = 1000000;
  const maxConcertCharacters = 140000;

  const object = (value) => value !== null && typeof value === "object" && !Array.isArray(value);
  const slug = (value) => typeof value === "string" && /^[a-z0-9][a-z0-9._-]{0,159}$/i.test(value);
  const number = (value, min, max) => Number.isFinite(value) && value >= min && value <= max;
  const integer = (value, min, max = Number.MAX_SAFE_INTEGER) => Number.isSafeInteger(value) && number(value, min, max);
  const milliseconds = (value) => Math.round(value * 1000) / 1000;
  const copy = (value) => value === null ? null : JSON.parse(JSON.stringify(value));
  const equal = (left, right) => JSON.stringify(left) === JSON.stringify(right);
  const failure = (reason, fields) => ({ ok: false, reason, ...fields });

  function reference(value) {
    if (!object(value) || !slug(value.song) || !roles.includes(value.role) || !slug(value.version) ||
        !levels.includes(value.level) || !number(value.speed, .5, 1.15)) return null;
    return { song: value.song, role: value.role, version: value.version, level: value.level, speed: milliseconds(value.speed) };
  }

  function result(value) {
    if (!object(value) || !integer(value.stars, 0, 3) || !integer(value.score, 0, 1000000000) ||
        (value.coverage != null && !number(value.coverage, 0, 100)) ||
        (value.accuracy != null && !number(value.accuracy, 0, 100)) ||
        (value.bestCombo != null && !integer(value.bestCombo, 0, maxTakeNotes))) return null;
    return { stars: value.stars, score: value.score, coverage: value.coverage ?? 0, accuracy: value.accuracy ?? 0,
      ...(value.bestCombo == null ? {} : { bestCombo: value.bestCombo }) };
  }

  function recordKey(entry) {
    return [entry.song, entry.role, entry.version, entry.level].join("/");
  }

  function bestRecord(candidate, previous) {
    return !previous || (candidate.stars - previous.stars || candidate.score - previous.score ||
      candidate.speed - previous.speed) > 0;
  }

  function checkedRows(values, limit, validate, key) {
    if (!Array.isArray(values) || values.length > limit) return null;
    const seen = new Set();
    const rows = [];
    for (const value of values) {
      const row = validate(value);
      if (!row || seen.has(key(row))) return null;
      seen.add(key(row));
      rows.push(row);
    }
    return rows;
  }

  function parseRecords(saved) {
    const rows = checkedRows(saved.records, maxRecords, (entry) => {
      const ref = reference(entry);
      const stats = result(entry);
      return ref && stats ? { ...ref, ...stats } : null;
    }, recordKey);
    return rows ? { version: 1, records: rows } : null;
  }

  function matches(value, filter) {
    return Object.entries(filter).every(([key, expected]) => expected === undefined || value[key] === expected);
  }

  function legResult(value, leg) {
    const stats = result(value);
    const constraints = value && Object.fromEntries(Object.keys(leg).map((field) => [field, value[field]]));
    if (!stats || !matches(leg, constraints)) return null;
    return { ...leg, ...stats };
  }

  function checkedProgress(value) {
    if (!object(value) || !slug(value.id) || !slug(value.program) || !integer(value.updatedAt, 0) ||
        !Array.isArray(value.legs) || value.legs.length !== 3 ||
        !Array.isArray(value.results) || value.results.length > 3) return null;
    const legs = value.legs.map(reference);
    if (legs.includes(null)) return null;
    const results = value.results.map((entry, index) => legResult(entry, legs[index]));
    return results.includes(null) ? null : { id: value.id, program: value.program, legs, results, updatedAt: value.updatedAt };
  }

  function completedProgress(value) {
    const progress = checkedProgress(value);
    return progress?.results.length === 3 ? progress : null;
  }

  function parseConcerts(saved) {
    const progress = saved.progress === null ? null : checkedProgress(saved.progress);
    const alternate = saved.alternate == null ? null : checkedProgress(saved.alternate);
    const last = saved.last === null ? null : completedProgress(saved.last);
    const best = checkedRows(saved.best, maxConcerts, completedProgress, (entry) => entry.program);
    if ((saved.progress !== null && (!progress || progress.results.length === 3)) ||
        (saved.alternate != null && (!alternate || alternate.results.length === 3)) ||
        (saved.last !== null && !last) || !best) return null;
    const attempts = [progress, alternate, last, ...best].filter(Boolean);
    const byId = new Map();
    for (const attempt of attempts) {
      const previous = byId.get(attempt.id);
      if (previous && (previous.results.length !== 3 || attempt.results.length !== 3 || !compatible(previous, attempt))) {
        return null;
      }
      byId.set(attempt.id, attempt);
    }
    return { version: 1, progress, alternate, best, last };
  }

  function concertSummary(progress) {
    if (!progress) return null;
    const { id, program, results, updatedAt } = progress;
    const total = (key) => results.reduce((sum, entry) => sum + entry[key], 0);
    const stars = total("stars");
    const atLeast = (minimum) => results.every((entry) => entry.stars >= minimum);
    const medal = stars >= 8 && atLeast(2) ? 3 : stars >= 5 && atLeast(1) ? 2 : atLeast(1) ? 1 : 0;
    return { id, program, stars, medal, label: medals[medal], score: total("score"),
      coverage: Math.floor(total("coverage") / 3), accuracy: Math.floor(total("accuracy") / 3), updatedAt };
  }

  function betterConcert(candidate, previous) {
    if (!candidate) return false;
    if (!previous) return true;
    return (candidate.medal - previous.medal || candidate.stars - previous.stars || candidate.score - previous.score) > 0;
  }

  function compatible(left, right) {
    const common = Math.min(left.results.length, right.results.length);
    return left.program === right.program && equal(left.legs, right.legs) &&
      equal(left.results.slice(0, common), right.results.slice(0, common));
  }

  function checkedTake(value) {
    const ref = reference(value);
    if (!ref || !slug(value.id) || !integer(value.createdAt, 0) ||
        !number(value.duration, .001, maxTakeLength) ||
        (value.name != null && (typeof value.name !== "string" || value.name.length > 100)) ||
        (value.timbre != null && !slug(value.timbre)) ||
        !Array.isArray(value.events) || !value.events.length || value.events.length > maxTakeNotes) return null;
    const duration = milliseconds(value.duration);
    const events = [];
    for (const event of value.events) {
      if (!object(event) || !integer(event.pitch, 0, 127) || !number(event.start, 0, value.duration) ||
          !number(event.end, event.start, value.duration + .001) || event.end <= event.start ||
          (event.family != null && !families.includes(event.family)) ||
          (event.timbre != null && !slug(event.timbre)) ||
          (event.pulse != null && typeof event.pulse !== "boolean")) return null;
      const start = Math.min(duration - .001, milliseconds(event.start));
      const end = Math.min(duration, Math.max(start + .001, milliseconds(event.end)));
      events.push({ pitch: event.pitch, start: milliseconds(start), end: milliseconds(end),
        ...(event.family == null ? {} : { family: event.family }),
        ...(event.timbre == null ? {} : { timbre: event.timbre }),
        ...(event.pulse === true ? { pulse: true } : {}) });
    }
    events.sort((left, right) => left.start - right.start);
    return { ...ref, id: value.id, createdAt: value.createdAt, name: value.name?.trim() || "", duration, events,
      ...(value.timbre == null ? {} : { timbre: value.timbre }) };
  }

  function parseTakes(saved) {
    const rows = checkedRows(saved.takes, maxTakes, checkedTake, (take) => take.id);
    return rows ? { version: 1, takes: rows } : null;
  }

  function emptyConcerts() {
    return { version: 1, progress: null, alternate: null, best: [], last: null };
  }

  function validateSnapshot(value) {
    if (!object(value) || value.version !== 1 || !object(value.concerts) || value.concerts.version !== 1) return null;
    const records = parseRecords(value);
    const concerts = parseConcerts(value.concerts);
    const takes = parseTakes(value);
    return records && concerts && takes ? { version: 1, records: records.records, concerts, takes: takes.takes } : null;
  }

  function readSnapshot(storage = localStorageIfAvailable()) {
    if (!storage) return null;
    function stored(storageKey, empty, parse, limit) {
      const raw = storage.getItem(storageKey);
      if (raw === null) return empty;
      if (typeof raw !== "string" || raw.length > limit) return null;
      const value = JSON.parse(raw);
      return value?.version === 1 ? parse(value) : null;
    }
    try {
      const records = stored(keys.records, { records: [] }, parseRecords, maxRecordCharacters);
      const concerts = stored(keys.concerts, emptyConcerts(), parseConcerts, maxConcertCharacters);
      const takes = stored(keys.takes, { takes: [] }, parseTakes, maxTakeCharacters);
      return records && concerts && takes ? { version: 1, records: records.records, concerts, takes: takes.takes } : null;
    } catch { return null; }
  }

  function encodeSnapshot(snapshot) {
    const rows = [
      [keys.records, JSON.stringify({ version: 1, records: snapshot.records }), maxRecordCharacters],
      [keys.concerts, JSON.stringify(snapshot.concerts), maxConcertCharacters],
      [keys.takes, JSON.stringify({ version: 1, takes: snapshot.takes }), maxTakeCharacters],
    ];
    return rows.some(([, value, limit]) => value.length > limit) ? null : rows.map(([storageKey, value]) => [storageKey, value]);
  }

  function storageEntries(value) {
    const snapshot = validateSnapshot(value);
    return snapshot ? encodeSnapshot(snapshot) : null;
  }

  function mergeConcertSnapshots(current, backup, skipped) {
    const localAttempts = [current.progress, current.alternate, current.last, ...current.best].filter(Boolean);
    function verified(incoming) {
      if (!incoming) return null;
      const local = localAttempts.find((run) => run.id === incoming.id);
      if (!local || compatible(local, incoming)) return incoming;
      skipped.push(incoming.id);
      return null;
    }
    const incomingLast = verified(backup.last);
    const incomingBest = backup.best.map(verified).filter(Boolean);
    const best = new Map(current.best.map((run) => [run.program, run]));
    for (const run of [incomingLast, ...incomingBest].filter(Boolean)) {
      if (betterConcert(concertSummary(run), concertSummary(best.get(run.program)))) best.set(run.program, run);
    }
    const last = incomingLast && (!current.last || incomingLast.updatedAt > current.last.updatedAt) ? incomingLast : current.last;
    const completed = [current.last, ...current.best, incomingLast, ...incomingBest].filter(Boolean);
    const pending = new Map();
    for (const run of [current.progress, current.alternate, verified(backup.progress), verified(backup.alternate)].filter(Boolean)) {
      if (completed.some((done) => done.id === run.id)) continue;
      const prior = pending.get(run.id);
      if (!prior || run.results.length > prior.results.length) pending.set(run.id, run);
    }
    const [progress = null, alternate = null, ...other] = pending.values();
    skipped.push(...other.map((run) => run.id));
    return { version: 1, progress, alternate, last, best: [...best.values()] };
  }

  function mergeSnapshots(current, backup) {
    const local = validateSnapshot(current);
    const incoming = validateSnapshot(backup);
    if (!local || !incoming) return null;
    const records = new Map(local.records.map((entry) => [recordKey(entry), entry]));
    const takes = new Map(local.takes.map((take) => [take.id, take]));
    const skipped = [];
    for (const record of incoming.records) {
      const id = recordKey(record);
      if (bestRecord(record, records.get(id))) records.set(id, record);
    }
    for (const take of incoming.takes) {
      const existing = takes.get(take.id);
      if (!existing) takes.set(take.id, take);
      else if (!equal(existing, take)) skipped.push(take.id);
    }
    const concerts = mergeConcertSnapshots(local.concerts, incoming.concerts, skipped);
    const snapshot = validateSnapshot({ version: 1, records: [...records.values()], concerts, takes: [...takes.values()] });
    return snapshot && encodeSnapshot(snapshot) ? { snapshot, skipped: [...new Set(skipped)] } : null;
  }

  function localStorageIfAvailable() {
    try { return globalThis.localStorage; } catch { return undefined; }
  }

  function create({ storage = localStorageIfAvailable(), now = Date.now } = {}) {
    let takeSequence = 0;
    const slot = (key, empty, parse, limit) => ({ key, empty, parse, limit, state: empty(), saved: true });
    const roleSlot = slot(keys.records, () => ({ version: 1, records: [] }), parseRecords, maxRecordCharacters);
    const concertSlot = slot(keys.concerts, emptyConcerts, parseConcerts, maxConcertCharacters);
    const takeSlot = slot(keys.takes, () => ({ version: 1, takes: [] }), parseTakes, maxTakeCharacters);

    function read(store) {
      try {
        store.canRead = Boolean(storage);
        if (!store.canRead) return store.state;
        const raw = storage.getItem(store.key);
        if (raw === store.raw) return store.state;
        const usingMemory = store.raw === undefined && raw === null && !store.saved;
        store.raw = raw;
        if (usingMemory) return store.state;
        let parsed = null;
        if (raw === null) parsed = store.empty();
        else if (typeof raw === "string" && raw.length <= store.limit) {
          try {
            const value = JSON.parse(raw);
            if (value?.version === 1) parsed = store.parse(value);
          } catch {}
        }
        store.invalid = parsed === null;
        store.state = parsed ?? store.empty();
        store.saved = !store.invalid;
      } catch {
        store.canRead = false;
      }
      return store.state;
    }

    function commit(store, state) {
      if (store.invalid) return failure("unsupported");
      const raw = JSON.stringify(state);
      if (raw.length > store.limit) return failure("limit");
      let saved = false;
      if (store.canRead) {
        try {
          if (storage.getItem(store.key) !== store.raw) return failure("conflict");
          storage.setItem(store.key, raw);
          store.raw = raw;
          saved = true;
        } catch {}
      }
      store.state = state;
      store.saved = saved;
      return { ok: true, saved };
    }

    function record(song, role, { version, level, speed } = {}) {
      if (!slug(song) || !roles.includes(role)) return null;
      const tempo = speed === undefined ? undefined : milliseconds(speed);
      let best = null;
      for (const entry of read(roleSlot).records) {
        if (entry.song !== song || entry.role !== role || (version !== undefined && entry.version !== version) ||
            (level !== undefined && entry.level !== level) || (tempo !== undefined && entry.speed !== tempo)) continue;
        if (bestRecord(entry, best)) best = entry;
      }
      return copy(best);
    }

    function saveRecord(song, role, value) {
      const ref = reference({ ...value, song, role });
      const stats = result(value);
      if (!ref || !stats) return failure("invalid");
      const state = read(roleSlot);
      if (roleSlot.invalid) return failure("unsupported");
      const entry = { ...ref, ...stats };
      const key = recordKey(entry);
      const index = state.records.findIndex((previous) => recordKey(previous) === key);
      const previous = state.records[index];
      if (!bestRecord(entry, previous)) return { ok: true, saved: roleSlot.saved, improved: false, best: copy(previous) };
      if (index < 0 && state.records.length >= maxRecords) return failure("limit");
      const records = state.records.slice();
      if (index < 0) records.push(entry);
      else records[index] = entry;
      const saved = commit(roleSlot, { ...state, records });
      return saved.ok ? { ...saved, improved: true, best: copy(entry) } : saved;
    }

    function concert() {
      return copy(read(concertSlot).progress);
    }

    function alternateConcert() {
      return copy(read(concertSlot).alternate);
    }

    function bestConcert(program) {
      return concertSummary(read(concertSlot).best.find((entry) => entry.program === program));
    }

    function startConcert(value) {
      const state = read(concertSlot);
      if (concertSlot.invalid) return failure("unsupported");
      const progress = checkedProgress({ ...value, results: [], updatedAt: now() });
      if (!progress || (value.results !== undefined && (!Array.isArray(value.results) || value.results.length))) {
        return failure("invalid");
      }
      if (state.progress) return failure("exists", { progress: copy(state.progress) });
      if ([state.last, state.alternate, ...state.best].some((entry) => entry?.id === progress.id)) return failure("conflict");
      const saved = commit(concertSlot, { ...state, progress });
      return saved.ok ? { ...saved, progress: copy(progress) } : saved;
    }

    function finishLeg(id, index, value) {
      const state = read(concertSlot);
      if (concertSlot.invalid) return failure("unsupported");
      if (!slug(id) || !integer(index, 0, 2)) return failure("invalid");
      const active = state.progress?.id === id ? state.progress : state.last?.id === id ? state.last : null;
      if (!active) return failure("not-found");
      const entry = legResult(value, active.legs[index]);
      if (!entry) return failure("invalid");
      if (index > active.results.length) return failure("conflict");
      const previousBest = concertSummary(state.best.find((entry) => entry.program === active.program));
      if (index < active.results.length) {
        if (!matches(active.results[index], entry)) return failure("conflict");
        return { ok: true, saved: concertSlot.saved, progress: copy(active), best: previousBest, improved: false,
          summary: active.results.length === 3 ? concertSummary(active) : null };
      }
      const progress = { ...active, results: [...active.results, entry], updatedAt: now() };
      const completed = progress.results.length === 3;
      const summary = completed ? concertSummary(progress) : null;
      const improved = completed && betterConcert(summary, previousBest);
      const best = state.best.filter((entry) => !improved || entry.program !== progress.program);
      if (improved && best.length >= maxConcerts) return failure("limit");
      if (improved) best.push(progress);
      const saved = commit(concertSlot, { ...state, progress: completed ? null : progress,
        best, last: completed ? progress : state.last });
      return saved.ok ? { ...saved, progress: copy(progress), summary, best: improved ? summary : previousBest, improved } : saved;
    }

    function discardConcert(id) {
      const state = read(concertSlot);
      if (concertSlot.invalid) return failure("unsupported");
      const slot = state.progress?.id === id ? "progress" : state.alternate?.id === id ? "alternate" : null;
      if (!slot) return failure("not-found");
      const saved = commit(concertSlot, { ...state, [slot]: null });
      return saved.ok ? { ...saved, progress: null } : saved;
    }

    function switchConcert(id) {
      const state = read(concertSlot);
      if (concertSlot.invalid) return failure("unsupported");
      if (!state.alternate || state.alternate.id !== id) return failure("not-found");
      const saved = commit(concertSlot, { ...state, progress: state.alternate, alternate: state.progress });
      return saved.ok ? { ...saved, progress: copy(state.alternate) } : saved;
    }

    function takes({ id, song, role, version, level, speed } = {}) {
      const query = { id, song, role, version, level, speed: speed === undefined ? undefined : milliseconds(speed) };
      const found = read(takeSlot).takes.filter((take) => matches(take, query));
      found.sort((left, right) => right.createdAt - left.createdAt);
      return copy(found);
    }

    function compatibleTakes(value) {
      const ref = reference(value);
      if (!ref) return [];
      return takes({ ...ref, role: roles.find((role) => role !== ref.role) });
    }

    function saveTake(value, { replaceId } = {}) {
      const state = read(takeSlot);
      if (takeSlot.invalid) return failure("unsupported");
      if (!object(value) || (replaceId !== undefined && !slug(replaceId))) return failure("invalid");
      const replaced = replaceId === undefined ? -1 : state.takes.findIndex((take) => take.id === replaceId);
      if (replaceId !== undefined && replaced < 0) return failure("not-found");
      if ((replaced < 0 && state.takes.length >= maxTakes) || value.events?.length > maxTakeNotes) return failure("limit");
      const createdAt = now();
      const id = value.id ?? "take-" + (globalThis.crypto?.randomUUID?.() ?? createdAt.toString(36) + "-" + takeSequence++);
      const take = checkedTake({ ...value, id, createdAt });
      if (!take) return failure("invalid");
      if (state.takes.some((previous, index) => index !== replaced && previous.id === take.id)) return failure("exists");
      const next = state.takes.slice();
      if (replaced < 0) next.push(take);
      else next[replaced] = take;
      const saved = commit(takeSlot, { ...state, takes: next });
      return saved.ok ? { ...saved, take: copy(take) } : saved;
    }

    function deleteTake(id) {
      const state = read(takeSlot);
      if (takeSlot.invalid) return failure("unsupported");
      if (!state.takes.some((take) => take.id === id)) return failure("not-found");
      return commit(takeSlot, { ...state, takes: state.takes.filter((take) => take.id !== id) });
    }

    return { record, saveRecord, concert, alternateConcert, bestConcert, startConcert, finishLeg, discardConcert, switchConcert,
      takes, compatibleTakes, saveTake, deleteTake };
  }

  return { create, keys, readSnapshot, validateSnapshot, mergeSnapshots, storageEntries };
})();

if (typeof module === "object") module.exports = OcarinaHeroGroupProgress;
