#!/bin/bash
# Usage: ./zero_test.sh <test.sql> [extra.sql ...]
# Builds a database from ZERO (stubs_zero.sql + every migration file, like replay_zero.sh), then applies the extras
# and runs the test. Same t.results output as ../tests/run.sh. Exit 0 only if the test ran and nothing failed.
set -euo pipefail
HERE=$(cd "$(dirname "$0")" && pwd); MIG="$HERE/../../sprite-drop/supabase/migrations"; TESTS="$HERE/../tests"
BIN=${PG_BIN:-/usr/lib/postgresql/16/bin}; D=$(mktemp -d); PORT=$((6300 + RANDOM % 400))
chown -R postgres "$D" 2>/dev/null || true; chmod 777 "$D"
run() { if [ "$(id -u)" = 0 ]; then su postgres -c "$*"; else bash -c "$*"; fi; }
run "$BIN/initdb -D $D/db -A trust -U postgres >/dev/null"
run "$BIN/pg_ctl -D $D/db -o '-p $PORT -k $D' -l $D/log start -w >/dev/null"
trap 'run "$BIN/pg_ctl -D $D/db stop -m fast >/dev/null"; rm -rf $D' EXIT
P="psql -h $D -p $PORT -U postgres -d postgres -v ON_ERROR_STOP=1 -q"
apply() { $P -f "$1" >/dev/null 2>"$D/err" || { echo "ERROR in $(basename "$1"):"; cat "$D/err"; exit 2; }; }
apply "$HERE/stubs_zero.sql"
for f in $(ls "$MIG"/*.sql | sort); do
  sed -E 's/^\s*create extension if not exists (pg_net|pg_cron)[^;]*;/-- (replay) extension \1 provided by stubs_zero.sql/I' "$f" > "$D/m.sql"; apply "$D/m.sql"
done
apply "$TESTS/helpers.sql"
for f in "${@:2}" "$1"; do case "$f" in /*) apply "$f";; *) apply "$TESTS/$f";; esac; done
$P -At -F ' | ' -c "select case when ok then 'ok  ' else 'FAIL' end, name, coalesce(detail,'') from t.results order by n"
$P -At -c "select count(*), count(*) filter (where not ok) from t.results" | { IFS='|' read total f; echo "--- $f failing of $total"; [ "$total" -gt 0 ] && [ "$f" = 0 ]; }
