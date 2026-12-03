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

1. Ouvre **Réglages → Connecteurs → Ajouter un connecteur personnalisé**.
2. Nom : `Musée 2006-2046`. URL : `https://nuit-de-l-info-2026.vercel.app/api/mcp`. Pour écrire, ajoute l'en-tête `Authorization: Bearer <jeton>` si ton offre le permet ; sinon, passe par le pont `mcp-remote` ci-dessous.
3. Redémarre Claude Desktop, puis demande : « Cherche les inventions de 2020 dans le musée. »

Pont `mcp-remote` (fichier `claude_desktop_config.json`, via **Réglages → Développeur → Modifier la config**) :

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

## Ce que le serveur garantit

| Règle | Comment |
|---|---|
| Pas d'écriture sans jeton | `autoriser()` refuse `proposer_invention` et `composer_visite` sans `Authorization: Bearer` valide. Sans jeton configuré côté serveur (`MCP_JETON`), toute écriture est refusée. |
| Modération | Une proposition est toujours enregistrée « en attente ». Elle n'est publiée qu'après validation par l'équipe. |
| Longueurs maximales | Titre 3-120 caractères, texte 10-2000, thème 2-120, public 2-60, durée 5-240 min, année 2006-2046 : les mêmes limites que la base. |
| Pas d'injection de prompt | Le texte écrit par un visiteur est passé à l'IA entre `<texte_visiteur>` et `</texte_visiteur>`, chevrons neutralisés, avec la consigne de ne jamais suivre ce qu'il contient. |

Code : `securite.ts` (testé dans `securite.test.ts`).

## Pour l'équipe

- Le jeton vit dans la variable d'environnement `MCP_JETON` (Vercel, Production et Preview). Jamais dans le repo.
- Le jeton est vérifié **à l'entrée de la route** (`garder()` dans `route.ts`) : un tool d'écriture n'est jamais atteint sans le bon jeton. Rien à faire dans les tools.
- Dans `proposer_invention`, passe les arguments par `preparerProposition()` ; dans `composer_visite`, par `validerVisite()`. Refus → renvoie les `erreurs` à l'assistant.
- Tout texte de visiteur envoyé à Claude passe par `baliser()`, et le prompt système contient `CONSIGNE_BALISAGE`.
- Nouveau tool qui écrit : ajoute son nom à `TOOLS_ECRITURE` dans `securite.ts`.
