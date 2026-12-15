-- Playtest Loop P6 pilot fix: a finished run blocks a second run of the same build only on the SAME playtest task.
-- Found in the pilot (2026-12-14): playtest 2 on an unchanged main would have been handed playtest 1's finished run
-- (another task's run), so a new playtest of a build nobody changed could never play. Two runs of one build still
-- never play at the same time (a double wake attaches to the running one).
begin;

drop index if exists public.studio_playtest_runs_one_per_build;
  -- at most one RUNNING run per exact build, profile and kind (any task)
create unique index studio_playtest_runs_one_per_build on public.studio_playtest_runs
  (game, commit_sha, build_sha256, profile_version, kind) where status = 'running';
  -- at most one running or finished run per build on one playtest task
create unique index studio_playtest_runs_done_per_task on public.studio_playtest_runs
  (task_id, game, commit_sha, build_sha256, profile_version, kind) where status in ('running', 'completed');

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
  -- this playtest already ran (or is running) this build: hand back that run, never test twice
  select * into r from public.studio_playtest_runs
   where task_id = p_task_id and game = p_game and commit_sha = p_commit_sha and build_sha256 = p_build_sha256
     and profile_version = p_profile_version and kind = p_kind and status in ('running', 'completed');
  if found then return jsonb_build_object('run_id', r.id, 'duplicate', true, 'status', r.status); end if;
  -- another playtest is playing this exact build right now: wait for it rather than play it twice at once
  select * into r from public.studio_playtest_runs
   where user_id = auth.uid() and game = p_game and commit_sha = p_commit_sha and build_sha256 = p_build_sha256
     and profile_version = p_profile_version and kind = p_kind and status = 'running';
  if found then raise exception 'Another playtest (run %) is playing this exact build right now. Try again when it finishes.', r.id using errcode = '55P03'; end if;
  insert into public.studio_playtest_runs (task_id, user_id, game, kind, commit_sha, build_path, build_sha256, config, runner_sha, profile_version, created_by)
  values (p_task_id, auth.uid(), p_game, p_kind, p_commit_sha, p_build_path, p_build_sha256, p_config, p_runner_sha, p_profile_version, me)
  returning * into r;
  return jsonb_build_object('run_id', r.id, 'duplicate', false, 'status', r.status);
end $$;

commit;
