'use client';

import { useState, useTransition } from 'react';
import { texteSelonNiveau } from '../../../lib/ia/boutique/actions';
import type { Niveau, Source } from '../../../lib/ia/boutique/boutique';
import { useNiveau } from './contexte-niveau';

const CHOIX: { niveau: Niveau; libelle: string }[] = [
  { niveau: 'debutant', libelle: 'Je débute' },
  { niveau: 'confirme', libelle: 'Je pratique déjà' },
];

/**
 * Boutique niveau 4 (#32, #100) : la fiche réécrite pour le niveau du visiteur. Pas un chatbot : un choix, un texte.
 * Dans `FicheAuNiveau`, le choix change aussi toute la fiche (caractéristiques, composants, avis).
 */
export function TexteSelonNiveau({ id }: { id: string }) {
  const { niveau, choisir: setNiveau } = useNiveau();
  const [reecrit, setReecrit] = useState<{ texte: string; source: Source } | null>(null);
  const [erreur, setErreur] = useState('');
  const [enAttente, demarrer] = useTransition();

  function choisir(choix: Niveau) {
    // Les boutons restent atteignables pendant la réécriture (aria-disabled) : un second clic ne relance rien.
    if (enAttente) return;
    setNiveau(choix);
    demarrer(async () => {
      try {
        // La source dit si l'IA a réécrit la fiche ou si c'est le texte de repli : l'écran l'annonce.
        setReecrit(await texteSelonNiveau(id, choix));
        setErreur('');
      } catch {
        // Le texte affiché était celui de l'autre niveau : on ne le laisse pas sous le niveau choisi.
        setReecrit(null);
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
            aria-disabled={enAttente}
            className="rounded border px-3 py-1 aria-pressed:font-semibold aria-disabled:opacity-50"
          >
            {c.libelle}
          </button>
        ))}
      </div>
      <div aria-live="polite" aria-busy={enAttente}>
        {enAttente && <p>L’IA réécrit la fiche pour ton niveau…</p>}
        {!enAttente && reecrit?.texte && (
          <>
            <p className="mb-1 inline-block rounded-full border px-2 py-0.5 text-xs font-semibold">
              {reecrit.source === 'ia' ? 'Réécrit par l’IA' : 'Texte de la fiche (IA indisponible)'}
            </p>
            <p>{reecrit.texte}</p>
          </>
        )}
        {erreur && <p role="alert">{erreur}</p>}
      </div>
    </section>
  );
}
