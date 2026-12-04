import { fileURLToPath } from "node:url";
import { defineConfig } from "vitest/config";

export default defineConfig({
  // Le même alias que tsconfig.json : sans lui, un fichier qui importe « @/lib/… » ne se charge pas dans les tests
  // (blackjack et jackpot restaient à 0 % de couverture).
  resolve: { alias: { "@": fileURLToPath(new URL("./src", import.meta.url)) } },
  test: {
    // Chaque test recrée une base PGlite avec toutes les migrations : 5 à 10 s sur une machine chargée.
    // Au-delà du délai (10 s par défaut), Vitest coupe et l'usine TPS passe au rouge au hasard
    // (bonus « jamais rouge » perdu le 4/12 à 01h17). Voir Rajirahoui/dark-brain#106.
    hookTimeout: 30_000,
    // Même raison pour un test : sous couverture, sur une machine chargée, un premier import dépasse parfois 5 s.
    testTimeout: 20_000,
    // En CI (PR et usine TPS, qui lance « npm test »), un test qui échoue est rejoué : un seul run rouge sur main
    // coûte le bonus « jamais rouge » et deux malus de régression. En local, pas de seconde chance : un test
    // instable doit se voir et se corriger.
    retry: process.env.CI ? 2 : 0,
    include: ["src/**/*.test.{ts,tsx}", "outils/**/*.test.{ts,tsx}", ".claude/skills/**/*.test.mjs"],
    coverage: {
      provider: "v8",
      // Tout le code que SonarCloud compte doit être mesuré ici : un fichier absent du rapport vaut 0 % pour l'usine TPS.
      include: ["src/**/*.{ts,tsx,js,jsx,mjs}", "outils/**/*.{ts,tsx,js,mjs}"],
      // Mêmes exclusions que l'usine (sonar.coverage.exclusions), plus les déclarations de types.
      exclude: ["**/*.test.*", "**/*.spec.*", "**/test/**", "**/tests/**", "**/*.d.ts"],
      // lcov.info : lu par SonarCloud (défi Toyota) ; text : résumé dans les logs de la CI
      reporter: ["lcov", "text"],
    },
  },
});
