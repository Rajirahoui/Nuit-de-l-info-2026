# Passe GreenSkill du 4 décembre, 5h : coût en tokens et gain

Passe réelle de `/greenskill-analyser` sur `src/components/musee3d` (le musée 3D, 41/100 au script), lancée en mode analyse seule sur un clone neuf de `main` (`c9cd2ae`) :

```bash
claude -p "/greenskill-analyser src/components/musee3d — mode analyse seule…" --output-format json
```

## Coût mesuré (rapporté par Claude Code, champ `usage`)

| Mesure | Valeur |
|---|---|
| Modèle | `claude-fable-5-2` |
| Tours (appels au modèle) | 29 |
| Durée | 3 min 53 s |
| Tokens d'entrée lus en cache | 1 251 863 |
| Tokens d'entrée écrits en cache | 168 382 |
| Tokens d'entrée hors cache | 22 |
| Tokens de sortie | 23 197 (dont 8 874 de réflexion) |
| **Coût au tarif public** | **3,87 $** |

88 % des tokens d'entrée sont des relectures du cache : le skill relit les mêmes fichiers d'un tour à l'autre, à 10 % du prix d'un token normal.

## Gain obtenu

Voir le rapport complet ci-dessous. En résumé :
- **2 vrais gaspillages** parmi les 9 détections du script, **7 faux positifs** écartés en lisant le code ;
- **4 gaspillages de plus**, trouvés par la revue au-delà des motifs.

| Gaspillage | Gain attendu, par visite du musée |
|---|---|
| Rendu 3D qui continue hors de l'écran (R1) | tout le rendu évité pendant que le visiteur lit la page (non chiffré sans navigateur) |
| Deux tapisseries calculées puis jetées (R2) | ≈ 160 ms de fil principal (mesuré), ≈ 40 Mo d'allocations passagères |
| Quatre sols dessinés puis remplacés (R3) | ≈ 13 Mo de canvas |
| Texture du ballon (détection 4) | 84 → 64 ms (−24 %, mesuré), image identique |
| Champs jamais lus envoyés au navigateur (R4) | 7,2 Ko de JavaScript (−7 % du fichier) |
| Ampoules du casino (détection 5) | 5 580 → 279 écritures par seconde (temps négligeable) |

**Coût contre gain :** les 3,87 $ et les 1,44 million de tokens sont payés **une fois**. Le gain revient **à chaque visite** : pour 1 000 visites, R2 seul économise environ 160 s de calcul sur les appareils des visiteurs, et R4 environ 7 Mo de transfert. La passe précédente (3 décembre, appliquée) retire déjà 24 Ko par page vue (−12 %, mesuré avec Lighthouse, voir le README).

Ces corrections ne sont pas appliquées : la nuit se termine, et `main` ne prend plus de changement risqué avant le gel. Elles sont prêtes à l'emploi pour la passe suivante.

---

# GreenSkill : `src/components/musee3d` (analyse seule)

**Score du script : 41/100, note D.** 9 détections : 1 critique, 4 majeures, 4 mineures. Après lecture du code, **2 sont de vrais gaspillages** (dont un seul notable) et **7 sont des faux positifs**. Les gaspillages les plus lourds ne sont pas vus par le script : la revue manuelle en trouve 4.

Aucun fichier du repo n'a été modifié (`git status` vide). Je n'ai donc pas écrit `.greenskill/`, ni lancé `rapport.mjs`, ni enregistré de statuts. Les corrections ci-dessous ne sont pas appliquées et `npm test` n'a pas été lancé dessus.

## Détections du script

### Faux positifs (7)

