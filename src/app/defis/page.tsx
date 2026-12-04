import type { Metadata } from "next";
import Link from "next/link";
import { listerDefis, titreDefis } from "../../lib/donnees/defis";

export const metadata: Metadata = { title: titreDefis() };

/** Les défis des partenaires de la Nuit de l'Info relevés par l'équipe (#79). */
export default function ListeDefis() {
  return (
    <main className="mx-auto flex w-full max-w-5xl flex-1 flex-col gap-8 px-6 py-10 sm:py-14">
      <div className="flex flex-col gap-3">
        <p className="surtitre">Nuit de l&apos;Info 2026</p>
        <h1 className="titre-page">{titreDefis()}</h1>
        <p className="chapeau">
          En plus du musée, l&apos;équipe a relevé cinq défis proposés par les partenaires de la Nuit de l&apos;Info 2026.
          Chacun est intégré au musée.
        </p>
      </div>
      <ul className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
        {listerDefis().map((d) => (
          <li key={d.id}>
            <Link className="carte carte-lien" href={`/defis/${d.id}`}>
              <p className="surtitre">{d.partenaire}</p>
              <h2 className="text-xl font-semibold">{d.nom}</h2>
              <p className="leading-relaxed text-[#44403C]">{d.objectif}</p>
            </Link>
          </li>
        ))}
      </ul>
    </main>
  );
}
