import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { clientServeur } from "../../../lib/supabase/serveur";
import { lireVisite, type BaseLecture } from "../lire";

export const metadata: Metadata = { title: "Visite guidée" };

type Props = { params: Promise<{ id: string }> };

/** Visite composée par l'assistant IA (outil MCP composer_visite) : on l'ouvre avec son lien. */
export default function PageVisite({ params }: Props) {
  return (
    <main className="mx-auto flex w-full max-w-3xl flex-1 flex-col items-start gap-6 px-6 py-12">
      <Suspense fallback={<p>Préparation de la visite…</p>}>
        <ContenuVisite params={params} />
      </Suspense>
    </main>
  );
}

// L'id n'est connu qu'à la requête : lecture dans le Suspense (Cache Components).
async function ContenuVisite({ params }: Props) {
  const { id } = await params;
  const visite = await lireVisite(clientServeur() as unknown as BaseLecture, id);
  if (!visite) notFound();

  return (
    <>
      <h1 className="text-3xl font-semibold tracking-tight">Visite : {visite.theme}</h1>
      <p className="opacity-80">
        {visite.duree_minutes} minutes · pour {visite.public_vise} · {visite.inventions.length} étapes
      </p>
      <ol className="flex w-full flex-col gap-3">
        {visite.inventions.map((inv, i) => (
          <li key={inv.id} className="rounded border p-4">
            <p className="text-sm opacity-70">
              Étape {i + 1} · {inv.annee} · {inv.grade}
            </p>
            <h2 className="text-xl font-medium">{inv.titre}</h2>
            <p className="mt-2">{inv.texte}</p>
          </li>
        ))}
      </ol>
      <Link href="/" className="underline">
        Retour au musée
      </Link>
    </>
  );
}
