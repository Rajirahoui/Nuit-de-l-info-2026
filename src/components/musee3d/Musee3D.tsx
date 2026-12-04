"use client";

// Musée 3D de l'accueil : le canvas et l'interface de la maquette V10, le moteur chargé dans le navigateur seulement.
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useRef, type MouseEvent } from "react";
import type { Musee, demarrerMusee } from "./moteur/demarrer";
import { fermerPanneau, fermerPanneauOuvert, ouvrirPanneau } from "./panneaux";
import { idVoir, lienDe } from "./plan/liens";
import type { ElementMusee, IdZone, PlanMusee } from "./plan/types";
import "./musee3d.css";

type Props = { plan: PlanMusee; demarrer?: typeof demarrerMusee };

/** Ordre de la visite dans la vue liste : l'entrée, les quatre galeries, puis les défis, le jeu et la boutique. */
const ORDRE_DES_ZONES: IdZone[] = ["atrium", "sante", "espace", "numerique", "climat", "defis", "jeu", "boutique"];

/** Ce que la vue liste dit sous le nom de l'élément. */
const SOUS_TITRES: Record<Exclude<ElementMusee["type"], "invention">, string> = {
  salle: "La salle et son parcours",
  defi: "Défi de la Nuit de l’Info",
  produit: "Fiche produit Decathlon",
  jeu: "Casino des inventions",
};

function sousTitre(element: ElementMusee): string {
  if (element.type !== "invention") return SOUS_TITRES[element.type];
  const photo = element.credit ? ` · Photo : ${element.credit}` : "";
  return `${element.annee} · ${element.grade}${photo}`;
}

/**
 * La vue liste, rendue ici à partir du plan : de vrais liens vers les pages de l'appli.
 * Elle ne dépend ni de WebGL ni du moteur : elle est là dès le premier affichage, même si la 3D ne démarre jamais.
 */
function ListeDuPlan({ plan }: { plan: PlanMusee }) {
  return ORDRE_DES_ZONES.map((id) => {
    const zone = plan.zones[id];
    const elements = [...zone.cadres, ...zone.objets];
    if (elements.length === 0) return null;
    return (
      <section key={id}>
        <h3>{zone.nom}</h3>
        <ul>
          {elements.map((element) => (
            <li key={`${element.type}-${element.id}`}>
              {/* pas de préchargement : la liste compte une quarantaine de pages */}
              <Link href={lienDe(element)} prefetch={false}>
                {element.type === "invention" ? element.titre : element.nom}
                <small>{sousTitre(element)}</small>
              </Link>
            </li>
          ))}
        </ul>
      </section>
    );
  });
}

/** Un élément de l'interface du musée, retrouvé à partir d'un autre (bouton cliqué, canvas). */
const piece = (depuis: Element, id: string) => (depuis.closest(".musee3d") as HTMLElement).querySelector(`#${id}`) as HTMLElement;

/**
 * Le moteur n'a pas pu se charger : personne d'autre ne lèvera l'écran de chargement.
 * On montre la vue liste et son avis, sans bouton « Retour en 3D » (il n'y a pas de 3D) ni dialogue modal,
 * et sans les crédits des photos et modèles 3D que seul le moteur connaît.
 */
function montrerSans3D(canvas: HTMLCanvasElement) {
  piece(canvas, "loader").hidden = true;
  piece(canvas, "no3d").hidden = false;
  piece(canvas, "close-list").hidden = true;
  piece(canvas, "credits-3d").hidden = true;
  piece(canvas, "list").removeAttribute("aria-modal");
  piece(canvas, "list").setAttribute("role", "region");
  piece(canvas, "list").hidden = false;
}

/** « Vue liste » : le focus va d'abord au bouton cliqué (Safari ne le fait pas), pour y revenir à la fermeture. */
function ouvrirListe(clic: MouseEvent<HTMLButtonElement>) {
  clic.currentTarget.focus();
  ouvrirPanneau(piece(clic.currentTarget, "list"));
}

/** « Retour en 3D » : ferme le panneau du bouton. */
const fermer = (clic: MouseEvent<HTMLButtonElement>) => fermerPanneau(clic.currentTarget.closest(".list") as HTMLElement);

