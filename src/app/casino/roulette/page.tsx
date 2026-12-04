import type { Metadata } from "next";
import { connection } from "next/server";
import { Suspense } from "react";
import { chercher } from "../../../lib/donnees/inventions";
import { clientVisiteur, joueurConnecte } from "../../../lib/supabase/serveur";
import { cartesMisables, COLLECTION_INDISPONIBLE } from "../collection/cartes";
import { Roulette } from "./roulette";
import { cartesTcg } from "../cartes-tcg";

export const metadata: Metadata = { title: "Roulette des inventions" };

export default function PageRoulette() {
  return (
    <main className="mx-auto flex w-full max-w-3xl flex-1 flex-col items-start gap-6 px-6 py-12">
      <h1 className="text-3xl font-semibold tracking-tight">Roulette des inventions</h1>
      <ul className="list-disc pl-5 text-sm opacity-80">
        <li>Rouge ou noir (18 chances sur 37) : gagné, ta carte monte d&apos;un grade.</li>
        <li>Numéro exact (1 chance sur 37) : gagné, tu gardes ta carte et tu gagnes 5 cartes du grade au-dessus.</li>
        <li>Le 0 vert fait perdre rouge et noir. Perdu, ta carte reste sur la table.</li>
        <li>La roulette s&apos;arrête aux Légendaires : une Légendaire gagnante reste, et les Mythiques ne se misent pas. Aucun argent réel.</li>
      </ul>
      <Suspense fallback={<p>Le croupier prépare la table…</p>}>
        <Table />
      </Suspense>
    </main>
  );
}

// La collection est lue à chaque requête (Cache Components) ; seuls les titres partent au navigateur, pour nommer les cartes gagnées.
export async function Table() {
  await connection();
  const titres = Object.fromEntries(chercher({}).map((i) => [i.id, i.titre]));
  if (!(await joueurConnecte())) return <Roulette cartes={[]} titres={titres} connecte={false} />;

  const { data } = await (await clientVisiteur()).from("collection").select("invention_id, quantite");
  if (!data) return <p role="alert">{COLLECTION_INDISPONIBLE}</p>;
  return <Roulette cartesTcg={cartesTcg()} cartes={cartesMisables(data)} titres={titres} />;
}
