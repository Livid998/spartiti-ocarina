"use strict";

const OcarinaHeroCoverArt = (() => {
  const illustrated = new Set([
    "al-chiaro-di-luna-i-movimento", "amazing-grace-new-britain", "arirang", "can-can-galop-infernal", "canone-in-re",
    "carefree", "charleston", "danza-della-fata-confetto", "danza-ungherese-n-5", "drunken-sailor", "eine-kleine-nachtmusik-i-movimento",
    "el-choclo", "grace-and-beauty", "guglielmo-tell-finale-dellouverture", "habanera-da-carmen", "il-banchetto-del-vulcano",
    "il-cigno", "il-richiamo-del-vento", "il-valzer-della-principessa", "invenzione-n-1-bwv-772", "la-ballata-delle-sette-terre",
    "la-cavalcata-delleroe-oltre-lorizzonte", "la-commedia-delle-maschere", "la-danza-tarantella-napoletana", "la-donna-e-mobile",
    "la-paloma", "loceano-infinito", "monkeys-spinning-monkeys", "nellantro-del-re-della-montagna", "oltre-le-vele",
    "preludio-della-suite-i-bwv-1007", "sakura-sakura", "santa-lucia", "shchedryk-carol-of-the-bells", "sneaky-snitch", "sonatina-op-36-n-1",
    "tamburi-del-mercato", "the-easy-winners", "the-irish-washerwoman", "the-ragtime-dance", "the-skye-boat-song", "tico-tico-no-fuba",
    "torna-a-surriento", "when-the-saints-go-marching-in",
  ]);
  const chapterEmblems = new Map([
    ["stage-1-level-24", "deserto"], ["hiraeth", "passo"],
    ["the-great-sea", "notturno"], ["the-long-dark", "castello"],
  ]);
  const path = id => "assets/polish/covers/" + id + ".webp";
  const personal = (id = "") => "assets/polish/personali/" +
    ((id.startsWith("midi-") || id.startsWith("import-")) ? "midi" : id.startsWith("qr-") ? "qr" : "personale") + ".webp";

  return {
    find: id => illustrated.has(id) ? path(id)
      : chapterEmblems.has(id) ? "assets/kit/locations/" + chapterEmblems.get(id) + ".webp" : null,
    personal,
    paths: [...[...illustrated].map(path), ...["personale", "midi", "qr"].map(key => "assets/polish/personali/" + key + ".webp")],
  };
})();
