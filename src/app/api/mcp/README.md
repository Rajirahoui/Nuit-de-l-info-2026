# Brancher un assistant IA au musée (MCP)

Le musée 2006-2046 a un serveur MCP. Un assistant (Claude Desktop, Claude Code) peut y chercher une invention, lire sa fiche, proposer une invention et composer une visite.

- **Adresse :** `https://nuit-de-l-info-2026.vercel.app/api/mcp` (transport HTTP)
- **Lecture** (`chercher_invention`, `consulter_fiche`) : ouverte à tous, sans jeton.
- **Écriture** (`proposer_invention`, `composer_visite`) : jeton obligatoire. Demande-le à l'équipe du musée.

## Claude Code, en 3 étapes

1. Ouvre un terminal.
2. Ajoute le serveur (remplace `<jeton>`, ou retire `--header …` pour la lecture seule) :
   ```bash
   claude mcp add --transport http musee https://nuit-de-l-info-2026.vercel.app/api/mcp --header "Authorization: Bearer <jeton>"
   ```
3. Lance `claude`, tape `/mcp` : `musee` doit être **connecté**. Demande : « Compose-moi une visite de 10 min sur le climat pour un collégien. »

## Claude Desktop, en 3 étapes

1. Ouvre **Réglages → Développeur → Modifier la config** : le fichier `claude_desktop_config.json` s'ouvre.
2. Ajoute le musée (remplace `<jeton>`) et enregistre :
   ```json
   {
     "mcpServers": {
       "musee": {
         "command": "npx",
         "args": ["-y", "mcp-remote", "https://nuit-de-l-info-2026.vercel.app/api/mcp", "--header", "Authorization: Bearer ${MUSEE_JETON}"],
         "env": { "MUSEE_JETON": "<jeton>" }
       }
     }
   }
   ```
   Il faut Node.js installé (`npx`). Pour la lecture seule, retire les lignes `--header` et `env`.
3. Redémarre Claude Desktop, puis demande : « Cherche les inventions de 2020 dans le musée. »

## Ce que le serveur garantit

| Règle | Comment (`securite.ts`) |
|---|---|
| Pas d'écriture sans jeton | `jetonValide()` lit `Authorization: Bearer`, comparé à `MCP_JETON` à temps constant. `ecriture()` refuse le tool sans l'exécuter. Sans `MCP_JETON` (ou moins de 24 caractères) côté serveur, toute écriture est fermée. |
| Modération | `moderer()` refuse texte vide, liens, balises HTML, coordonnées personnelles et texte tout en majuscules. Une proposition acceptée reste « en attente » : l'équipe la publie après relecture. |
| Longueurs maximales | `LIMITES` : titre 80, texte 600, thème 80 caractères. |
| Pas d'injection de prompt | `commeDonnee()` entoure le texte d'un visiteur de `<texte_visiteur>` et retire les balises qu'il aurait écrites pour s'échapper. |

Tests : `securite.test.ts`, `route.test.ts`.

## Pour l'équipe

- Le jeton vit dans la variable d'environnement `MCP_JETON` (Vercel, Production et Preview), 24 caractères au moins. Jamais dans le repo. Exemple pour en tirer un : `openssl rand -hex 24`.
- Nouveau tool qui écrit : `registerTool("nom", config, ecriture(options.ecritureAutorisee, async (args) => …))`, avec `moderer()` sur chaque texte libre et `LIMITES` dans le schéma zod.
