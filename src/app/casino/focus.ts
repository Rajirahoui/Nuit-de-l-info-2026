import { useEffect, useRef, type RefObject } from "react";

/**
 * Quand le bouton pressé disparaît de l'écran (« Lancer la course », « Vrai », « Carte suivante »), le clavier
 * et le lecteur d'écran perdent leur place. On amène alors le focus sur ce qui remplace le bouton :
 * `const [cibleRef, focaliser] = useFocusSurDemande()`, `ref={cibleRef}` (avec tabIndex={-1}) sur l'élément
 * à rejoindre, et `focaliser()` juste avant de changer l'écran.
 * Le focus ne bouge que sur demande : jamais au chargement, ni quand la page réapparaît.
 */
export function useFocusSurDemande<T extends HTMLElement>(): [RefObject<T | null>, () => void] {
  const cibleRef = useRef<T>(null);
  const demande = useRef(false);
  useEffect(() => {
    if (!demande.current || !cibleRef.current) return;
    demande.current = false;
    cibleRef.current.focus();
  });
  const focaliser = () => {
    demande.current = true;
  };
  return [cibleRef, focaliser];
}
