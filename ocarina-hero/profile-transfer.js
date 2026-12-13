"use strict";

const OcarinaHeroProfileTransfer = (({ validateConcertProgress, concerts }) => {
  const families = ["ocarina", "arpa", "fisarmonica", "tamburo", "clavicembalo", "violoncello", "pianoforte"];
  const localScoreId = /^(midi|score|edit)-[a-z0-9-]{1,140}$/i;
  const identifier = /^[a-z0-9][a-z0-9._-]{0,159}$/i;
  const levels = ["facile", "normale", "esperto"];
  const adaptiveVariants = ["gesti-v1", "sostegni-v1", "attacchi-v1", "sostegni-v2", "attacchi-v2",
    "sostegni-v2-strumenti-v1", "attacchi-v2-strumenti-v1", "sostegni-v2-strumenti-v2", "attacchi-v2-strumenti-v2",
    "sostegni-v2-strumenti-v3", "attacchi-v2-strumenti-v3", "sostegni-v2-strumenti-v4", "attacchi-v2-strumenti-v4"];
  const variants = ["assistito", "assistito-v2", ...adaptiveVariants];
  const scrollRates = [0.8, 1, 1.25, 1.5];
  const maxSongs = 256;
  const maxNotes = 200000;
  const maxTempoChanges = 20000;

  function check(condition) {
    if (!condition) throw new TypeError("La copia del Diario contiene dati non validi.");
  }

  function plain(value) {
    if (!value || typeof value !== "object") return false;
    const prototype = Object.getPrototypeOf(value);
    return prototype === Object.prototype || prototype === null;
  }

  function number(value, min, max) {
    return Number.isFinite(value) && value >= min && value <= max;
  }

  function integer(value, min, max = Number.MAX_SAFE_INTEGER) {
    return Number.isSafeInteger(value) && number(value, min, max);
  }

  function text(value, limit) {
    return typeof value === "string" && value.length <= limit;
  }

  function slug(value) {
    return typeof value === "string" && identifier.test(value);
  }

  function array(value, limit) {
    check(Array.isArray(value) && value.length <= limit);
    return value;
  }

  function pairs(value, limit, normalize) {
    const keys = new Set();
    return array(value, limit).map((pair) => {
      check(Array.isArray(pair) && pair.length === 2);
      const [key, entry] = normalize(pair);
      check(!keys.has(key));
      keys.add(key);
      return [key, entry];
    });
  }

  function list(value, limit, valid) {
    const items = array(value, limit);
    check(items.every(valid));
    return [...new Set(items)];
  }

  function recordKey(key, legacy) {
    check(text(key, 240));
    if (legacy && slug(key)) return key;
    let fields;
    try { fields = JSON.parse(key); } catch { check(false); }
    check(Array.isArray(fields) && fields.length >= 3 && fields.length <= 6);
    const [id, choice, level, variant] = fields;
    check(slug(id) && typeof choice === "string" && (choice === "arrangement" || /^\d{1,4}$/.test(choice)) &&
      levels.includes(level) && (fields.length === 3 || fields.length === 4 && variants.includes(variant) ||
        fields.length === 5 && variant === "tempo" && number(fields[4], .5, 1.15) ||
        fields.length === 6 && adaptiveVariants.includes(variant) && fields[4] === "tempo" && number(fields[5], .5, 1.15)));
    return JSON.stringify(fields);
  }

  function recordRows(value, legacy = false) {
    return pairs(value, 24000, ([key, entry]) => {
      check(plain(entry) && integer(entry.stars, 0, 3) && integer(entry.score, 0) &&
        number(entry.speed, 0.01, 4) && (entry.bestCombo === undefined || integer(entry.bestCombo, 0)));
      return [recordKey(key, legacy), { stars: entry.stars, score: entry.score, speed: entry.speed,
        ...(entry.bestCombo === undefined ? {} : { bestCombo: entry.bestCombo }) }];
    });
  }

  function url(value) {
    if (!text(value, 2048)) return false;
    try {
      const parsed = new URL(value);
      return ["https:", "http:"].includes(parsed.protocol) && !parsed.username && !parsed.password;
    } catch { return false; }
  }

  function scoreMetadata(value) {
    const metadata = {};
    for (const field of ["source", "license"]) {
      if (url(value[field])) metadata[field] = value[field];
    }
    for (const field of ["attribution", "licenseName", "genre", "category", "palette"]) {
      if (text(value[field], 1024)) metadata[field] = value[field];
    }
    if (value.meter !== undefined) {
      check(Array.isArray(value.meter) && value.meter.length === 2);
      metadata.meter = [...value.meter];
    }
    if (number(value.practiceFrom, 0, 24 * 3600)) metadata.practiceFrom = value.practiceFrom;
    return metadata;
  }

  function scoreLibrary(value, validScore) {
    const ids = new Set();
    let noteCount = 0;
    let tempoCount = 0;
    function tempo(value) {
      const entries = array(value, maxTempoChanges);
      tempoCount += entries.length;
      check(tempoCount <= maxTempoChanges);
      return entries.map((entry) => {
        check(plain(entry) && integer(entry.tick, 0) && integer(entry.microseconds, 1, 6000000000));
        return { tick: entry.tick, microseconds: entry.microseconds };
      });
    }

    return array(value, maxSongs).map((item) => {
      check(plain(item) && typeof item.id === "string" && localScoreId.test(item.id) && !ids.has(item.id));
      ids.add(item.id);
      check(text(item.title, 1024) && text(item.author, 1024) && integer(item.ticksPerBeat, 1, 1000000));
      const score = {
        id: item.id, title: item.title, author: item.author,
        ticksPerBeat: item.ticksPerBeat, tempoChanges: tempo(item.tempoChanges), ...scoreMetadata(item),
        parts: array(item.parts, 128).map((part) => {
          check(plain(part) && text(part.label, 1024));
          const notes = array(part.notes, maxNotes);
          noteCount += notes.length;
          check(noteCount <= maxNotes);
          const track = { label: part.label, ...scoreMetadata(part), notes: notes.map((note) => {
            check(plain(note) && integer(note.pitch, 0, 127) && number(note.start, 0, Number.MAX_SAFE_INTEGER) &&
              number(note.end, 0, Number.MAX_SAFE_INTEGER));
            return { pitch: note.pitch, start: note.start, end: note.end };
          }) };
          if (part.ticksPerBeat !== undefined) {
            check(integer(part.ticksPerBeat, 1, 1000000));
            track.ticksPerBeat = part.ticksPerBeat;
          }
          if (part.tempoChanges !== undefined) track.tempoChanges = tempo(part.tempoChanges);
          if (part.endTick !== undefined) {
            check(number(part.endTick, 1, Number.MAX_SAFE_INTEGER));
            track.endTick = part.endTick;
          }
          return track;
        }),
      };
      if (integer(item.preferredTrack, 0, score.parts.length - 1)) score.preferredTrack = item.preferredTrack;
      if (typeof item.movements === "boolean") score.movements = item.movements;
      check(validScore(score));
      return score;
    });
  }

  function profileState(value) {
    check(plain(value) && value.version === 1 && text(value.name, 28) && integer(value.nameAt, 0));
    return {
      version: 1, name: value.name, nameAt: value.nameAt,
      carriedCoins: integer(value.carriedCoins, 0, 2560) ? value.carriedCoins : 0,
      stars: pairs(value.stars, 512, ([id, count]) => {
        check(slug(id) && integer(count, 1, 3));
        return [id, count];
      }),
      scenes: list(value.scenes, 7, (index) => integer(index, 0, 6)),
      instruments: list(value.instruments, families.length, (family) => families.includes(family)),
      purchases: list(value.purchases, 32, slug),
      milestones: pairs(value.milestones, 64, ([id, count]) => {
        check(slug(id) && integer(count, 1, 100));
        return [id, count];
      }),
    };
  }

  function settings(value, looks) {
    check(plain(value));
    const result = {};
    if (value.audio !== undefined) {
      const { audio } = value;
      check(plain(audio));
      const { ocarina, base, offset, timbre, mixVersion } = audio;
      check(number(ocarina, 0, 1) && number(base, 0, 1) && number(offset, -.25, .25) && families.includes(timbre));
      result.audio = { ocarina, base, offset, timbre, ...(integer(mixVersion, 0, 100) ? { mixVersion } : {}) };
    }
    if (value.looks !== undefined) {
      check(plain(value.looks));
      result.looks = {};
      for (const family of families) {
        const id = value.looks[family];
        if (id === undefined) continue;
        check(slug(id));
        if (!looks || looks[family]?.some((look) => look.id === id)) result.looks[family] = id;
      }
    }
    if (value.courseStart !== undefined) {
      check([0, 1, 2, "0", "1", "2"].includes(value.courseStart));
      result.courseStart = Number(value.courseStart);
    }
    if (value.legacyHarp !== undefined) {
      check([true, false, "0", "1"].includes(value.legacyHarp));
      result.legacyHarp = value.legacyHarp === true || value.legacyHarp === "1";
    }
    if (value.scrollRate !== undefined) {
      check(scrollRates.includes(value.scrollRate));
      result.scrollRate = value.scrollRate;
    }
    if (value.workshop !== undefined) {
      result.workshop = list(value.workshop, 2, (mode) => mode === "ear" || mode === "loop");
    }
    if (value.arrangements !== undefined) {
      const arrangedSongs = ["danza-dei-korogu", "valzer-di-vetro", "lanterna-lago"];
      result.arrangements = list(value.arrangements, arrangedSongs.length, (id) => arrangedSongs.includes(id));
    }
    if (value.editions !== undefined) {
      check(plain(value.editions));
      result.editions = {
        choices: pairs(value.editions.choices, 512, ([source, id]) => {
          check(slug(source) && slug(id));
          return [source, id];
        }),
        unlocked: list(value.editions.unlocked, 512, slug),
      };
    }
    return result;
  }

  function concertResult(value) {
    if (value === null) return null;
    check(plain(value));
    const { medal, stars, score, coverage, accuracy } = value;
    check(integer(medal, 0, 3) && integer(stars, 0, 9) && integer(score, 0) &&
      integer(coverage, 0, 100) && integer(accuracy, 0, 100));
    return { medal, label: ["Concerto completato", "Bronzo", "Argento", "Oro"][medal], stars, score, coverage, accuracy };
  }

  function validate(value, { validScore, looks } = {}) {
    check(plain(value) && value.version === 1 && typeof validScore === "function");
    const result = {
      version: 1,
      records: recordRows(value.records),
      legacyRecords: recordRows(value.legacyRecords, true),
      reducedChartRecords: recordRows(value.reducedChartRecords, true),
      library: scoreLibrary(value.library, validScore),
      settings: settings(value.settings ?? {}, looks),
    };
    if (value.profile !== undefined) result.profile = profileState(value.profile);
    if (value.concert !== undefined) result.concert = concertResult(value.concert);
    if (value.chamberConcert !== undefined) result.chamberConcert = concertResult(value.chamberConcert);
    if (value.concertSummaries !== undefined) {
      check(plain(value.concertSummaries));
      result.concertSummaries = Object.fromEntries(Object.entries(value.concertSummaries).map(([id, summary]) => {
        check(concerts.some((program) => program.id === id) && summary !== null);
        return [id, concertResult(summary)];
      }));
    }
    if (value.concertProgress !== undefined && value.concertProgress !== null) {
      const progress = validateConcertProgress(value.concertProgress);
      check(progress && progress.results.length < progress.legs.length);
      result.concertProgress = progress;
    }
    if (value.goals !== undefined) result.goals = list(value.goals, 128, slug);
    if (value.bardboundCampaign !== undefined && value.bardboundCampaign !== null) {
      const campaign = typeof module === "object" ? require("./bardbound-campaign.js") : BardboundCampaign;
      result.bardboundCampaign = campaign.validateSnapshot(value.bardboundCampaign);
      check(result.bardboundCampaign);
    }
    if (value.group !== undefined && value.group !== null) {
      const group = typeof module === "object" ? require("./group-progress.js") : OcarinaHeroGroupProgress;
      result.group = group.validateSnapshot(value.group);
      check(result.group);
    }
    if (value.bardboundRewards !== undefined && value.bardboundRewards !== null) {
      const rewards = typeof module === "object" ? require("./bardbound-rewards.js") : BardboundRewards;
      result.bardboundRewards = rewards.validateSnapshot(value.bardboundRewards);
      check(result.bardboundRewards);
    }
    if (value.bardboundStory !== undefined && value.bardboundStory !== null) {
      const story = typeof module === "object" ? require("./bardbound-journey.js") : BardboundJourney;
      result.bardboundStory = story.validateStory?.(value.bardboundStory);
      check(result.bardboundStory);
    }
    if (value.bardboundLegacy !== undefined) {
      check(typeof value.bardboundLegacy === "boolean");
      result.bardboundLegacy = value.bardboundLegacy;
    }
    return result;
  }

  return { validate };
})(typeof module === "object" ? require("./performance-events.js") : OcarinaHeroPerformanceEvents);

if (typeof module === "object") module.exports = OcarinaHeroProfileTransfer;
