#!/bin/bash
# Replay EVERY studio migration file, in file-name order, into a throwaway Postgres 16 that starts empty
# (only the platform stubs in stubs_zero.sql), then write the schema fingerprint.
# Usage: ./replay_zero.sh [out.tsv]      (default: out/local.tsv)
# Exit 0 = every file applied and the fingerprint was written. Anything else = replay failed (never a pass).
set -euo pipefail
HERE=$(cd "$(dirname "$0")" && pwd); MIG="$HERE/../../sprite-drop/supabase/migrations"
OUT=${1:-$HERE/out/local.tsv}; mkdir -p "$(dirname "$OUT")"
BIN=${PG_BIN:-/usr/lib/postgresql/16/bin}; D=$(mktemp -d); PORT=$((5900 + RANDOM % 400))
chown -R postgres "$D" 2>/dev/null || true; chmod 777 "$D"
run() { if [ "$(id -u)" = 0 ]; then su postgres -c "$*"; else bash -c "$*"; fi; }
run "$BIN/initdb -D $D/db -A trust -U postgres >/dev/null"
run "$BIN/pg_ctl -D $D/db -o '-p $PORT -k $D' -l $D/log start -w >/dev/null"
trap 'run "$BIN/pg_ctl -D $D/db stop -m fast >/dev/null"; rm -rf $D' EXIT
P="psql -h $D -p $PORT -U postgres -d postgres -v ON_ERROR_STOP=1 -q"
$P -f "$HERE/stubs_zero.sql" >/dev/null
n=0
for f in $(ls "$MIG"/*.sql | sort); do
  # pg_net and pg_cron are not installed locally; their schemas come from the stubs. Nothing else is rewritten.
  sed -E 's/^\s*create extension if not exists (pg_net|pg_cron)[^;]*;/-- (replay) extension \1 provided by stubs_zero.sql/I' "$f" > "$D/m.sql"
  if ! $P -f "$D/m.sql" >/dev/null 2>"$D/err"; then echo "REPLAY FAILED in $(basename "$f"):"; cat "$D/err"; exit 2; fi
  n=$((n+1))
done
$P -At -F $'\t' -f "$HERE/fingerprint.sql" > "$OUT"
echo "replayed $n migration files from zero; fingerprint: $(wc -l < "$OUT") objects -> $OUT"
