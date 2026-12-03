# Musée des réussites de l'Humanité (Nuit de l'Info 2026)

Les inventions, découvertes et aventures humaines de 2006 à 2046, dans un musée en ligne ouvert à toutes et tous.

- **En ligne :** https://nuit-de-l-info-2026.vercel.app (chaque fusion sur main redéploie)
- **Sujet, défis et tâches :** issue #4 de `Rajirahoui/dark-brain`

## Parler au musée depuis Claude (MCP)

Le musée a un serveur MCP : Claude peut y chercher des inventions et lire leurs fiches.

- **Adresse :** `https://nuit-de-l-info-2026.vercel.app/api/mcp`, en HTTP (Streamable HTTP).
- **Tools en lecture, ouverts à tous :** `chercher_invention` (mot-clé, année, salle) et `consulter_fiche` (fiche complète par id).

### Claude Code, en 3 étapes

1. Ajoute le serveur :
   ```bash
   claude mcp add --transport http musee https://nuit-de-l-info-2026.vercel.app/api/mcp
   ```
2. Vérifie qu'il est connecté : `/mcp` dans Claude Code, la ligne `musee` est marquée connectée.
3. Demande par exemple : « Cherche dans le musée les inventions de la salle espace, puis montre-moi la fiche de la plus récente. »

### Claude Desktop ou claude.ai, en 3 étapes

1. Ouvre **Réglages → Connecteurs**, puis **Ajouter un connecteur personnalisé**.
2. Donne un nom (`Musée 2046`) et colle l'adresse `https://nuit-de-l-info-2026.vercel.app/api/mcp`.
3. Active le connecteur dans une conversation et pose ta question.

### Tools qui écrivent (équipe seulement)

Les tools qui modifient le musée (proposer une invention, composer une visite) demandent un jeton. Sans lui, ils renvoient une erreur et n'écrivent rien. La lecture reste ouverte.

- Côté serveur, le jeton est la variable d'environnement `MCP_JETON` (24 caractères au moins), posée sur l'hébergeur. Il n'est jamais écrit dans le repo.
- Côté client, ajoute l'en-tête au moment de l'ajout du serveur :
  ```bash
  claude mcp add --transport http musee https://nuit-de-l-info-2026.vercel.app/api/mcp \
    --header "Authorization: Bearer <jeton>"
  ```

Une proposition passe par une modération (pas de lien, de HTML ni de coordonnées, longueurs maximales). Elle reste ensuite « en attente » et n'est jamais publiée seule. Le texte des visiteurs renvoyé à Claude est balisé comme une donnée, jamais comme une instruction.

## Lancer en local

```bash
npm install
npm run dev
```

Puis ouvrir http://localhost:3000.

## Travailler

Chacun sur sa branche à son prénom, PR vers `main`. La PR ferme sa tâche avec `Closes Rajirahoui/dark-brain#<n>`. Les secrets restent dans `.env.local`, jamais commités.
