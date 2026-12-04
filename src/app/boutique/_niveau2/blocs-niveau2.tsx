// Blocs du niveau 2 du défi Decathlon (#31), à poser dans la fiche produit caméléon (#24) :
// <BlocsNiveau2 supermodelId={produit.supermodelId} />
// HTML sémantique : une section titrée (h2) par bloc, tableau des tailles avec en-têtes, liens explicites.
import Link from "next/link";
import { niveau2De, volet2046De } from "../../../lib/boutique/niveau2";
import { ChercheurTaille } from "./chercheur-taille";

function Bloc({ id, titre, children }: { id: string; titre: string; children: React.ReactNode }) {
  return (
    <section aria-labelledby={id} className="flex flex-col gap-3 rounded border p-4">
      <h2 id={id} className="text-xl font-semibold">
        {titre}
      </h2>
      {children}
    </section>
  );
}

export function BlocsNiveau2({ supermodelId }: { supermodelId: string }) {
  const produit = niveau2De(supermodelId);
  if (!produit) return null;
  const en2046 = volet2046De(supermodelId);
  const { guideTailles, accessoires, secondeVie, miseEnSituation } = produit;
  const ancre = (bloc: string) => `niveau2-${supermodelId}-${bloc}`;
  const colonneMesure = guideTailles.unite === "cm" ? "Taille du cycliste (cm)" : "Pointure";

  return (
    <div className="flex flex-col gap-6">
      <Bloc id={ancre("tailles")} titre="Trouver sa taille">
        <table className="w-full border-collapse text-left">
          <caption className="text-left">
            Guide des tailles{guideTailles.indicatif ? " (repères indicatifs, à confirmer en magasin)" : ""}
          </caption>
          <thead>
            <tr>
              <th scope="col">Taille</th>
              <th scope="col">{colonneMesure}</th>
            </tr>
          </thead>
          <tbody>
            {guideTailles.lignes.map((ligne) => (
              <tr key={ligne.taille}>
                <th scope="row">{ligne.taille}</th>
                <td>
                  {ligne.min} à {ligne.max}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        {guideTailles.conseil && <p>Le conseil de Decathlon : {guideTailles.conseil}</p>}
        {guideTailles.remarque && <p className="text-sm">{guideTailles.remarque}</p>}
        <ChercheurTaille supermodelId={supermodelId} mesure={guideTailles.mesure} />
      </Bloc>

      <Bloc id={ancre("accessoires")} titre="Accessoires utiles">
        <ul className="flex flex-col gap-2">
          {accessoires.map((a) => (
            <li key={a.nom}>
              <span className="font-medium">{a.nom}</span> : {a.pourquoi}
            </li>
          ))}
        </ul>
      </Bloc>

      <Bloc id={ancre("seconde-vie")} titre="Seconde vie">
        <dl className="flex flex-col gap-2">
          <dt className="font-medium">Garantie</dt>
          <dd>{secondeVie.garantie}</dd>
          <dt className="font-medium">Entretien</dt>
          <dd>{secondeVie.entretien}</dd>
          <dt className="font-medium">Réparer plutôt que jeter</dt>
          <dd>
            {secondeVie.finDeVie}{" "}
            <a href={secondeVie.piecesDetachees} className="underline">
              Voir les pièces détachées sur decathlon.fr
            </a>
          </dd>
        </dl>
      </Bloc>

      <Bloc id={ancre("situation")} titre="En situation">
        <ul className="flex flex-col gap-2">
          {miseEnSituation.map((s) => (
            <li key={s.titre}>
              <span className="font-medium">{s.titre}</span> : {s.texte}
            </li>
          ))}
        </ul>
      </Bloc>

      {en2046 && (
        <Bloc id={ancre("2046")} titre="En 2046">
          <p>{en2046.texte}</p>
          <p>
            L&apos;invention qui a tout changé :{" "}
            <Link href={en2046.invention.lien} className="underline">
              {en2046.invention.titre} ({en2046.invention.annee})
            </Link>
            , à découvrir dans la{" "}
            <Link href={en2046.salle.lien} className="underline">
              salle {en2046.salle.nom}
            </Link>{" "}
            du musée.
          </p>
        </Bloc>
      )}
    </div>
  );
}
