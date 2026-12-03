#!/usr/bin/env bash
# Déploie une version de l'appli sur le VPS. Lancé par .github/workflows/deploiement.yml, par SSH :
#   ssh ndli@vps 'bash -s' -- <preprod|prod> [commit] < scripts/deployer.sh
# Chaque environnement est un clone du repo dans ~/<environnement>, avec son .env (secrets, port) :
#   ~/preprod -> https://preprod.ndli.maxdevtech.fr   ~/prod -> https://ndli.maxdevtech.fr
# Sans commit : preprod prend origin/main, prod prend la version en pré-prod (promotion).
# Seul un commit déjà sur main peut partir. Si le nouveau conteneur ne démarre pas sain,
# l'ancienne version est remise en place.
set -euo pipefail

environnement="${1:-}"
version="${2:-}"

case "$environnement" in
  preprod | prod) ;;
  *) echo "Environnement inconnu : « $environnement » (preprod ou prod)." >&2; exit 2 ;;
esac

cd "$HOME/$environnement"
git fetch --quiet origin

if [[ -z "$version" ]]; then
  if [[ "$environnement" = prod ]]; then
    version="$(git -C "$HOME/preprod" rev-parse HEAD)"
  else
    version="$(git rev-parse origin/main)"
  fi
fi
version="$(git rev-parse --verify --quiet "$version^{commit}")" || { echo "Commit introuvable." >&2; exit 2; }

if ! git merge-base --is-ancestor "$version" origin/main; then
  echo "Refus : $version n'est pas sur main (seul du code relu et fusionné part sur le serveur)." >&2
  exit 3
fi

avant="$(git rev-parse HEAD)"
echo "$environnement : $(git log -1 --format='%h %s' "$avant") -> $(git log -1 --format='%h %s' "$version")"

git checkout --quiet --detach "$version"
export COMMIT_SHA="$version"  # passé au build par compose.yaml, servi par /api/version
if docker compose up --detach --build --wait --wait-timeout 180; then
  docker image prune --force > /dev/null || true  # images orphelines des anciens builds
  echo "OK : $environnement sert $(git rev-parse --short HEAD)."
  exit 0
fi

echo "Échec : le conteneur n'est pas sain, retour à $(git rev-parse --short "$avant")." >&2
git checkout --quiet --detach "$avant"
export COMMIT_SHA="$avant"
docker compose up --detach --build --wait --wait-timeout 180 || true
exit 1
