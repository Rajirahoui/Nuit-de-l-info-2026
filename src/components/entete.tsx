import Link from "next/link";
import { Suspense } from "react";
import { titreDefis } from "../lib/donnees/defis";
import { PanneauA11y } from "./a11y/panneau";
import { BoutonSon } from "./bouton-son";
import { Menu, Navigation } from "./navigation";

/** En-tête commun (#15), bandeau nuit de la maquette : nom du musée, menu, panneau d'accessibilité (#34), bouton son du casino (#35). */
export function Entete() {
  return (
    <header className="bg-night text-white">
      <div className="mx-auto flex w-full max-w-6xl flex-wrap items-center justify-between gap-x-3 gap-y-1 px-6 py-3">
        <Link href="/" className="inline-flex min-h-11 items-center font-display text-2xl font-bold tracking-tight">
          Musée 2006 → 2046
        </Link>
        <Suspense fallback={<Menu chemin="" />}>
          <Navigation />
        </Suspense>
        <div className="flex items-center gap-2">
          <BoutonSon />
          <PanneauA11y />
        </div>
      </div>
    </header>
  );
}

/** Pied de page commun (#15). */
export function Pied() {
  return (
    <footer className="mt-auto border-t border-line bg-white text-muted">
      <div className="mx-auto flex w-full max-w-6xl flex-wrap justify-between gap-2 px-6 py-4 text-sm">
        <p>Musée des réussites de l&apos;Humanité · Nuit de l&apos;Info 2026, EPSI Lille</p>
        <p>
          <Link className="underline" href="/defis">
            {titreDefis()}
          </Link>{" "}
          · Un musée ouvert à toutes et tous. Aucun argent réel au casino.
        </p>
      </div>
    </footer>
  );
}