export function Musee3D({ plan, demarrer }: Props) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const router = useRouter();

  useEffect(() => {
    // Dans un effet, le canvas rendu plus bas est toujours là.
    const canvas = canvasRef.current as HTMLCanvasElement;
    let annule = false;
    let musee: Musee | null = null;
    // Un tour de boucle avant de démarrer : en mode strict, le premier montage est annulé (minuteur retiré) avant de lancer le moteur.
    const minuteur = setTimeout(async () => {
      try {
        const lancer = demarrer ?? (await import("./moteur/demarrer")).demarrerMusee;
        const m = await lancer(canvas, plan, { ouvrir: (lien) => router.push(lien) });
        if (annule) return m.arreter();
        musee = m;
        const voir = idVoir(window.location.search);
        if (voir) m.allerA(voir);
      } catch (erreur) {
        console.warn("Musée 3D indisponible, la vue liste reste accessible.", erreur);
        if (!annule) montrerSans3D(canvas);
      }
    }, 0);
    return () => {
      annule = true;
      clearTimeout(minuteur);
      musee?.arreter();
    };
  }, [plan, demarrer, router]);

  // Échap ferme le panneau ouvert (vue liste, plan ou carte postale), avec ou sans moteur.
  useEffect(() => {
    const racine = (canvasRef.current as HTMLCanvasElement).parentElement as HTMLElement;
    const surTouche = (touche: KeyboardEvent) => {
      if (touche.key === "Escape") fermerPanneauOuvert(racine);
    };
    document.addEventListener("keydown", surTouche);
    return () => document.removeEventListener("keydown", surTouche);
  }, []);

  return (
    <div className="musee3d">
      <canvas
        id="scene"
        ref={canvasRef}
        role="img"
        aria-label="Visite en 3D du Musée 2046 : un grand salon musée et casino, la salle des défis et la boutique Decathlon. La vue liste donne accès aux mêmes œuvres sans 3D."
      />
      <header className="hud-top">
        <div className="brand">
          <strong>Musée 2046</strong>
          <span id="room-name">Atrium d’entrée</span>
        </div>
        <div className="hud-right">
          <nav className="seg" aria-label="Salles">
            <button type="button" data-room="hall" aria-current="true">Atrium</button>
            <button type="button" data-room="jeu">Jeu</button>
            <button type="button" data-room="defis">Défis</button>
            <button type="button" data-room="boutique">Boutique</button>
            <button type="button" data-room="sante">Santé</button>
            <button type="button" data-room="espace">Espace</button>
            <button type="button" data-room="comm">Numérique</button>
            <button type="button" data-room="climat">Climat</button>
            <button type="button" className="list-btn" id="open-list" onClick={ouvrirListe}>Vue liste</button>
            {/* Le musée occupe l'écran et garde pour lui le glisser du doigt : ce lien mène à la suite de la page. */}
            <a className="list-btn" href="#sans-3d">Sans 3D ↓</a>
          </nav>
        </div>
      </header>
      <p className="hint" id="hint">
        <span id="hint-lock">Clique une fois dans le musée pour regarder à la souris</span> · <kbd>ZQSD</kbd> marcher · <kbd>E</kbd> audioguide · <kbd>R</kbd> fiche · <kbd>J</kbd> plan · <kbd>P</kbd> photo · <kbd>Tab</kbd> portes (souris capturée)
      </p>
      <div className="crosshair" id="crosshair" aria-hidden="true" />
      <div className="peek" id="peek" hidden><b id="peek-title" /><small id="peek-sub" /></div>
      <div id="door-labels" aria-hidden="true" />
      <div className="bubble" id="bubble" hidden role="status">
        <strong>Audioguide</strong>
        <p id="bubble-text" />
        <div className="actions">
          <button type="button" className="btn btn-primary" id="bubble-go">Y aller</button>
          <button type="button" className="btn btn-ghost" id="bubble-close">Fermer</button>
        </div>
      </div>
      <div className="flash" id="flash" />
      <section className="list" id="plan" hidden role="dialog" aria-modal="true" aria-labelledby="plan-title">
        <div className="list-inner">
          <div className="page-bar"><h2 id="plan-title">Plan du musée</h2><button type="button" className="btn btn-gold" id="close-plan" onClick={fermer}>Retour en 3D</button></div>
          <svg className="plan-map" id="plan-map" viewBox="-28 -36 56 68" aria-hidden="true" />
          <ul className="plan-rooms" id="plan-rooms" />
        </div>
      </section>
      <section className="list" id="photo" hidden role="dialog" aria-modal="true" aria-labelledby="photo-title">
        <div className="list-inner photo-view">
          <div className="page-bar"><h2 id="photo-title">Ta carte postale</h2><button type="button" className="btn btn-gold" id="close-photo" onClick={fermer}>Retour en 3D</button></div>
          {/* eslint-disable-next-line @next/next/no-img-element -- capture du canvas en data URL, pas une image optimisable */}
          <img id="photo-img" alt="Photo prise dans le musée" />
          <p className="notice">Clic droit (ou appui long) sur l’image pour l’enregistrer.</p>
        </div>
      </section>
      <div className="label" id="label" hidden><b id="label-title" /><small id="label-sub" /></div>
      <p className="sr-only" aria-live="polite" id="live" />
      <div className="loader" id="loader">
        <h2>Musée 2046</h2>
        <p id="loader-text">Accrochage des tableaux…</p>
        {/* La vue liste n'attend pas la 3D : elle s'ouvre par-dessus l'écran de chargement. */}
        <button type="button" className="btn btn-ghost" id="loader-list" onClick={ouvrirListe}>Voir la liste en attendant</button>
      </div>
      <section className="list" id="list" hidden aria-labelledby="list-title" role="dialog" aria-modal="true">
        <div className="list-inner">
          <div className="page-bar"><h2 id="list-title">Toute la visite</h2><button type="button" className="btn btn-gold" id="close-list" onClick={fermer}>Retour en 3D</button></div>
          <p className="notice" id="no3d" hidden>La 3D n’est pas disponible sur cet appareil. Toutes les œuvres restent accessibles ici.</p>
          <div id="list-groups"><ListeDuPlan plan={plan} /></div>
          <section id="credits-3d"><h3>Crédits des photos et des modèles 3D</h3><div className="credits" id="credits">Chargement…</div></section>
        </div>
      </section>
      <section className="page" id="page" hidden aria-hidden="true" />
    </div>
  );
}