| Détection | Pourquoi ce n'est pas un gaspillage |
|---|---|
| `demarrer.js:367` await dans une boucle (critique, « 1 requête ») | `loadTex` garde ses promesses dans `texCache` : une seule requête par image, quel que soit le nombre de cadres. Gain réel : 0 requête. |
| `demarrer.js:435` boucles imbriquées | `sweep()` fabrique les sommets d'une moulure, une fois par cadre : le coût suit le nombre de sommets produits. |
| `textures.js:48` boucles imbriquées | Dessin du parquet, taille fixe (8 × 8 × 4 lames), une seule fois. |
| `demarrer.js:235`, `textures.js:62`, `boutique.js:24` chaîne concaténée | Aucune chaîne n'est accumulée : ce sont des couleurs `rgba(…)` affectées à `fillStyle`. |
| `VueListe.tsx:44` listes imbriquées | 8 zones, puis leurs éléments : chaque lien est rendu une fois. |

### Vrai gaspillage 1 : `boutique.js:76`, texture du ballon de football (majeure)

Sur les 22 occurrences signalées dans ce fichier, 21 sont de la pose d'objets en nombre fixe. Une seule coûte : les lignes 74 à 85 calculent la texture du ballon pixel par pixel, soit 1024 × 512 × 32 faces = 16,8 millions de tours, sur le fil principal. Le visiteur attend pendant ce calcul au chargement (ou subit un à-coup en mode `?zones=1`).

**Avant**
```js
for (let x = 0; x < TW; x++) {
  const pf = ((x + 0.5) / TW) * Math.PI * 2, px = -Math.cos(pf) * st, py = ct, pz = Math.sin(pf) * st;
  let b1 = -9, b2 = -9, pent = 0;
  for (let f = 0; f < F.length; f++) { const q = F[f], s = (px * q[0] + py * q[1] + pz * q[2]) * q[3]; … }
```

**Après** : cosinus et sinus calculés une fois par colonne, faces dans des tableaux typés.
```js
const NC = new Float64Array(TW), SN = new Float64Array(TW);
for (let x = 0; x < TW; x++) { const pf = ((x + 0.5) / TW) * Math.PI * 2; NC[x] = -Math.cos(pf); SN[x] = Math.sin(pf); }
// + FX, FY, FZ, FK (Float64Array) et FP (Uint8Array) remplis depuis F
…
for (let x = 0; x < TW; x++) {
  const px = NC[x] * st, pz = SN[x] * st;
  let b1 = -9, b2 = -9, pent = 0;
  for (let f = 0; f < NF; f++) { const s = (px * FX[f] + py * FY[f] + pz * FZ[f]) * FK[f]; … pent = FP[f]; … }
```

**Gain mesuré** (Node, sur ce PC) : 84 ms → 64 ms, soit −24 %, avec une texture identique octet par octet. Sur un téléphone, les durées seront plus longues.

### Vrai gaspillage 2 : `jeu.js:150`, ampoules du casino (majeure, en réalité mineur)

`casinoTick` tourne à chaque image et réaffecte le matériau de 93 ampoules (5 machines × 13, plus 28 sur la roue). Le clignotement ne change pourtant que 3 fois par seconde, et jamais en mouvement réduit.

**Avant**
```js
const blink = reduceMotion || Math.floor(t * 3) % 2 === 0;
for (const sm of slots) {
  sm.bA.forEach((b) => (b.material = blink ? bulbOn : bulbOff)); sm.bB.forEach((b) => (b.material = blink ? bulbOff : bulbOn));
  …
}
wbA.forEach((b) => (b.material = blink ? bulbOn : bulbOff)); wbB.forEach((b) => (b.material = blink ? bulbOff : bulbOn));
```

**Après** : on ne touche aux ampoules que quand l'état change.
```js
const blink = reduceMotion || Math.floor(t * 3) % 2 === 0, change = blink !== blinkAvant; blinkAvant = blink; // let blinkAvant = null; au-dessus
for (const sm of slots) {
  if (change) { sm.bA.forEach((b) => (b.material = blink ? bulbOn : bulbOff)); sm.bB.forEach((b) => (b.material = blink ? bulbOff : bulbOn)); }
  …
}
if (change) { wbA.forEach(…); wbB.forEach(…); }
```

