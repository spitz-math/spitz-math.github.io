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
-- Tests for 20261214190000_playtest_p6_run_per_task.sql (fixtures above copied from playtest_p1.sql).
create function t.start(tk uuid, c text) returns jsonb language sql as $$
  select public.studio_playtest_start(tk, 'burger_blaster', 'baseline', c, 'games/burger_blaster.html', repeat('c', 64), t.cfg(), repeat('a', 40), 'v1', 'claude') $$;
create function t.done(run bigint) returns void language sql as $$
  select public.studio_playtest_finish(run, 'completed', '[{"id":"t:king","status":"pass"}]', '[]', null, 'claude') $$;

do $$
declare tk1 uuid; tk2 uuid; r jsonb; r1 bigint; r2 bigint; e text; c1 text := repeat('1', 40); c2 text := repeat('2', 40);
begin
  tk1 := t.task('playtest', 'claude'); tk2 := t.task('playtest', 'claude');
  perform t.who('claude');
  r := t.start(tk1, c1); r1 := (r ->> 'run_id')::bigint;
  perform t.check(not (r ->> 'duplicate')::boolean, 'playtest 1 starts a run');

  -- 1. while playtest 1 is playing, nobody plays the same build at the same time
  e := t.err(format($q$ select t.start(%L, %L) $q$, tk2, c1));
  perform t.check(e like '%is playing this exact build right now%', 'a second playtest cannot play the same build at the same time', e);
  r := t.start(tk1, c1);
  perform t.check((r ->> 'run_id')::bigint = r1 and (r ->> 'duplicate')::boolean, 'a double wake on playtest 1 gets its own running run back', r::text);
  e := t.err(format($q$ insert into public.studio_playtest_runs (task_id, user_id, game, kind, commit_sha, build_path, build_sha256, config, runner_sha, profile_version, created_by)
    values (%L, '00000000-0000-0000-0000-00000000000a', 'burger_blaster', 'baseline', %L, 'games/burger_blaster.html', %L, t.cfg(), %L, 'v1', 'claude') $q$, tk2, c1, repeat('c', 64), repeat('a', 40)));
  perform t.check(e like '%one_per_build%', 'the database itself refuses two running runs of one build', e);

  -- 2. once playtest 1 finished, a NEW playtest of the unchanged build plays (the pilot bug)
  perform t.done(r1);
  r := t.start(tk2, c1); r2 := (r ->> 'run_id')::bigint;
  perform t.check(not (r ->> 'duplicate')::boolean and r2 <> r1, 'playtest 2 gets its own run on an unchanged build, not playtest 1''s', r::text);
  perform t.check((select task_id from public.studio_playtest_runs where id = r2) = tk2, 'the new run belongs to playtest 2');
  perform t.done(r2);

  -- 3. the same playtest never tests the same build twice
  r := t.start(tk1, c1);
  perform t.check((r ->> 'run_id')::bigint = r1 and (r ->> 'duplicate')::boolean and r ->> 'status' = 'completed', 'playtest 1 asking again gets its finished run back', r::text);
  e := t.err(format($q$ insert into public.studio_playtest_runs (task_id, user_id, game, kind, commit_sha, build_path, build_sha256, config, runner_sha, profile_version, created_by)
    values (%L, '00000000-0000-0000-0000-00000000000a', 'burger_blaster', 'baseline', %L, 'games/burger_blaster.html', %L, t.cfg(), %L, 'v1', 'claude') $q$, tk1, c1, repeat('c', 64), repeat('a', 40)));
  perform t.check(e like '%done_per_task%', 'the database itself refuses a second finished run of one build on one playtest', e);

  -- 4. a new build on the same playtest still plays (retests on a fix PR head)
  r := t.start(tk1, c2);
  perform t.check(not (r ->> 'duplicate')::boolean, 'a different commit plays on the same playtest');
end $$;
