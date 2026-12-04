'use client';

import { useActionState } from 'react';
import type { Etat } from './actions';

type Props = {
  titre: string;
  bouton: string;
  nouveau?: boolean;
  /** Le jeu où revenir après l'envoi (déjà vérifié contre la liste fixe des suites, et revérifié par l'action). */
  suite?: string;
  action: (etat: Etat, formulaire: FormData) => Promise<Etat>;
};

// Bordure grise de la maquette (--muted) : contraste ≥ 3:1 sur le blanc de la carte ; 44 px de haut au doigt.
const CHAMP = 'min-h-11 w-full rounded-lg border border-muted bg-white px-3 py-2 text-base font-normal text-ink';
const ETIQUETTE = 'flex flex-col gap-1.5 text-sm font-semibold';

export function Formulaire({ titre, bouton, nouveau = false, suite, action }: Props) {
  const [etat, envoyer, enCours] = useActionState(action, { message: '' });
  return (
    <form action={envoyer} className="carte w-full flex-1 gap-4">
      <h2 className="text-[22px] font-semibold">{titre}</h2>
      {suite && <input type="hidden" name="suite" value={suite} />}
      {nouveau && (
        <label className={ETIQUETTE}>
          Pseudo
          <input className={CHAMP} name="pseudo" autoComplete="nickname" required minLength={2} maxLength={30} />
        </label>
      )}
      <label className={ETIQUETTE}>
        E-mail
        <input className={CHAMP} name="email" type="email" autoComplete="email" required />
      </label>
      <label className={ETIQUETTE}>
        Mot de passe{nouveau && ' (8 caractères minimum)'}
        <input
          className={CHAMP}
          name="motDePasse"
          type="password"
          autoComplete={nouveau ? 'new-password' : 'current-password'}
          required
          minLength={nouveau ? 8 : undefined}
        />
      </label>
      <p role="status">{etat.message}</p>
      <button type="submit" className="bouton bouton-nuit self-start" disabled={enCours}>
        {enCours ? 'Un instant…' : bouton}
      </button>
    </form>
  );
}
