#!/bin/bash
# The minute job against a coordinator and a router run, on separate real connections (20261223210000).
# Each case holds one side's transaction open for 2 s while the other side acts.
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
me='set request.jwt.claims = '"'"'{"sub":"00000000-0000-0000-0000-00000000000a","client_id":"00000000-0000-0000-0000-0000000000c1"}'"'"';'
q() { $P -At -c "$1" | grep -v '^$' || true; }
bad=0; n=0; is() { n=$((n + 1)); if [ "$2" = "$3" ]; then echo "ok   | $1"; else echo "FAIL | $1 | got $2, want $3"; bad=$((bad + 1)); fi; }
reset() { q "update public.studio_thread_routes set state='claimed', attempts=1, relayed_at=null, claimed_at=now()-interval '$1 minutes', last_attempt_at=now()-interval '12 minutes'"; q "delete from net.http_request_queue"; }
conf="$me select string_agg(coalesce(x->>'reason','ok'), ',' order by id) from (select r.id, public.studio_confirm_thread_route(r.id, r.task_id, r.incoming_seq, 'claude_thread') x from public.studio_thread_routes r) z;"
wakes="select count(*) from net.http_request_queue"

reset 11   # 1. coordinator confirms first, the tick runs before that commits
( q "$me begin; select count(*) from (select public.studio_confirm_thread_route(id, task_id, incoming_seq, 'claude_thread') from public.studio_thread_routes offset 0) z; select pg_sleep(2); commit;" > /dev/null ) & sleep 0.7
is "tick skips rows being confirmed" "$(q 'select public.studio_thread_router_tick()')" 0; wait
is "all three relayed, no extra wake" "$(q "select count(*) from public.studio_thread_routes where state='relayed'") $(q "$wakes")" "3 0"

reset 11   # 2. the tick re-sends first, the coordinator confirms before that commits
( q "begin; select public.studio_thread_router_tick(); select pg_sleep(2); commit;" > "$D/t" ) & sleep 0.7
is "a confirm that lost the race waits, then is refused" "$(q "$conf")" "fired,fired,fired"; wait
is "one shared wake for the three" "$(q "$wakes")" 1

reset 11   # 3. two ticks at once
( q "begin; select public.studio_thread_router_tick(); select pg_sleep(2); commit;" > "$D/t" ) & sleep 0.7
is "a second tick finds nothing to do" "$(q 'select public.studio_thread_router_tick()')" 0; wait
is "each row spent one send" "$(q 'select string_agg(attempts::text, $$,$$) from public.studio_thread_routes')" "2,2,2"

# 4. a router run claims while the tick holds the rows, then claims them all afterwards, once each
q "update public.studio_thread_routes set state='fired', attempts=1, claimed_at=null, last_attempt_at=now()-interval '11 minutes'"
( q "begin; select public.studio_thread_router_tick(); select pg_sleep(2); commit;" > "$D/t" ) & sleep 0.7
is "nothing to claim while the tick holds them" "$(q "$me select coalesce(public.studio_claim_thread_route('claude_thread')->>'seq','none')")" none; wait
for i in 1 2 3 4; do q "$me select coalesce(public.studio_claim_thread_route('claude_thread')->>'route_id','none')"; done > "$D/c"
is "then three different claims" "$(sort -u "$D/c" | grep -vc none) $(grep -c none "$D/c")" "3 1"
is "two coordinators at once: one ok per row" "$( (q "$conf" & q "$conf"; wait) | tr ',' '\n' | grep -c '^ok$')" 3
is "young claims survive a due neighbour" "$(q "update public.studio_thread_routes set state='claimed', attempts=1, relayed_at=null, claimed_at=now()-interval '9 minutes', last_attempt_at=now()-interval '9 minutes'; update public.studio_thread_routes set state='fired', claimed_at=null, last_attempt_at=now()-interval '11 minutes' where id=1; select public.studio_thread_router_tick(); " | tail -1) $(q "select count(*) from public.studio_thread_routes where state='claimed'")" "1 2"
echo "--- $bad failing of $n"; [ "$bad" = 0 ]
