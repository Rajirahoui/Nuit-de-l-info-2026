"use client";

// Lecture à voix haute du contenu principal (#34), avec la synthèse vocale du navigateur (Web Speech).
// Si le navigateur ne sait pas lire, on oriente vers le lecteur d'écran du système.
import { usePathname } from "next/navigation";
import { Suspense, useEffect, useId, useState, useSyncExternalStore } from "react";
import { choisirVoixFrancaise, decouperEnMorceaux, peutParler } from "./voix";

const rienAEcouter = () => () => {};

/** Le chemin se lit dans un Suspense (Cache Components, doc usePathname), comme le menu de l'en-tête. */
export function LectureVoix() {
  return (
    <Suspense fallback={null}>
      <LectureDeLaPage />
    </Suspense>
  );
}

// Le panneau vit dans la mise en page commune : il ne se démonte pas d'une page à l'autre.
// La clé remonte donc un lecteur neuf à chaque page, ce qui coupe la voix de la page quittée.
function LectureDeLaPage() {
  return <Lecteur key={usePathname()} />;
}

function Lecteur() {
  const titre = useId();
  const possible = useSyncExternalStore(rienAEcouter, () => peutParler(window), () => false);
  const [parle, setParle] = useState(false);

  // Coupe la voix quand le lecteur disparaît (changement de page).
  useEffect(() => () => window.speechSynthesis?.cancel(), []);

  function lire() {
    const synthese = window.speechSynthesis;
    synthese.cancel();
    const racine = document.getElementById("contenu") ?? document.querySelector("main") ?? document.body;
    const morceaux = decouperEnMorceaux(racine.innerText);
    if (morceaux.length === 0) return;

    const voix = choisirVoixFrancaise(synthese.getVoices());
    morceaux.forEach((morceau, i) => {
      const enonce = new SpeechSynthesisUtterance(morceau);
      enonce.lang = "fr-FR";
      if (voix) enonce.voice = voix;
      if (i === morceaux.length - 1) {
        enonce.onend = () => setParle(false);
        enonce.onerror = () => setParle(false);
      }
      synthese.speak(enonce);
    });
    setParle(true);
  }

  function arreter() {
    window.speechSynthesis.cancel();
    setParle(false);
  }

  return (
    <div role="group" aria-labelledby={titre} className="flex flex-col gap-2">
      <p id={titre} className="font-semibold">
        Lecture à voix haute
      </p>
      {possible ? (
        <button type="button" onClick={parle ? arreter : lire} className="self-start rounded border px-3 py-1">
          {parle ? "Arrêter la lecture" : "Lire la page"}
        </button>
      ) : (
        <p>
          Votre navigateur ne sait pas lire à voix haute : utilisez le lecteur d&apos;écran de votre système (Narrateur,
          VoiceOver ou TalkBack).
        </p>
      )}
    </div>
  );
}
