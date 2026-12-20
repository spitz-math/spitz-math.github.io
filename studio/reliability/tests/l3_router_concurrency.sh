#!/bin/bash
# Two router runs claiming at the same moment (two real connections) never get the same hand-off.
# Builds a DB from zero like ../drift/zero_test.sh, seeds 3 fired hand-offs, then runs 2 sessions x 3 claims in parallel.
set -euo pipefail
HERE=$(cd "$(dirname "$0")" && pwd); MIG="$HERE/../../sprite-drop/supabase/migrations"
BIN=${PG_BIN:-/usr/lib/postgresql/16/bin}; D=$(mktemp -d); PORT=$((6700 + RANDOM % 300))
chown -R postgres "$D" 2>/dev/null || true; chmod 777 "$D"
run() { if [ "$(id -u)" = 0 ]; then su postgres -c "$*"; else bash -c "$*"; fi; }
run "$BIN/initdb -D $D/db -A trust -U postgres >/dev/null"
run "$BIN/pg_ctl -D $D/db -o '-p $PORT -k $D' -l $D/log start -w >/dev/null"
trap 'run "$BIN/pg_ctl -D $D/db stop -m fast >/dev/null"; rm -rf $D' EXIT
P="psql -h $D -p $PORT -U postgres -d postgres -v ON_ERROR_STOP=1 -q"
$P -f "$HERE/../drift/stubs_zero.sql" >/dev/null
for f in $(ls "$MIG"/*.sql | sort); do
  sed -E 's/^\s*create extension if not exists (pg_net|pg_cron)[^;]*;/-- (replay) extension \1 provided by stubs_zero.sql/I' "$f" > "$D/m.sql"; $P -f "$D/m.sql" >/dev/null 2>&1
done
$P >/dev/null <<'SQL'
insert into auth.users (id) values ('00000000-0000-0000-0000-00000000000a');
insert into auth.oauth_clients values ('00000000-0000-0000-0000-0000000000c1', 'https://claude.ai/api/mcp/auth_callback', null);
insert into auth.oauth_consents values ('00000000-0000-0000-0000-0000000000c1', '00000000-0000-0000-0000-00000000000a', null);
select vault.create_secret('router-token', 'claude_router_token');
update public.studio_thread_router set enabled = true, routine_id = 'trig_RouterTest0001';
insert into public.studio_tasks (user_id, project, title, brief, turn, created_by, request_key, job_type, created_by_app)
select '00000000-0000-0000-0000-00000000000a', 'router-test', 'c'||g, 'brief', 'claude_thread', 'chatgpt_chat', 'k-concurrency-'||g, 'text', 'chatgpt.com' from generate_series(1,3) g;
SQL
# each session: claim inside a transaction that holds its row lock for 1 s, three times
claim='set request.jwt.claims = '"'"'{"sub":"00000000-0000-0000-0000-00000000000a","client_id":"00000000-0000-0000-0000-0000000000c1"}'"'"';'
for s in 1 2; do
  ( for i in 1 2 3; do $P -At -c "$claim begin; select coalesce(public.studio_claim_thread_route('claude_thread')->>'task_id','none'); select pg_sleep(1); commit;" ; done > "$D/s$s" ) &
done
wait
got=$(cat "$D/s1" "$D/s2" | grep -v '^$' | grep -v none | sort); uniq=$(echo "$got" | sort -u | wc -l); n=$(echo "$got" | wc -l)
claimed=$($P -At -c "select count(*) from public.studio_thread_routes where state='claimed'")
echo "session 1: $(tr '\n' ' ' < "$D/s1")"; echo "session 2: $(tr '\n' ' ' < "$D/s2")"
if [ "$n" = 3 ] && [ "$uniq" = 3 ] && [ "$claimed" = 3 ]; then echo "ok   | 2 concurrent router runs: 3 hand-offs, each claimed exactly once"; echo "--- 0 failing of 1"; else echo "FAIL | claims n=$n unique=$uniq claimed=$claimed"; echo "--- 1 failing of 1"; exit 1; fi
