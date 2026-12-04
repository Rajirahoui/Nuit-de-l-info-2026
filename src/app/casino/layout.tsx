import { Bungee } from "next/font/google";
import type { ReactNode } from "react";
import { Cadre } from "./cadre";

// Police et tapis de la 404 « Rien ne va plus » : le visiteur sait au premier coup d'œil qu'il est au casino (#96).
const bungee = Bungee({ variable: "--font-bungee", weight: "400", subsets: ["latin"] });

export default function LayoutCasino({ children }: { children: ReactNode }) {
  return (
    <Cadre police={bungee.variable}>
      {/* Le son des jeux se règle avec le bouton « Son » de l'en-tête, le même sur tout le site. */}
      {children}
    </Cadre>
  );
}
