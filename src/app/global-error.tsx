"use client"; // Les limites d'erreur de Next sont des composants client.

import { useEffect, type CSSProperties } from "react";

// global-error remplace la mise en page racine : ni globals.css ni polices. Styles en ligne, couleurs de la maquette.
const ENCRE = "#1C1917";
const NUIT = "#1E1B4B";
const BOUTON: CSSProperties = {
  display: "inline-flex",
  alignItems: "center",
  minHeight: 48,
  padding: "8px 20px",
  borderRadius: 8,
  border: "1px solid transparent",
  font: "inherit",
  fontWeight: 600,
  fontSize: 16,
  textDecoration: "none",
  cursor: "pointer",
};

/** Dernier filet du musée (#126) : une erreur dans la mise en page racine elle-même. Même texte que error.tsx. */
export default function ErreurGlobale({ error, retry }: Readonly<{ error: unknown; retry: () => void }>) {
  useEffect(() => {
    console.error(error);
  }, [error]);

  return (
    <html lang="fr">
      <head>
        <title>Oups · Musée des réussites</title>
      </head>
      <body
        style={{
          margin: 0,
          minHeight: "100vh",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          padding: 24,
          boxSizing: "border-box",
          background: "#FAFAF9",
          color: ENCRE,
          fontFamily: "Arial, Helvetica, sans-serif",
        }}
      >
        <main
          style={{
            maxWidth: 560,
            padding: 32,
            borderRadius: 12,
            border: "1px solid #E7E5E4",
            background: "#FFFFFF",
            display: "flex",
            flexDirection: "column",
            gap: 16,
          }}
        >
          <p style={{ margin: 0, fontSize: 13, fontWeight: 700, letterSpacing: "0.1em", textTransform: "uppercase", color: "#57534E" }}>
            Le musée
          </p>
          <h1 style={{ margin: 0, fontFamily: "Georgia, serif", fontWeight: 600, fontSize: 36, lineHeight: 1.1 }}>
            Oups, le musée ne répond pas
          </h1>
          <p style={{ margin: 0, fontSize: 18, lineHeight: 1.6 }}>
            Une action n&apos;a pas abouti, souvent une coupure de réseau. Réessaie dans un instant.
          </p>
          <div style={{ display: "flex", flexWrap: "wrap", gap: 12 }}>
            <button type="button" onClick={() => retry()} style={{ ...BOUTON, background: NUIT, color: "#FFFFFF" }}>
              Réessayer
            </button>
            {/* Lien classique voulu : la mise en page racine a cédé, un vrai rechargement repart de zéro. */}
            {/* eslint-disable-next-line @next/next/no-html-link-for-pages */}
            <a href="/" style={{ ...BOUTON, background: "#FFFFFF", color: ENCRE, borderColor: "#D6D3D1" }}>
              Revenir à l&apos;accueil
            </a>
          </div>
        </main>
      </body>
    </html>
  );
}
