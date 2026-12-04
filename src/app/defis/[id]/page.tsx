import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { FilAriane } from "../../../components/a11y/fil-ariane";
import { urlVoir } from "../../../components/musee3d/plan/liens";
import { listerDefis, titreDefis, trouverDefi } from "../../../lib/donnees/defis";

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
    <main className="mx-auto flex w-full max-w-3xl flex-1 flex-col gap-8 px-6 py-10 sm:py-14">
      <div className="flex flex-col gap-3">
        <div className="text-muted">
          <FilAriane etapes={[{ href: "/defis", libelle: titreDefis() }]} />
        </div>
        <p className="surtitre">Défi proposé par {defi.partenaire}</p>
        <h1 className="titre-page">{defi.nom}</h1>
      </div>
      <section className="carte">
        <h2 className="text-lg font-semibold">Ce qui est demandé</h2>
        <p className="leading-relaxed text-[#44403C]">{defi.objectif}</p>
      </section>
      <section className="carte">
        <h2 className="text-lg font-semibold">Ce que nous avons fait</h2>
        <p className="leading-relaxed text-[#44403C]">{defi.texte}</p>
      </section>
      <p className="flex flex-wrap gap-2.5">
        <Link className="bouton bouton-nuit" href={urlVoir(defi.id)}>
          Voir dans le musée
        </Link>
        {interne ? (
          <Link className="bouton bouton-clair" href={defi.ou}>
            Le voir sur le site
          </Link>
        ) : (
          <a className="bouton bouton-clair" href={defi.ou}>
            Le voir dans le code (GitHub)
          </a>
        )}
      </p>
    </main>
  );
}
