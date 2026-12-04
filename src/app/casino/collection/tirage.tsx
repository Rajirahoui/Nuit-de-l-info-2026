'use client';

import { useActionState, useEffect, useRef, useState } from 'react';
import { jouer } from '../../../lib/sons/sons';
import { tirer } from './actions';
// ./temps, pas ./cartes : le bouton n'embarque pas le musée (GreenSkill #30).
import { duree } from './temps';

/** Ce qu'affiche le bouton : le tirage en cours, sinon l'attente restante, sinon l'invitation à tirer. */
function libelle(enCours: boolean, reste: number): string {
  if (enCours) return 'Tirage…';
  return reste > 0 ? `Prochaine carte dans ${duree(reste)}` : 'Tirer ma carte gratuite';
}

function Bouton({ secondes, enCours }: { secondes: number; enCours: boolean }) {
  const [reste, setReste] = useState(secondes);
  // L'échéance est fixée une seule fois pour ces `secondes`. Quand la page est cachée puis réaffichée (navigation),
  // l'effet repart : sans cette mémoire, le compte à rebours repartait du début au lieu de reprendre où il en est.
  const echeance = useRef<{ secondes: number; fin: number } | null>(null);
  useEffect(() => {
    if (secondes === 0) return;
    if (echeance.current?.secondes !== secondes) echeance.current = { secondes, fin: Date.now() + secondes * 1000 };
    const { fin } = echeance.current;
    const minuteur = setInterval(() => {
      const r = Math.max(0, Math.ceil((fin - Date.now()) / 1000));
      setReste(r);
      if (r === 0) clearInterval(minuteur);
    }, 1000);
    return () => clearInterval(minuteur);
  }, [secondes]);

  return (
    <button className="min-h-12 rounded-lg border-2 px-5 disabled:cursor-not-allowed disabled:opacity-60" disabled={enCours || reste > 0}>
      {libelle(enCours, reste)}
    </button>
  );
}

/** `dernierTirage` relance le compte à rebours après chaque tirage. */
export function Tirage({ secondes, dernierTirage }: { secondes: number; dernierTirage: string | null }) {
  const [message, action, enCours] = useActionState(tirer, '');
  // Son de carte à chaque carte gagnée (easter egg #35), coupé par défaut.
  useEffect(() => {
    if (message.startsWith('Nouvelle carte')) jouer('carte');
  }, [message]);
  return (
    <form action={action} className="flex flex-col items-start gap-2">
      <Bouton key={dernierTirage} secondes={secondes} enCours={enCours} />
      <p role="status">{message}</p>
    </form>
  );
}
