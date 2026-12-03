import Link from "next/link";

export default function PageIntrouvable() {
  return (
    <main className="flex flex-1 flex-col items-center justify-center gap-6 px-6 py-24 text-center">
      <h1 className="text-4xl font-semibold tracking-tight">Rien ne va plus</h1>
      <p className="max-w-xl text-lg">Cette page n&apos;est sur aucune table du casino. Les jeux sont faits.</p>
      <Link href="/" className="rounded-full border px-6 py-3 font-medium underline-offset-4 hover:underline focus-visible:outline focus-visible:outline-2">
        Retour à la table
      </Link>
    </main>
  );
}
