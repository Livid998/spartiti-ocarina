"use strict";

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
  ],
  arpa: [
    { id: "noce", title: "Noce e ottone", src: "assets/arpa.webp", timbre: "arpa-noce", voice: "Corposa e legnosa" },
    { id: "arpa-luna", title: "Luna d’argento", src: "assets/arpa-luna.webp", timbre: "arpa-luna", voice: "Cristallina, con una lunga coda", reward: "Ottieni tre stelle in tre brani del Percorso" },
    { id: "arpa-miele", title: "Miele", src: "assets/arpa-miele.webp", timbre: "arpa-miele", voice: "Calda e dolce, con un pizzico pieno" },
  ],
  fisarmonica: [
    { id: "fisarmonica-noce", title: "Noce e madreperla", src: "assets/fisarmonica.webp", timbre: "fisarmonica-noce", voice: "Ance rotonde, leggero tremolo" },
  ],
};

if (typeof module === "object") module.exports = OcarinaHeroLooks;
