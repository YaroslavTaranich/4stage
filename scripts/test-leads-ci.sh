#!/usr/bin/env bash
set -euo pipefail
export POSTGRES_PASSWORD
POSTGRES_PASSWORD=$(openssl rand -hex 32)
db=$(docker run --rm -d --tmpfs /var/lib/postgresql/data -e POSTGRES_PASSWORD \
  -p 127.0.0.1::5432 postgres:16-alpine)
trap 'docker stop "$db" >/dev/null' EXIT
for ((i=0; i<30; i++)); do
  docker exec "$db" pg_isready -h 127.0.0.1 -U postgres >/dev/null && break
  sleep 1
done
docker exec -i "$db" psql -X -v ON_ERROR_STOP=1 -U postgres < scripts/lead-limit.sql
addr=$(docker port "$db" 5432/tcp)
export LEAD_TEST_DATABASE_URL="postgres://postgres:$POSTGRES_PASSWORD@$addr/postgres"
node scripts/lead-smoke.mjs
