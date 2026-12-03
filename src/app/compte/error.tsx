'use client';

export default function Erreur() {
  return (
    <main className="mx-auto flex w-full max-w-3xl flex-1 flex-col gap-6 px-6 py-12">
      <h1 className="text-3xl font-semibold">Mon compte</h1>
      <p role="alert">Les comptes sont indisponibles pour le moment. Le reste du musée est ouvert, reviens dans quelques minutes.</p>
    </main>
  );
}
