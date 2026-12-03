import Link from "next/link";

export default function Accueil() {
  return (
    <main className="flex flex-1 flex-col items-center justify-center gap-6 px-6 py-24 text-center">
      <h1 className="max-w-2xl text-4xl font-semibold tracking-tight">
        Musée des réussites de l&apos;Humanité
      </h1>
      <p className="max-w-xl text-lg">
        2006 → 2046 : les inventions, découvertes et aventures humaines qui ont façonné notre avenir.
      </p>
      <Link href="/salles" className="rounded bg-foreground px-4 py-2 text-background">
        Entrer dans le musée
      </Link>
    </main>
  );
}
