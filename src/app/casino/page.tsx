import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { urlVoir } from "../../components/musee3d/plan/liens";
import { joueurConnecte } from "../../lib/supabase/serveur";

export const metadata: Metadata = { title: "Casino des inventions" };

/**
 * Les jeux du casino : chacun mise des cartes d'inventions, jamais d'argent. On ne les ouvre pas d'ici : chaque carte
 * mène à la salle de jeu du musée 3D, où un clic sur la table du jeu l'ouvre (comme la roulette, #117).
 */
const PRESENTATION = [
  {
    id: "course",
    genre: "Pari",
    nom: "Course d'inventions",
    texte: "Quatre inventions s'affrontent, cotes affichées. Le croupier IA te donne un indice, puis t'explique la course.",
  },
  {
    id: "bluff",
    genre: "Vrai ou faux",
    nom: "Bluff : vrai ou faux futur",
    texte: "Cette invention est-elle au musée, ou le croupier bluffe-t-il ? Mise une carte sur ta réponse.",
  },
  {
    id: "blackjack",
    genre: "Cartes",
    nom: "Blackjack des dates",
    texte: "Pioche des inventions et cumule les écarts d'années sans dépasser 21 ans.",
  },
  {
    id: "jackpot",
    genre: "Machine à sous",
    nom: "Jackpot de parcours",
    texte: "Trois rouleaux : une salle, une époque, un grade. Une combinaison gagnante compose ta visite.",
  },
  {
    id: "roulette",
    genre: "Roulette",
    nom: "Roulette des inventions",
    texte: "Mise une carte sur rouge, noir ou un numéro. La bonne couleur l'échange contre le grade au-dessus.",
  },
] as const;

export const JEUX = PRESENTATION.map((jeu) => ({ ...jeu, href: urlVoir(jeu.id) }));

/** Accueil du casino, sur papier comme la boutique (#134) : les tables de jeu, elles, gardent le tapis. */
export default function Casino() {
  return (
    <main className="mx-auto flex w-full max-w-5xl flex-1 flex-col gap-8 px-6 py-10 sm:py-14">
      <div className="flex flex-col items-start gap-3">
        <p className="surtitre">Casino des inventions · salle de jeu</p>
        <h1 className="titre-page">Casino des inventions</h1>
        <p className="chapeau">
          Chaque invention du musée est une carte à collectionner : Commune, Rare, Épique, Légendaire, et deux Mythiques.
          Mise tes cartes pour en gagner de plus rares. <strong>Aucun argent réel</strong> : seulement des cartes et des
          coins, que tu peux dépenser à la boutique.
        </p>
        <Link className="bouton bouton-clair" href="/casino/collection">
          Ma collection : tes cartes, tes coins et ta carte gratuite
        </Link>
      </div>
      {/* Tant qu'on ne sait pas si le joueur est connecté, les jeux sont affichés sans lien. */}
      <Suspense fallback={<ListeJeux connecte={null} />}>
        <Jeux />
      </Suspense>
    </main>
  );
}

/** Les jeux, ouverts seulement à un joueur connecté (#134). La session est lue à chaque requête. */
export async function Jeux() {
  return <ListeJeux connecte={(await joueurConnecte()) !== null} />;
}

/** `connecte` vaut null pendant le chargement : cartes sans lien, sans invitation (pas de clignotement). */
export function ListeJeux({ connecte }: { connecte: boolean | null }) {
  return (
    <div className="flex flex-col gap-5">
      {connecte === false && (
        <p className="flex flex-wrap items-center gap-3">
          <Link className="bouton bouton-nuit" href="/compte?suite=/casino">
            Connecte-toi pour jouer
          </Link>
          <span>Les tables s&apos;ouvrent une fois connecté : tu y mises les cartes de ta collection.</span>
        </p>
      )}
      <ul className="grid gap-5 sm:grid-cols-2">
        {JEUX.map((jeu) => (
          <li key={jeu.href}>
            {connecte ? (
              <Link className="carte carte-lien" href={jeu.href}>
                <Jeu jeu={jeu} />
                <p className="puce mt-auto">Aller à sa table dans la salle de jeu 3D</p>
              </Link>
            ) : (
              <div className="carte h-full opacity-70" aria-disabled="true">
                <Jeu jeu={jeu} />
                {connecte === false && <p className="puce mt-auto">Connexion requise</p>}
              </div>
            )}
          </li>
        ))}
      </ul>
    </div>
  );
}

function Jeu({ jeu }: { jeu: (typeof JEUX)[number] }) {
  return (
    <>
      <p className="surtitre">{jeu.genre}</p>
      <h2 className="text-xl font-semibold">{jeu.nom}</h2>
      <p className="text-sm leading-relaxed">{jeu.texte}</p>
    </>
  );
}
