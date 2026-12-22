#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")/.."
tmp=$(mktemp -d)
trap 'rm -rf "$tmp"' EXIT
export PATH="$tmp:$PATH" RUNNER_TEMP="$tmp" GITHUB_OUTPUT="$tmp/gate"
export GITHUB_REPOSITORY=YaroslavTaranich/4stage GITHUB_EVENT_NAME=workflow_dispatch
export GITHUB_REF=refs/heads/master GITHUB_REF_PROTECTED=true GITHUB_RUN_ID=42 GITHUB_RUN_ATTEMPT=2
export GITHUB_SHA PUBLISH=true FIRST_STAGE_PUBLISH=true CMS_DOMAIN=cms.4stage.ru
GITHUB_SHA=$(git rev-parse HEAD)
cat > "$tmp/docker" <<'MOCK'
#!/usr/bin/env bash
set -eu
echo "$*" >> "$RUNNER_TEMP/builds"
while [[ $# -gt 0 ]]; do
  if [[ "$1" == --metadata-file ]]; then
    printf '{"containerimage.digest":"sha256:%064d"}\n' 1 > "$2"
    exit 0
  fi
  shift
done
exit 1
MOCK
chmod +x "$tmp/docker"

reject() {
  env "$@" bash deploy/images.sh gate
  [[ ! -s "$GITHUB_OUTPUT" ]] || exit 1
  if env "$@" bash deploy/images.sh publish; then exit 1; fi
  [[ ! -e "$tmp/builds" ]] || exit 1
}
reject GITHUB_EVENT_NAME=push
reject GITHUB_EVENT_NAME=pull_request
reject GITHUB_REF=refs/heads/Master
reject GITHUB_REF=refs/heads/feature
reject GITHUB_REF_PROTECTED=false
reject GITHUB_REPOSITORY=someone/4stage
reject -u FIRST_STAGE_PUBLISH
reject FIRST_STAGE_PUBLISH=TRUE
reject PUBLISH=false
reject -u CMS_DOMAIN
reject CMS_DOMAIN=cms.example.com
if GITHUB_SHA=$(printf '%040d' 1) bash deploy/images.sh publish; then exit 1; fi

bash deploy/images.sh check
[[ $(grep -c -- '--output=type=cacheonly' "$tmp/builds") == 3 ]] || exit 1
if grep -q -- --push "$tmp/builds"; then exit 1; fi
bash deploy/images.sh gate
grep -Fx "approved_sha=$GITHUB_SHA" "$GITHUB_OUTPUT"
bash deploy/images.sh publish
grep -Fq "org.opencontainers.image.source=https://github.com/$GITHUB_REPOSITORY" "$tmp/builds"
grep -Fq "org.opencontainers.image.revision=$GITHUB_SHA" "$tmp/builds"
grep -Fq "org.opencontainers.image.version=$GITHUB_SHA-42-2" "$tmp/builds"
[[ $(grep -c -- '--push' "$tmp/builds") == 3 ]] || exit 1
grep -Fq -- '--target cms-source --push' "$tmp/builds"
grep -Fq 'PAYLOAD_PUBLIC_URL=https://cms.4stage.ru' "$tmp/builds"
for service in web cms migrate; do
  grep -Fq -- "--push --tag ghcr.io/yaroslavtaranich/4stage-$service:$GITHUB_SHA-42-2 " "$tmp/builds"
done
test -s "$tmp/bundle/first-stage-$GITHUB_SHA-42-2.tar.gz.sha256"
