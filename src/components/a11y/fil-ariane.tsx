// Fil d'Ariane des fiches (boutique, salles, inventions, défis) : le même repère partout, écrit une seule fois.
import Link from "next/link";
import { Fragment } from "react";

type Etape = { href: string; libelle: string };

/** Les pages au-dessus de celle-ci, en liens ; `ici` nomme la page en cours quand elle a sa place dans le fil. */
export function FilAriane({ etapes, ici }: { etapes: Etape[]; ici?: string }) {
  return (
    <nav aria-label="Fil d'Ariane" className="text-sm">
      {etapes.map((etape, rang) => (
        <Fragment key={etape.href}>
          {rang > 0 && " / "}
          <Link href={etape.href} className="underline">
            {etape.libelle}
          </Link>
        </Fragment>
      ))}
      {ici !== undefined && (
        <>
          {" / "}
          <span aria-current="page">{ici}</span>
        </>
      )}
    </nav>
  );
}
