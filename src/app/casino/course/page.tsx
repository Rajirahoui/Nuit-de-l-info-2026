import type { Metadata } from "next";
import Link from "next/link";
import { connection } from "next/server";
import { Suspense } from "react";
import { chercher, trouverInvention } from "../../../lib/donnees/inventions";
import { cotes, coureursDe } from "../../../lib/jeux/course/course";
import { clientVisiteur, joueurConnecte } from "../../../lib/supabase/serveur";
import { trierCartes } from "../collection/cartes";
import { Course, type CarteMisable, type CoureurAffiche } from "./course";
import { choisirCoureurs } from "./etat";

export const metadata: Metadata = { title: "Course d'inventions" };

export default function PageCourse() {
  return (
    <main className="mx-auto flex w-full max-w-3xl flex-1 flex-col items-start gap-6 px-6 py-12">
      <h1 className="text-3xl font-semibold tracking-tight">Course d&apos;inventions</h1>
      <p className="text-sm opacity-80">
        Quatre inventions s&apos;affrontent. Plus une invention a marqué l&apos;Humanité, plus elle a de chances : les cotes
        sont affichées avant la mise. Mise une carte de ta collection sur ton favori. Gagné, tu gardes ta carte et tu en
        gagnes une du grade au-dessus ; perdu, tu la laisses sur la table. Aucun argent réel.
      </p>
      <Suspense fallback={<p>Les inventions entrent sur la piste…</p>}>
        <Piste />
      </Suspense>
    </main>
  );
}

// Les coureurs sont tirés à chaque requête : on attend la requête avant de lire le hasard (Cache Components).
export async function Piste() {
  await connection();
  const ids = choisirCoureurs(Math.random);
  const probabilites = new Map(cotes(coureursDe(ids)).map((c) => [c.id, c.probabilite]));
  const coureurs: CoureurAffiche[] = ids.map((id) => {
    const { titre, annee, grade, salle } = trouverInvention(id)!;
    return { id, titre, annee, grade, probabilite: probabilites.get(id)!, salle };
  });
  // Seuls les titres partent au navigateur, pour nommer la carte gagnée (pas les textes : GreenSkill #30).
  const titres = Object.fromEntries(chercher({}).map((i) => [i.id, i.titre]));

  if (!(await joueurConnecte())) {
    return (
      <>
        <Course coureurs={coureurs} cartes={[]} titres={titres} />
        <p>
          <Link className="underline" href="/compte">
            Connecte-toi
          </Link>{" "}
          pour miser une carte de ta collection.
        </p>
      </>
    );
  }

  const { data } = await (await clientVisiteur()).from("collection").select("invention_id, quantite");
  // Une Mythique est le plafond : la miser ne peut rien rapporter.
  const cartes: CarteMisable[] = trierCartes(data ?? [])
    .filter((c) => c.grade !== "Mythique")
    .map(({ id, titre, grade, quantite }) => ({ id, titre, grade, quantite }));
  return <Course coureurs={coureurs} cartes={cartes} titres={titres} />;
}
