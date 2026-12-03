'use client';

import { useActionState, useEffect, useState } from 'react';
import { jouer } from '../../../lib/sons/sons';
import { tirer } from './actions';
import { duree } from './cartes';

function Bouton({ secondes, enCours }: { secondes: number; enCours: boolean }) {
  const [reste, setReste] = useState(secondes);
  useEffect(() => {
    if (secondes === 0) return;
    const fin = Date.now() + secondes * 1000;
    const minuteur = setInterval(() => {
      const r = Math.max(0, Math.ceil((fin - Date.now()) / 1000));
      setReste(r);
      if (r === 0) clearInterval(minuteur);
    }, 1000);
    return () => clearInterval(minuteur);
  }, [secondes]);

  return (
    <button className="rounded bg-foreground px-4 py-2 text-background disabled:opacity-60" disabled={enCours || reste > 0}>
      {enCours ? 'Tirage…' : reste > 0 ? `Prochaine carte dans ${duree(reste)}` : 'Tirer ma carte gratuite'}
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
