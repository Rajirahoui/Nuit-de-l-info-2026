// @ts-nocheck -- exemple de donnée, pas du code à exécuter (lodash n'est pas installé).
// Exemple volontairement gourmand, pour les tests de GreenSkill.
import { useState } from "react";
// Poids : import de la bibliothèque entière au lieu d'un seul module.
import _ from "lodash";

export function doublons(liste: string[]) {
  // Algorithme : double boucle imbriquée, O(n²).
  const trouves = [];
  for (const a of liste) {
    for (const b of liste) {
      if (a === b) trouves.push(a);
    }
  }
  // Chaîne : concaténation dans une boucle.
  let resume = "";
  for (const t of trouves) resume += t + ",";
  return { trouves, resume, unique: _.uniq(trouves) };
}

export async function chargerProduits(ids: string[]) {
  const produits = [];
  for (const id of ids) {
    // Appel réseau en boucle : une requête par identifiant.
    const reponse = await fetch(`/api/produits/${id}`);
    produits.push(await reponse.json());
  }
  return produits;
}

export function Liste({ elements }: { elements: string[] }) {
  const [compte, setCompte] = useState(0);
  // setState appelé pendant le rendu : re-rendu à chaque passage.
  // eslint-disable-next-line react-hooks/set-state-in-render -- volontaire, c'est le défaut détecté
  setCompte(elements.length);
  return (
    <ul>
      {elements.map((e) => (
        <li key={e} style={{ color: "red" }}>
          {e} {compte}
        </li>
      ))}
    </ul>
  );
}
