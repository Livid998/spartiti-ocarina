"use strict";

function sampledInstrument(family, id, title, voice, art) {
  return { id, title, voice, timbre: id, sample: true, src: art, shopSrc: art,
    iconSrc: "assets/kit/instruments/" + family + ".webp" };
}

const OcarinaHeroLooks = {
  ocarina: [
    { id: "rame", title: "Rame", src: "assets/ocarina-rame.png", timbre: "ocarina-rame", voice: "Calda e scura" },
    { id: "crepuscolo", title: "Crepuscolo", src: "assets/ocarina-hero.jpg", timbre: "ocarina-crepuscolo", voice: "Morbida e vellutata", scene: true },
    { id: "salvia", title: "Avorio e salvia", src: "assets/ocarina-studio.jpg", timbre: "ocarina-salvia", voice: "Delicata e ariosa", scene: true },
    { id: "primavera", title: "Primavera", src: "assets/covers/primavera-korogu.jpg", timbre: "ocarina-primavera", voice: "Dolce e luminosa", scene: true },
    { id: "ambra", title: "Ambra", src: "assets/covers/estate-gerudo.jpg", timbre: "ocarina-ambra", voice: "Rotonda e risonante", scene: true },
    { id: "granata", title: "Granata", src: "assets/covers/sangue-dei-gerudo.jpg", timbre: "ocarina-granata", voice: "Piena e incisiva", scene: true },
    { id: "foglia", title: "Foglia", src: "assets/ocarina-foglia.webp", timbre: "ocarina-foglia", voice: "Brillante e vivace" },
    { id: "meridiana", title: "Meridiana", src: "assets/ocarina-meridiana.webp", timbre: "ocarina-meridiana", voice: "Limpida con un filo di soffio", reward: "Completa Bosco" },
    { id: "brina", title: "Brina", src: "assets/ocarina-brina.webp", timbre: "ocarina-brina", voice: "Soffice con riflessi argentini" },
    sampledInstrument("ocarina", "ocarina-freepats", "FreePats", "Ocarina acustica", "assets/shop/objects/rame.webp"),
    sampledInstrument("ocarina", "ocarina-vcsl-small", "VCSL · Piccola", "Ocarina piccola", "assets/shop/objects/rame.webp"),
    sampledInstrument("ocarina", "ocarina-vcsl-typical", "VCSL · Tipica", "Ocarina di taglia standard", "assets/shop/objects/rame.webp"),
  ],
  arpa: [
    { id: "noce", title: "Noce e ottone", src: "assets/arpa.webp", timbre: "arpa-noce", voice: "Corposa e legnosa" },
    { id: "arpa-luna", title: "Luna d’argento", src: "assets/arpa-luna.webp", timbre: "arpa-luna", voice: "Cristallina, con una lunga coda", reward: "Ottieni tre stelle in tre brani del Percorso" },
    { id: "arpa-miele", title: "Miele", src: "assets/arpa-miele.webp", timbre: "arpa-miele", voice: "Calda e dolce, con un pizzico pieno" },
    { id: "arpa-salice", title: "Salice", src: "assets/kit/variants/arpa-salice.webp", shopSrc: "assets/kit/variants/arpa-salice.webp",
      timbre: "arpa-salice", voice: "Pizzico chiaro, risposta rapida" },
    { id: "arpa-corte", title: "Arpa di corte", src: "assets/kit/variants/arpa-corte.webp", shopSrc: "assets/kit/variants/arpa-corte.webp",
      timbre: "arpa-corte", voice: "Piena e risonante, con una lunga coda" },
    sampledInstrument("arpa", "arpa-etherealwinds", "Etherealwinds Harp II", "Arpa pizzicata", "assets/shop/objects/noce.webp"),
  ],
  fisarmonica: [
    { id: "fisarmonica-noce", title: "Noce e madreperla", src: "assets/fisarmonica.webp", timbre: "fisarmonica-noce", voice: "Ance rotonde, leggero tremolo" },
    { id: "fisarmonica-cantastorie", title: "Cantastorie", src: "assets/kit/variants/fisarmonica-cantastorie.webp",
      shopSrc: "assets/kit/variants/fisarmonica-cantastorie.webp", timbre: "fisarmonica-cantastorie",
      voice: "Ance legnose, mantice espressivo" },
    { id: "fisarmonica-festa", title: "Festa", src: "assets/kit/variants/fisarmonica-festa.webp",
      shopSrc: "assets/kit/variants/fisarmonica-festa.webp", timbre: "fisarmonica-festa",
      voice: "Musette brillante, attacco scattante" },
    { id: "fisarmonica-notturna", title: "Notturna", src: "assets/kit/variants/fisarmonica-notturna.webp",
      shopSrc: "assets/kit/variants/fisarmonica-notturna.webp", timbre: "fisarmonica-notturna",
      voice: "Scura e morbida, mantice ampio" },
    sampledInstrument("fisarmonica", "fisarmonica-hohner", "Hohner a bottoni", "Fisarmonica Hohner", "assets/shop/objects/fisarmonica-noce.webp"),
    sampledInstrument("fisarmonica", "fisarmonica-ircam", "IRCAM TinySOL", "Fisarmonica dalla raccolta TinySOL",
      "assets/shop/objects/fisarmonica-noce.webp"),
  ],
  tamburo: [
    { id: "tamburo-cornice", title: "Tamburo a cornice", src: "assets/kit/variants/tamburo-cornice.webp",
      shopSrc: "assets/kit/variants/tamburo-cornice.webp", timbre: "tamburo-cornice",
      voice: "Centro grave, bordo secco" },
    sampledInstrument("tamburo", "tamburo-vcsl", "VCSL · Tamburo", "Tamburo a cornice", "assets/kit/variants/tamburo-cornice.webp"),
  ],
  clavicembalo: [
    { id: "clavicembalo", title: "Clavicembalo del Salotto", src: "assets/kit/variants/clavicembalo.webp",
      shopSrc: "assets/kit/variants/clavicembalo.webp", timbre: "clavicembalo",
      voice: "Corde pizzicate, attacco netto" },
    sampledInstrument("clavicembalo", "clavicembalo-vcsl", "Flemish Harpsichord", "Clavicembalo fiammingo", "assets/kit/variants/clavicembalo.webp"),
  ],
  violoncello: [
    { id: "violoncello", title: "Violoncello lunare", src: "assets/kit/variants/violoncello.webp",
      shopSrc: "assets/kit/variants/violoncello.webp", timbre: "violoncello",
      voice: "Arco caldo, risonanza profonda" },
    sampledInstrument("violoncello", "violoncello-karoryfer", "Karoryfer × bigcat", "Violoncello ad arco", "assets/kit/variants/violoncello.webp"),
  ],
  pianoforte: [
    { id: "pianoforte", title: "Pianoforte da concerto", src: "assets/kit/variants/pianoforte.webp",
      shopSrc: "assets/kit/variants/pianoforte.webp", timbre: "pianoforte",
      voice: "Martelletti morbidi, note risonanti" },
    sampledInstrument("pianoforte", "pianoforte-vcsl", "Kawai Grand", "Pianoforte a coda", "assets/kit/variants/pianoforte.webp"),
  ],
};

