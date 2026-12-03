import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { listerDefis, trouverDefi } from "../../../lib/donnees/defis";

type Props = { params: Promise<{ id: string }> };

/** Les 5 défis sont prérendus au build. */
export function generateStaticParams() {
  return listerDefis().map(({ id }) => ({ id }));
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const defi = trouverDefi((await params).id);
  return { title: defi?.nom ?? "Défi introuvable", description: defi?.objectif };
}

export default async function PageDefi({ params }: Props) {
  const defi = trouverDefi((await params).id);
  if (!defi) notFound();
  const interne = defi.ou.startsWith("/");

  return (
    <main className="mx-auto flex w-full max-w-3xl flex-1 flex-col gap-6 px-6 py-12">
      <nav aria-label="Fil d'Ariane" className="text-sm">
        <Link href="/defis" className="underline">
          Nos 5 défis
        </Link>
      </nav>
      <article className="flex flex-col gap-4 rounded border p-6">
        <h1 className="text-3xl font-semibold tracking-tight">{defi.nom}</h1>
        <p className="text-sm opacity-80">Défi proposé par {defi.partenaire}</p>
        <section className="flex flex-col gap-1">
          <h2 className="font-medium">Ce qui est demandé</h2>
          <p>{defi.objectif}</p>
        </section>
        <section className="flex flex-col gap-1">
          <h2 className="font-medium">Ce que nous avons fait</h2>
          <p>{defi.texte}</p>
        </section>
        <p>
          {interne ? (
            <Link className="underline" href={defi.ou}>
              Le voir dans le musée
            </Link>
          ) : (
            <a className="underline" href={defi.ou}>
              Le voir dans le code (GitHub)
            </a>
          )}
        </p>
      </article>
    </main>
  );
}
