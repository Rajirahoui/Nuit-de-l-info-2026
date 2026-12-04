"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import type { Grade, IdSalle } from "../../../lib/donnees/inventions";
import { messageCarte } from "../../../lib/cartes/celebration";
import { courir } from "../../../lib/jeux/course/actions";
import { jouer } from "../../../lib/sons/sons";
import { commentaireDuCroupier, indiceDuCroupier, type ReponseCroupier } from "../../../lib/jeux/croupier/actions";
import type { Niveau } from "../../../lib/jeux/croupier/repli";
import { messageErreur, pourcentage } from "./etat";

export type CoureurAffiche = { id: string; titre: string; annee: number; grade: Grade; probabilite: number; salle: IdSalle };
export type CarteMisable = { id: string; titre: string; grade: Grade; quantite: number };
type Resultat = Exclude<Awaited<ReturnType<typeof courir>>, { erreur: string }>;
type Commentaire = Awaited<ReturnType<typeof commentaireDuCroupier>>;

const NIVEAUX: { valeur: Niveau; libelle: string }[] = [
  { valeur: "debutant", libelle: "Débutant" },
  { valeur: "habitue", libelle: "Habitué" },
  { valeur: "expert", libelle: "Expert" },
];

/** Un texte du croupier. Le badge « Croupier IA » dit au visiteur que c'est l'IA qui parle (#96). */
function Croupier({ reponse }: { reponse: ReponseCroupier }) {
  return (
    <p className="casino-bulle">
      {reponse.source === "ia" ? (
        <span className="casino-badge-ia">Croupier IA</span>
      ) : (
        <span className="font-medium">Le croupier : </span>
      )}
      {reponse.texte}
    </p>
  );
}

/** Pendant l'appel à l'IA (3 à 30 s), le visiteur voit que le croupier travaille. */
function Reflexion() {
  return (
    <p role="status" className="casino-reflexion">
      Le croupier réfléchit…
    </p>
  );
}