const illustratedLyres = new Set(["noce", "arpa-luna", "arpa-miele", "arpa-salice", "arpa-corte"]);
const originalOcarinaPads = new Set(["rame", "crepuscolo", "salvia", "primavera", "ambra", "granata", "foglia", "meridiana", "brina"]);
const illustratedKeyboards = new Set([
  "ocarina-freepats", "ocarina-vcsl-small", "ocarina-vcsl-typical",
  "arpa-luna", "arpa-miele", "arpa-salice", "arpa-corte", "arpa-etherealwinds",
  "fisarmonica-cantastorie", "fisarmonica-festa", "fisarmonica-notturna", "fisarmonica-hohner", "fisarmonica-ircam",
  "tamburo-vcsl", "clavicembalo-vcsl", "violoncello-karoryfer", "pianoforte-vcsl",
]);

for (const [family, options] of Object.entries(OcarinaHeroLooks)) {
  for (const look of options) {
    if (look.sample || illustratedLyres.has(look.id)) {
      const art = "assets/polish/instruments/" + (look.id === "noce" ? "noce-ritaglio" : look.id);
      look.src = art + ".webp";
      look.shopSrc = look.src;
      look.iconSrc = art + "-icon.webp";
    }
    const portraitFolder = look.scene ? "assets/kit/variants/" : "assets/shop/objects/";
    look.portraitSrc = look.shopSrc ?? portraitFolder + look.id + ".webp";
    look.padSrc = originalOcarinaPads.has(look.id)
      ? "assets/pad-sprites/" + look.id + ".webp"
      : "assets/polish/pads/" + (illustratedKeyboards.has(look.id) ? look.id : family) + ".webp";
  }
}

if (typeof module === "object") module.exports = OcarinaHeroLooks;
