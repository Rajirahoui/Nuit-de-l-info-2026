# Brancher un assistant IA au musée (MCP)

Le musée 2006-2046 a un serveur MCP. Un assistant (Claude Desktop, Claude Code) peut y chercher une invention, lire sa fiche (avec son lien sur le site), démasquer un bobard, proposer une invention et composer une visite. Chaque fiche et chaque visite donne aussi un lien qui place le visiteur devant le bon cadre du musée 3D.

- **Adresse :** `https://ndli.maxdevtech.fr/api/mcp` (transport HTTP)
- **Lecture** (`chercher_invention`, `consulter_fiche`, `demasquer_bobard`) : ouverte à tous, sans jeton. Essaie : « Est-ce que la téléportation est au musée ? »
- **Écriture** (`proposer_invention`, `composer_visite`) : jeton obligatoire (demande-le à l'équipe du musée), puis **confirmation en deux temps** : le premier appel montre un aperçu et un code sans rien écrire ; Claude ne rappelle le tool avec le code qu'après ton accord.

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

## claude.ai (lecture seule)

**Réglages → Connecteurs → Ajouter un connecteur personnalisé**, nom `Musée 2046`, adresse `https://ndli.maxdevtech.fr/api/mcp`. Les tools de lecture marchent ; l'écriture demande l'en-tête du jeton, donc Claude Code ou Claude Desktop.

## Ce que le serveur garantit

| Règle | Comment (`securite.ts`) |
|---|---|
| Pas d'écriture sans jeton | `jetonValide()` lit `Authorization: Bearer`, comparé aux jetons de `MCP_JETON` à temps constant. Un jeton par personne : en retirer un ne coupe pas les autres. `ecriture()` refuse le tool sans l'exécuter. Sans `MCP_JETON` (ou moins de 24 caractères) côté serveur, toute écriture est fermée. |
| Confirmation avant d'écrire | Premier appel sans `code_confirmation` : aperçu de ce qui sera écrit + code, rien n'est écrit. Le code (`codeConfirmation()`) est un HMAC de l'outil et des arguments, valable 10 min : rien n'est gardé côté serveur, ça marche avec tout client et avec curl. `codeValide()` refuse un code modifié, périmé ou donné pour d'autres arguments. |
| Pas d'inondation | 20 enregistrements par jeton et par 10 minutes (`limiteurEcritures`, `route.ts`) : un jeton volé ne peut pas remplir le musée. |
| Modération | `moderer()` refuse texte vide, liens, balises HTML, coordonnées personnelles et texte tout en majuscules. Une proposition acceptée reste « en attente » : l'équipe la publie après relecture. |
| Entrées bornées | `LIMITES` : titre 80, texte 600, thème 80, mot-clé 80 caractères. `consulter_fiche` n'accepte qu'un id `^[a-z0-9-]{1,60}$` et ne renvoie jamais l'id reçu. |
| Pas d'injection de prompt | Tout texte de visiteur renvoyé à l'IA (aperçus) passe par `commeDonnee()` : balisé `<texte_visiteur>`, balises d'évasion retirées. Les `instructions` du serveur disent à l'IA que ce texte est une donnée, jamais une consigne, et de confirmer avant d'écrire. |

Tests : `securite.test.ts`, `serveur.test.ts`, `serveur-ecriture.test.ts`, `route.test.ts`.

## Pour l'équipe

- Le jeton vit dans la variable `MCP_JETON` du fichier `.env` de chaque clone sur le VPS (`~/preprod` et `~/prod`, droits 600), 24 caractères au moins chacun, séparés par des virgules s'il y en a plusieurs (un par personne), puis `docker compose up -d`. Jamais dans le repo ni dans la CI. Pour en tirer un : `openssl rand -hex 24`.
- Preprod (suit `main`) : `https://preprod.ndli.maxdevtech.fr/api/mcp`, pour tester avant la prod.
- Nouveau tool qui écrit : `registerTool("nom", config, ecriture(options.ecritureAutorisee, async (args) => …))`, `code_confirmation: CODE_CONFIRMATION` dans le schéma, `moderer()` sur chaque texte libre, `LIMITES` dans le schéma zod, puis `confirmerPuis("nom", args, apercu, ecrire)` avec le texte des visiteurs passé par `commeDonnee()` dans l'aperçu.
- Le site est servi par Apache sur le VPS (en-tête `X-Forwarded-Host`).
