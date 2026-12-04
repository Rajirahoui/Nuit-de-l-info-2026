"use client";

import { ApercuCartes, type CartesTcg } from "../apercu-cartes";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState, useTransition } from "react";
import { angleCase, dessinerCylindre } from "../../../components/musee3d/zones/cylindre.js";
import type { CarteMisable } from "../../../lib/cartes/collection";
import { MESSAGES_REFUS } from "../../../lib/jeux/refus";
import { lancerBille } from "../../../lib/jeux/roulette/actions";
import type { PariRoulette } from "../../../lib/jeux/roulette/roulette";
import { jouer } from "../../../lib/sons/sons";
import styles from "./roulette.module.css";

type Resultat = Extract<Awaited<ReturnType<typeof lancerBille>>, { ok: true }>;
type Choix = "rouge" | "noir" | "numero";
const TOUR = 360;

/** La rotation (degrés) qui amène la case `n` sous le repère du haut, après quelques tours de plus que `avant`. */
export function rotationVers(n: number, avant: number): number {
  const cible = 270 - (angleCase(n) * 180) / Math.PI; // le dessin part de 3 h, le repère est à midi
  const reste = (((cible - avant) % TOUR) + TOUR) % TOUR;
  return avant + 4 * TOUR + reste;
}

export function phrase(r: Resultat, titre: (id: string) => string): string {
  const tombee = `La bille tombe sur le ${r.tombee} ${r.couleur}.`;
  if (!r.gagne) return `${tombee} Perdu : ta carte « ${titre(r.cartePerdue!)} » reste sur la table.`;
  const gagnees = r.cartesGagnees.map((id) => `« ${titre(id)} »`).join(", ");
  if (r.cartePerdue) return `${tombee} Gagné : ta carte « ${titre(r.cartePerdue)} » monte d'un grade et devient ${gagnees}.`;
  return `${tombee} Gagné : tu gardes ta carte et tu gagnes ${gagnees}.`;
}

