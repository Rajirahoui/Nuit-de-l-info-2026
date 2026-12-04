"use client";

import { useSyncExternalStore } from "react";
import { abonnerAuSon, basculerSonDuNavigateur, jouer, sonDuNavigateur } from "../lib/sons/sons";

/**
 * Active ou coupe les sons du casino (#35), coupés par défaut. Le réglage vient de `lib/sons` :
 * un seul abonnement pour tout le site, et coupé sans erreur quand le navigateur bloque le stockage.
 */
export function BoutonSon() {
  const actif = useSyncExternalStore(abonnerAuSon, sonDuNavigateur, () => false);

  const basculer = () => {
    if (basculerSonDuNavigateur()) jouer("jeton"); // on entend tout de suite ce qu'on vient d'activer
  };

  return (
    <button type="button" aria-pressed={actif} onClick={basculer} className="min-h-11 rounded-lg border border-white/70 px-3 py-1 font-semibold text-white hover:bg-white/10">
      {actif ? "Son activé" : "Son coupé"}
    </button>
  );
}
