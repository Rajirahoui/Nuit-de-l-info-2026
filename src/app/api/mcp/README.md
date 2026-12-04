# Brancher un assistant IA au musée (MCP)

Le musée 2006-2046 a un serveur MCP. Un assistant (Claude Desktop, Claude Code) peut y chercher une invention, lire sa fiche (avec son lien sur le site), démasquer un bobard, proposer une invention et composer une visite.

- **Adresse :** `https://ndli.maxdevtech.fr/api/mcp` (transport HTTP)
- **Lecture** (`chercher_invention`, `consulter_fiche`, `demasquer_bobard`) : ouverte à tous, sans jeton. Essaie : « Est-ce que la téléportation est au musée ? »
- **Écriture** (`proposer_invention`, `composer_visite`) : jeton obligatoire. Demande-le à l'équipe du musée.

## Claude Code, en 3 étapes

1. Ouvre un terminal.
2. Ajoute le serveur (remplace `<jeton>`, ou retire `--header …` pour la lecture seule) :
   ```bash
   claude mcp add --transport http musee https://ndli.maxdevtech.fr/api/mcp --header "Authorization: Bearer <jeton>"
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
         "args": ["-y", "mcp-remote", "https://ndli.maxdevtech.fr/api/mcp", "--header", "Authorization: Bearer ${MUSEE_JETON}"],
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
| Modération | `moderer()` refuse texte vide, liens (avec ou sans `http` : `exemple.com` aussi, sur une courte liste d'extensions courantes), balises HTML, coordonnées personnelles et texte tout en majuscules. C'est un premier filtre, pas une garantie : une proposition acceptée reste « en attente », l'équipe la publie après relecture. |
| Longueurs maximales | `LIMITES` : titre 80, texte 600, thème 80 caractères ; mot-clé de recherche 80, identifiant 100. Une visite compte 30 inventions au plus (limite de la base). |
| Texte de visiteur rendu à l'IA | Aujourd'hui, aucun tool ne renvoie de texte écrit par un visiteur : les tools de lecture ne servent que le contenu du musée, et les propositions ne se relisent pas par MCP. `commeDonnee()` est prête pour le jour où un tool le fera (elle entoure le texte de `<texte_visiteur>` et retire les balises écrites pour s'en échapper) : tant qu'aucun tool ne l'appelle, ce n'est pas une protection en service. |

Tests : `securite.test.ts`, `route.test.ts`.

## Pour l'équipe

- Le jeton vit dans la variable `MCP_JETON` du fichier `.env` de chaque clone sur le VPS (`~/preprod` et `~/prod`, droits 600), 24 caractères au moins, puis `docker compose up -d`. Jamais dans le repo ni dans la CI. Pour en tirer un : `openssl rand -hex 24`.
- Preprod (suit `main`) : `https://preprod.ndli.maxdevtech.fr/api/mcp`, pour tester avant la prod.
- Nouveau tool qui écrit : `registerTool("nom", config, ecriture(options.ecritureAutorisee, async (args) => …))`, avec `moderer()` sur chaque texte libre et `LIMITES` dans le schéma zod.
- Nouveau tool qui renvoie un texte écrit par un visiteur (relire les propositions, par exemple) : passer ce texte par `commeDonnee()` avant de le rendre à l'IA.
