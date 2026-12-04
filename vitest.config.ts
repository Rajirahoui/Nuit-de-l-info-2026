import { defineConfig } from "vitest/config";

export default defineConfig({
  test: {
    // Chaque test recrée une base PGlite avec toutes les migrations : 5 à 10 s sur une machine chargée.
    // Au-delà du délai (10 s par défaut), Vitest coupe et l'usine TPS passe au rouge au hasard
    // (bonus « jamais rouge » perdu le 4/12 à 01h17). Voir Rajirahoui/dark-brain#106.
    hookTimeout: 30_000,
    include: ["src/**/*.test.{ts,tsx}", "outils/**/*.test.{ts,tsx}", ".claude/skills/**/*.test.mjs"],
    coverage: {
      provider: "v8",
      include: ["src/**/*.{ts,tsx,js}", "outils/**/*.{ts,tsx}"],
      // Rendu WebGL du musée 3D : tourne dans le navigateur, pas testable en unitaire (#72).
      exclude: ["**/*.test.{ts,tsx}"],
      // lcov.info : lu par SonarCloud (défi Toyota) ; text : résumé dans les logs de la CI
      reporter: ["lcov", "text"],
    },
  },
});
