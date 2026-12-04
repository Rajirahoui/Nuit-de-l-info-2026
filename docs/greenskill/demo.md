# Démo GreenSkill : de C à A

Une démo qu'on peut rejouer, sur un petit code exemple qui gaspille les trois ressources du sujet : entrées-sorties, mémoire et CPU.

```bash
npm ci
npm run greenskill -- --demo
```

Résultat attendu :

```text
Démo GreenSkill : avant 66/100 (C) → après 100/100 (A). Rapport : .greenskill-demo/rapport-greenskill.html
```

Ouvrir `.greenskill-demo/rapport-greenskill.html` dans un navigateur (il marche sans réseau) : score, tableau avant/après et courbe de l'historique.

## Ce que le skill trouve dans le code « avant »

Le code est dans `outils/greenskill/tests/fixtures/demo-avant.txt`.

| Détection | Famille | Ressource | Sévérité |
|---|---|---|---|
| Requête ou `await` dans une boucle (N+1) : une requête Supabase par carte | `reseau` | entrées-sorties réseau | critique (−15) |
| Lecture de fichier dans une boucle : `readFileSync` à chaque tour | `es` | entrées-sorties disque | majeure (−8) |
| Copie profonde par `JSON.parse(JSON.stringify())` | `memoire` | mémoire | majeure (−8) |
| Recherche linéaire dans une boucle : `includes` | `algo` | CPU | mineure (−3) |

100 − 34 = **66/100, note C**.

## Le même code, corrigé

Le code est dans `outils/greenskill/tests/fixtures/demo-apres.txt`. Chaque correction suit le modèle de sa règle dans `.claude/skills/greenskill-analyser/corrections.md` :

| Avant | Après |
|---|---|
| une requête `.eq("invention_id", id)` par carte | une requête groupée `.in("invention_id", ids)` |
| `readFileSync` dans la boucle | chaque fichier lu une fois, en parallèle (`readFile` de `node:fs/promises`) |
| `JSON.parse(JSON.stringify(etat))` | `structuredClone(etat)` |
| `b.includes(x)` dans la boucle | un `Set`, puis `dansB.has(x)` |

Plus aucune détection : **100/100, note A**.

## Pourquoi des fichiers `.txt`

Un vrai fichier `.ts` volontairement mauvais serait analysé par SonarCloud et ferait échouer la Quality Gate du défi Toyota. Les deux versions sont donc des `.txt`, que `--demo` analyse comme du TypeScript. Le test `outils/greenskill/tests/demo.test.ts` vérifie à chaque push que « avant » reste noté C sur les trois ressources, et que « après » reste à 100.
