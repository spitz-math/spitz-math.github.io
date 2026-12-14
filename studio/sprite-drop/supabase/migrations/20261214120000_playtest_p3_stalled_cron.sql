-- spitz.dev Playtest Loop P3 (2026-12-14, NOT applied until Kody's "push"): mark playtest runs stalled every minute.
-- studio_playtest_mark_stalled() (P1, 20261214000000) turns a run with no heartbeat for 5 minutes into 'stalled', which
-- studio_playtest_summary() reads as did_not_run, never passed. P1 left it uncalled; this schedules it on its own cron job
-- (not inside studio_watch_runs, so the API-worker watcher is untouched). Idempotent. Rollback:
-- supabase/rollback/20261214120000_playtest_p3_stalled_cron_rollback.sql
do $$ begin
  if not exists (select 1 from cron.job where jobname = 'studio-playtest-stalled') then
    perform cron.schedule('studio-playtest-stalled', '* * * * *', 'select public.studio_playtest_mark_stalled()');
  end if;
end $$;
