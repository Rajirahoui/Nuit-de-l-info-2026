# Base de données (Supabase)

Le schéma est dans `migrations/`. Pour l'appliquer : `supabase link` puis `supabase db push`, ou coller les fichiers dans l'ordre dans l'éditeur SQL du projet.

Un fichier de migration déjà appliqué ne se modifie plus : un changement de schéma ou de droits est un nouveau fichier, daté.

**À appliquer à la main sur la base hébergée** (personne ne le fait à la place du propriétaire du projet Supabase, ni la CI ni le déploiement) :

- `migrations/…_ecriture_par_le_serveur.sql` (4 décembre, 3h15) : retire au navigateur l'écriture des visites et des propositions (voir le tableau plus bas). Tant qu'elle n'est pas passée, un joueur connecté peut encore écrire dans ces deux tables sans modération. Les tests (`src/lib/supabase/rls.test.ts`) tournent sur une base locale qui rejoue toutes les migrations : ils ne disent rien de la base hébergée.

## Variables d'environnement

À mettre dans le `.env` de chaque clone sur le VPS et dans un `.env.local` non commité. Jamais dans le repo.

| Variable | Où l'utiliser |
|---|---|
| `NEXT_PUBLIC_SUPABASE_URL` | partout |
| `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` | partout, la RLS protège les données |
| `SUPABASE_SECRET_KEY` | serveur seulement : elle contourne la RLS |

## Qui peut faire quoi

| Table | Navigateur, connecté | Serveur (clé secrète) |
|---|---|---|
| `profils` | lit le sien, change son pseudo | tout |
| `coins` | lit son solde | tout |
| `collection` | lit ses cartes | tout |
| `propositions` | lit les publiées et les siennes | tout : c'est lui qui les enregistre (tool MCP `proposer_invention`, textes modérés) et qui les publie |
| `visites` | lit les siennes | tout : c'est lui qui les enregistre (tool MCP `composer_visite`) et qui sert la page `/visites/<id>` ouverte par lien |

Visites et propositions ne s'écrivent que par le serveur, comme les coins et la collection : c'est le serveur MCP qui modère les textes (pas de lien, de HTML ni de coordonnées) et borne les longueurs. Un écran qui voudrait les écrire doit passer par une action serveur, pas par un droit rendu au navigateur.

Le profil et les 100 coins de départ sont créés à l'inscription. Le pseudo se passe dans `options.data.pseudo` de `signUp`.

Pour donner ou retirer une carte ou des coins, passer par `src/lib/cartes/` avec `clientServeur()` : chaque opération est atomique.
