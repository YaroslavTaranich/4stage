#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")/.."
version="$GITHUB_SHA-$GITHUB_RUN_ID-$GITHUB_RUN_ATTEMPT"
[[ "$version" =~ ^[a-f0-9]{40}-[1-9][0-9]*-[1-9][0-9]*$ ]] || exit 1
[[ "$PREFIX" == ghcr.io/yaroslavtaranich/4stage ]] || exit 1
[[ "$DOMAIN" =~ ^[a-z0-9-]+(\.[a-z0-9-]+)+$ ]] || exit 1
for digest in "$WEB" "$CMS" "$MIGRATE"; do
  [[ "$digest" =~ ^sha256:[a-f0-9]{64}$ ]] || exit 1
done

tmp=$(mktemp -d)
trap 'rm -rf "$tmp"' EXIT
printf '%s\n' "WEB_IMAGE=$PREFIX-web@$WEB" "CMS_IMAGE=$PREFIX-cms@$CMS" \
  "CMS_MIGRATION_IMAGE=$PREFIX-migrate@$MIGRATE" "BUILD_DOMAIN=$DOMAIN" > "$tmp/release.env"
archive="first-stage-$version.tar.gz"
mkdir -p "$1"
COPYFILE_DISABLE=1 tar -czf "$1/$archive" compose.production.yaml deploy/release.sh \
  deploy/guard.sql deploy/nginx.conf scripts/lead-limit.sql -C "$tmp" release.env
cd "$1"
sha256sum "$archive" > "$archive.sha256"
sha256sum -c "$archive.sha256"
