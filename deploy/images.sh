#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")/.."

# Actions string comparisons ignore case. Check exact values before granting access.
allowed() {
  [[ "$GITHUB_REPOSITORY" == YaroslavTaranich/4stage &&
     "$GITHUB_EVENT_NAME" == workflow_dispatch &&
     "$GITHUB_REF" == refs/heads/master && "$GITHUB_REF_PROTECTED" == true &&
     "${PUBLISH:-}" == true && "${FIRST_STAGE_PUBLISH:-}" == true &&
     "${CMS_DOMAIN:-}" == cms.4stage.ru ]]
}

version="$GITHUB_SHA-$GITHUB_RUN_ID-$GITHUB_RUN_ATTEMPT"
[[ "$version" =~ ^[a-f0-9]{40}-[1-9][0-9]*-[1-9][0-9]*$ ]] || exit 1
[[ "$(git rev-parse HEAD)" == "$GITHUB_SHA" ]] || exit 1
export PREFIX=ghcr.io/yaroslavtaranich/4stage DOMAIN=cms.4stage.ru
case "$1" in
  check) output=--output=type=cacheonly ;;
  gate)
    if allowed; then echo "approved_sha=$GITHUB_SHA" >> "$GITHUB_OUTPUT"; fi
    exit 0 ;;
  publish)
    allowed || exit 1
    output=--push ;;
  *) exit 2 ;;
esac

for service in web cms migrate; do
  args=(--target "$service")
  case "$service" in
    web) args+=(--build-arg "PAYLOAD_PUBLIC_URL=https://$DOMAIN") ;;
    migrate) args=(--target cms-source) ;;
  esac
  metadata="$RUNNER_TEMP/$service.json"
  docker buildx build --platform linux/amd64 "${args[@]}" "$output" \
    --tag "$PREFIX-$service:$version" --metadata-file "$metadata" \
    --label "org.opencontainers.image.version=$version" \
    --label "org.opencontainers.image.revision=$GITHUB_SHA" \
    --label "org.opencontainers.image.source=https://github.com/$GITHUB_REPOSITORY" \
    .
  if [[ "$1" == publish ]]; then
    digest=$(jq -er '."containerimage.digest"' "$metadata")
    [[ "$digest" =~ ^sha256:[a-f0-9]{64}$ ]] || exit 1
    case "$service" in
      web) export WEB="$digest" ;;
      cms) export CMS="$digest" ;;
      migrate) export MIGRATE="$digest" ;;
    esac
  fi
done
if [[ "$1" == publish ]]; then
  bash deploy/package.sh "$RUNNER_TEMP/bundle"
fi
