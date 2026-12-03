import { defineConfig } from "vitest/config";

export default defineConfig({
  test: {
    include: ["src/**/*.test.{ts,tsx}", "outils/**/*.test.{ts,tsx}", ".claude/skills/**/*.test.mjs"],
    coverage: {
      provider: "v8",
      include: ["src/**/*.{ts,tsx}", "outils/**/*.{ts,tsx}"],
      // Rendu WebGL du musée 3D : tourne dans le navigateur, pas testable en unitaire (#72).
      exclude: ["**/*.test.{ts,tsx}", "src/components/musee3d/moteur/**", "src/components/musee3d/zones/**"],
      // lcov.info : lu par SonarCloud (défi Toyota) ; text : résumé dans les logs de la CI
      reporter: ["lcov", "text"],
    },
  },
});
