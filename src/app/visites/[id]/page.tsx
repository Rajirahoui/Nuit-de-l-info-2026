import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { urlVoir } from "../../../components/musee3d/plan/liens";
import { compter } from "../../../lib/donnees/accord";
import { clientServeur } from "../../../lib/supabase/serveur";
import { ouvrirVisite, type BaseLecture } from "../lire";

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

/** Le client Supabase du serveur, réduit à ce que la lecture d'une visite demande : une ligne par son id. */
function baseDesVisites(): BaseLecture {
  const client = clientServeur();
  return {
    from: (table) => ({
      select: (colonnes) => ({
        eq: (colonne, valeur) => ({
          maybeSingle: () => client.from(table).select(colonnes).eq(colonne, valeur).maybeSingle<Record<string, unknown>>(),
        }),
      }),
    }),
  };
}

// L'id n'est connu qu'à la requête : lecture dans le Suspense (Cache Components).
async function ContenuVisite({ params }: Props) {
  const { id } = await params;
  const visite = await ouvrirVisite(id, baseDesVisites);
  if (!visite) notFound();

  return (
    <>
      <h1 className="text-3xl font-semibold tracking-tight">Visite : {visite.theme}</h1>
      <p className="opacity-80">
        {compter(visite.duree_minutes, "minute")} · pour {visite.public_vise} · {compter(visite.inventions.length, "étape")}
      </p>
      {visite.inventions.length > 0 && (
        <Link href={urlVoir(visite.inventions[0].id)} className="rounded bg-foreground px-4 py-2 text-background">
          Commencer dans le musée 3D
        </Link>
      )}
      <ol className="flex w-full flex-col gap-3">
        {visite.inventions.map((inv, i) => (
          <li key={inv.id} className="rounded border p-4">
            <p className="text-sm opacity-70">
              Étape {i + 1} · {inv.annee} · {inv.grade}
            </p>
            <h2 className="text-xl font-medium">
              <Link href={`/inventions/${inv.id}`} className="underline">
                {inv.titre}
              </Link>
            </h2>
            <p className="mt-2">{inv.texte}</p>
            <Link href={urlVoir(inv.id)} className="mt-2 inline-block underline">
              Voir dans le musée<span className="sr-only"> : {inv.titre}</span>
            </Link>
          </li>
        ))}
      </ol>
      <Link href="/" className="underline">
        Retour au musée
      </Link>
    </>
  );
}
