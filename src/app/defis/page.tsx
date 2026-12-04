import type { Metadata } from "next";
import Link from "next/link";
import { listerDefis, titreDefis } from "../../lib/donnees/defis";

export const metadata: Metadata = { title: titreDefis() };

/** Les défis des partenaires de la Nuit de l'Info relevés par l'équipe (#79). */
export default function ListeDefis() {
  return (
    <main className="mx-auto flex w-full max-w-4xl flex-1 flex-col items-start gap-6 px-6 py-12">
      <h1 className="text-3xl font-semibold tracking-tight">{titreDefis()}</h1>
      <p className="max-w-2xl">
        En plus du musée, l&apos;équipe a relevé cinq défis proposés par les partenaires de la Nuit de l&apos;Info 2026.
        Chacun est intégré au musée.
      </p>
      <ul className="grid w-full gap-4 sm:grid-cols-2">
        {listerDefis().map((d) => (
          <li key={d.id} className="flex flex-col gap-2 rounded border p-4">
            <h2 className="text-xl font-medium">
              <Link className="underline-offset-4 hover:underline" href={`/defis/${d.id}`}>
                {d.nom}
              </Link>
            </h2>
            <p className="text-sm opacity-80">{d.partenaire}</p>
            <p className="text-sm">{d.objectif}</p>
          </li>
        ))}
      </ul>
    </main>
  );
}
