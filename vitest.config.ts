import { defineConfig } from "vitest/config";

export default defineConfig({
  test: {
    include: ["src/**/*.test.{ts,tsx}", "outils/**/*.test.{ts,tsx}"],
    coverage: {
      provider: "v8",
      include: ["src/**/*.{ts,tsx}"],
      exclude: ["src/**/*.test.{ts,tsx}"],
      // lcov.info : lu par SonarCloud (défi Toyota) ; text : résumé dans les logs de la CI
      reporter: ["lcov", "text"],
    },
  },
});
