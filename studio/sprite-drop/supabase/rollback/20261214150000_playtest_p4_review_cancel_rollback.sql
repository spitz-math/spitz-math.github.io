-- Rollback of 20261214150000_playtest_p4_review_cancel: drop the two functions, the review check and the column.
-- Saved AI reviews are lost (the report messages on the tasks keep the same findings as text).
begin;
drop function if exists public.studio_playtest_save_review(bigint, jsonb, text);
drop function if exists public.studio_playtest_cancel(bigint);
alter table public.studio_playtest_runs drop constraint if exists studio_playtest_runs_review_shape;
drop function if exists public.studio_playtest_review_ok(jsonb);
alter table public.studio_playtest_runs drop column if exists review;
commit;
