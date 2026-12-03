# Base de données (Supabase)

Le schéma est dans `migrations/`. Pour l'appliquer : `supabase link` puis `supabase db push`, ou coller les fichiers dans l'ordre dans l'éditeur SQL du projet.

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
| `propositions` | lit les publiées et les siennes, en propose une (en attente) | tout, dont la modération |
| `visites` | gère les siennes | tout, dont la page `/visites/<id>` ouverte par lien |

Le profil et les 100 coins de départ sont créés à l'inscription. Le pseudo se passe dans `options.data.pseudo` de `signUp`.

Pour donner ou retirer une carte ou des coins, passer par `src/lib/cartes/` avec `clientServeur()` : chaque opération est atomique.
