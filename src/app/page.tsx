import Link from "next/link";
import { Musee3D } from "../components/musee3d/Musee3D";
import { planDuMusee } from "../components/musee3d/plan/plan";
import { listerProduits } from "../lib/boutique/produits";
import { listerDefis } from "../lib/donnees/defis";
import { chercher, listerSalles } from "../lib/donnees/inventions";
import photos from "../lib/donnees/photos.json";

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

// Polices de la maquette, lues aussi par les textures du musée dessinées en canvas (cartels, enseignes).
const POLICES_MUSEE = "https://fonts.googleapis.com/css2?family=Fraunces:opsz,wght@9..144,400;9..144,600;9..144,700&family=Inter:wght@400;500;600;700&display=swap";

// Le plan du musée (#73) : chaque zone 3D y trouve ses cadres (inventions de sa salle, défis) et ses objets (produits, jeux).
// Le musée 3D s'en sert pour sa vue liste et pour ?voir= ; ses zones l'utilisent au fur et à mesure de leur branchement (#75 à #79).
const PLAN = planDuMusee({
  salles: listerSalles(),
  inventions: chercher({}),
  defis: listerDefis(),
  produits: listerProduits().map((p) => ({ id: p.supermodelId, nom: p.webLabel })),
  photos,
});

export default function Accueil() {
  return (
    <main className="flex flex-1 flex-col">
      <link rel="stylesheet" href={POLICES_MUSEE} precedence="default" />
      <h1 className="sr-only">Musée des réussites de l&apos;Humanité</h1>
      {/* L'accueil est le musée 3D de la maquette validée ; tout reste accessible sans 3D juste en dessous. */}
      <Musee3D plan={PLAN} />
      <section aria-labelledby="sans-3d" className="flex flex-col items-center gap-10 px-6 py-16 text-center">
        <div className="flex flex-col items-center gap-6">
          <h2 id="sans-3d" className="max-w-2xl text-3xl font-semibold tracking-tight">
            Visiter sans 3D
          </h2>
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
              <h3 className="text-lg font-medium">
                <Link href={e.href} className="underline-offset-4 hover:underline">
                  {e.titre}
                </Link>
              </h3>
              <p className="text-sm">{e.texte}</p>
            </li>
          ))}
        </ul>
      </section>
    </main>
  );
}
