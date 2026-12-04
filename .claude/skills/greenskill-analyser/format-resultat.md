# Format du résultat GreenSkill (contrat entre #26 et #29)

Le script d'analyse (`outils/greenskill/`, tâche #26) écrit **un seul JSON** sur la sortie standard :

```bash
npm run greenskill -- --json > .greenskill/resultat.json
```

Le skill (`/greenskill-analyser`, tâche #29) lit ce fichier et produit les rapports avec `rapport.mjs`.

## Forme

```json
{
  "version": 1,
  "date": "2026-12-04T02:10:00.000Z",
  "score": 72,
  "note": "C",
  "detections": [
    {
      "id": "reseau-boucle:src/app/salles/page.tsx:42",
      "regle": "reseau-boucle",
      "famille": "reseau",
      "severite": "critique",
      "fichier": "src/app/salles/page.tsx",
      "ligne": 42,
      "occurrences": 30,
      "message": "fetch appelé dans une boucle : 30 requêtes au lieu d'une.",
      "gain": { "ko": 0, "requetes": 29, "rendus": 0 }
    }
  ],
  "totaux": { "ko": 0, "requetes": 29, "rendus": 0 }
}
```

| Champ | Valeurs |
|---|---|
| `score` | entier de 0 à 100, reproductible (même code, même score) |
| `note` | `A` · `B` · `C` · `D` · `E` |
| `famille` | `reseau` (requêtes en boucle, N+1) · `es` (fichiers lus en boucle) · `rendu` (re-rendus React) · `algo` (boucles imbriquées, recherches linéaires, chaînes) · `memoire` (copies profondes, écouteurs et minuteries jamais retirés) · `poids` (poids des pages) |
| `severite` | `critique` · `majeure` · `mineure` |
| `id` | stable d'une analyse à l'autre : `<regle>:<fichier>:<ligne>`. Sert à garder le statut d'une détection. |
| `gain` | estimation si on corrige : Ko économisés, requêtes et rendus évités |
| `totaux` | somme des `gain` de toutes les détections |

Les chemins sont relatifs à la racine du repo, avec des `/`.
