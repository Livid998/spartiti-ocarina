"use strict";

const OcarinaHeroProfileReset = (() => {
  const key = "ocarinaHero.profileGeneration.v1";
  const profileKey = "ocarinaHero.profile.v1";
  const campaignKey = "ocarinaHero.bardboundCampaign.v1";
  const rewardsKey = "ocarinaHero.bardboundRewards.v1";
  const editionsKey = "ocarinaHero.editions.v1";
  const removed = Object.freeze([
    profileKey, campaignKey, rewardsKey, "bardbound.story.v1",
    "ocarinaHero.records.v1", "ocarinaHero.records.v2", "ocarinaHero.records.v3",
    "ocarinaHero.courseStart.v1", "ocarinaHero.legacyHarp.v1", "ocarinaHero.workshop.v1", "ocarinaHero.arrangements.v1",
    "ocarinaHero.concerts.v1", "ocarinaHero.phraseGoals.v1", "ocarinaHero.phraseRecords.v1",
    "ocarinaHero.groupRoleRecords.v1", "ocarinaHero.groupConcerts.v1",
  ]);

  function local() {
    try { return globalThis.localStorage; } catch { return undefined; }
  }

  function marker(raw) {
    try {
      const value = JSON.parse(raw);
      return typeof value?.id === "string" && typeof value.pending === "boolean" ? value : null;
    } catch { return null; }
  }

  function current(storage) {
    try { return marker(storage?.getItem(key)); } catch { return null; }
  }

  function generation(storage = local()) {
    return current(storage)?.id ?? null;
  }

  function isCurrent(id, storage = local()) {
    const active = current(storage);
    return !active?.pending && (active?.id ?? null) === id;
  }

  function editionPreferences(raw) {
    try {
      const saved = JSON.parse(raw);
      if (Array.isArray(saved?.choices)) return saved.choices;
    } catch {}
    return [];
  }

  function write(storage, name, value) {
    if (value === null) storage.removeItem(name);
    else storage.setItem(name, value);
  }

  function clearProgress(storage, id) {
    const previousMarker = storage.getItem(key);
    const editions = JSON.stringify({ choices: editionPreferences(storage.getItem(editionsKey)), unlocked: [] });
    const planned = [...removed.map(name => [name, null]), [editionsKey, editions], ["ocarinaHero.bardboundLegacyAccess.v1", "0"]];
    const previousValues = planned.map(([name, value]) => ({ name, value, previous: storage.getItem(name) }));
    const changed = [];

    try {
      // Stale pages can detect a reset before they try writing cached progress.
      storage.setItem(key, JSON.stringify({ id, pending: true }));
      for (const entry of previousValues) {
        if (entry.previous === entry.value) continue;
        write(storage, entry.name, entry.value);
        changed.push(entry);
      }
      storage.setItem(key, JSON.stringify({ id, pending: false }));
      return { ok: true, id };
    } catch {
      let rolledBack = true;
      for (const { name, previous } of changed.reverse()) {
        try { write(storage, name, previous); } catch { rolledBack = false; }
      }
      if (rolledBack) {
        try { write(storage, key, previousMarker); } catch { rolledBack = false; }
      }
      return { ok: false, reason: rolledBack ? "storage" : "pending" };
    }
  }

  async function coordinate(locks, work) {
    const order = [key, campaignKey, profileKey, rewardsKey];
    try {
      const run = (index) => index === order.length || !locks?.request ? work() : locks.request(order[index], () => run(index + 1));
      return await run(0);
    } catch { return { ok: false, reason: "storage" }; }
  }

  function reset({ storage = local(), locks = globalThis.navigator?.locks, expected = generation(storage) } = {}) {
    return coordinate(locks, () => {
      const active = current(storage);
      if ((active?.id ?? null) !== expected) return { ok: false, reason: "stale" };
      const id = active?.pending ? active.id : globalThis.crypto?.randomUUID?.() ?? `${Date.now()}-${Math.random()}`;
      return clearProgress(storage, id);
    });
  }

  function recover({ storage = local(), locks = globalThis.navigator?.locks } = {}) {
    if (!current(storage)?.pending) return Promise.resolve({ ok: true, recovered: false });
    return coordinate(locks, () => {
      const active = current(storage);
      if (!active?.pending) return { ok: true, recovered: false };
      const outcome = clearProgress(storage, active.id);
      return { ...outcome, recovered: outcome.ok };
    });
  }

  function reloadToStart(view = window) {
    const address = new URL(view.location.href);
    address.hash = "percorso";
    view.history.replaceState(null, "", address.href);
    view.location.reload();
  }

  return { key, generation, isCurrent, isCommitted: value => marker(value)?.pending === false, reset, recover, reloadToStart };
})();

if (typeof module === "object") module.exports = OcarinaHeroProfileReset;
