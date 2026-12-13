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

do $$
declare tk uuid; tk2 uuid; r jsonb; run1 bigint; run2 bigint; s jsonb; e text; c40 text := repeat('a', 40); c40b text := repeat('b', 40);
  b64 text := repeat('c', 64); b64b text := repeat('d', 64); n int;
begin
  -- 1. job type and who runs it
  e := t.err($q$ select t.task('playtest', 'openai_worker') $q$);
  perform t.check(e like '%run by Claude%', 'a playtest task cannot go to the OpenAI worker', e);
  e := t.err($q$ select t.task('playtest', 'chatgpt_chat') $q$);
  perform t.check(e like '%run by Claude%', 'a playtest task cannot go to the ChatGPT chat', e);
  tk := t.task('playtest', 'claude_thread');
  perform t.check(tk is not null, 'a playtest task can be created for Claude');
  e := t.err(format($q$ update public.studio_tasks set turn = 'openai_worker' where id = %L $q$, tk));
  perform t.check(e like '%run by Claude%', 'a playtest task cannot be handed to the OpenAI worker later', e);
  e := t.err($q$ select t.task('bogus', 'spitz') $q$);
  perform t.check(e like '%job_type_check%', 'unknown job types are still refused', e);

  -- 2. starting a run: Claude only, exact build identity, no duplicates
  perform t.who('chatgpt');
  e := t.err(format($q$ select public.studio_playtest_start(%L, 'burger_blaster', 'baseline', %L, 'games/burger_blaster.html', %L, t.cfg(), %L, 'v1') $q$, tk, c40, b64, c40));
  perform t.check(e <> 'none', 'ChatGPT cannot start a playtest run', e);
  perform t.who('claude');
  e := t.err(format($q$ select public.studio_playtest_start(%L, 'burger_blaster', 'baseline', 'abc123', 'games/burger_blaster.html', %L, t.cfg(), %L, 'v1', 'claude_thread') $q$, tk, b64, c40));
  perform t.check(e like '%commit_sha%', 'a short or unpinned commit is refused', e);
  e := t.err(format($q$ select public.studio_playtest_start(%L, 'burger_blaster', 'baseline', %L, 'games/burger_blaster.html', %L, '{"set":"mult"}', %L, 'v1', 'claude_thread') $q$, tk, c40, b64, c40));
  perform t.check(e like '%config%', 'a run without viewport and CPU slowdown in its config is refused', e);
  e := t.err(format($q$ select public.studio_playtest_start(%L, 'burger_blaster', 'baseline', %L, '../secrets', %L, t.cfg(), %L, 'v1', 'claude_thread') $q$, tk, c40, b64, c40));
  perform t.check(e like '%build_path%', 'a build path with .. is refused', e);
  tk2 := t.task('text', 'spitz');
  e := t.err(format($q$ select public.studio_playtest_start(%L, 'burger_blaster', 'baseline', %L, 'games/burger_blaster.html', %L, t.cfg(), %L, 'v1', 'claude_thread') $q$, tk2, c40, b64, c40));
  perform t.check(e like '%not a playtest task%', 'runs attach only to playtest tasks', e);
  r := public.studio_playtest_start(tk, 'burger_blaster', 'baseline', c40, 'games/burger_blaster.html', b64, t.cfg(), c40, 'v1', 'claude_thread');
  run1 := (r ->> 'run_id')::bigint;
  perform t.check(run1 is not null and not (r ->> 'duplicate')::boolean, 'Claude starts a pinned run');
  r := public.studio_playtest_start(tk, 'burger_blaster', 'baseline', c40, 'games/burger_blaster.html', b64, t.cfg(), c40, 'v1', 'claude');
  perform t.check((r ->> 'run_id')::bigint = run1 and (r ->> 'duplicate')::boolean, 'a second start for the same build returns the same run (no double test)', r::text);
  e := t.err(format($q$ insert into public.studio_playtest_runs (task_id, user_id, game, kind, commit_sha, build_path, build_sha256, config, runner_sha, profile_version, created_by)
    values (%L, '00000000-0000-0000-0000-00000000000a', 'burger_blaster', 'baseline', %L, 'games/burger_blaster.html', %L, t.cfg(), %L, 'v1', 'claude') $q$, tk, c40, b64, c40));
  perform t.check(e like '%one_per_build%', 'the database itself refuses a duplicate run for the same build', e);

  -- 3. never-ran rule
  s := public.studio_playtest_summary(run1);
  perform t.check(s ->> 'outcome' = 'did_not_run', 'a run still going reads as did_not_run', s ->> 'outcome');
  e := t.err(format($q$ select public.studio_playtest_finish(%L, 'completed', '[]', '[]', null, 'claude_thread') $q$, run1));
  perform t.check(e like '%check%', 'completed with no check rows is refused', e);
  e := t.err(format($q$ select public.studio_playtest_finish(%L, 'completed', '[{"id":"start","status":"passed"}]', '[]', null, 'claude_thread') $q$, run1));
  perform t.check(e like '%checks_shape%', 'an unknown check status is refused', e);
  e := t.err(format($q$ select public.studio_playtest_finish(%L, 'completed', '[{"id":"a","status":"pass"},{"id":"a","status":"fail"}]', '[]', null, 'claude_thread') $q$, run1));
  perform t.check(e like '%checks_shape%', 'the same check id twice is refused', e);
  s := public.studio_playtest_finish(run1, 'completed', '[{"id":"start","status":"not_run"},{"id":"move","status":"unsupported"}]', '[]', null, 'claude_thread');
  perform t.check(s ->> 'outcome' = 'did_not_run' and (s ->> 'ran')::int = 0, 'completed but nothing ran = did_not_run, never a pass', s::text);
  e := t.err(format($q$ select public.studio_playtest_finish(%L, 'completed', '[{"id":"start","status":"pass"}]', '[]', null, 'claude_thread') $q$, run1));
  perform t.check(e like '%not running%', 'a finished run cannot be rewritten', e);
  perform t.check((select commit_sha from public.studio_playtest_runs where id = run1) = c40
    and public.studio_playtest_summary(run1) ->> 'build_sha256' = b64, 'the summary names the exact commit and build');

  r := public.studio_playtest_start(tk, 'burger_blaster', 'retest', c40, 'games/burger_blaster.html', b64, t.cfg(), c40, 'v1', 'claude_thread');
  run2 := (r ->> 'run_id')::bigint;
  s := public.studio_playtest_finish(run2, 'errored', '[{"id":"start","status":"pass"}]', '[]', 'browser crashed', 'claude_thread');
  perform t.check(s ->> 'outcome' = 'did_not_run', 'an errored run is did_not_run even with pass rows', s ->> 'outcome');

  r := public.studio_playtest_start(tk, 'burger_blaster', 'retest', c40, 'games/burger_blaster.html', b64, t.cfg(), c40, 'v1', 'claude_thread');
  perform t.check(not (r ->> 'duplicate')::boolean, 'an errored run does not block a retry');
  s := public.studio_playtest_finish((r ->> 'run_id')::bigint, 'completed', '[{"id":"start","status":"pass"},{"id":"king","status":"not_run"}]', '[]', null, 'claude_thread');
  perform t.check(s ->> 'outcome' = 'incomplete', 'pass + not_run = incomplete, not no_failures', s ->> 'outcome');

  r := public.studio_playtest_start(tk, 'burger_blaster', 'retest', c40b, 'games/burger_blaster.html', b64b, t.cfg(), c40, 'v1', 'claude_thread');
  s := public.studio_playtest_finish((r ->> 'run_id')::bigint, 'completed', '[{"id":"start","status":"pass"},{"id":"king","status":"fail","detail":"expected 5, got 1"}]', '[]', null, 'claude_thread');
  perform t.check(s ->> 'outcome' = 'failures' and (s ->> 'failed')::int = 1, 'a failing check = failures', s::text);

  r := public.studio_playtest_start(tk, 'burger_blaster', 'baseline', c40b, 'games/burger_blaster.html', b64b, t.cfg(), c40, 'v1', 'claude_thread');
  s := public.studio_playtest_finish((r ->> 'run_id')::bigint, 'completed', '[{"id":"start","status":"pass"},{"id":"move","status":"unsupported"},{"id":"act","status":"flaky"}]', '[]', null, 'claude_thread');
  perform t.check(s ->> 'outcome' = 'no_failures' and (s ->> 'flaky')::int = 1, 'only ran checks with no fail = no_failures (flaky still counted)', s::text);

  -- 4. stalled runs
  r := public.studio_playtest_start(tk, 'snake_arena', 'baseline', c40, 'games/snake_arena.html', b64, t.cfg(), c40, 'v1', 'claude_thread');
  update public.studio_playtest_runs set heartbeat_at = now() - interval '6 minutes' where id = (r ->> 'run_id')::bigint;
  n := public.studio_playtest_mark_stalled();
  perform t.check(n = 1 and public.studio_playtest_summary((r ->> 'run_id')::bigint) ->> 'outcome' = 'did_not_run', 'a run with no heartbeat for 5 min is stalled and did_not_run');
  r := public.studio_playtest_start(tk, 'snake_arena', 'baseline', c40, 'games/snake_arena.html', b64, t.cfg(), c40, 'v1', 'claude_thread');
  perform t.check(not (r ->> 'duplicate')::boolean, 'a stalled run does not block a retry');

  -- 5. cancelled playtest
  update public.studio_tasks set status = 'done' where id = tk;
  e := t.err(format($q$ select public.studio_playtest_start(%L, 'dash', 'baseline', %L, 'games/dash.html', %L, t.cfg(), %L, 'v1', 'claude_thread') $q$, tk, c40, b64, c40));
  perform t.check(e like '%cancelled or is finished%', 'no new runs on a closed playtest', e);

  -- 6. decisions: Kody's own sign-in only, permanent, newest wins
  foreach e in array array['claude', 'chatgpt', 'forged', 'kody_old', 'worker'] loop
    perform t.who(e);
    perform t.check(t.err($q$ select public.studio_playtest_decide('burger_blaster', 'check:king', 'ignore') $q$) <> 'none', 'a decision is refused for ' || e);
  end loop;
  perform t.who('claude');
  e := t.err($q$ insert into public.studio_playtest_decisions (user_id, game, fingerprint, decision, session_id) values ('00000000-0000-0000-0000-00000000000a', 'burger_blaster', 'check:king', 'fix', gen_random_uuid()) $q$);
  perform t.check(e <> 'none', 'a direct insert from an AI session is refused', e);
  perform t.who('kody');
  r := public.studio_playtest_decide('burger_blaster', 'check:king', 'ignore', 'the King is meant to be hard', run1);
  perform t.check(r ? 'decision_id', 'Kody can record a decision');
  r := public.studio_playtest_decide('burger_blaster', 'check:king', 'fix', null, null);
  perform t.check((select decision from public.studio_playtest_current_decisions('burger_blaster') where fingerprint = 'check:king') = 'fix', 'the newest decision wins');
  perform t.check((select commit_sha from public.studio_playtest_decisions order by id limit 1) = c40, 'a decision tied to a run records that run''s commit');
  e := t.err($q$ update public.studio_playtest_decisions set decision = 'discuss' $q$);
  perform t.check(e like '%permanent%', 'decisions cannot be edited', e);
  e := t.err($q$ delete from public.studio_playtest_decisions $q$);
  perform t.check(e like '%permanent%', 'decisions cannot be deleted', e);
  e := t.err($q$ truncate public.studio_playtest_decisions $q$);
  perform t.check(e like '%permanent%', 'decisions cannot be truncated', e);
  e := t.err($q$ select public.studio_playtest_decide('burger_blaster', 'check:king', 'approve') $q$);
  perform t.check(e like '%decision_check%', 'only fix, ignore or discuss', e);
  perform t.who('claude');
  perform t.check((select count(*) from public.studio_playtest_current_decisions('burger_blaster')) = 1, 'Claude can read the decisions');
end $$;
