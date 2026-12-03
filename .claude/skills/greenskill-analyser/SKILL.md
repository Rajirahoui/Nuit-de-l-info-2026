---
name: greenskill-analyser
description: Repère, corrige et chiffre le code qui gaspille des ressources (réseau, re-rendus React, poids des pages, algorithmes et chaînes) dans ce repo. À utiliser sur /greenskill-analyser, ou quand on demande de « réduire la consommation », d'alléger, d'optimiser l'empreinte ou de rendre le code plus sobre.
---

# /greenskill-analyser — un code plus sobre, chiffré

Tu analyses ce repo, tu fais confirmer chaque détection, tu proposes la correction, tu l'appliques sur demande et tu prouves le gain. Parle simplement, en français.

Fichiers de travail, tous dans `.greenskill/` à la racine du repo :

| Fichier | Rôle |
|---|---|
| `resultat.json` | dernière analyse du script (format : [format-resultat.md](format-resultat.md)) |
| `statuts.json` | `{ "<id de détection>": "a_traiter" \| "traitee" \| "ignoree" }` |
| `historique.json` | une ligne par analyse : date, score, note, totaux (écrit par `rapport.mjs`) |
| `rapport-greenskill.md` | rapport Markdown |

Le rapport HTML autonome est écrit à la racine : `rapport-greenskill.html` (il s'ouvre sans réseau).

## 1. Analyser

```bash
mkdir -p .greenskill
npm run greenskill -- --json > .greenskill/resultat.json
node .claude/skills/greenskill-analyser/rapport.mjs
```

Si `npm run greenskill` n'existe pas encore, dis-le en une ligne (le script vient de la tâche #26) et arrête-toi.

Annonce : score /100, note A–E, nombre de détections par sévérité, gain total possible.

## 2. Confirmer et expliquer

Prends les détections **à traiter** (statut absent ou `a_traiter`), critiques d'abord. Pour chacune :
1. Ouvre `fichier:ligne` et lis assez de contexte pour juger.
2. **Faux positif** (le code ne gaspille rien en vrai) : dis pourquoi en une phrase, mets le statut `ignoree`, passe à la suivante.
3. **Vraie détection** : explique en 2 phrases ce qui est gaspillé et pour qui (requêtes, mémoire, CPU, batterie du visiteur), avec le gain chiffré du JSON.
4. Montre la correction proposée sous forme de diff, la plus petite possible, sans changer le comportement.

Familles et corrections typiques :
- `reseau` : requêtes dans une boucle → une requête groupée ou `Promise.all` ; données refetchées à chaque rendu → cache ou chargement côté serveur.
- `rendu` : objet ou fonction recréés à chaque rendu en prop → `useMemo` / `useCallback` ; état dérivé stocké → calculé ; liste sans `key` stable.
- `poids` : image non optimisée → `next/image` ; grosse librairie importée en entier → import ciblé ou `dynamic()` ; composant client qui pourrait être serveur.
- `algo` : `find`/`includes` dans une boucle → `Map`/`Set` ; concaténation de chaînes en boucle → `join` ; tri répété → trier une fois.

## 3. Appliquer sur demande

Demande avec AskUserQuestion : **Appliquer** · **Ignorer** · **Plus tard**. Plusieurs détections de même règle : propose de les traiter ensemble.
- **Appliquer** : fais le changement, lance `npm test` ; rouge → annule ta modification et dis pourquoi. Vert → statut `traitee`.
- **Ignorer** : statut `ignoree` (elle ne sera plus proposée).
- **Plus tard** : statut inchangé.

Écris `.greenskill/statuts.json` après chaque décision.

## 4. Prouver le gain

Quand les corrections du tour sont faites, relance l'étape 1 (nouvelle analyse, l'historique garde l'ancienne). Annonce le **avant → après** : score, note, détections, Ko, requêtes, rendus. Indique où sont les rapports : `.greenskill/rapport-greenskill.md` et `rapport-greenskill.html`.

## Règles

- Jamais de correction sans accord. Jamais de changement de comportement visible par le visiteur.
- Une correction qui casse un test est annulée.
- Pas de chiffre inventé : les gains viennent du JSON du script, ou d'une mesure réelle.
