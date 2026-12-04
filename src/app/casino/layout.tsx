import { Bungee } from "next/font/google";
import type { ReactNode } from "react";
import { BoutonSon } from "./bouton-son";
import { Cadre } from "./cadre";

// Police et tapis de la 404 « Rien ne va plus » : le visiteur sait au premier coup d'œil qu'il est au casino (#96).
const bungee = Bungee({ variable: "--font-bungee", weight: "400", subsets: ["latin"] });

export default function LayoutCasino({ children }: { children: ReactNode }) {
  return (
    <Cadre police={bungee.variable}>
      {/* Le son des jeux (jetons, cartes) est coupé par défaut : ce bouton l'active pour tout le casino. */}
      <div className="mx-auto flex w-full max-w-4xl justify-end px-6 pt-4">
        <BoutonSon />
      </div>
      {children}
    </Cadre>
  );
}
