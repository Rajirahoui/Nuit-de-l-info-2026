"use client";

import { useId, useState, type FormEvent } from "react";
// `tailles` n'importe aucune donnée : le guide arrive en props depuis le serveur (blocs-niveau2).
import { tailleDans, type LigneTaille } from "../../../lib/boutique/tailles";

type Props = { lignes: LigneTaille[]; mesure: string };

/** « Votre pointure / votre taille » → taille conseillée, au clavier, réponse annoncée aux lecteurs d'écran. */
export function ChercheurTaille({ lignes, mesure }: Props) {
  const champ = useId();
  const [valeur, setValeur] = useState("");
  // `essai` change à chaque envoi : la réponse est un nouvel élément de la zone annoncée, donc relue par
  // les lecteurs d'écran même quand la même mesure donne la même taille.
  const [annonce, setAnnonce] = useState({ texte: "", essai: 0 });

  function chercher(evenement: FormEvent<HTMLFormElement>) {
    evenement.preventDefault();
    const taille = tailleDans(lignes, Number(valeur));
    setAnnonce(({ essai }) => ({
      texte: taille
        ? `Taille conseillée : ${taille}.`
        : "Pas de taille pour cette mesure : vérifiez le nombre, ou demandez conseil en magasin.",
      essai: essai + 1,
    }));
  }

  return (
    <form onSubmit={chercher} className="flex flex-wrap items-end gap-2">
      <label htmlFor={champ} className="flex flex-col gap-1">
        {mesure}
      </label>
      <input
        id={champ}
        type="number"
        inputMode="decimal"
        min={1}
        step="any"
        value={valeur}
        onChange={(e) => setValeur(e.target.value)}
        required
        className="w-32 rounded border px-2 py-1"
      />
      <button type="submit" className="rounded border px-4 py-1">
        Trouver ma taille
      </button>
      <p role="status" aria-live="polite" className="w-full font-medium">
        <span key={annonce.essai}>{annonce.texte}</span>
      </p>
    </form>
  );
}
