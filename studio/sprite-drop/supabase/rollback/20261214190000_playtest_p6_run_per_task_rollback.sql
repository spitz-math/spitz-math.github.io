-- Rollback of 20261214190000_playtest_p6_run_per_task.sql: back to one running-or-finished run per build (any task).
-- Fails if two tasks already finished the same build (drop one of those runs first, or keep P6).
begin;
drop index if exists public.studio_playtest_runs_done_per_task;
drop index if exists public.studio_playtest_runs_one_per_build;
create unique index studio_playtest_runs_one_per_build on public.studio_playtest_runs
  (game, commit_sha, build_sha256, profile_version, kind) where status in ('running', 'completed');
create or replace function public.studio_playtest_start(p_task_id uuid, p_game text, p_kind text, p_commit_sha text,
  p_build_path text, p_build_sha256 text, p_config jsonb, p_runner_sha text, p_profile_version text, p_as text default null)
returns jsonb language plpgsql security definer set search_path = '' as $$
declare me text := public.studio_resolve_author(p_as); t record; r record;
begin
  if me not in ('claude', 'claude_thread') then raise exception 'Only Claude runs playtests.' using errcode = '42501'; end if;
  select * into t from public.studio_tasks where id = p_task_id and user_id = auth.uid();
  if not found then raise exception 'No such task' using errcode = 'P0002'; end if;
  if t.job_type is distinct from 'playtest' then raise exception 'Task % is not a playtest task.', p_task_id using errcode = '22023'; end if;
  if t.status <> 'open' then raise exception 'This playtest was cancelled or is finished.' using errcode = '22023'; end if;
  select * into r from public.studio_playtest_runs
   where game = p_game and commit_sha = p_commit_sha and build_sha256 = p_build_sha256 and profile_version = p_profile_version
     and kind = p_kind and status in ('running', 'completed');
  if found then return jsonb_build_object('run_id', r.id, 'duplicate', true, 'status', r.status); end if;
  insert into public.studio_playtest_runs (task_id, user_id, game, kind, commit_sha, build_path, build_sha256, config, runner_sha, profile_version, created_by)
  values (p_task_id, auth.uid(), p_game, p_kind, p_commit_sha, p_build_path, p_build_sha256, p_config, p_runner_sha, p_profile_version, me)
  returning * into r;
  return jsonb_build_object('run_id', r.id, 'duplicate', false, 'status', r.status);
end $$;
commit;
