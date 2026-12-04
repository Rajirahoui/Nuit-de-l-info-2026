"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import type { CarteMisable } from "../../../lib/cartes/collection";
import type { Grade, IdSalle } from "../../../lib/donnees/inventions";
import { courir } from "../../../lib/jeux/course/actions";
import { jouer } from "../../../lib/sons/sons";
import { commentaireDuCroupier, indiceDuCroupier, type ReponseCroupier } from "../../../lib/jeux/croupier/actions";
import type { Niveau } from "../../../lib/jeux/croupier/repli";
import { Bulle, ZoneCroupier } from "../croupier";
import { useFocusSurDemande } from "../focus";
import { largeurBarre, messageErreur, pourcentage } from "./etat";
import { ApercuCartes, type CartesTcg } from "../apercu-cartes";
import { Piste } from "./piste";
import styles from "./piste.module.css";

export type { CarteMisable };
export type CoureurAffiche = { id: string; titre: string; annee: number; grade: Grade; probabilite: number; salle: IdSalle };
type Resultat = Extract<Awaited<ReturnType<typeof courir>>, { ok: true }>;
type Commentaire = Awaited<ReturnType<typeof commentaireDuCroupier>>;

const NIVEAUX: { valeur: Niveau; libelle: string }[] = [
  { valeur: "debutant", libelle: "Débutant" },
  { valeur: "habitue", libelle: "Habitué" },
  { valeur: "expert", libelle: "Expert" },
];

/** Ce qui remplace la mise quand elle n'est pas possible : pas de compte, ou pas de carte. Un seul message (#96). */
function InvitationAMiser({ connecte }: { connecte: boolean }) {
  if (!connecte) {
    return (
      <p>
        <Link className="underline" href="/compte?suite=/casino/course">
          Connecte-toi
        </Link>{" "}
        pour miser une carte de ta collection. Après la course, le croupier IA t&apos;explique le résultat.
      </p>
    );
  }
  return (
    <p>
      Il te faut une carte à miser.{" "}
      <Link className="underline" href="/casino/collection">
        Tire ta carte gratuite
      </Link>
      , puis reviens.
    </p>
  );
}

function phraseResultat(r: Resultat, titre: (id: string) => string): string {
  if (r.gagne) return `Gagné ! ${titre(r.gagnant)} l'emporte. Tu gardes ta carte et tu gagnes « ${titre(r.carteGagnee)} ».`;
  return `Perdu : ${titre(r.gagnant)} l'emporte. Ta carte « ${titre(r.cartePerdue)} » reste sur la table.`;
}

