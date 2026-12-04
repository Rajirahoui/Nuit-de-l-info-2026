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

Le musée a un serveur MCP branché sur le site : `https://ndli.maxdevtech.fr/api/mcp` (Streamable HTTP). Claude peut y chercher une invention, lire sa fiche, démasquer un bobard (lecture ouverte à tous), proposer une invention et composer une visite (jeton, puis confirmation en deux temps).

Brancher Claude Code, Claude Desktop ou claude.ai, et ce que le serveur garantit : [`src/app/api/mcp/README.md`](src/app/api/mcp/README.md).

## Sobriété : passe GreenSkill (défi GreenSkill)

Le skill `/greenskill-analyser` (`.claude/skills/greenskill-analyser/`) analyse le code, fait confirmer chaque détection, applique les corrections et chiffre le gain. Pour lancer l'analyse seule : `npm run greenskill`.

### L'essayer (jury)

1. Node 22, puis à la racine du repo : `npm ci`.
2. Ouvrir Claude Code à la racine du repo (`claude`) : le skill est chargé depuis `.claude/skills/greenskill-analyser/`.
3. Dire : « réduis la consommation de src/app/casino » (ou d'un fichier, ou d'une fonction). Le skill vise cette seule portion, montre l'avant et l'après de chaque correction ([modèles par règle](.claude/skills/greenskill-analyser/corrections.md)), l'applique sur accord, relance les tests et chiffre le gain.

Sans Claude : `npm run greenskill -- src/app/casino` pour l'analyse seule, et `npm run greenskill -- --demo` pour la démo avant/après, où un code exemple passe de C à A ([docs/greenskill/demo.md](docs/greenskill/demo.md)).

### Score du script (4 décembre, 5h30)

`npm run greenskill` note le code **35/100 (E)** (137 fichiers de `src/`, clone neuf). Sans le moteur du musée 3D (`src/components/musee3d/`) : **70/100 (C)**. Le chiffre change à chaque fusion : relancer la commande pour celui du jour. Le script cherche des motifs ligne à ligne (requêtes en boucle, setState pendant le rendu, imports entiers, boucles imbriquées, chaînes concaténées en boucle, fichiers lus en boucle, écouteurs jamais retirés) : il ne mesure ni le poids des pages ni la consommation réelle, et ne connaît pas la taille des listes. Aucune détection critique ; restent :

| Détection | Ce qu'il en est |
|---|---|
| `src/components/musee3d/zones/boutique.js:76` (×22), boucles imbriquées (majeure) | **Vrai coût** : une texture de 1024 × 512 calculée pixel par pixel au chargement (environ 524 000 tours avec sinus et cosinus), une seule fois. Piste : texture plus petite ou image précalculée. Pas touché avant le gel : c'est le rendu de la boutique 3D. |
| `src/components/musee3d/zones/jeu.js:152` (×2), boucles imbriquées (majeure) | Les ampoules de chaque machine, à chaque image : coût linéaire, mais le matériau est réassigné même quand le clignotement ne change pas. Piste : ne le faire qu'au changement. |
| `src/components/musee3d/moteur/textures.js:48` (×2) et `demarrer.js:429` (×2), boucles imbriquées (majeures) | Cases d'un parquet, sommets des cadres : la boucle parcourt la géométrie elle-même, rien à gagner sans changer le rendu. |
| `src/lib/boutique/disponibilite.ts:44` (×3), boucles imbriquées (majeure) | Chaque modèle, puis ses tailles et ses couleurs : chaque élément est vu une fois, coût linéaire. Le script ne voit pas que la boucle intérieure porte sur un enfant de l'élément courant. |
| `src/app/api/mcp/actions.ts:49`, boucles imbriquées (majeure) | Vraie double boucle, mais petite : une recherche dans les 30 inventions par mot du thème. Seulement quand ni une salle ni une invention ne correspond au thème entier. |
| `src/app/api/mcp/securite.ts:76`, boucles imbriquées (majeure) | Le `while` remonte au plus 63 caractères (`NOM_MAX`) pour lire un nom de domaine : borne constante, coût linéaire dans la longueur du texte. |
| `src/app/boutique/[id]/disponibilite.tsx:54`, `src/app/machine-404.tsx:68`, `src/components/musee3d/interface/VueListe.tsx:44`, listes imbriquées dans le JSX (mineures) | Des éléments affichés (couleurs d'un lot, symboles d'un rouleau, objets d'une salle), pas un calcul. |

À 5h, le script donnait **0/100 (E)** : les règles mémoire et entrées-sorties, le casino et le moteur 3D avaient ajouté 3 détections critiques et 3 fausses chaînes concaténées. Tri :

- `src/app/api/ia/route.ts:60`, requête dans une boucle : **faux positif**. La lecture du corps morceau par morceau (`reader.read()`), arrêtée dès la taille maximale, est le même idiome que `for await`, déjà accepté : le script la reconnaît maintenant.
- `src/lib/supabase/base-de-test.ts:21`, requête et fichier lus dans une boucle : **faux positif**. C'est le support des tests (Postgres embarqué, migrations appliquées dans l'ordre), jamais exécuté pour un visiteur : le script l'exclut maintenant comme les `.test.ts` (nom en `-test.ts`).
- `src/components/musee3d/moteur/demarrer.js:360`, await dans une boucle : **corrigé**. L'image d'un tableau était attendue à chaque cadre ; le cache évitait un second téléchargement, mais l'attente se fait maintenant une fois, avant la boucle.
- `demarrer.js:229`, `textures.js:62`, `zones/boutique.js:24`, chaînes concaténées : **faux positifs**, le `+=` était l'incrément numérique de la boucle (`y += 2`). Le script ne compte plus un `+=` que si un texte entre guillemets suit dans la même instruction.

Chaque règle corrigée a son test (`outils/greenskill/tests/faux-positifs.test.ts`). Avant la première correction de faux positifs, le script affichait 44/100 (D) : des setState dans des fonctions de clic comptés comme setState pendant le rendu, et des listes du JSX comptées comme boucles d'algorithme. Une détection marquée `ignoree` avec `/greenskill-analyser` (fichier local `.greenskill/statuts.json`) sort du score : les chiffres ci-dessus sont ceux d'un clone neuf, sans statut.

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
