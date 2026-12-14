-- After the P4 rollback the review column and the two functions are gone; P1 runs still work.
do $$ begin
  perform t.check(not exists (select 1 from information_schema.columns where table_name = 'studio_playtest_runs' and column_name = 'review'), 'rollback drops the review column');
  perform t.check(to_regprocedure('public.studio_playtest_save_review(bigint, jsonb, text)') is null, 'rollback drops studio_playtest_save_review');
  perform t.check(to_regprocedure('public.studio_playtest_cancel(bigint)') is null, 'rollback drops studio_playtest_cancel');
  perform t.check(to_regprocedure('public.studio_playtest_summary(bigint)') is not null, 'P1 summary stays');
end $$;
