#!/usr/bin/env bash
set -euo pipefail
umask 077
cd "$(dirname "$0")/.."
dir=$PWD
base=$(cd ../.. && pwd)
id=${dir##*/}
valid_id() { [[ "$1" =~ ^[a-f0-9]{40}-[0-9]+-[0-9]+$ ]]; }
valid_id "$id" && [[ "$dir" == "$base/releases/$id" ]] || exit 2
mode=${1:-deploy}
[[ "$mode" == deploy || "$mode" == rollback ]] || exit 2
unset WEB_IMAGE CMS_IMAGE CMS_MIGRATION_IMAGE CMS_DOMAIN PUBLIC_PORT_SUFFIX
mkdir "$base/.deploy-lock" || { echo "Release locked" >&2; exit 1; }
trap 'rmdir "$base/.deploy-lock"' EXIT
compose() {
  docker compose -p first-stage --env-file "$base/.env.production" \
    --env-file "$active/release.env" -f "$active/compose.production.yaml" "$@"
}
prepare() {
  active=$1
  compose config -q || return 1
  local domain images key image
  domain=$(sed -n 's/^BUILD_DOMAIN=//p' "$active/release.env") || return 1
  [[ "$domain" =~ ^[a-z0-9-]+(\.[a-z0-9-]+)+$ ]] || return 1
  compose config --environment | grep -Fx "CMS_DOMAIN=$domain" >/dev/null || return 1
  if compose config --environment | grep -E '^PUBLIC_PORT_SUFFIX=.+' >/dev/null; then return 1; fi
  images=$(compose config --images) || return 1
  for key in CMS_IMAGE WEB_IMAGE CMS_MIGRATION_IMAGE; do
    image=$(sed -n "s/^$key=//p" "$active/release.env") || return 1
    [[ "$image" =~ ^ghcr.io/[a-z0-9._/-]+@sha256:[0-9a-f]{64}$ ]] || return 1
    grep -Fx "$image" <<< "$images" >/dev/null || return 1
    docker pull "$image" >/dev/null || return 1
  done
  compose pull proxy db-init || return 1
  compose run --rm --no-deps proxy nginx -t || return 1
}
schema() {
  compose exec -T db psql -XAtq -U stage_admin -d payload -v ON_ERROR_STOP=1 \
    -c 'SELECT name FROM payload_migrations ORDER BY name' || return 1
}
compatible() {
  [[ -s "$1/schema" ]] && cmp -s "$1/schema" "$backup/after" &&
    cmp -s "$1/deploy/guard.sql" deploy/guard.sql &&
    cmp -s "$1/scripts/lead-limit.sql" scripts/lead-limit.sql
}
start_apps() {
  local service
  for service in cms web proxy; do
    compose up -d --no-deps --no-build --wait --wait-timeout 180 "$service" || return 1
  done
}
old=""
if [[ -e "$base/current" ]]; then
  old=$(cat "$base/current")
  valid_id "$old" || exit 2
fi
if [[ "$mode" == rollback ]]; then
  [[ -n "$old" && "$id" == "$(cat "$base/previous")" ]] || exit 2
else
  [[ ! -e schema ]] || exit 2
fi
prepare "$dir"
compose exec -T db pg_isready -U stage_admin -d guard
mkdir -p "$base/backups"
backup=$(mktemp -d "$base/backups/$id.XXXXXXXX")
for database in payload guard; do
  compose exec -T db pg_dump -U stage_admin -Fc -d "$database" > "$backup/$database.tmp"
  compose exec -T db pg_restore -l < "$backup/$database.tmp" >/dev/null
  mv "$backup/$database.tmp" "$backup/$database.dump"
done
schema > "$backup/before"
previous="$base/releases/$old"
if [[ "$mode" == deploy ]]; then
  compose run --rm --no-deps db-init
  compose run --rm --no-deps migrate
  schema > "$backup/after"
  test -s "$backup/after"
  cp "$backup/after" schema
else
  cp "$backup/before" "$backup/after"
  compatible "$previous" && compatible "$dir" || { echo "Incompatible schema"; exit 1; }
fi
if ! start_apps; then
  if [[ -n "$old" ]] && compatible "$previous" && cmp -s "$backup/before" "$backup/after" &&
      prepare "$previous" && start_apps; then
    echo "Restored $old" >&2
  else
    echo "Manual recovery required. Database backups in $backup" >&2
  fi
  exit 1
fi
printf '%s\n' "$old" > "$base/previous.tmp"
mv "$base/previous.tmp" "$base/previous"
printf '%s\n' "$id" > "$base/current.tmp"
mv "$base/current.tmp" "$base/current"
echo "Activated $id"
