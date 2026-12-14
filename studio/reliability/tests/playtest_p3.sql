-- Playtest Loop P3: the stalled check is scheduled once, every minute, and calling it marks a silent run stalled
-- (did_not_run) while a run with a recent heartbeat keeps running. Run with zero_test.sh (every migration from zero).
insert into auth.users (id) values ('00000000-0000-0000-0000-00000000000a') on conflict do nothing;
do $$
declare tk uuid; a bigint; b bigint; n int;
begin
  perform t.check((select count(*) from cron.job where jobname = 'studio-playtest-stalled') = 1, 'one cron job studio-playtest-stalled');
  perform t.check((select schedule || ' ' || command from cron.job where jobname = 'studio-playtest-stalled') = '* * * * * select public.studio_playtest_mark_stalled()', 'every minute, calls studio_playtest_mark_stalled');
  perform t.check((select count(*) from cron.job where jobname = 'studio-watch-runs') = 1, 'the API worker watcher is still its own job');
  insert into public.studio_tasks (user_id, project, title, brief, turn, created_by, request_key, job_type, created_by_app)
  values ('00000000-0000-0000-0000-00000000000a', 'spitz-arcade', 'Playtest', 'playtest burger_blaster', 'claude', 'spitz', gen_random_uuid()::text, 'playtest', 'dashboard') returning id into tk;
  insert into public.studio_playtest_runs (task_id, user_id, game, kind, commit_sha, build_path, build_sha256, config, runner_sha, profile_version, created_by, heartbeat_at)
  values (tk, '00000000-0000-0000-0000-00000000000a', 'burger_blaster', 'baseline', repeat('a', 40), 'games/burger_blaster.html', repeat('b', 64),
          '{"set":"mult","viewport":"1366x620","cpu_slowdown":1}', repeat('c', 40), 'universal@1', 'claude', now() - interval '6 minutes') returning id into a;
  insert into public.studio_playtest_runs (task_id, user_id, game, kind, commit_sha, build_path, build_sha256, config, runner_sha, profile_version, created_by, heartbeat_at)
  values (tk, '00000000-0000-0000-0000-00000000000a', 'burger_blaster', 'retest', repeat('a', 40), 'games/burger_blaster.html', repeat('b', 64),
          '{"set":"mult","viewport":"1366x620","cpu_slowdown":1}', repeat('c', 40), 'universal@1', 'claude', now() - interval '1 minute') returning id into b;
  execute (select command from cron.job where jobname = 'studio-playtest-stalled');
  perform t.check((select status from public.studio_playtest_runs where id = a) = 'stalled', 'a run silent for 6 minutes is stalled');
  perform t.check((public.studio_playtest_summary(a) ->> 'outcome') = 'did_not_run', 'a stalled run reads did_not_run');
  perform t.check((select status from public.studio_playtest_runs where id = b) = 'running', 'a run with a heartbeat 1 minute ago keeps running');
end $$;
-- applying the migration again does not add a second job
\ir ../../sprite-drop/supabase/migrations/20261214120000_playtest_p3_stalled_cron.sql
do $$ begin perform t.check((select count(*) from cron.job where jobname = 'studio-playtest-stalled') = 1, 'applying it twice keeps one job'); end $$;
