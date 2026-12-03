'use client';

import { useActionState } from 'react';
import type { Etat } from './actions';

type Props = {
  titre: string;
  bouton: string;
  nouveau?: boolean;
  action: (etat: Etat, formulaire: FormData) => Promise<Etat>;
};

const CHAMP = 'w-full rounded border border-current/40 bg-transparent px-3 py-2';

export function Formulaire({ titre, bouton, nouveau = false, action }: Props) {
  const [etat, envoyer, enCours] = useActionState(action, { message: '' });
  return (
    <form action={envoyer} className="flex flex-1 flex-col gap-4">
      <h2 className="text-xl font-semibold">{titre}</h2>
      {nouveau && (
        <label>
          Pseudo
          <input className={CHAMP} name="pseudo" autoComplete="nickname" required minLength={2} maxLength={30} />
        </label>
      )}
      <label>
        E-mail
        <input className={CHAMP} name="email" type="email" autoComplete="email" required />
      </label>
      <label>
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
      <button type="submit" className="rounded bg-foreground px-4 py-2 text-background disabled:opacity-60" disabled={enCours}>
        {enCours ? 'Un instant…' : bouton}
      </button>
    </form>
  );
}
