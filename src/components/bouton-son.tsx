"use client";

import { useSyncExternalStore } from "react";
import { basculerSon, jouer, sonActive } from "../lib/sons/sons";

// Le choix vit dans localStorage : on prévient les boutons affichés quand il change.
const abonnes = new Set<() => void>();
const abonner = (prevenir: () => void) => {
  abonnes.add(prevenir);
  return () => void abonnes.delete(prevenir);
};

/** Active ou coupe les sons du casino (#35), coupés par défaut. */
export function BoutonSon() {
  const actif = useSyncExternalStore(abonner, () => sonActive(localStorage), () => false);

  const basculer = () => {
    if (basculerSon(localStorage)) jouer("jeton"); // on entend tout de suite ce qu'on vient d'activer
    abonnes.forEach((prevenir) => prevenir());
  };

  return (
    <button type="button" aria-pressed={actif} onClick={basculer} className="min-h-11 rounded-lg border border-white/70 px-3 py-1 font-semibold text-white hover:bg-white/10">
      {actif ? "Son activé" : "Son coupé"}
    </button>
  );
}
