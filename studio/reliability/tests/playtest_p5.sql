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
-- Tests for 20261214170000_playtest_p5_fix_retest.sql (fixtures above copied from playtest_p1.sql).
create function t.start(tk uuid, kind text, c text) returns bigint language sql as $$
  select (public.studio_playtest_start(tk, 'burger_blaster', kind, c, 'games/burger_blaster.html', repeat('c', 64), t.cfg(), repeat('a', 40), 'v1', 'claude') ->> 'run_id')::bigint $$;
create function t.done(run bigint) returns void language sql as $$
  select public.studio_playtest_finish(run, 'completed', '[{"id":"t:king","status":"fail"},{"id":"t:end","status":"fail"}]', '[]', null, 'claude') $$;
create function t.turn(tk uuid) returns text language sql as $$ select turn from public.studio_tasks where id = tk $$;
create function t.give_back(tk uuid) returns void language sql as $$ update public.studio_tasks set turn = 'spitz', version = version + 1 where id = tk $$;

do $$
declare n integer; i integer; tk uuid; tk2 uuid; tk3 uuid; tk4 uuid; tk5 uuid; tk6 uuid; r1 bigint; r2 bigint; o1 bigint; e text; r jsonb; m text; c1 text := repeat('1', 40); c2 text := repeat('2', 40);
begin
  tk := t.task('playtest', 'claude'); tk2 := t.task('playtest', 'claude');
  perform t.who('claude');
  r1 := t.start(tk, 'baseline', c1);

  -- 1. Send fixes: only Kody, only after a completed run, only what he tapped Fix on this playtest
  perform t.who('kody');
  e := t.err(format($q$ select public.studio_playtest_send_fixes(%L) $q$, tk));
  perform t.check(e like '%Claude is still working%', 'no Send fixes while Claude holds the task', e);
  perform t.give_back(tk);
  e := t.err(format($q$ select public.studio_playtest_send_fixes(%L) $q$, tk));
  perform t.check(e like '%No completed run%', 'no Send fixes before a run completed', e);
  perform t.who('claude'); perform t.done(r1);
  o1 := t.start(tk2, 'baseline', c2); perform t.done(o1);
  perform t.who('kody');
  e := t.err(format($q$ select public.studio_playtest_send_fixes(%L) $q$, tk));
  perform t.check(e like '%Tap Fix%', 'nothing tapped = nothing sent', e);
  perform public.studio_playtest_decide('burger_blaster', 't:king', 'fix', null, r1);
  perform public.studio_playtest_decide('burger_blaster', 't:end', 'fix', null, r1);
  perform public.studio_playtest_decide('burger_blaster', 't:end', 'ignore', 'by design', r1);
  perform public.studio_playtest_decide('burger_blaster', 'r:other-task', 'fix', null, o1);
  foreach m in array array['claude', 'chatgpt', 'forged'] loop
    perform t.who(m);
    e := t.err(format($q$ select public.studio_playtest_send_fixes(%L) $q$, tk));
    perform t.check(e <> 'none', m || ' cannot press Send fixes', e);
  end loop;
  perform t.who('kody');
  r := public.studio_playtest_send_fixes(tk);
  perform t.check(r ->> 'round' = '1' and r -> 'fingerprints' = '["t:king"]'::jsonb, 'round 1 sends only his current Fix taps on this run (not a later Ignore, not another playtest)', r::text);
  perform t.check(t.turn(tk) = 'claude', 'Send fixes hands the task to Claude');
  m := (select body from public.studio_messages where task_id = tk order by seq desc limit 1);
  perform t.check(m like 'Send fixes (round 1 of 2): run % on commit 1111111. Fix: t:king. Branch claude/task-' || left(tk::text, 8) || '%', 'the message names the round, run, commit, fixes and branch', m);
  e := t.err(format($q$ select public.studio_playtest_send_fixes(%L) $q$, tk));
  perform t.check(e like '%Claude is still working%', 'a double tap does not send twice', e);
  perform t.check((select count(*) from public.studio_playtest_fix_rounds where task_id = tk) = 1, 'one round stored');

  -- 2. Claude records the draft PR (one per playtest, reused)
  perform t.who('kody');
  e := t.err(format($q$ select public.studio_playtest_record_fix_pr(%L, 1, 'https://github.com/spitz-math/spitz-math.github.io/pull/500') $q$, tk));
  perform t.check(e like '%Only Claude%', 'Kody''s page does not record PRs', e);
  perform t.who('claude');
  e := t.err(format($q$ select public.studio_playtest_record_fix_pr(%L, 1, 'https://evil.example/pull/1', null, 'claude') $q$, tk));
  perform t.check(e <> 'none', 'only a spitz-arcade PR link is accepted', e);
  r := public.studio_playtest_record_fix_pr(tk, 1, 'https://github.com/spitz-math/spitz-math.github.io/pull/500', 'downloads/burger_blaster/bb_v43_mult.html', 'claude');
  perform t.check(r ->> 'branch' = 'claude/task-' || left(tk::text, 8), 'the branch name comes from the task, not the caller', r::text);
  e := t.err(format($q$ select public.studio_playtest_record_fix_pr(%L, 1, 'https://github.com/spitz-math/spitz-math.github.io/pull/501', null, 'claude') $q$, tk));
  perform t.check(e like '%already has%', 'a round keeps its PR', e);
  e := t.err(format($q$ select public.studio_playtest_record_fix_pr(%L, 2, 'https://github.com/spitz-math/spitz-math.github.io/pull/500', null, 'claude') $q$, tk));
  perform t.check(e like '%No fix round 2%', 'no PR for a round Kody did not send', e);

  -- 3. Retest and round 2
  r2 := t.start(tk, 'retest', repeat('3', 40)); perform t.done(r2);
  perform t.give_back(tk);
  perform t.who('kody');
  e := t.err(format($q$ select public.studio_playtest_send_fixes(%L) $q$, tk));
  perform t.check(e like '%Tap Fix%', 'round 2 needs new Fix taps (round 1''s are not sent again)', e);
  perform public.studio_playtest_decide('burger_blaster', 'u:old-run', 'fix', null, r1);
  perform public.studio_playtest_decide('burger_blaster', 't:end', 'fix', null, r2);
  r := public.studio_playtest_send_fixes(tk);
  perform t.check(r ->> 'round' = '2' and r ->> 'run_id' = r2::text and r -> 'fingerprints' = '["t:end"]'::jsonb, 'round 2 fixes the newest completed run (the retest), not a Fix tapped on an older run', r::text);
  perform t.who('claude');
  e := t.err(format($q$ select public.studio_playtest_record_fix_pr(%L, 2, 'https://github.com/spitz-math/spitz-math.github.io/pull/777', null, 'claude') $q$, tk));
  perform t.check(e like '%must reuse the draft PR of round 1%', 'round 2 reuses round 1''s PR', e);
  perform public.studio_playtest_record_fix_pr(tk, 2, 'https://github.com/spitz-math/spitz-math.github.io/pull/500', null, 'claude');
  perform t.give_back(tk);
  perform t.who('kody');
  perform public.studio_playtest_decide('burger_blaster', 't:king', 'fix', null, r2);
  e := t.err(format($q$ select public.studio_playtest_send_fixes(%L) $q$, tk));
  perform t.check(e like '%already had 2 fix rounds%', 'at most 2 fix rounds per playtest', e);

  -- round 2's PR cannot come before round 1's
  tk6 := t.task('playtest', 'spitz');
  insert into public.studio_playtest_fix_rounds (task_id, user_id, round, run_id, commit_sha, fingerprints, decision_ids)
  values (tk6, '00000000-0000-0000-0000-00000000000a', 1, r1, c1, '{t:a}', '{1}'), (tk6, '00000000-0000-0000-0000-00000000000a', 2, r1, c1, '{t:b}', '{2}');
  perform t.who('claude');
  e := t.err(format($q$ select public.studio_playtest_record_fix_pr(%L, 2, 'https://github.com/spitz-math/spitz-math.github.io/pull/9', null, 'claude') $q$, tk6));
  perform t.check(e like '%round 1''s draft PR first%', 'round 2 cannot record a PR before round 1 has one', e);

  -- 4. Limits on runs: 3 retests per playtest, 6 playtests started a day
  perform t.who('claude');
  perform t.start(tk, 'retest', repeat('4', 40)); perform t.start(tk, 'retest', repeat('5', 40));
  e := t.err(format($q$ select t.start(%L, 'retest', %L) $q$, tk, repeat('6', 40)));
  perform t.check(e like '%3 retests%', 'a 4th retest on one playtest is refused', e);
  tk5 := t.task('playtest', 'claude');
  insert into public.studio_playtest_runs (task_id, user_id, game, kind, commit_sha, build_path, build_sha256, config, runner_sha, profile_version, created_by, started_at, heartbeat_at)
  values (tk5, '00000000-0000-0000-0000-00000000000a', 'burger_blaster', 'baseline', repeat('e', 40), 'games/burger_blaster.html', repeat('c', 64), t.cfg(), repeat('a', 40), 'v1', 'claude', now() - interval '2 days', now() - interval '2 days');
  perform t.start(tk5, 'retest', repeat('f', 40));
  tk3 := t.task('playtest', 'claude');
  perform t.start(tk3, 'baseline', repeat('7', 40));
  -- fill today's remaining slots (6 a day since 20261214220000), then one more is refused
  n := (select count(*) from (select task_id from public.studio_playtest_runs group by task_id
          having min(started_at) >= date_trunc('day', now() at time zone 'America/Chicago') at time zone 'America/Chicago') x);
  for i in n + 1 .. 6 loop perform t.start(t.task('playtest', 'claude'), 'baseline', lpad(to_hex(4096 + i), 40, 'b')); end loop;
  tk4 := t.task('playtest', 'claude');
  e := t.err(format($q$ select t.start(%L, 'baseline', %L) $q$, tk4, repeat('8', 40)));
  perform t.check(e like '%Six playtests were started today%', 'a 7th playtest in one day is refused (a retest of an older playtest used no slot)', e);
  e := t.err(format($q$ select t.start(%L, 'retest', %L) $q$, tk3, repeat('9', 40)));
  perform t.check(e = 'none', 'a playtest already started today can still retest', e);

  -- 5. Review budget: 80% of the monthly cap
  insert into public.studio_worker_runs (task_id, user_id, task_version, est_cost_usd) values (tk, '00000000-0000-0000-0000-00000000000a', 1, 11.9);
  r := public.studio_playtest_review_budget();
  perform t.check((r ->> 'ok')::boolean and (r ->> 'limit_usd')::numeric = 15, 'under 80% of $15: review allowed', r::text);
  insert into public.studio_worker_runs (task_id, user_id, task_version, est_cost_usd) values (tk, '00000000-0000-0000-0000-00000000000a', 2, 0.2);
  r := public.studio_playtest_review_budget();
  perform t.check(not (r ->> 'ok')::boolean, 'at 80% ($12 of $15) the review is skipped', r::text);
  insert into public.studio_worker_runs (task_id, user_id, task_version, est_cost_usd, created_at) values (tk, '00000000-0000-0000-0000-00000000000a', 3, 50, now() - interval '40 days');
  perform t.check((public.studio_playtest_review_budget() ->> 'spent_usd')::numeric = 12.1, 'last month does not count');

  -- 6. nobody writes fix rounds directly
  perform t.who('kody');
  e := t.err(format($q$ set role authenticated; insert into public.studio_playtest_fix_rounds (task_id, user_id, round, run_id, commit_sha, fingerprints, decision_ids) values (%L, '00000000-0000-0000-0000-00000000000a', 2, %s, %L, '{x}', '{1}') $q$, tk3, r1, c1));
  reset role;
  perform t.check(e <> 'none', 'the page cannot insert a fix round directly', e);
end $$;
