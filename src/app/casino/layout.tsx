import { Bungee } from "next/font/google";
import type { ReactNode } from "react";

// Police et tapis de la 404 « Rien ne va plus » : le visiteur sait au premier coup d'œil qu'il est au casino (#96).
const bungee = Bungee({ variable: "--font-bungee", weight: "400", subsets: ["latin"] });

export default function LayoutCasino({ children }: { children: ReactNode }) {
  return <div className={`${bungee.variable} casino flex flex-1 flex-col`}>{children}</div>;
}
