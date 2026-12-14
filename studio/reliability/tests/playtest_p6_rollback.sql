-- Tests for 20261214000000_playtest_loop_p1.sql. Run from zero: ../drift/zero_test.sh playtest_p1.sql
-- Fixtures: Kody, his phone session, claude.ai + chatgpt.com connectors (same ids as stubs.sql / anim_projects.sql).
insert into auth.users (id) values ('00000000-0000-0000-0000-00000000000a');
insert into auth.oauth_clients values ('00000000-0000-0000-0000-0000000000c1', 'https://claude.ai/api/mcp/auth_callback', null),
                                      ('00000000-0000-0000-0000-0000000000c2', 'https://chatgpt.com/connector_platform_oauth_redirect', null);
insert into auth.oauth_consents values ('00000000-0000-0000-0000-0000000000c1', '00000000-0000-0000-0000-00000000000a', null),
                                       ('00000000-0000-0000-0000-0000000000c2', '00000000-0000-0000-0000-00000000000a', null);
insert into auth.sessions values
  ('00000000-0000-0000-0000-0000000005a1', '00000000-0000-0000-0000-00000000000a', null, null),
  ('00000000-0000-0000-0000-0000000005c1', '00000000-0000-0000-0000-00000000000a', '00000000-0000-0000-0000-0000000000c1', null),
  ('00000000-0000-0000-0000-0000000005c2', '00000000-0000-0000-0000-00000000000a', '00000000-0000-0000-0000-0000000000c2', null),
  ('00000000-0000-0000-0000-0000000005e0', '00000000-0000-0000-0000-00000000000a', null, now() - interval '1 day');

create function t.who(name text) returns void language plpgsql as $$
begin
  perform set_config('request.jwt.claims', case name
    when 'kody'     then '{"sub":"00000000-0000-0000-0000-00000000000a","role":"authenticated","session_id":"00000000-0000-0000-0000-0000000005a1"}'
    when 'kody_old' then '{"sub":"00000000-0000-0000-0000-00000000000a","role":"authenticated","session_id":"00000000-0000-0000-0000-0000000005e0"}'
    when 'claude'   then '{"sub":"00000000-0000-0000-0000-00000000000a","role":"authenticated","client_id":"00000000-0000-0000-0000-0000000000c1","session_id":"00000000-0000-0000-0000-0000000005c1"}'
    when 'chatgpt'  then '{"sub":"00000000-0000-0000-0000-00000000000a","role":"authenticated","client_id":"00000000-0000-0000-0000-0000000000c2","session_id":"00000000-0000-0000-0000-0000000005c2"}'
    when 'forged'   then '{"sub":"00000000-0000-0000-0000-00000000000a","role":"authenticated","session_id":"00000000-0000-0000-0000-0000000005c2"}'
    when 'worker'   then '{"role":"service_role"}'
    else '' end, false);
end $$;
create function t.err(sql text) returns text language plpgsql as $$ begin execute sql; return 'none'; exception when others then return sqlerrm; end $$;
create function t.task(job text, turn text) returns uuid language sql as $$
  insert into public.studio_tasks (user_id, project, title, brief, turn, created_by, request_key, job_type, created_by_app)
  values ('00000000-0000-0000-0000-00000000000a', 'spitz-arcade', 'Playtest', 'brief', turn, 'spitz', gen_random_uuid()::text, job, 'dashboard')
  returning id $$;
create function t.cfg() returns jsonb language sql as $$ select '{"set":"mult","viewport":"1366x620","cpu_slowdown":6,"seed":1}'::jsonb $$;
-- After the P6 rollback: back to one running-or-finished run per build across all playtests.
do $$
declare tk1 uuid; tk2 uuid; r jsonb; r1 bigint; c1 text := repeat('1', 40);
begin
  perform t.check(to_regclass('public.studio_playtest_runs_done_per_task') is null, 'rollback drops the per-task index');
  tk1 := t.task('playtest', 'claude'); tk2 := t.task('playtest', 'claude');
  perform t.who('claude');
  r := public.studio_playtest_start(tk1, 'burger_blaster', 'baseline', c1, 'games/burger_blaster.html', repeat('c', 64), t.cfg(), repeat('a', 40), 'v1', 'claude');
  r1 := (r ->> 'run_id')::bigint;
  perform public.studio_playtest_finish(r1, 'completed', '[{"id":"t:king","status":"pass"}]', '[]', null, 'claude');
  r := public.studio_playtest_start(tk2, 'burger_blaster', 'baseline', c1, 'games/burger_blaster.html', repeat('c', 64), t.cfg(), repeat('a', 40), 'v1', 'claude');
  perform t.check((r ->> 'run_id')::bigint = r1 and (r ->> 'duplicate')::boolean, 'old rule back: a finished build blocks every playtest', r::text);
end $$;