/** Écran de la course (#21) : cotes, indice du croupier, mise d'une carte, course, explication (#23). */
export function Course({
  coureurs,
  cartes,
  titres,
  connecte = true,
}: {
  coureurs: CoureurAffiche[];
  cartes: CarteMisable[];
  titres: Record<string, string>;
  /** Sans compte, on ne peut pas miser : un seul message le dit (#96). */
  connecte?: boolean;
}) {
  const router = useRouter();
  const ids = coureurs.map((c) => c.id);
  const [niveau, setNiveau] = useState<Niveau>("debutant");
  const [carte, setCarte] = useState(cartes[0]?.id ?? "");
  const [pari, setPari] = useState("");
  const [indice, setIndice] = useState<ReponseCroupier | null>(null);
  const [resultat, setResultat] = useState<Resultat | null>(null);
  const [commentaire, setCommentaire] = useState<Commentaire | null>(null);
  const [erreur, setErreur] = useState("");
  const [reflechit, setReflechit] = useState<"indice" | "commentaire" | null>(null);
  const [enAttente, demarrer] = useTransition();
  const salleGagnante = coureurs.find((c) => c.id === resultat?.gagnant)?.salle;
  const titre = (id: string) => titres[id] ?? coureurs.find((c) => c.id === id)?.titre ?? id;

  function demanderIndice() {
    // Hors de la transition : sinon React n'affiche l'attente qu'à la fin de l'appel.
    setReflechit("indice");
    demarrer(async () => {
      try {
        setIndice(await indiceDuCroupier(ids, niveau));
        setErreur("");
      } catch {
        setErreur("Le croupier ne répond pas. Réessaie dans un instant.");
      } finally {
        setReflechit(null);
      }
    });
  }

  function lancer() {
    demarrer(async () => {
      try {
        const r = await courir(ids, { carte, pari });
        if ("erreur" in r) {
          setErreur(messageErreur(new Error(r.erreur)));
          return;
        }
        setResultat(r);
        jouer("jeton");
        setErreur("");
        setReflechit("commentaire");
        setCommentaire(await commentaireDuCroupier(ids, r.gagnant));
      } catch (e) {
        setErreur(messageErreur(e));
      } finally {
        setReflechit(null);
      }
    });
  }

  return (
    <section className="flex w-full flex-col gap-6" aria-live="polite" aria-busy={enAttente}>
      <ol className="flex flex-col gap-2" aria-label="Coureurs et cotes">
        {coureurs.map((c) => {
          const gagnant = resultat?.gagnant === c.id;
          return (
            <li key={c.id} className="rounded border p-3">
              <div className="flex items-baseline justify-between gap-3">
                <span>
                  <Link className="font-medium underline" href={`/inventions/${c.id}`}>
                    {c.titre}
                  </Link>{" "}
                  · {c.annee} · {c.grade}
                  {gagnant && <strong className="ml-2">🏁 Gagnant</strong>}
                </span>
                <span className="tabular-nums">{pourcentage(c.probabilite)}</span>
              </div>
              <div className="mt-2 h-2 w-full rounded bg-zinc-500/20" aria-hidden="true">
                <div
                  className="h-2 rounded bg-amber-500 motion-safe:transition-[width] motion-safe:duration-1000"
                  style={{ width: resultat ? (gagnant ? "100%" : "60%") : `${Math.round(c.probabilite * 100)}%` }}
                />
              </div>
            </li>
          );
        })}
      </ol>

      <fieldset className="flex flex-wrap items-end gap-3 rounded border p-3">
        <legend className="px-1 font-medium">Un indice avant de miser ?</legend>
        <label className="flex flex-col text-sm">
          Ton niveau
          <select className="rounded border px-2 py-1" value={niveau} onChange={(e) => setNiveau(e.target.value as Niveau)}>
            {NIVEAUX.map((n) => (
              <option key={n.valeur} value={n.valeur}>
                {n.libelle}
              </option>
            ))}
          </select>
        </label>
        <button type="button" onClick={demanderIndice} disabled={enAttente} className="rounded border px-4 py-2 disabled:opacity-50">
          Demander un indice
        </button>
      </fieldset>
      {reflechit === "indice" && <Reflexion />}
      {indice && <Croupier reponse={indice} />}

      {!connecte ? (
        <p>
          <Link className="underline" href="/compte">
            Connecte-toi
          </Link>{" "}
          pour miser une carte de ta collection. Après la course, le croupier IA t&apos;explique le résultat.
        </p>
      ) : cartes.length === 0 ? (
        <p>
          Il te faut une carte à miser.{" "}
          <Link className="underline" href="/casino/collection">
            Tire ta carte gratuite
          </Link>
          , puis reviens.
        </p>
      ) : (
        !resultat && (
          <fieldset className="flex flex-col gap-3 rounded border p-3">
            <legend className="px-1 font-medium">Ta mise</legend>
            <label className="flex flex-col text-sm">
              Carte misée
              <select className="rounded border px-2 py-1" value={carte} onChange={(e) => setCarte(e.target.value)}>
                {cartes.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.titre} ({c.grade}
                    {c.quantite > 1 ? `, ×${c.quantite}` : ""})
                  </option>
                ))}
              </select>
            </label>
            <div role="radiogroup" aria-label="Ton favori" className="flex flex-col gap-1">
              {coureurs.map((c) => (
                <label key={c.id} className="flex items-center gap-2">
                  <input type="radio" name="pari" value={c.id} checked={pari === c.id} onChange={() => setPari(c.id)} />
                  {c.titre}
                </label>
              ))}
            </div>
            <button
              type="button"
              onClick={lancer}
              disabled={enAttente || !pari || !carte}
              className="self-start rounded border px-4 py-2 disabled:opacity-50"
            >
              Lancer la course
            </button>
          </fieldset>
        )
      )}

      {erreur && (
        <p role="alert" className="font-medium">
          {erreur}
        </p>
      )}

      {resultat && (
        <div className="flex flex-col gap-3">
          <p className="text-lg font-medium">
            {resultat.gagne
              ? `Gagné ! ${titre(resultat.gagnant)} l'emporte. Tu gardes ta carte et tu gagnes « ${titre(resultat.carteGagnee ?? "")} ».`
              : `Perdu : ${titre(resultat.gagnant)} l'emporte. Ta carte « ${titre(resultat.cartePerdue ?? "")} » reste sur la table.`}
          </p>
          {resultat.gagne && messageCarte(resultat.carteGagnee ?? "") && (
            <p className="text-lg font-bold">{messageCarte(resultat.carteGagnee ?? "")}</p>
          )}
          {resultat.carteGagnee && (
            <Link className="self-start underline" href={`/inventions/${resultat.carteGagnee}`}>
              Voir la fiche de ta nouvelle carte
            </Link>
          )}
          {reflechit === "commentaire" && <Reflexion />}
          {commentaire && (
            <>
              <Croupier reponse={commentaire.explication} />
              <Croupier reponse={commentaire.salle} />
              <Link className="self-start underline" href={`/salles/${salleGagnante}`}>
                Visiter cette salle
              </Link>
            </>
          )}
          <button type="button" onClick={() => router.refresh()} className="self-start rounded border px-4 py-2">
            Nouvelle course
          </button>
        </div>
      )}
    </section>
  );
}
