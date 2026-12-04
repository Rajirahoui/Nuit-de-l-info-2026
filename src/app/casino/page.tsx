import type { Metadata } from "next";
import Link from "next/link";

export const metadata: Metadata = { title: "Casino des inventions" };

/** Les jeux du casino : chacun mise des cartes d'inventions, jamais d'argent. */
export const JEUX = [
  {
    href: "/casino/course",
    nom: "Course d'inventions",
    texte: "Quatre inventions s'affrontent, cotes affichées. Le croupier IA te donne un indice, puis t'explique la course.",
  },
  {
    href: "/casino/roulette",
    nom: "Roulette des inventions",
    texte: "Mise une carte sur rouge, noir ou un numéro. La couleur fait monter ta carte d'un grade, le numéro en rapporte 5.",
  },
  {
    href: "/casino/bluff",
    nom: "Bluff : vrai ou faux futur",
    texte: "Cette invention est-elle au musée, ou le croupier bluffe-t-il ? Mise une carte sur ta réponse.",
  },
  {
    href: "/casino/blackjack",
    nom: "Blackjack des dates",
    texte: "Pioche des inventions et cumule les écarts d'années sans dépasser 21 ans.",
  },
  {
    href: "/casino/jackpot",
    nom: "Jackpot de parcours",
    texte: "Trois rouleaux : une salle, une époque, un grade. Une combinaison gagnante compose ta visite.",
  },
] as const;

export default function Casino() {
  return (
    <main className="mx-auto flex w-full max-w-4xl flex-1 flex-col items-start gap-6 px-6 py-12">
      <h1 className="text-3xl font-semibold tracking-tight">Casino des inventions</h1>
      <p className="max-w-2xl">
        Chaque invention du musée est une carte à collectionner : Commune, Rare, Épique, Légendaire, et deux Mythiques.
        Mise tes cartes pour en gagner de plus rares. <strong>Aucun argent réel</strong> : seulement des cartes et des
        coins, que tu peux dépenser à la boutique.
      </p>
      <p>
        <Link className="underline" href="/casino/collection">
          Ma collection
        </Link>{" "}
        : tes cartes, tes coins et ta carte gratuite.
      </p>
      <ul className="grid w-full gap-4 sm:grid-cols-2">
        {JEUX.map((jeu) => (
          <li key={jeu.href} className="flex flex-col gap-2 rounded border p-4">
            <h2 className="text-xl font-medium">
              <Link className="underline-offset-4 hover:underline" href={jeu.href}>
                {jeu.nom}
              </Link>
            </h2>
            <p className="text-sm">{jeu.texte}</p>
          </li>
        ))}
      </ul>
    </main>
  );
}
