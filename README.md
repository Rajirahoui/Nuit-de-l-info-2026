# Musée des réussites de l'Humanité (Nuit de l'Info 2026)

Les inventions, découvertes et aventures humaines de 2006 à 2046, dans un musée en ligne ouvert à toutes et tous.

- **En ligne :** https://ndli.maxdevtech.fr (prod, promue depuis la pré-prod)
- **Pré-prod :** https://preprod.ndli.maxdevtech.fr (chaque fusion sur main y part seule, après une CI verte)
- **Sujet, défis et tâches :** issue #4 de `Rajirahoui/dark-brain`

## All in : le casino en 1 minute (pour le jury)

Aucun argent réel : on mise des cartes d'inventions du musée.

1. **10 s** : ouvrez [/casino](https://ndli.maxdevtech.fr/casino). Vous êtes sur le tapis et voyez les quatre jeux.
2. **10 s** : créez un compte sur `/compte`, puis tirez votre carte gratuite dans **Ma collection**.
3. **20 s** : dans **Course d'inventions**, cliquez **Demander un indice**. « Le croupier réfléchit… » s'affiche pendant l'appel. La réponse porte le badge **Croupier IA** quand c'est Claude qui parle. Sans badge, c'est le texte de repli calculé sur les cotes.
4. **15 s** : misez votre carte sur un favori et lancez la course. Gagné, vous recevez une carte du grade au-dessus. Le croupier IA explique ensuite le résultat et vous recommande une salle du musée.
5. **5 s** : tapez une adresse qui n'existe pas. La 404 « Rien ne va plus » est une machine à sous qui tombe toujours sur 4 · 0 · 4.

Bonus : **Bluff** (le croupier IA bluffe-t-il ?), **Blackjack des dates** et **Jackpot de parcours**.

## Parler au musée depuis Claude (MCP)

Le musée a un serveur MCP : Claude peut y chercher des inventions et lire leurs fiches.

- **Adresse :** `https://ndli.maxdevtech.fr/api/mcp`, en HTTP (Streamable HTTP).
- **Tools en lecture, ouverts à tous :** `chercher_invention` (mot-clé, année, salle) et `consulter_fiche` (fiche complète par id).

### Claude Code, en 3 étapes

1. Ajoute le serveur :
   ```bash
   claude mcp add --transport http musee https://ndli.maxdevtech.fr/api/mcp
   ```
2. Vérifie qu'il est connecté : `/mcp` dans Claude Code, la ligne `musee` est marquée connectée.
3. Demande par exemple : « Cherche dans le musée les inventions de la salle espace, puis montre-moi la fiche de la plus récente. »

### Claude Desktop ou claude.ai, en 3 étapes

1. Ouvre **Réglages → Connecteurs**, puis **Ajouter un connecteur personnalisé**.
2. Donne un nom (`Musée 2046`) et colle l'adresse `https://ndli.maxdevtech.fr/api/mcp`.
3. Active le connecteur dans une conversation et pose ta question.

### Tools qui écrivent (équipe seulement)

Les tools qui modifient le musée (proposer une invention, composer une visite) demandent un jeton. Sans lui, ils renvoient une erreur et n'écrivent rien. La lecture reste ouverte.

- Côté serveur, le jeton est la variable d'environnement `MCP_JETON` (24 caractères au moins), posée dans le `.env` du serveur. Il n'est jamais écrit dans le repo.
- Côté client, ajoute l'en-tête au moment de l'ajout du serveur :
  ```bash
  claude mcp add --transport http musee https://ndli.maxdevtech.fr/api/mcp \
    --header "Authorization: Bearer <jeton>"
  ```

Une proposition passe par une modération (pas de lien, de HTML ni de coordonnées, longueurs maximales). Elle reste ensuite « en attente » et n'est jamais publiée seule. Le texte des visiteurs renvoyé à Claude est balisé comme une donnée, jamais comme une instruction.

## Sobriété : passe GreenSkill (défi GreenSkill)

Le skill `/greenskill-analyser` (`.claude/skills/greenskill-analyser/`) analyse le code, fait confirmer chaque détection, applique les corrections et chiffre le gain. Pour lancer l'analyse seule : `npm run greenskill`.

### L'essayer (jury)

1. Node 22, puis à la racine du repo : `npm ci`.
2. Ouvrir Claude Code à la racine du repo (`claude`) : le skill est chargé depuis `.claude/skills/greenskill-analyser/`.
3. Dire : « réduis la consommation de src/app/casino » (ou d'un fichier, ou d'une fonction). Le skill vise cette seule portion, montre l'avant et l'après de chaque correction ([modèles par règle](.claude/skills/greenskill-analyser/corrections.md)), l'applique sur accord, relance les tests et chiffre le gain.

Sans Claude : `npm run greenskill -- src/app/casino` pour l'analyse seule, et `npm run greenskill -- --demo` pour la démo avant/après, où un code exemple passe de C à A ([docs/greenskill/demo.md](docs/greenskill/demo.md)).

### Score du script (4 décembre, 1h15)

`npm run greenskill` note le code **48/100 (D)** (100 fichiers de `src/`, après l'arrivée du musée 3D). Le chiffre change à chaque fusion : relancer la commande pour celui du jour. Le script cherche des motifs ligne à ligne (requêtes en boucle, setState pendant le rendu, imports entiers, boucles imbriquées, chaînes concaténées en boucle) : il ne mesure ni le poids des pages ni la consommation réelle. Aucune détection critique, 4 restent :

| Détection | Ce qu'il en est |
|---|---|
| `src/app/api/mcp/actions.ts:43`, boucles imbriquées (majeure) | Vraie double boucle, mais petite : une recherche dans les 30 inventions par mot du thème. Seulement quand ni une salle ni une invention ne correspond au thème entier. |
| `src/app/machine-404.tsx:19`, boucles imbriquées (majeure) | 3 arrêts × 3 rouleaux à chaque lancer : rien à gagner, le script ne connaît pas la taille des listes. |
| `src/app/boutique/[id]/fiche-simple.tsx:32` (×2) et `src/app/machine-404.tsx:67`, listes imbriquées dans le JSX (mineures) | Des éléments affichés (couleurs d'un lot, symboles d'un rouleau), pas un calcul. |
| `src/components/musee3d/moteur/demarrer.js:234, 247`, `zones/boutique.js:21, 73`, `zones/jeu.js:148` : chaînes concaténées en boucle (mineures), boucles imbriquées (majeures) | Moteur du musée 3D, arrivé le 4 décembre : prochaine passe du skill. |

Sans le moteur 3D, le code faisait 78/100 (B). Avant la correction de ses faux positifs, le script affichait 44/100 (D) : des setState dans des fonctions de clic comptés comme setState pendant le rendu, et des listes du JSX comptées comme boucles d'algorithme. Une détection marquée `ignoree` avec `/greenskill-analyser` (fichier local `.greenskill/statuts.json`) sort du score : les chiffres ci-dessus sont ceux d'un clone neuf, sans statut.

### Passe du 3 décembre, 22h

La revue humaine qui suit l'analyse a trouvé 3 gaspillages qu'aucun motif ne voit :

| Gaspillage | Correction |
|---|---|
| La police `Geist_Mono` était téléchargée sur chaque page, sans être utilisée | Retirée de `layout.tsx` ; `font-mono` retombe sur la police système |
| `/casino/blackjack` envoyait au navigateur le texte des 30 inventions, pour n'afficher que titre et année | La page n'envoie que `id`, `titre`, `annee` (`carteDeBlackjack`) |
| `/casino/jackpot` envoyait aussi les textes et les salles complètes | La page n'envoie que les champs du jeu (`carteDeJackpot`) et `id`, `nom` des salles |

### Mesure avant / après

Build de production (`next build` puis `next start`), Lighthouse 12.8 (mobile simulé), même machine.

| Page | Poids transféré | Requêtes | Polices |
|---|---|---|---|
| `/` | 199 → 175 Ko (−12 %) | 12 → 11 | 2 → 1 |
| `/casino/blackjack` | 206 → 181 Ko (−12 %) | 13 → 12 | 2 → 1 |
| `/casino/jackpot` | 207 → 181 Ko (−13 %) | 13 → 12 | 2 → 1 |
| `/compte` | 207 → 184 Ko (−11 %) | 14 → 13 | 2 → 1 |

Accessibilité et bonnes pratiques restent à 100. Le score de performance Lighthouse (77 à 87) ne bouge pas de façon mesurable : il varie de ±10 points d'un passage à l'autre sur la machine de test, et le temps de blocage vient surtout du JavaScript de React et Next.js (environ 170 Ko gzip), commun à toutes les pages. Le comportement des jeux est inchangé (tests `src/lib/jeux/allegement.test.ts`).

## Déployer (VPS)

L'appli tourne en conteneur Docker sur le VPS (`Dockerfile`, `compose.yaml`). Chaque environnement est un clone du repo sur le serveur, dans `~/preprod` et `~/prod`, avec son propre `.env`.

1. **Pré-prod, automatique** : une PR fusionnée sur `main`, puis la CI verte, lancent le workflow `Déploiement`. Il construit et redémarre `~/preprod`, puis vérifie que https://preprod.ndli.maxdevtech.fr/api/version sert bien ce commit. On contrôle ensuite la pré-prod à la main (pages, MCP).
2. **Prod, seulement après validation de l'équipe** : onglet Actions, workflow `Déploiement`, « Run workflow », environnement `prod`, version vide, puis approbation d'un relecteur de l'environnement `prod`. La prod reprend exactement la version validée en pré-prod.
3. **Revenir en arrière** : même bouton, avec en `version` le commit précédent. On peut aussi faire un `revert` de la PR fautive, qui repart en pré-prod.

`scripts/deployer.sh` garantit trois choses :
- il ne déploie que des commits déjà sur `main` ;
- en prod, il refuse un commit qui n'est pas encore passé par la pré-prod (seule une version plus ancienne est acceptée, pour revenir en arrière) ;
- si un autre conteneur tient le port de l'environnement (une page d'attente, par exemple), il l'arrête sans le supprimer. Si le nouveau conteneur ne démarre pas sain, il remet l'ancienne version.

`GET /api/version` renvoie le commit servi. Les variables à poser en local sont listées dans `.env.example`.

**À régler une fois** (propriétaire du VPS et du repo) :
- Secrets du repo : `VPS_HOST`, `VPS_USER`, `VPS_SSH_KEY` (une clé dédiée au déploiement, sans phrase de passe), `VPS_KNOWN_HOSTS` (sortie de `ssh-keyscan <hôte>`).
- Environnements GitHub `preprod` et `prod`. Sur `prod`, mettre une relecture obligatoire avant le déploiement.
- Dans le `.env` de chaque clone : les clés Supabase, `ANTHROPIC_API_KEY` pour l'IA (la seule clé d'IA lue par l'appli), `MCP_JETON` pour l'écriture MCP.

## Lancer en local

```bash
npm install
npm run dev
```

Puis ouvrir http://localhost:3000.

## Travailler

Chacun sur sa branche à son prénom, PR vers `main`. La PR ferme sa tâche avec `Closes Rajirahoui/dark-brain#<n>`. Les secrets restent dans `.env.local`, jamais commités.
