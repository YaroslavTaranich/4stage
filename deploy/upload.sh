#!/usr/bin/env bash
set -euo pipefail
umask 077
[[ "$VPS_PATH" =~ ^/[A-Za-z0-9_-]+(/[A-Za-z0-9_-]+)*$ ]]
[[ "$VPS_PORT" =~ ^[0-9]+$ && "$VPS_USER" =~ ^[a-zA-Z_][a-zA-Z0-9_-]*$ ]]
[[ "$VPS_HOST" =~ ^[a-zA-Z0-9][a-zA-Z0-9.-]*$ ]]
release="$GITHUB_SHA-$GITHUB_RUN_ID-$GITHUB_RUN_ATTEMPT"
[[ "$release" =~ ^[a-f0-9]{40}-[0-9]+-[0-9]+$ ]]
keys=$(mktemp -d)
trap 'rm -f "$keys/key" "$keys/known_hosts"; rmdir "$keys"' EXIT
printf '%s\n' "$VPS_SSH_KEY" > "$keys/key"
printf '%s\n' "$VPS_KNOWN_HOSTS" > "$keys/known_hosts"
unset VPS_SSH_KEY VPS_KNOWN_HOSTS
dest="$VPS_PATH/releases/$release"
tar -czf - compose.production.yaml deploy/release.sh deploy/guard.sql deploy/nginx.conf \
  scripts/lead-limit.sql release.env |
  ssh -T -i "$keys/key" -p "$VPS_PORT" -o BatchMode=yes -o IdentitiesOnly=yes \
    -o StrictHostKeyChecking=yes -o UserKnownHostsFile="$keys/known_hosts" \
    "$VPS_USER@$VPS_HOST" "set -eu; umask 077; test -s '$VPS_PATH/.env.production';
      mkdir -p '$VPS_PATH/releases'; mkdir '$dest'; cd '$dest';
      tar -xzf -; bash deploy/release.sh"