**Gain** : à 60 images par seconde, 5 580 écritures par seconde → 279, soit −95 %. En temps, c'est négligeable (non mesuré) : à corriger pour la propreté, pas pour la batterie.

## Revue au-delà des motifs

### R1 : le musée continue de dessiner quand il est hors de l'écran (CPU, GPU, batterie)

Le musée occupe `100dvh − 4rem` et la page continue dessous (lien « Sans 3D ↓ »). Rien dans le dossier n'arrête la boucle quand on fait défiler : toute la chaîne de rendu (occlusion ambiante, bloom, passe finale) tourne pour une image que personne ne voit. Seul un panneau ouvert suspend le rendu.

**Avant** (`demarrer.js:867`)
```js
renderer.setAnimationLoop(boucle);
```

**Après**
```js
renderer.setAnimationLoop(boucle);
if (typeof IntersectionObserver !== "undefined") {
  const io = new IntersectionObserver(([e]) => renderer.setAnimationLoop(e.isIntersecting ? boucle : null));
  io.observe(RACINE); ac.signal.addEventListener("abort", () => io.disconnect());
}
```

**Gain** : tout le coût du musée disparaît tant qu'il est hors de l'écran. Je ne peux pas le chiffrer sans navigateur. Le pas de temps est déjà plafonné à 0,05 s, donc pas de saut à la reprise. À vérifier : `webglcontextrestored` relance la boucle sans tenir compte de la visibilité.

### R2 : deux tapisseries calculées puis jetées (CPU et mémoire au chargement)

`tapSalon` et `tapDefis` (`demarrer.js:256-257`) ne servent que de repli si `rouge-damas.jpg` et `vert-toile.jpg` manquent. Ces deux images existent (237 Ko et 342 Ko), donc les tapisseries sont dessinées pour rien à chaque visite.

**Avant**
```js
const tapSalon = tapestry({ base: "#6A1A20", …, seed: 3 });
const tapDefis = tapestry({ base: "#1C3A30", …, seed: 8 });
```

**Après**
```js
const tapSalon = wpRouge ? null : tapestry({ base: "#6A1A20", …, seed: 3 });
const tapDefis = wpToile ? null : tapestry({ base: "#1C3A30", …, seed: 8 });
```
Les usages `(wpRouge || tapSalon)` et `(wpToile || tapDefis)` restent tels quels. Chaque tapisserie a sa propre graine, donc les autres ne changent pas.

**Gain** : le calcul du relief seul coûte 80 ms par tapisserie (mesuré, Node, ce PC), soit environ 160 ms de fil principal en moins, plus le dessin des canvas que je n'ai pas pu mesurer. Environ 40 Mo d'allocations passagères évitées (5 tampons de 1024 × 1024 par tapisserie).

### R3 : quatre sols procéduraux dessinés puis remplacés (CPU et mémoire)

`parquet()`, `darkPlanks()`, `concrete()` et `marble()` sont dessinés aux lignes 263-266, puis remplacés ligne 314 par les textures du manifeste. Les six textures du manifeste sont présentes sur le disque, donc les quatre canvas sont perdus.

**Avant**
```js
parquet: new THREE.MeshPhysicalMaterial({ map: tex(parquet(), [10, 11]), roughness: 0.42, clearcoat: 0.55, clearcoatRoughness: 0.25 }),
…
async function pbr(slot, base, extra = {}) { const d = …; if (!d) return base; …; if (!map) return base; … }
```

**Après** : le repli devient une fonction, appelée seulement si la vraie texture manque.
```js
const SECOURS = { parquet: () => new THREE.MeshPhysicalMaterial({ map: tex(parquet(), [10, 11]), … }), darkWood: () => …, concrete: () => …, marble: () => … };
async function pbr(slot, repli, extra = {}) { const d = …; if (!d) return repli(); …; if (!map) return repli(); … }
```
`plaster` et `leather` restent tels quels : ce sont de simples couleurs, et `plaster` est cloné avant le remplacement.

