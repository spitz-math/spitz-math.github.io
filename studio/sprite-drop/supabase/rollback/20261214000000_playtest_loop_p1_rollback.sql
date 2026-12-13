-- Rollback for 20261214000000_playtest_loop_p1.sql. Refuses while playtest tasks exist (move them to 'text' first).
begin;
do $$ begin
  if exists (select 1 from public.studio_tasks where job_type = 'playtest') then
    raise exception 'Playtest tasks exist; change their job_type before rolling back.';
  end if;
end $$;
drop function if exists public.studio_playtest_current_decisions(text);
drop function if exists public.studio_playtest_decide(text, text, text, text, bigint);
drop table if exists public.studio_playtest_decisions;
drop function if exists public.studio_playtest_decisions_guard();
drop function if exists public.studio_playtest_decisions_no_truncate();
drop function if exists public.studio_playtest_mark_stalled();
drop function if exists public.studio_playtest_finish(bigint, text, jsonb, jsonb, text, text);
drop function if exists public.studio_playtest_heartbeat(bigint, text);
drop function if exists public.studio_playtest_start(uuid, text, text, text, text, text, jsonb, text, text, text);
drop table if exists public.studio_playtest_runs;
drop function if exists public.studio_playtest_summary(bigint);
drop function if exists public.studio_playtest_checks_ok(jsonb);
drop trigger if exists studio_playtest_task_gate on public.studio_tasks;
drop function if exists public.studio_playtest_task_gate();
alter table public.studio_tasks drop constraint if exists studio_tasks_job_type_check;
alter table public.studio_tasks add constraint studio_tasks_job_type_check
  check (job_type in ('new', 'refine', 'pixel_edit', 'composite', 'text'));
commit;
