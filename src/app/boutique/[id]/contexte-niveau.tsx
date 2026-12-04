'use client';

// Boutique niveau 4 (#100) : le niveau choisi vaut pour toute la fiche, pas seulement pour un encadré :
// mise en page (caractéristiques, composants), texte de l'IA et ordre des avis.
import { createContext, useContext, useMemo, useState, type ReactNode } from 'react';
import type { Niveau } from '../../../lib/ia/boutique/boutique';

type Choix = { niveau: Niveau | null; choisir: (niveau: Niveau) => void };

const Contexte = createContext<Choix | null>(null);

export function FicheAuNiveau({ children }: { children: ReactNode }) {
  const [niveau, choisir] = useState<Niveau | null>(null);
  const choix = useMemo(() => ({ niveau, choisir }), [niveau]);
  return <Contexte.Provider value={choix}>{children}</Contexte.Provider>;
}

/** Le choix partagé par la fiche ; sans `FicheAuNiveau` autour, un choix local au composant. */
export function useNiveau(): Choix {
  const partage = useContext(Contexte);
  const [niveau, choisir] = useState<Niveau | null>(null);
  return partage ?? { niveau, choisir };
}

/** La version d'un bloc qui va au niveau choisi : celle du débutant tant que rien n'est choisi. */
export function SelonNiveau({ debutant, expert }: { debutant: ReactNode; expert: ReactNode }) {
  const { niveau } = useNiveau();
  return <>{niveau === 'confirme' ? expert : debutant}</>;
}
