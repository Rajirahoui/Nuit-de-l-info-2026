'use client';

import { useState, useTransition } from 'react';
import { texteSelonNiveau } from '../../../lib/ia/boutique/actions';
import type { Niveau } from '../../../lib/ia/boutique/boutique';

const CHOIX: { niveau: Niveau; libelle: string }[] = [
  { niveau: 'debutant', libelle: 'Je débute' },
  { niveau: 'confirme', libelle: 'Je pratique déjà' },
];

/** Boutique niveau 4 (#32) : la fiche réécrite pour le niveau du visiteur. Pas un chatbot : un choix, un texte. */
export function TexteSelonNiveau({ id }: { id: string }) {
  const [niveau, setNiveau] = useState<Niveau | null>(null);
  const [texte, setTexte] = useState('');
  const [erreur, setErreur] = useState('');
  const [enAttente, demarrer] = useTransition();

  function choisir(choix: Niveau) {
    setNiveau(choix);
    demarrer(async () => {
      try {
        setTexte((await texteSelonNiveau(id, choix)).texte);
        setErreur('');
      } catch {
        setErreur('Impossible d’adapter la fiche pour le moment.');
      }
    });
  }

  return (
    <section aria-labelledby="niveau" className="flex flex-col gap-3 rounded border p-4">
      <h2 id="niveau" className="text-lg font-semibold">
        Ce produit, à mon niveau
      </h2>
      <div role="group" aria-label="Mon niveau" className="flex flex-wrap gap-2">
        {CHOIX.map((c) => (
          <button
            key={c.niveau}
            type="button"
            aria-pressed={niveau === c.niveau}
            onClick={() => choisir(c.niveau)}
            disabled={enAttente}
            className="rounded border px-3 py-1 aria-pressed:font-semibold disabled:opacity-50"
          >
            {c.libelle}
          </button>
        ))}
      </div>
      <div aria-live="polite" aria-busy={enAttente}>
        {enAttente && <p>Le vendeur réécrit la fiche…</p>}
        {!enAttente && texte && <p>{texte}</p>}
        {erreur && <p role="alert">{erreur}</p>}
      </div>
    </section>
  );
}
