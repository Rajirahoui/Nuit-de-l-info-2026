// Ce que dit le croupier, partagé par la course et le bluff : une seule bulle, un seul badge, une seule attente.
import type { ReactNode } from "react";
import type { ReponseCroupier } from "../../lib/jeux/croupier/actions";

/** Un texte du croupier. Le badge « Croupier IA » dit au visiteur que c'est l'IA qui parle (#96). */
export function Bulle({ reponse }: { reponse: ReponseCroupier }) {
  return (
    <p className="casino-bulle">
      {reponse.source === "ia" ? (
        <span className="casino-badge-ia">Croupier IA</span>
      ) : (
        <span className="font-medium">Le croupier : </span>
      )}
      {reponse.texte}
    </p>
  );
}

/**
 * La zone où parle le croupier : l'attente (« Le croupier réfléchit… », pendant l'appel à l'IA, 3 à 30 s), puis ses bulles.
 * C'est la seule zone annoncée par les lecteurs d'écran (role="status") : pas de zone annoncée dans une autre.
 * Vide, elle ne prend pas de place.
 */
export function ZoneCroupier({ reflechit, children }: { reflechit: boolean; children?: ReactNode }) {
  return (
    <div role="status" className="flex flex-col gap-3 empty:hidden">
      {reflechit && <p className="casino-reflexion">Le croupier réfléchit…</p>}
      {children}
    </div>
  );
}
