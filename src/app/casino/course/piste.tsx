import type { CoureurAffiche } from "./course";
import styles from "./piste.module.css";

/** Où s'arrête un coureur (en % de la piste) : le gagnant passe la ligne, les autres d'autant plus loin que leur cote est forte. */
export function positionArrivee(probabilite: number, gagnant: boolean): number {
  return gagnant ? 100 : Math.min(90, 45 + Math.round(probabilite * 80));
}

/** Durée de la course d'un coureur : le gagnant arrive le premier, à 2,2 s ; les autres un peu après. */
export function dureeCourse(rang: number, gagnant: boolean): string {
  return gagnant ? "2.2s" : `${2.4 + rang * 0.15}s`;
}

/** La piste (#21) : un couloir par invention, la ligne d'arrivée à droite. Décorative : les cotes et le résultat sont écrits à côté. */
export function Piste({ coureurs, gagnant }: { coureurs: Pick<CoureurAffiche, "id" | "titre" | "probabilite">[]; gagnant: string | null }) {
  return (
    <div aria-hidden="true" className="flex w-full flex-col gap-1.5 rounded-xl bg-[#2F5D34] p-3 shadow-inner">
      {coureurs.map((c, rang) => {
        const premier = gagnant === c.id;
        const position = gagnant ? positionArrivee(c.probabilite, premier) : 0;
        return (
          <div key={c.id} className="relative h-10 rounded bg-[#B5753F]">
            <div className={`${styles.arrivee} absolute inset-y-0 right-0 w-2`} />
            <div
              className={`${styles.coureur} absolute top-1/2 flex -translate-y-1/2 items-center gap-1 whitespace-nowrap rounded-full px-2 py-1 text-xs font-semibold shadow ${premier ? "bg-[#FFD23F] text-[#1A1030]" : "bg-[#FFF7E6] text-[#1A1030]"}`}
              style={{ left: `calc(${position}% - ${(position / 100) * 9}rem)`, transitionDuration: dureeCourse(rang, premier) }}
            >
              <span>{premier ? "🏆" : rang + 1}</span>
              <span className="max-w-[7rem] truncate">{c.titre}</span>
            </div>
          </div>
        );
      })}
    </div>
  );
}
