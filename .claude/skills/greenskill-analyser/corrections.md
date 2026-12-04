# Corrections GreenSkill : un avant/après par règle

Le skill montre l'avant (le code trouvé) et l'après (la correction proposée) pour chaque détection, en partant de ces modèles. Une correction ne change jamais ce que voit le visiteur, et `npm test` doit rester vert. Le test `outils/greenskill/tests/corrections.test.ts` vérifie que chaque règle du détecteur a sa section ici.

| Famille | Ressource économisée |
|---|---|
| `reseau` | entrées-sorties réseau : requêtes, latence, batterie du visiteur |
| `es` | entrées-sorties disque |
| `rendu`, `algo` | CPU : calculs et rendus en trop |
| `memoire` | mémoire : copies inutiles, fuites |
| `poids` | réseau et mémoire : octets téléchargés et parsés |

## `appel-reseau-dans-une-boucle`

Une requête HTTP par élément : N allers-retours au lieu d'un.

**Avant**
```ts
for (const id of ids) {
  const r = await fetch(`/api/inventions/${id}`);
  fiches.push(await r.json());
}
```

**Après** : une seule requête qui prend la liste.
```ts
const r = await fetch(`/api/inventions?ids=${ids.join(",")}`);
const fiches = await r.json();
```

## `requete-ou-await-dans-une-boucle`

Le problème « N+1 » : une requête en base par élément. `Promise.all(ids.map(...))` lance les requêtes en même temps mais en garde N : la règle le signale aussi.

**Avant**
```ts
const cartes = await Promise.all(ids.map(async (id) => {
  const { data } = await base.from("collection").select("*").eq("invention_id", id);
  return data;
}));
```

**Après** : une requête groupée.
```ts
const { data: cartes } = await base.from("collection").select("*").in("invention_id", ids);
```

Si l'API n'a pas de forme groupée et que les appels sont vraiment indépendants, garder le code et passer la détection en `ignoree`, avec la raison.

## `lecture-de-fichier-dans-une-boucle`

Le disque est relu à chaque tour.

**Avant**
```ts
for (const id of ids) {
  const donnees = JSON.parse(readFileSync("inventions.json", "utf8"));
  trouvees.push(donnees.find((i) => i.id === id));
}
```

**Après** : lire une fois avant la boucle (ou lire plusieurs fichiers en parallèle, une fois chacun, avec `readFile` de `node:fs/promises`).
```ts
const parId = new Map(JSON.parse(readFileSync("inventions.json", "utf8")).map((i) => [i.id, i]));
const trouvees = ids.map((id) => parId.get(id));
```

## `copie-profonde-par-json`

`JSON.parse(JSON.stringify(x))` construit une chaîne de tout l'objet, puis un second objet : deux fois la mémoire, et les dates, `Map` et `Set` sont perdus.

**Avant**
```ts
const copie = JSON.parse(JSON.stringify(etat));
```

**Après**
```ts
const copie = structuredClone(etat); // ou { ...etat } si une copie de surface suffit
```

## `ecouteur-ou-minuterie-jamais-retire`

Un écouteur ou une minuterie qui survit au composant garde en mémoire tout ce qu'il référence, et continue de tourner.

**Avant**
```tsx
useEffect(() => {
  window.addEventListener("resize", recalculer);
  setInterval(rafraichir, 1000);
}, []);
```

**Après** : tout ce qui est posé est retiré au démontage.
```tsx
useEffect(() => {
  window.addEventListener("resize", recalculer);
  const minuterie = setInterval(rafraichir, 1000);
  return () => {
    window.removeEventListener("resize", recalculer);
    clearInterval(minuterie);
  };
}, []);
```

Plusieurs écouteurs : un `AbortController` et l'option `{ signal }`, puis `controleur.abort()` au démontage.

## `recherche-lineaire-dans-une-boucle`

`includes`, `find` ou `indexOf` dans une boucle refont tout le tableau à chaque tour : coût n × m.

**Avant**
```ts
const communs = [];
for (const x of a) {
  if (b.includes(x)) communs.push(x);
}
```

**Après** : un `Set` (ou une `Map` par id) rend chaque recherche immédiate.
```ts
const dansB = new Set(b);
const communs = a.filter((x) => dansB.has(x));
```

## `boucles-imbriquees`

Une boucle dans une boucle : coût quadratique. Sur 2 ou 3 éléments fixes, c'est acceptable (passer en `ignoree`) ; sur des données qui grandissent, indexer.

**Avant**
```ts
for (const carte of cartes) {
  for (const invention of inventions) {
    if (invention.id === carte.invention_id) afficher(invention);
  }
}
```

**Après**
```ts
const parId = new Map(inventions.map((i) => [i.id, i]));
for (const carte of cartes) afficher(parId.get(carte.invention_id));
```

## `listes-imbriquees-dans-le-jsx`

Des listes imbriquées dans le JSX affichent des éléments ; ce n'est pas forcément un calcul quadratique. Pour une petite liste bornée, garder le rendu et ignorer la détection. Pour une grande liste, paginer ou ne rendre que les éléments visibles.

**Avant**
```tsx
{lots.map((lot) => (
  <section key={lot.id}>
    {lot.couleurs.map((couleur) => <span key={couleur}>{couleur}</span>)}
  </section>
))}
```

**Après** : si les listes sont petites et bornées, le rendu est déjà proportionnel au nombre d'éléments affichés. Ignorer cette détection dans `.greenskill/statuts.json` plutôt que changer le JSX sans gain.
```json
{
  "listes-imbriquees-dans-le-jsx:src/components/Grille.tsx:12": "ignoree"
}
```

## `chaine-concatenee-dans-une-boucle`

Chaque `+=` ou `s = s + …` recrée toute la chaîne.

**Avant**
```ts
let liste = "";
for (const i of inventions) liste += i.titre + ", ";
```

**Après**
```ts
const liste = inventions.map((i) => i.titre).join(", ");
```

## `setstate-appele-pendant-le-rendu`

Un `setState` exécuté pendant le rendu relance le rendu, parfois en boucle.

**Avant**
```tsx
function Liste({ cartes }) {
  const [total, setTotal] = useState(0);
  setTotal(cartes.length);
  return <p>{total} cartes</p>;
}
```

**Après** : une valeur dérivée n'est pas un état.
```tsx
function Liste({ cartes }) {
  const total = cartes.length;
  return <p>{total} cartes</p>;
}
```

Si le calcul est coûteux : `useMemo`. Si la mise à jour répond à un clic : la faire dans le gestionnaire.

## `bibliotheque-entiere-importee`

Toute la bibliothèque part dans le JavaScript du visiteur pour une seule fonction.

**Avant**
```ts
import _ from "lodash";
const recherche = _.debounce(chercher, 300);
```

**Après** : l'import ciblé, ou le natif.
```ts
import debounce from "lodash/debounce";
const recherche = debounce(chercher, 300);
```
