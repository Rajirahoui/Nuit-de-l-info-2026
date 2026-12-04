import type { ReactNode } from "react";

/** Cartes au design TCG, dessinées par la page (cartes-tcg.tsx), par identifiant d'invention. */
export type CartesTcg = Record<string, ReactNode>;

/** Montre des cartes TCG (la carte misée, les cartes gagnées), chacune une fois, un peu plus larges que dans la collection : le titre laisse la place au texte. */
export function ApercuCartes({ ids, cartes, libelle }: { ids: string[]; cartes: CartesTcg; libelle: string }) {
  const vues = [...new Set(ids)].filter((id) => id in cartes);
  if (vues.length === 0) return null;
  return (
    <ul aria-label={libelle} className="flex flex-wrap gap-4">
      {vues.map((id) => (
        <li key={id} className="w-60 max-w-full">
          {cartes[id]}
        </li>
      ))}
    </ul>
  );
}
