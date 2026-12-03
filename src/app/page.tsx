import Link from "next/link";

const ENTREES = [
  {
    href: "/salles",
    titre: "Les salles",
    texte: "Santé, climat, espace, numérique, sport, société : 30 inventions de 2006 à 2046.",
  },
  {
    href: "/casino",
    titre: "Le casino des inventions",
    texte: "Collectionne les inventions en cartes et mise-les dans des jeux, avec un croupier IA. Aucun argent réel.",
  },
  {
    href: "/boutique",
    titre: "La boutique",
    texte: "Des produits qui racontent leur avenir : le volet « en 2046 » renvoie vers les salles.",
  },
];

export default function Accueil() {
  return (
    <main className="flex flex-1 flex-col items-center gap-10 px-6 py-16 text-center">
      <div className="flex flex-col items-center gap-6">
        <h1 className="max-w-2xl text-4xl font-semibold tracking-tight">
          Musée des réussites de l&apos;Humanité
        </h1>
        <p className="max-w-xl text-lg">
          2006 → 2046 : les inventions, découvertes et aventures humaines qui ont façonné notre avenir.
        </p>
        <Link href="/salles" className="rounded bg-foreground px-4 py-2 text-background">
          Entrer dans le musée
        </Link>
      </div>
      <ul className="grid w-full max-w-4xl gap-4 text-left sm:grid-cols-3">
        {ENTREES.map((e) => (
          <li key={e.href} className="flex flex-col gap-2 rounded border p-4">
            <h2 className="text-lg font-medium">
              <Link href={e.href} className="underline-offset-4 hover:underline">
                {e.titre}
              </Link>
            </h2>
            <p className="text-sm">{e.texte}</p>
          </li>
        ))}
      </ul>
    </main>
  );
}
