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

## Boutique : la fiche produit Caméléon (défi Decathlon)

- **Page déployée :** https://ndli.maxdevtech.fr/boutique
  - produit simple (chaussettes en lot) : https://ndli.maxdevtech.fr/boutique/300219
  - équipement technique (vélo gravel) : https://ndli.maxdevtech.fr/boutique/342976
- **Code source :** https://github.com/Rajirahoui/Nuit-de-l-info-2026. Pages dans `src/app/boutique/`, données et règles dans `src/lib/boutique/`, IA dans `src/lib/ia/boutique/`.

### Lancer le projet

1. Node 22, puis à la racine du repo : `npm ci`.
2. Copier `.env.example` en `.env.local`. Pour la boutique, seule `ANTHROPIC_API_KEY` compte : sans elle, la fiche marche quand même, avec le texte de Decathlon à la place du texte de l'IA et les avis dans leur ordre d'origine. Les clés Supabase ne servent qu'au compte et à l'achat de la carte sport.
3. `npm run dev`, puis http://localhost:3000/boutique.
4. Tests de la boutique : `npx vitest run src/app/boutique src/lib/boutique src/lib/ia/boutique`.

### Ce que fait la fiche

| Niveau du défi | Réalisation |
|---|---|
| 1 · mise en page à géométrie variable | Le gabarit se lit dans le JSON (`gabaritDe`) : `MATERIEL`, ou 5 fonctionnalités et plus, donne un **équipement technique** (géométrie, guide des tailles, composants, atelier : entretien, notice, garantie, pièces détachées). Sinon, c'est un **produit simple** (lot, prix à la paire, résistance, entretien). Chaque gabarit a son thème visuel et son ordre de blocs. |
| 2 · créativité UX et sport | Chercheur de taille selon la stature (guide lu dans la fiche Decathlon), accessoires, seconde vie, mise en situation « Sur le terrain » (route, gravier, boue). Chaque produit renvoie aussi vers une salle du musée, et sa carte sport s'achète avec les coins gagnés au casino. |
| 3 · accessibilité (bonus) | Une section titrée par bloc, tableau des tailles avec en-têtes, boutons `aria-pressed`, zones `aria-live` pendant les appels à l'IA, navigation au clavier, panneau d'accessibilité du site (contrastes, lecture à voix haute). |
| 4 · IA contextuelle, pas un chatbot (bonus) | Le visiteur choisit « Je débute » ou « Je pratique déjà ». Toute la fiche suit ce choix : le texte réécrit par l'IA (80 mots simples, ou environ 200 mots qui citent les composants), les caractéristiques mises en avant, et les **avis clients triés par l'IA** du plus utile au moins utile pour ce niveau, avec un résumé des points forts et faibles. |

### Nos choix techniques

- **Next.js 16 et React 19 (TypeScript).** Les deux fiches sont prérendues au build. Seuls le choix du niveau et les avis triés appellent le serveur.
- **Les JSON du défi, gardés tels quels.** Ils sont réduits aux champs affichés, avec les noms de champs Decathlon (`webLabel`, `productBenefits`, `functionalities`…). Les balises `<p>` sont retirées à l'import et les liens relatifs complétés vers decathlon.fr. Un troisième produit se classerait seul, car rien n'est écrit en dur par numéro.
- **L'IA côté serveur seulement** (Server Actions). La clé ne va jamais au navigateur.

### Notre usage de l'IA

- **Modèle :** Claude (`claude-opus-5-5`), via l'API Messages d'Anthropic (`@anthropic-ai/sdk`), dans `src/lib/ia/boutique/boutique.ts`.
- **Deux usages :**
  - réécrire la fiche pour le niveau choisi, sans rien inventer d'absent de la fiche ;
  - trier les avis, en réponse JSON validée par zod (ordre des avis et résumé de 40 mots au plus).
- **Garde-fous :**
  - le texte Decathlon et les avis partent comme **données**, jamais comme consignes (contre l'injection de prompt) ;
  - quota de 20 appels par visiteur toutes les 10 minutes ;
  - une réponse trop longue ou invalide est remplacée par le **repli sans IA** : les phrases de Decathlon, les avis dans leur ordre d'origine.
- **Coût maîtrisé :** une réponse réussie est gardée en mémoire (la fiche et les avis ne changent pas), une panne pendant une minute. Deux visiteurs qui demandent la même chose en même temps partagent un seul appel.
- **Pendant la nuit,** nous avons aussi codé avec Claude Code : découpage des tâches, revue des PR, tests.

### Difficultés rencontrées

- **Deux produits très différents dans un seul modèle de données.** Il a fallu trouver dans le JSON un critère fiable pour le gabarit (nature du produit, nombre de fonctionnalités) plutôt que de tester l'identifiant.
- **Une IA qui ne doit jamais bloquer la page.** Chaque appel a un repli, et une panne est gardée en mémoire pour ne pas rappeler une IA en panne à chaque visite.
- **Un « débutant » et un « confirmé » vraiment différents.** Au départ, l'IA réécrivait seulement le texte. Nous avons fait suivre le niveau à toute la fiche, avis compris, pour que l'adaptation se voie.
- **Next.js et les Server Actions.** Tout ce qu'exporte un fichier `"use server"` devient appelable depuis le navigateur. La logique (prompts, tri, mémoire) vit donc dans des fichiers à part, et seules deux actions sont exposées.

## Sobriété : passe GreenSkill (défi GreenSkill)

Le skill `/greenskill-analyser` (`.claude/skills/greenskill-analyser/`) analyse le code, fait confirmer chaque détection, applique les corrections et chiffre le gain. Pour lancer l'analyse seule : `npm run greenskill`.

### L'essayer (jury)

1. Node 22, puis à la racine du repo : `npm ci`.
2. Ouvrir Claude Code à la racine du repo (`claude`) : le skill est chargé depuis `.claude/skills/greenskill-analyser/`.
3. Dire : « réduis la consommation de src/app/casino » (ou d'un fichier, ou d'une fonction). Le skill vise cette seule portion, montre l'avant et l'après de chaque correction ([modèles par règle](.claude/skills/greenskill-analyser/corrections.md)), l'applique sur accord, relance les tests et chiffre le gain.

Sans Claude : `npm run greenskill -- src/app/casino` pour l'analyse seule, et `npm run greenskill -- --demo` pour la démo avant/après, où un code exemple passe de C à A ([docs/greenskill/demo.md](docs/greenskill/demo.md)).

### Coût en tokens contre gain

Une passe réelle du skill sur le musée 3D (4 décembre, 5h) a coûté **1,44 million de tokens d'entrée (88 % relus en cache), 23 197 tokens de sortie, 3,87 $**, en 29 tours. Elle a trouvé 6 vrais gaspillages, dont environ 160 ms de calcul et 7,2 Ko de JavaScript en moins par visite. Le détail est dans [docs/greenskill/passe-musee3d-tokens.md](docs/greenskill/passe-musee3d-tokens.md).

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
