import type { Metadata } from "next";
import { Fraunces, Inter } from "next/font/google";
import { LienEvitement } from "../components/a11y/panneau";
import { Entete, Pied } from "../components/entete";
import "./globals.css";

// Polices de la maquette : Fraunces pour les titres, Inter pour le texte.
const fraunces = Fraunces({
  variable: "--font-fraunces",
  subsets: ["latin"],
  weight: ["600", "700"],
});

const inter = Inter({
  variable: "--font-inter",
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
});

export const metadata: Metadata = {
  title: "Musée des réussites de l'Humanité",
  description: "Les réussites de l'Humanité de 2006 à 2046, un musée ouvert à toutes et tous.",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="fr"
      className={`${fraunces.variable} ${inter.variable} h-full antialiased`}
    >
      <body className="min-h-full flex flex-col">
        {/* Mise en page commune (#15) : lien d'évitement et panneau d'accessibilité de #34. */}
        <LienEvitement />
        <Entete />
        {/* Cible du lien « Aller au contenu » : chaque page garde son propre <main>. */}
        <div id="contenu" tabIndex={-1} className="flex flex-1 flex-col outline-none">
          {children}
        </div>
        <Pied />
      </body>
    </html>
  );
}
