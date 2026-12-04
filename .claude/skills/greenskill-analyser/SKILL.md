---
name: greenskill-analyser
description: Repère, corrige et chiffre le code qui gaspille des ressources (mémoire, CPU, entrées-sorties réseau et disque, poids des pages) dans ce repo, sur tout le code ou sur une portion. À utiliser sur /greenskill-analyser, ou quand on demande « réduis la consommation de <fichier|fonction|dossier> » et ses variantes : « réduire la consommation de … », « optimise la consommation de … », « allège … », « rends … plus sobre », « ce code consomme trop ».
---

# /greenskill-analyser — un code plus sobre, chiffré

Tu analyses la portion de code demandée, tu fais confirmer chaque détection, tu montres l'avant et l'après de chaque correction, tu l'appliques sur demande et tu prouves le gain. Parle simplement, en français.

Fichiers de travail, tous dans `.greenskill/` à la racine du repo :

| Fichier | Rôle |
|---|---|
| `resultat.json` | dernière analyse du script (format : [format-resultat.md](format-resultat.md)) |
| `statuts.json` | `{ "<id de détection>": "a_traiter" \| "traitee" \| "ignoree" }` ; une clé `règle:fichier` (id sans `:ligne`) vaut pour la détection de ce fichier même quand ses lignes bougent. Versionné : les jugements de l'équipe font partie du repo. |
| `historique.json` | une ligne par analyse : date, score, note, totaux (écrit par `rapport.mjs`) |
| `rapport-greenskill.md` | rapport Markdown |

Le rapport HTML autonome est écrit à la racine : `rapport-greenskill.html` (il s'ouvre sans réseau).

## 0. Cibler la portion

Lis la demande et fixe la **cible** :
- « réduis la consommation de `src/app/casino` » → le dossier `src/app/casino` ;
- « … de `src/lib/cartes/collection.ts` » → ce fichier ;
- « … de la fonction `parier` » → trouve son fichier (`grep -rn "function parier\|parier =" src`), analyse ce fichier, puis ne garde que les détections dont la ligne tombe dans le corps de la fonction ;
- `/greenskill-analyser` seul, ou « réduis la consommation » sans précision → tout `src/`.

Annonce la cible en une ligne avant d'analyser.

## 1. Analyser

```bash
mkdir -p .greenskill
npm run greenskill -- --json <cible> > .greenskill/resultat.json
node .claude/skills/greenskill-analyser/rapport.mjs
```

`<cible>` : un ou plusieurs fichiers ou dossiers ; rien = `src/`. Une cible absente ou qui n'est pas du code JS/TS donne un message clair : dis-le et demande la bonne cible.

Annonce : score /100, note A–E, nombre de détections par sévérité et par ressource, gain total possible.

Familles et ressource économisée :

| Famille | Règles | Ressource |
|---|---|---|
| `reseau` | appel réseau dans une boucle ; requête ou `await` dans une boucle (N+1) | entrées-sorties réseau |
| `es` | lecture de fichier dans une boucle | entrées-sorties disque |
| `rendu` | `setState` pendant le rendu | CPU |
| `algo` | boucles imbriquées ; recherche linéaire dans une boucle ; chaîne concaténée dans une boucle | CPU |
| `memoire` | copie profonde par JSON ; écouteur ou minuterie jamais retiré | mémoire |
| `poids` | bibliothèque entière importée | réseau et mémoire |

## 2. Revue au-delà des motifs

Le script ne voit que des motifs de code. Sur la même cible, relis aussi ce qu'il ne peut pas voir (c'est cette revue qui a trouvé, sur ce musée, une police jamais utilisée et deux jeux qui envoyaient tout le texte du musée au navigateur) :
- **Mémoire** : données envoyées au navigateur et jamais affichées (props d'un composant client, JSON complet pour 3 champs) ; gros objets gardés dans un état ; caches sans limite.
- **CPU** : calcul refait à chaque rendu au lieu d'être mémorisé ou fait côté serveur ; animation qui tourne quand l'onglet est caché ; tri ou filtre répété sur les mêmes données.
- **Entrées-sorties** : police, image ou script chargés mais inutilisés ; images non dimensionnées (`next/image`) ; requêtes refaites à chaque rendu ou à chaque visite au lieu d'être mises en cache ; interrogation régulière (polling) là où un seul appel suffit.

Chaque trouvaille de cette revue devient une recommandation comme les autres, marquée « revue », avec sa mesure (Ko, requêtes) si tu peux la faire.

## 3. Confirmer, et montrer avant / après

Prends les recommandations **à traiter** (statut absent ou `a_traiter`), critiques d'abord. Pour chacune :
1. Ouvre `fichier:ligne` et lis assez de contexte pour juger.
2. **Faux positif** (le code ne gaspille rien en vrai, par exemple une boucle imbriquée sur 2 éléments fixes) : dis pourquoi en une phrase, mets le statut `ignoree`, passe à la suivante.
3. **Vraie détection** : explique en 2 phrases ce qui est gaspillé et pour qui (requêtes, mémoire, CPU, batterie du visiteur), avec le gain chiffré du JSON.
4. Montre **Avant** (les lignes trouvées, telles quelles) puis **Après** (la correction, la plus petite possible, sans changer le comportement). Pars du modèle de la règle dans [corrections.md](corrections.md). Pour le réseau : une **requête groupée** (`.in("id", ids)`), pas un `Promise.all` de requêtes, que la règle signale aussi.

## 4. Appliquer sur demande

Demande avec AskUserQuestion : **Appliquer** · **Ignorer** · **Plus tard**. Plusieurs détections de même règle : propose de les traiter ensemble.
- **Appliquer** : fais le changement, lance `npm test` ; rouge → annule ta modification et dis pourquoi. Vert → statut `traitee`.
- **Ignorer** : statut `ignoree` (elle ne sera plus proposée).
- **Plus tard** : statut inchangé.

Écris `.greenskill/statuts.json` après chaque décision.

## 5. Prouver le gain

Quand les corrections du tour sont faites, relance l'étape 1 sur la même cible (l'historique garde l'ancienne analyse). Annonce le **avant → après** : score, note, détections, Ko, requêtes, rendus. Indique où sont les rapports : `.greenskill/rapport-greenskill.md` et `rapport-greenskill.html`.

Démo rejouable, sur un code exemple qui passe de C à A : `npm run greenskill -- --demo` (voir `docs/greenskill/demo.md`).

## Règles

- Jamais de correction sans accord. Jamais de changement de comportement visible par le visiteur.
- Une correction qui casse un test est annulée.
- Pas de chiffre inventé : les gains viennent du JSON du script, ou d'une mesure réelle.
