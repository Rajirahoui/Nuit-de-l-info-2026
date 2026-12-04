"use client";

// Mise en situation terrain (#99) : route, gravier ou boue change les conseils (pression, pneus, accessoires).
// Boutons radio légendés, au clavier (flèches) ; les conseils du terrain choisi sont annoncés aux lecteurs d'écran.
import { useId, useState } from "react";
import type { IdTerrain, Terrain } from "../../../lib/boutique/niveau2";

export function ChoixTerrain({ terrains, auDepart = "gravier" }: { terrains: Terrain[]; auDepart?: IdTerrain }) {
  const nom = useId();
  const [choisi, setChoisi] = useState<IdTerrain>(auDepart);
  const terrain = terrains.find((t) => t.id === choisi) ?? terrains[0];
  if (!terrain) return null;

  return (
    <div className="flex flex-col gap-3">
      <fieldset className="flex flex-wrap gap-4">
        <legend className="mb-2 font-medium">Votre terrain</legend>
        {terrains.map((t) => (
          <label key={t.id} className="flex items-center gap-2">
            <input type="radio" name={nom} value={t.id} checked={choisi === t.id} onChange={() => setChoisi(t.id)} />
            {t.nom}
          </label>
        ))}
      </fieldset>
      <dl aria-live="polite" className="grid gap-2 sm:grid-cols-[auto_1fr]">
        <dt className="font-medium">Pression</dt>
        <dd>{terrain.conseils.pression}</dd>
        <dt className="font-medium">Pneus</dt>
        <dd>{terrain.conseils.pneus}</dd>
        <dt className="font-medium">Accessoires</dt>
        <dd>{terrain.conseils.accessoires}</dd>
        <dt className="font-medium">Après la sortie</dt>
        <dd>{terrain.conseils.apres}</dd>
      </dl>
      <p className="text-sm">Repères tirés de la fiche Decathlon du vélo (pression du pneu : 2,5 à 3,5 bar).</p>
    </div>
  );
}