/** Écran de la course (#21) : cotes, indice du croupier, mise d'une carte, course, explication (#23). */
export function Course({
  coureurs,
  cartes,
  titres,
  connecte = true,
  cartesTcg = {},
}: {
  coureurs: CoureurAffiche[];
  cartes: CarteMisable[];
  titres: Record<string, string>;
  /** Sans compte, on ne peut pas miser : un seul message le dit (#96). */
  connecte?: boolean;
  /** Les cartes au design TCG, dessinées par la page. */
  cartesTcg?: CartesTcg;
}) {
  const router = useRouter();
  const ids = coureurs.map((c) => c.id);
  const [niveau, setNiveau] = useState<Niveau>("debutant");
  const [carte, setCarte] = useState(cartes[0]?.id ?? "");
  // La collection peut avoir changé depuis le choix (carte perdue, première carte tirée) : on retombe sur la première qui reste.
  const carteValide = cartes.some((c) => c.id === carte) ? carte : (cartes[0]?.id ?? "");
  const [pari, setPari] = useState("");
  const [indice, setIndice] = useState<ReponseCroupier | null>(null);
  const [resultat, setResultat] = useState<Resultat | null>(null);
  const [commentaire, setCommentaire] = useState<Commentaire | null>(null);
  const [erreur, setErreur] = useState("");
  const [reflechit, setReflechit] = useState<"indice" | "commentaire" | null>(null);
  const [enAttente, demarrer] = useTransition();
  // « Lancer la course » disparaît avec la mise : le focus rejoint le résultat.
  const [resultatRef, focaliserResultat] = useFocusSurDemande<HTMLParagraphElement>();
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
        const r = await courir(ids, { carte: carteValide, pari });
        if (!r.ok) {
          setErreur(messageErreur(r.code));
          return;
        }
        focaliserResultat();
        setResultat(r);
        jouer("jeton");
        setErreur("");
        setReflechit("commentaire");
        try {
          setCommentaire(await commentaireDuCroupier(ids, r.gagnant));
        } catch {
          // La course a eu lieu et la mise est réglée : si le croupier se tait, ce n'est pas une course ratée.
        }
      } catch {
        setErreur(messageErreur());
      } finally {
        setReflechit(null);
      }
    });
  }

  return (
    <section className="flex w-full flex-col gap-6" aria-busy={enAttente}>
      <Piste coureurs={coureurs} gagnant={resultat?.gagnant ?? null} />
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
                  {gagnant && <strong className={`${styles.apresArrivee} ml-2`}>🏁 Gagnant</strong>}
                </span>
                <span className="shrink-0 whitespace-nowrap tabular-nums">{pourcentage(c.probabilite)}</span>
              </div>
              <div className="mt-2 h-2 w-full rounded bg-zinc-500/20" aria-hidden="true">
                <div
                  className="h-2 rounded bg-amber-500 motion-safe:transition-[width] motion-safe:duration-1000 motion-safe:delay-[2200ms]"
                  style={{ width: largeurBarre(c.probabilite, resultat !== null, gagnant) }}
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
      <ZoneCroupier reflechit={reflechit === "indice"}>{indice && <Bulle reponse={indice} />}</ZoneCroupier>

      {connecte && cartes.length > 0 ? (
        !resultat && (
          <fieldset className="flex flex-col gap-3 rounded border p-3">
            <legend className="px-1 font-medium">Ta mise</legend>
            <label className="flex flex-col text-sm">
              Carte misée
              <select className="w-full rounded border px-2 py-1" value={carteValide} onChange={(e) => setCarte(e.target.value)}>
                {cartes.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.titre} ({c.grade}
                    {c.quantite > 1 && `, ×${c.quantite}`})
                  </option>
                ))}
              </select>
            </label>
            <ApercuCartes ids={[carteValide]} cartes={cartesTcg} libelle="Ta carte misée" />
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
              disabled={enAttente || !pari || !carteValide}
              className="self-start rounded border px-4 py-2 disabled:opacity-50"
            >
              Lancer la course
            </button>
          </fieldset>
        )
      ) : (
        <InvitationAMiser connecte={connecte} />
      )}

      {erreur && (
        <p role="alert" className="font-medium">
          {erreur}
        </p>
      )}

      {/* Le résultat est là tout de suite pour les lecteurs d'écran ; à l'écran, il apparaît quand les coureurs arrivent. */}
      {resultat && (
        <div className={`${styles.apresArrivee} flex flex-col gap-3`}>
          <p ref={resultatRef} tabIndex={-1} className="text-lg font-medium outline-none">
            {phraseResultat(resultat, titre)}
          </p>
          {resultat.celebration && <p className="text-lg font-bold">{resultat.celebration}</p>}
          {resultat.carteGagnee && <ApercuCartes ids={[resultat.carteGagnee]} cartes={cartesTcg} libelle="Ta nouvelle carte" />}
          {resultat.carteGagnee && (
            <Link className="self-start underline" href={`/inventions/${resultat.carteGagnee}`}>
              Voir la fiche de ta nouvelle carte
            </Link>
          )}
          <ZoneCroupier reflechit={reflechit === "commentaire"}>
            {commentaire && <Bulle reponse={commentaire.explication} />}
            {commentaire && <Bulle reponse={commentaire.salle} />}
          </ZoneCroupier>
          {commentaire && (
            <Link className="self-start underline" href={`/salles/${salleGagnante}`}>
              Visiter cette salle
            </Link>
          )}
          <button type="button" onClick={() => router.refresh()} className="self-start rounded border px-4 py-2">
            Nouvelle course
          </button>
        </div>
      )}
    </section>
  );
}
