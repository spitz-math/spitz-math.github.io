-- After the P5 rollback: no fix rounds, no run limits, no budget check; P4 review/cancel and P1 runs still work.
do $$ begin
  perform t.check(to_regclass('public.studio_playtest_fix_rounds') is null, 'rollback drops the fix rounds table');
  perform t.check(to_regprocedure('public.studio_playtest_send_fixes(uuid)') is null, 'rollback drops studio_playtest_send_fixes');
  perform t.check(to_regprocedure('public.studio_playtest_record_fix_pr(uuid, integer, text, text, text)') is null, 'rollback drops studio_playtest_record_fix_pr');
  perform t.check(to_regprocedure('public.studio_playtest_review_budget()') is null, 'rollback drops studio_playtest_review_budget');
  perform t.check(not exists (select 1 from pg_trigger where tgname = 'studio_playtest_runs_limits'), 'rollback drops the run limits');
  perform t.check(to_regprocedure('public.studio_playtest_save_review(bigint, jsonb, text)') is not null, 'P4 save_review stays');
end $$;
