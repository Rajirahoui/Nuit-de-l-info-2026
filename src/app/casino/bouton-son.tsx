"use client";

import { useSyncExternalStore } from "react";
import { abonnerAuSon, basculerSonDuNavigateur, jouer, sonDuNavigateur } from "../../lib/sons/sons";

/**
 * Le réglage du son du casino (jetons, cartes) : coupé par défaut, mémorisé dans le navigateur.
 * `aria-pressed` dit aux lecteurs d'écran si le son est activé ; le serveur rend toujours « coupé ».
 */
export function BoutonSon() {
  const actif = useSyncExternalStore(abonnerAuSon, sonDuNavigateur, () => false);

  function basculer() {
    // Un jeton tinte à l'activation : le joueur entend tout de suite que le son marche.
    if (basculerSonDuNavigateur()) jouer("jeton");
  }

  return (
    <button type="button" aria-pressed={actif} onClick={basculer} className="rounded border px-3 py-1 text-sm">
      <span aria-hidden="true">{actif ? "🔊 " : "🔇 "}</span>
      Son
    </button>
  );
}
