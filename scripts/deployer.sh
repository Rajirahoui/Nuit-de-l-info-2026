#!/usr/bin/env bash
# Déploie une version de l'appli sur le VPS. Lancé par .github/workflows/deploiement.yml, par SSH :
#   ssh ndli@vps 'bash -s' -- <preprod|prod> [commit] < scripts/deployer.sh
# Chaque environnement est un clone du repo dans ~/<environnement>, avec son .env (secrets, port) :
#   ~/preprod -> https://preprod.ndli.maxdevtech.fr   ~/prod -> https://ndli.maxdevtech.fr
# Sans commit : preprod prend origin/main, prod prend la version en pré-prod (promotion).
# La prod refuse un commit qui n'est pas passé par la pré-prod.
# Seul un commit déjà sur main peut partir. Si le nouveau conteneur ne démarre pas sain,
# l'ancienne version est remise en place.
set -euo pipefail

environnement="${1:-}"
version="${2:-}"

case "$environnement" in
  preprod | prod) ;;
  *) echo "Environnement inconnu : « $environnement » (preprod ou prod)." >&2; exit 2 ;;
esac

# Rien d'autre qu'un commit : cet argument arrive par SSH, relu par le shell du serveur.
if [[ -n "$version" && ! "$version" =~ ^[0-9a-fA-F]{7,40}$ ]]; then
  echo "Version refusée : un commit (7 à 40 caractères hexadécimaux) ou rien." >&2
  exit 2
fi

# Un déploiement à la fois sur le serveur, pré-prod et prod confondues : la prod reprend la version en pré-prod,
# elle ne doit pas la lire au milieu d'un déploiement (ni d'un retour en arrière) de celle-ci.
if command -v flock > /dev/null; then
  exec 9> "$HOME/.deploiement.verrou"
  flock --wait 600 9 || { echo "Refus : un autre déploiement est en cours depuis plus de 10 minutes." >&2; exit 5; }
fi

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

# La prod ne reçoit que ce qui est passé par la pré-prod : la version en pré-prod,
# ou une version plus ancienne qu'elle (retour en arrière).
if [[ "$environnement" = prod ]]; then
  en_preprod="$(git -C "$HOME/preprod" rev-parse HEAD)"
  if ! git merge-base --is-ancestor "$version" "$en_preprod"; then
    echo "Refus : $version n'est pas encore passé par la pré-prod (qui sert $(git rev-parse --short "$en_preprod")). Déploie-le d'abord en pré-prod et fais-le valider." >&2
    exit 4
  fi
fi

avant="$(git rev-parse HEAD)"
echo "$environnement : $(git log -1 --format='%h %s' "$avant") -> $(git log -1 --format='%h %s' "$version")"

# Port de l'environnement (PORT_HOTE du .env, comme dans compose.yaml). Un conteneur d'un autre projet
# qui le tient (page d'attente, essai à la main) ferait échouer le démarrage ET le retour en arrière :
# il est arrêté (pas supprimé), et relancé si rien ne peut reprendre sa place.
port="$(sed -n 's/^PORT_HOTE=["'\'']*\([0-9]*\).*/\1/p' .env 2>/dev/null | tail -n 1 || true)"
# 3100 est le port de la prod (défaut de compose.yaml) : tout autre environnement doit donner le sien,
# sinon il prendrait la place de la prod.
if [[ -z "$port" ]]; then
  if [[ "$environnement" != prod ]]; then
    echo "Refus : PORT_HOTE absent ou illisible dans $PWD/.env (attendu : PORT_HOTE=3101 pour la pré-prod)." >&2
    exit 2
  fi
  port=3100
fi
geneurs=()
for conteneur in $(docker ps --quiet --filter "publish=$port"); do
  projet="$(docker inspect --format '{{index .Config.Labels "com.docker.compose.project"}}' "$conteneur")"
  [[ "$projet" = "$environnement" ]] && continue
  # Jamais l'autre environnement : un port mal réglé ne doit pas éteindre la prod (ni la pré-prod).
  if [[ "$projet" = prod || "$projet" = preprod ]]; then
    echo "Refus : le port $port est tenu par l'environnement « $projet ». Corrige PORT_HOTE dans $PWD/.env." >&2
    exit 2
  fi
  echo "Port $port tenu par $(docker inspect --format '{{.Name}}' "$conteneur" | tr -d /) (projet « ${projet:-aucun} ») : arrêté pour laisser la place."
  docker stop "$conteneur" > /dev/null
  geneurs+=("$conteneur")
done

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
if ! docker compose up --detach --build --wait --wait-timeout 180; then
  for conteneur in "${geneurs[@]}"; do docker start "$conteneur" > /dev/null || true; done
  [[ ${#geneurs[@]} -gt 0 ]] && echo "Retour en arrière impossible : conteneur(s) d'avant relancé(s) sur le port $port." >&2
fi
exit 1
