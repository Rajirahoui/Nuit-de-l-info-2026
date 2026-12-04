"use client";

// Musée 3D de l'accueil : le canvas et l'interface de la maquette V10, le moteur chargé dans le navigateur seulement.
import { useRouter } from "next/navigation";
import { useEffect, useRef } from "react";
import type { Musee, demarrerMusee } from "./moteur/demarrer";
import { VueListe } from "./interface/VueListe";
import type { PlanMusee } from "./plan/types";
import "./musee3d.css";

type Props = { plan: PlanMusee; demarrer?: typeof demarrerMusee };

export function Musee3D({ plan, demarrer }: Props) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const router = useRouter();

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    let annule = false;
    let musee: Musee | null = null;
    // Un tour de boucle avant de démarrer : en mode strict, le premier montage est annulé avant de lancer le moteur.
    const minuteur = setTimeout(async () => {
      if (annule) return;
      try {
        const lancer = demarrer ?? (await import("./moteur/demarrer")).demarrerMusee;
        const m = await lancer(canvas, plan, { ouvrir: (lien) => router.push(lien) });
        if (annule) return m.arreter();
        musee = m;
        const voir = new URLSearchParams(window.location.search).get("voir");
        if (voir) m.allerA(voir);
      } catch (erreur) {
        console.warn("Musée 3D indisponible, la vue liste reste accessible.", erreur);
      }
    }, 0);
    return () => {
      annule = true;
      clearTimeout(minuteur);
      musee?.arreter();
    };
  }, [plan, demarrer, router]);

  return (
    <div className="musee3d">
      <canvas
        id="scene"
        ref={canvasRef}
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
            <button type="button" className="list-btn" id="open-list">Vue liste</button>
          </nav>
        </div>
      </header>
      <p className="hint" id="hint">
        <span id="hint-lock">Clique une fois dans le musée pour regarder à la souris</span> · <kbd>ZQSD</kbd> marcher · <kbd>E</kbd> audioguide · <kbd>R</kbd> fiche · <kbd>J</kbd> plan · <kbd>P</kbd> photo · <kbd>Tab</kbd> portes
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
          <div className="page-bar"><h1 id="plan-title">Plan du musée</h1><button type="button" className="btn btn-gold" id="close-plan">Retour en 3D</button></div>
          <svg className="plan-map" id="plan-map" viewBox="-28 -36 56 68" aria-hidden="true" />
          <ul className="plan-rooms" id="plan-rooms" />
        </div>
      </section>
      <section className="list" id="photo" hidden role="dialog" aria-modal="true" aria-labelledby="photo-title">
        <div className="list-inner photo-view">
          <div className="page-bar"><h1 id="photo-title">Ta carte postale</h1><button type="button" className="btn btn-gold" id="close-photo">Retour en 3D</button></div>
          {/* eslint-disable-next-line @next/next/no-img-element -- capture du canvas en data URL, pas une image optimisable */}
          <img id="photo-img" alt="Photo prise dans le musée" />
          <p className="notice">Clic droit (ou appui long) sur l’image pour l’enregistrer.</p>
        </div>
      </section>
      <div className="label" id="label" hidden><b id="label-title" /><small id="label-sub" /></div>
      <p className="sr-only" aria-live="polite" id="live" />
      <div className="loader" id="loader"><h1>Musée 2046</h1><p id="loader-text">Accrochage des tableaux…</p></div>
      <section className="list" id="list" hidden aria-labelledby="list-title" role="dialog" aria-modal="true">
        <div className="list-inner">
          <div className="page-bar"><h1 id="list-title">Toute la visite</h1><button type="button" className="btn btn-gold" id="close-list">Retour en 3D</button></div>
          <p className="notice" id="no3d" hidden>La 3D n’est pas disponible sur cet appareil. Toutes les œuvres restent accessibles ici.</p>
          {/* Liste de la maquette, remplie par le moteur : remplacée par la vue liste du plan (#74). */}
          <div id="list-groups" hidden />
          <VueListe plan={plan} />
          <section><h2>Crédits des photos et des modèles 3D</h2><div className="credits" id="credits">Chargement…</div></section>
        </div>
      </section>
      <section className="page" id="page" hidden aria-hidden="true" />
    </div>
  );
}
