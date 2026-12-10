#!/usr/bin/env bash
set -euo pipefail

POSTGRES_PASSWORD="$(openssl rand -hex 32)"
PAYLOAD_SECRET="$(openssl rand -hex 32)"
export POSTGRES_PASSWORD PAYLOAD_SECRET

if [[ "${GITHUB_ACTIONS:-}" == "true" ]]; then
  printf '::add-mask::%s\n' "$POSTGRES_PASSWORD" "$PAYLOAD_SECRET"
fi

database_container="$(docker run --detach --rm \
  --publish 127.0.0.1::5432 \
  --env POSTGRES_DB=payload_test \
  --env POSTGRES_USER=payload_test \
  --env POSTGRES_PASSWORD \
  postgres:16-alpine)"
trap 'docker stop "$database_container" >/dev/null' EXIT

for ((attempt = 0; attempt < 30; attempt++)); do
  if docker exec "$database_container" pg_isready -h 127.0.0.1 -U payload_test -d payload_test >/dev/null; then
    break
  fi
  sleep 1
done
docker exec "$database_container" pg_isready -h 127.0.0.1 -U payload_test -d payload_test

database_address="$(docker port "$database_container" 5432/tcp)"
export DATABASE_URL="postgresql://payload_test:${POSTGRES_PASSWORD}@${database_address}/payload_test"
unset POSTGRES_PASSWORD

yarn workspace @4stage/cms test:int
