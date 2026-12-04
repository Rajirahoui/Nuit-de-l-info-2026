"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

/** Les sections du musée, dans l'ordre du menu (#15). */
export const SECTIONS = [
  { href: "/salles", libelle: "Salles" },
  { href: "/casino", libelle: "Casino" },
  { href: "/boutique", libelle: "Boutique" },
  { href: "/casino/collection", libelle: "Ma collection" },
  { href: "/compte", libelle: "Compte" },
] as const;

/** La section de la page en cours ; « Casino » s'efface devant « Ma collection », qui a son propre lien. */
export function estActif(href: string, chemin: string): boolean {
  if (chemin === href) return true;
  if (!chemin.startsWith(`${href}/`)) return false;
  return !SECTIONS.some((s) => s.href !== href && s.href.startsWith(`${href}/`) && (chemin === s.href || chemin.startsWith(`${s.href}/`)));
}

/** Le menu marque la page en cours ; avec Cache Components il lit le chemin dans un Suspense (voir Entete). */
export function Navigation() {
  return <Menu chemin={usePathname()} />;
}

/** Le menu sans page active : repli du Suspense, prérendu pour toutes les pages (doc usePathname, Cache Components). */
export function Menu({ chemin }: { chemin: string }) {
  return (
    <nav aria-label="Menu principal">
      <ul className="flex flex-wrap gap-x-1">
        {SECTIONS.map((s) => {
          const actif = estActif(s.href, chemin);
          return (
            <li key={s.href}>
              <Link
                href={s.href}
                aria-current={actif ? "page" : undefined}
                className={`inline-flex min-h-11 items-center rounded-lg px-4 font-semibold underline-offset-4 ${actif ? "bg-gold text-ink" : "text-white hover:underline"}`}
              >
                {s.libelle}
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
