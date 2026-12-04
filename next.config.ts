import type { NextConfig } from "next";

/** En-têtes de sécurité envoyés avec chaque réponse. Pas de CSP ici : à régler avec three.js avant de l'activer. */
const ENTETES_SECURITE = [
  { key: "X-Content-Type-Options", value: "nosniff" },
  { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
  { key: "X-Frame-Options", value: "SAMEORIGIN" },
];

const nextConfig: NextConfig = {
  // Image Docker autonome pour le VPS (voir Dockerfile).
  output: "standalone",
  // Ne dit pas avec quoi le site est fait.
  poweredByHeader: false,
  headers: async () => [{ source: "/:path*", headers: ENTETES_SECURITE }],
  cacheComponents: true,
  partialPrefetching: true,
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

export default nextConfig;