**Gain** : environ 13 Mo de canvas (trois de 1024², un de 512²) et plusieurs milliers de tracés en moins au chargement. Durée non mesurée, le canvas n'existe pas sous Node.

### R4 : textes de démonstration envoyés au navigateur et jamais lus (poids)

`INVENTIONS`, `DEFIS` et `PRODUITS` (`demarrer.js:46-88`) portent des champs que personne ne lit : `text`, `impact`, `where`, `opt`, `details`, `acc`, `second`, `f2046`, `inv`, `coins`. Vérifié par recherche dans tout le dossier : la seule lecture de `.text` est celle des lignes de `textCanvas`.

**Avant**
```js
{ id: "smartphone", year: 2007, name: "Le smartphone tactile", grade: "Légendaire", theme: "Communication", motif: "phone", pal: […], text: "Un ordinateur, un appareil photo…", impact: ["Le savoir accessible partout", "Paiement et soins à distance"] },
```

**Après**
```js
{ id: "smartphone", year: 2007, name: "Le smartphone tactile", grade: "Légendaire", theme: "Communication", motif: "phone", pal: […] },
```

**Gain mesuré** : 7 400 octets sur les 100 372 de `demarrer.js`, soit 7,2 Ko de source en moins (−7 %). Ce sont des chaînes, la minification ne les réduit pas.

## Récapitulatif

| # | Où | Source | Verdict | Ressource | Gain attendu |
|---|---|---|---|---|---|
| 1 | `demarrer.js:367` await en boucle | script (critique) | Faux positif | réseau | 0 (le script annonçait 1 requête) |
| 2 | `demarrer.js:435` boucles imbriquées | script (majeure) | Faux positif | CPU | 0 |
| 3 | `textures.js:48` boucles imbriquées | script (majeure) | Faux positif | CPU | 0 |
| 4 | `boutique.js:76` boucles imbriquées | script (majeure) | **Vrai** pour le ballon (l. 74-85), faux pour les 21 autres | CPU | 84 → 64 ms mesuré (−24 %), résultat identique |
| 5 | `jeu.js:150` boucles imbriquées | script (majeure) | **Vrai**, mais mineur | CPU | 5 580 → 279 écritures par seconde (−95 %), temps négligeable |
| 6 | `demarrer.js:235` chaîne concaténée | script (mineure) | Faux positif | CPU | 0 |
| 7 | `textures.js:62` chaîne concaténée | script (mineure) | Faux positif | CPU | 0 |
| 8 | `boutique.js:24` chaîne concaténée | script (mineure) | Faux positif | CPU | 0 |
| 9 | `VueListe.tsx:44` listes imbriquées | script (mineure) | Faux positif | CPU | 0 |
| R1 | `demarrer.js:867` rendu hors écran | revue | **Vrai** | CPU, GPU, batterie | tout le rendu évité hors écran (non chiffré) |
| R2 | `demarrer.js:256-257` tapisseries inutiles | revue | **Vrai** | CPU, mémoire | ≈ 160 ms mesurés + dessin, ≈ 40 Mo passagers |
| R3 | `demarrer.js:263-266` sols inutiles | revue | **Vrai** | CPU, mémoire | ≈ 13 Mo de canvas, durée non mesurée |
| R4 | `demarrer.js:46-88` champs jamais lus | revue | **Vrai** | poids | 7,2 Ko mesurés (−7 % du fichier) |

Ordre conseillé : R1, R2, R3, puis le ballon (4), R4, et enfin les ampoules (5). Corriger 4 et 5 ne fera sans doute pas bouger le score, car les boucles imbriquées restent dans le code : la note D reflète surtout les faux positifs, à passer en `ignoree`.