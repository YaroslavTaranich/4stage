#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")/.."
export root
root=$(mktemp -d)
trap 'rm -rf "$root"' EXIT
export PATH="$root:$PATH"
echo CMS_DOMAIN=cms.example.com > "$root/.env.production"
echo initial > "$root/history"
cat > "$root/docker" <<'MOCK'
#!/usr/bin/env bash
set -eu
echo "$*" >> "$root/log"
case "$*" in
  pull*) ;;
  *" config --environment") cat "$root/.env.production" ;;
  *" config --images") grep IMAGE= "$7" | cut -d= -f2 ;;
  *" config -q"|*" nginx -t"|*" pg_isready "*|*" db-init") ;;
  *" pg_dump "*) echo dump ;;
  *" pg_restore "*) grep -q dump && [[ ! -e "$root/badBackup" ]] ;;
  *" psql "*) cat "$root/history" ;;
  *" migrate")
    if [[ -e "$root/newSchema" ]]; then echo extra >> "$root/history"; fi
    [[ ! -e "$root/badMigration" ]] ;;
  *" up "*)
    if [[ "$*" == *" web" && "$7" == "$root/releases/$broken/"* ]]; then exit 1; fi
    echo "$7" > "$root/started" ;;
  *) echo "Unexpected: $*" >&2; exit 1 ;;
esac
MOCK
chmod +x "$root/docker"
make_release() {
  local path="$root/releases/$1"
  mkdir -p "$path/deploy" "$path/scripts"
  cp deploy/release.sh "$path/deploy/"
  touch "$path/deploy/guard.sql" "$path/scripts/lead-limit.sql"
  for key in WEB_IMAGE CMS_IMAGE CMS_MIGRATION_IMAGE; do
    printf '%s=ghcr.io/example/image@sha256:%064d\n' "$key" 1
  done > "$path/release.env"
  echo BUILD_DOMAIN=cms.example.com >> "$path/release.env"
}
run() { bash "$root/releases/$1/deploy/release.sh" "${2:-deploy}"; }
reject() {
  if run "$@"; then echo "Unexpected success" >&2; exit 1; fi
}
sha=$(printf '%040d' 1)
a=$sha-1-1
b=$sha-2-1
export broken=$sha-3-1
for id in "$a" "$b" "$broken" "$sha-4-1"; do make_release "$id"; done
run "$a"
[[ $(cat "$root/current") == "$a" ]]
echo CMS_DOMAIN=other.example.com > "$root/.env.production"
reject "$b"
echo CMS_DOMAIN=cms.example.com > "$root/.env.production"
touch "$root/badBackup"
reject "$b"
[[ $(grep -c ' migrate$' "$root/log") == 1 ]]
rm "$root/badBackup"
touch "$root/badMigration"
reject "$b"
[[ $(cat "$root/started") == */"$a"/release.env ]]
rm "$root/badMigration"
reject "$broken"
[[ $(cat "$root/current") == "$a" && $(cat "$root/started") == */"$a"/release.env ]]
run "$b"
run "$a" rollback
[[ $(cat "$root/current") == "$a" ]]
touch "$root/newSchema"
run "$sha-4-1"
reject "$a" rollback
[[ $(cat "$root/current") == "$sha-4-1" ]]
echo "Release tests passed"
