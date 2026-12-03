"use client";

import { useId, useState, type FormEvent } from "react";
import { tailleConseillee } from "../../../lib/boutique/niveau2";

type Props = { supermodelId: string; mesure: string };

/** « Votre pointure / votre taille » → taille conseillée, au clavier, réponse annoncée aux lecteurs d'écran. */
export function ChercheurTaille({ supermodelId, mesure }: Props) {
  const champ = useId();
  const [valeur, setValeur] = useState("");
  const [reponse, setReponse] = useState("");

  function chercher(evenement: FormEvent<HTMLFormElement>) {
    evenement.preventDefault();
    const taille = tailleConseillee(supermodelId, Number(valeur.replace(",", ".")));
    setReponse(
      taille
        ? `Taille conseillée : ${taille}.`
        : "Pas de taille pour cette mesure : vérifiez le nombre, ou demandez conseil en magasin.",
    );
  }

  return (
    <form onSubmit={chercher} className="flex flex-wrap items-end gap-2">
      <label htmlFor={champ} className="flex flex-col gap-1">
        {mesure}
      </label>
      <input
        id={champ}
        type="number"
        inputMode="numeric"
        min={1}
        value={valeur}
        onChange={(e) => setValeur(e.target.value)}
        required
        className="w-32 rounded border px-2 py-1"
      />
      <button type="submit" className="rounded border px-4 py-1">
        Trouver ma taille
      </button>
      <p role="status" aria-live="polite" className="w-full font-medium">
        {reponse}
      </p>
    </form>
  );
}
