#!/usr/bin/env bash
# Put the latest code live. On the server:  /opt/boldstone/app/deploy/deploy.sh
# (GitHub Actions runs the same script after every push to main, once switched on.)
#
# The order matters: the website build reads the live coffees from the API, so the API is
# updated and running before the website is built.
#   SKIP_PULL=1 ./deploy.sh   deploy the code that's already on the server
set -euo pipefail
cd "$(dirname "$0")"

if [ ! -f .env ]; then
  echo "deploy/.env is missing. Copy .env.example to .env and fill it in (see README.md)." >&2
  exit 1
fi

if [ "${SKIP_PULL:-}" != "1" ]; then
  echo "→ Getting the latest code"
  git -C .. pull --ff-only
fi

echo "→ Building the API"
docker compose build api

echo "→ Updating the database (migrations)"
docker compose run --rm --no-deps api npx prisma migrate deploy

echo "→ Starting Redis and the API"
docker compose up -d --wait redis api

echo "→ Building the website (with the live coffees)"
docker compose build web

echo "→ Starting the website and HTTPS"
docker compose up -d --wait web caddy

docker image prune -f >/dev/null
echo "✓ Live: $(git -C .. log -1 --format='%h %s')"
