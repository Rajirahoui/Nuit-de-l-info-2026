"use client";

// Panneau d'accessibilité (#34) et lien d'évitement, à poser dans la mise en page commune (#15) :
//   <LienEvitement /> tout en haut du <body>, <PanneauA11y /> dans l'en-tête, et id="contenu" sur <main>.
// Les choix s'appliquent à toute la page (attributs data-a11y-* sur <html>, styles dans a11y.css).
import { useEffect, useId, useMemo, useRef, useState, useSyncExternalStore } from "react";
import "./a11y.css";
import { LectureVoix } from "./lecture-voix";
import {
  appliquerA11y,
  CLE_STOCKAGE,
  ecrirePrefs,
  lirePrefs,
  PREFS_PAR_DEFAUT,
  type PrefsA11y,
  type Taille,
} from "./preferences";

export function LienEvitement() {
  return (
    <a href="#contenu" className="a11y-evitement">
      Aller au contenu
    </a>
  );
}

const TAILLES: { valeur: Taille; libelle: string }[] = [
  { valeur: "normale", libelle: "Normale" },
  { valeur: "grande", libelle: "Grande" },
  { valeur: "tres-grande", libelle: "Très grande" },
];

const MODES: { cle: "espacement" | "contraste" | "epure"; libelle: string }[] = [
  { cle: "espacement", libelle: "Espacer le texte" },
  { cle: "contraste", libelle: "Contraste renforcé" },
  { cle: "epure", libelle: "Lecture épurée" },
];

function stockage(): Storage | null {
  try {
    return window.localStorage;
  } catch {
    return null;
  }
}

// Les choix du visiteur vus comme une source externe : le stockage du navigateur, ou la mémoire
// de la page s'il est bloqué. Côté serveur : réglages par défaut, puis le navigateur prend le relais.
let memoire: string | null = null;
const abonnes = new Set<() => void>();

function lireBrut(): string | null {
  try {
    return window.localStorage.getItem(CLE_STOCKAGE) ?? memoire;
  } catch {
    return memoire;
  }
}

function sAbonner(avertir: () => void) {
  abonnes.add(avertir);
  window.addEventListener("storage", avertir);
  return () => {
    abonnes.delete(avertir);
    window.removeEventListener("storage", avertir);
  };
}

function enregistrer(prefs: PrefsA11y) {
  memoire = JSON.stringify(prefs);
  ecrirePrefs(stockage(), prefs);
  abonnes.forEach((avertir) => avertir());
}

export function PanneauA11y() {
  const idPanneau = useId();
  const nomTaille = useId();
  const bouton = useRef<HTMLButtonElement>(null);
  const [ouvert, setOuvert] = useState(false);
  // `undefined` : rendu du serveur, repris tel quel par le navigateur le temps de l'hydratation.
  const brut = useSyncExternalStore(sAbonner, lireBrut, () => undefined);
  const prefs = useMemo(() => lirePrefs({ getItem: () => brut ?? null }), [brut]);

  // Applique les choix à toute la page (<html>) dès qu'ils changent. Pendant l'hydratation on n'y touche pas :
  // le script de <head> (avant-affichage.ts) a déjà posé les attributs, les retirer ferait clignoter la page.
  useEffect(() => {
    if (brut === undefined) return;
    appliquerA11y(prefs, document.documentElement);
  }, [brut, prefs]);

  // Échap ferme le panneau où que soit le focus (bouton compris) et rend le focus au bouton.
  useEffect(() => {
    if (!ouvert) return;
    function fermerAvecEchap(evenement: KeyboardEvent) {
      if (evenement.key !== "Escape") return;
      setOuvert(false);
      bouton.current?.focus();
    }
    document.addEventListener("keydown", fermerAvecEchap);
    return () => document.removeEventListener("keydown", fermerAvecEchap);
  }, [ouvert]);

  return (
    // Mobile : le panneau s'ancre à la page (pas au bouton) et prend toute la largeur moins 1 rem de chaque côté ;
    // dès 640 px, il redevient une bulle de 18 rem sous le bouton. Trop haut, il défile dans sa propre boîte.
    <div className="ml-auto sm:relative">
      <button
        ref={bouton}
        type="button"
        aria-expanded={ouvert}
        aria-controls={idPanneau}
        onClick={() => setOuvert(!ouvert)}
        className="min-h-11 rounded-lg border border-white/70 px-3 py-1 font-semibold text-white hover:bg-white/10"
      >
        Accessibilité
      </button>
      <div
        id={idPanneau}
        hidden={!ouvert}
        className="absolute inset-x-4 z-50 mt-2 flex max-h-[75dvh] flex-col gap-4 overflow-y-auto overscroll-contain rounded border bg-background p-4 text-foreground sm:inset-x-auto sm:right-0 sm:w-72 sm:max-w-[calc(100vw-2rem)]"
      >
        <fieldset className="flex flex-col gap-1">
          <legend className="font-semibold">Taille du texte</legend>
          {TAILLES.map((t) => (
            <label key={t.valeur} className="flex items-center gap-2">
              <input
                type="radio"
                name={nomTaille}
                value={t.valeur}
                checked={prefs.taille === t.valeur}
                onChange={() => enregistrer({ ...prefs, taille: t.valeur })}
              />
              {t.libelle}
            </label>
          ))}
        </fieldset>

        <div className="flex flex-col gap-1">
          {MODES.map((m) => (
            <label key={m.cle} className="flex items-center gap-2">
              <input type="checkbox" checked={prefs[m.cle]} onChange={(e) => enregistrer({ ...prefs, [m.cle]: e.target.checked })} />
              {m.libelle}
            </label>
          ))}
        </div>

        <LectureVoix />

        <button type="button" onClick={() => enregistrer(PREFS_PAR_DEFAUT)} className="self-start rounded border px-3 py-1">
          Réinitialiser
        </button>
      </div>
    </div>
  );
}
