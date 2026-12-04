'use client';

import { usePathname } from 'next/navigation';
import type { ReactNode } from 'react';

/** Pages du casino sur papier, comme la boutique (#134) : l'accueil et la collection. Les tables de jeu gardent le tapis. */
const SUR_PAPIER = new Set(['/casino', '/casino/collection']);

/** Le cadre du casino : la police de la 404 « Rien ne va plus » partout, le tapis seulement aux tables de jeu (#96). */
export function Cadre({ police, children }: { police: string; children: ReactNode }) {
  const tapis = SUR_PAPIER.has(usePathname()) ? '' : ' casino';
  return <div className={`${police}${tapis} flex flex-1 flex-col`}>{children}</div>;
}
