-- Rollback of 20261214170000_playtest_p5_fix_retest: drop Send fixes, the PR record, the run limits and the budget check.
-- Fix rounds are lost (the "Send fixes" and report messages on the tasks keep the same facts as text).
begin;
drop trigger if exists studio_playtest_runs_limits on public.studio_playtest_runs;
drop function if exists public.studio_playtest_runs_limits();
drop function if exists public.studio_playtest_send_fixes(uuid);
drop function if exists public.studio_playtest_record_fix_pr(uuid, integer, text, text, text);
drop function if exists public.studio_playtest_review_budget();
drop table if exists public.studio_playtest_fix_rounds;
commit;