/** Écran de la roulette (#117) : le cylindre de la salle de jeu 3D, une carte misée sur une couleur ou un numéro. */
export function Roulette({
  cartes,
  titres,
  connecte = true,
  cartesTcg = {},
}: {
  cartes: CarteMisable[];
  titres: Record<string, string>;
  connecte?: boolean;
  /** Les cartes au design TCG, dessinées par la page. */
  cartesTcg?: CartesTcg;
}) {
  const router = useRouter();
  const canvas = useRef<HTMLCanvasElement>(null);
  const [carte, setCarte] = useState(cartes[0]?.id ?? "");
  const [choix, setChoix] = useState<Choix>("rouge");
  const [numero, setNumero] = useState(17);
  const [rotation, setRotation] = useState(0);
  const [resultat, setResultat] = useState<Resultat | null>(null);
  const [erreur, setErreur] = useState("");
  const [enCours, demarrer] = useTransition();
  // Le cylindre tourne 3 s : le libellé et le jeton attendent qu'il s'arrête (fin de la transition CSS).
  const [arrete, setArrete] = useState(true);
  const jetonEnAttente = useRef(false);
  // Après une perte ou un échange, la carte misée a quitté la collection : on retombe sur la première qui reste.
  const miseValide = cartes.some((c) => c.id === carte) ? carte : (cartes[0]?.id ?? "");

  useEffect(() => {
    const g = canvas.current?.getContext("2d");
    if (g) dessinerCylindre(g);
  }, []);

  function lancer() {
    const pari: PariRoulette = choix === "numero" ? { carte: miseValide, numero } : { carte: miseValide, couleur: choix };
    demarrer(async () => {
      try {
        const r = await lancerBille(pari);
        if (!r.ok) {
          setErreur(MESSAGES_REFUS[r.code]);
          return;
        }
        setErreur("");
        setRotation((avant) => rotationVers(r.tombee, avant));
        setResultat(r);
        // Mouvement réduit : pas de rotation animée, donc pas de fin de transition à attendre.
        if (window.matchMedia?.("(prefers-reduced-motion: reduce)").matches) {
          if (r.gagne) jouer("jeton");
        } else {
          setArrete(false);
          jetonEnAttente.current = r.gagne;
        }
        router.refresh(); // la collection a changé
      } catch {
        setErreur("La bille a sauté hors du cylindre. Réessaie dans un instant.");
      }
    });
  }

  return (
    <section className="flex w-full flex-col items-start gap-4">
      {/* Le cylindre prend la largeur de l'écran, jusqu'à 32 rem : lisible sur mobile comme sur ordinateur. */}
      <div className="relative w-full max-w-lg self-center">
        <span aria-hidden className="absolute -top-5 left-1/2 z-10 -translate-x-1/2 text-4xl">▼</span>
        <canvas
          ref={canvas}
          width={1024}
          height={1024}
          role="img"
          aria-label={resultat && arrete ? `Le cylindre s'arrête sur le ${resultat.tombee} ${resultat.couleur}` : "Le cylindre de la roulette, 0 à 36"}
          onTransitionEnd={() => {
            setArrete(true);
            if (jetonEnAttente.current) jouer("jeton");
            jetonEnAttente.current = false;
          }}
          className="aspect-square w-full rounded-full motion-safe:transition-transform motion-safe:duration-[3000ms] motion-safe:ease-out"
          style={{ transform: `rotate(${rotation}deg)` }}
        />
      </div>

      {cartes.length === 0 ? (
        <p>
          {connecte ? "Il te faut une carte à miser : " : "Connecte-toi pour miser une carte : "}
          <Link className="underline" href={connecte ? "/casino/collection" : "/compte?suite=/casino/roulette"}>
            {connecte ? "tire ta carte gratuite" : "ton compte"}
          </Link>
          .
        </p>
      ) : (
        <form
          className="flex flex-col gap-3"
          onSubmit={(e) => {
            e.preventDefault();
            lancer();
          }}
        >
          <label className="flex flex-col text-sm">
            Carte misée
            <select className="w-full rounded border px-2 py-1" value={miseValide} onChange={(e) => setCarte(e.target.value)}>
              {cartes.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.titre} ({c.grade}
                  {c.quantite > 1 ? `, ×${c.quantite}` : ""})
                </option>
              ))}
            </select>
          </label>
          <ApercuCartes ids={[miseValide]} cartes={cartesTcg} libelle="Ta carte misée" />
          <fieldset className="flex flex-wrap items-center gap-4">
            <legend className="text-sm">Ta mise</legend>
            {(["rouge", "noir", "numero"] as const).map((c) => (
              <label key={c} className="flex items-center gap-1">
                <input type="radio" name="choix" value={c} checked={choix === c} onChange={() => setChoix(c)} />
                {c === "numero" ? "Numéro exact" : c === "rouge" ? "Rouge" : "Noir"}
              </label>
            ))}
            {choix === "numero" && (
              <label className="flex items-center gap-1 text-sm">
                Numéro
                <input
                  type="number"
                  min={0}
                  max={36}
                  required
                  className="w-16 rounded border px-2 py-1"
                  value={numero}
                  onChange={(e) => setNumero(Number(e.target.value))}
                />
              </label>
            )}
          </fieldset>
          <button type="submit" disabled={enCours} className="self-start rounded border px-4 py-2 disabled:opacity-50">
            Lancer la bille
          </button>
        </form>
      )}

      <div aria-live="polite">
        {erreur && <p role="alert">{erreur}</p>}
        {resultat && !erreur && <p className={`font-medium ${styles.apresArret}`}>{phrase(resultat, (id) => titres[id] ?? id)}</p>}
        {resultat && !erreur && (
          // Les cartes gagnées apparaissent avec le résultat, quand le cylindre s'arrête.
          <div className={styles.apresArret}>
            <ApercuCartes ids={resultat.cartesGagnees} cartes={cartesTcg} libelle="Tes cartes gagnées" />
          </div>
        )}
      </div>
    </section>
  );
}
