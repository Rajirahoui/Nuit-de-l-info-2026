"use client"; // Les limites d'erreur de Next sont des composants client.

import Link from "next/link";
import { useEffect } from "react";

/**
 * Page d'erreur du musée (#126) : remplace la page anglaise par défaut de Next quand une action échoue
 * (souvent une coupure de réseau). Le message technique reste dans la console, jamais sous les yeux du visiteur.
 */
export default function ErreurMusee({ error, retry }: Readonly<{ error: unknown; retry: () => void }>) {
  useEffect(() => {
    console.error(error);
  }, [error]);

  return (
    <main className="mx-auto flex w-full max-w-5xl flex-1 flex-col items-start justify-center gap-6 px-6 py-10 sm:py-14">
      <div className="carte max-w-2xl gap-4 p-8">
        <p className="surtitre">Le musée</p>
        <h1 className="titre-page">Oups, la salle ne répond pas</h1>
        <p className="chapeau">
          Une action n&apos;a pas abouti, souvent une coupure de réseau. Le reste du musée est ouvert.
        </p>
        <div className="flex flex-wrap gap-3">
          <button type="button" className="bouton bouton-nuit" onClick={() => retry()}>
            Réessayer
          </button>
          <Link href="/" className="bouton bouton-clair">
            Revenir à l&apos;accueil
          </Link>
        </div>
      </div>
    </main>
  );
}
