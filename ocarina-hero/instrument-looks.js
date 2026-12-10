"use strict";

const OcarinaHeroLooks = {
  ocarina: [
    { id: "rame", title: "Rame", src: "assets/ocarina-rame.png" },
    { id: "crepuscolo", title: "Crepuscolo", src: "assets/ocarina-hero.jpg", scene: true },
    { id: "salvia", title: "Avorio e salvia", src: "assets/ocarina-studio.jpg", scene: true },
    { id: "primavera", title: "Primavera", src: "assets/covers/primavera-korogu.jpg", scene: true },
    { id: "ambra", title: "Ambra", src: "assets/covers/estate-gerudo.jpg", scene: true },
    { id: "granata", title: "Granata", src: "assets/covers/sangue-dei-gerudo.jpg", scene: true },
    { id: "foglia", title: "Foglia", src: "assets/ocarina-foglia.webp" },
    { id: "meridiana", title: "Meridiana", src: "assets/ocarina-meridiana.webp", reward: "Completa Bosco" },
  ],
  arpa: [
    { id: "noce", title: "Noce e ottone", src: "assets/arpa.webp" },
    { id: "arpa-luna", title: "Luna d’argento", src: "assets/arpa-luna.webp", reward: "Ottieni tre stelle in tre brani del Percorso" },
  ],
};

if (typeof module === "object") module.exports = OcarinaHeroLooks;
