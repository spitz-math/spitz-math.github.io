-- Rollback of 20261214120000_playtest_p3_stalled_cron: stop the every-minute stalled check. Runs are left as they are.
do $$ begin
  if exists (select 1 from cron.job where jobname = 'studio-playtest-stalled') then perform cron.unschedule('studio-playtest-stalled'); end if;
end $$;
