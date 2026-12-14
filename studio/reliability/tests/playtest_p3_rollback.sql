-- After the P3 rollback the stalled check is no longer scheduled; the API worker watcher stays.
do $$ begin
  perform t.check((select count(*) from cron.job where jobname = 'studio-playtest-stalled') = 0, 'rollback removes the stalled cron job');
  perform t.check((select count(*) from cron.job where jobname = 'studio-watch-runs') = 1, 'rollback leaves studio-watch-runs');
end $$;
