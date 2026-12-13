-- spitz.dev Playtest Loop P1 (2026-12-13; APPLIED ~21:55 UTC with apply_migration, Kody "Push it"): data for the first playtest pilot.
-- Spec: https://claude.ai/artifact/G7b7Kx2PKsUS9fMGSsuPWS ("Build identity", "Measurements vs opinions", "Safety").
--   * tasks get job_type 'playtest'. A playtest task is run by Claude (worker or thread), never by the OpenAI worker
--     or Kody's ChatGPT chat: they only review evidence in their own text subtask.
--   * studio_playtest_runs: one row per test run, pinned to an exact commit + built file + config. Statuses are
--     explicit; a run that did not finish can never read as passed (studio_playtest_summary).
--   * studio_playtest_decisions: Kody's Fix / Ignore / Discuss per finding. Only his own spitz.dev sign-in can write
--     one (studio_human_session), rows are permanent; the newest row per finding wins.
-- Rollback: supabase/rollback/20261214000000_playtest_loop_p1_rollback.sql
begin;

-- ---------- job type ----------
alter table public.studio_tasks drop constraint if exists studio_tasks_job_type_check;
alter table public.studio_tasks add constraint studio_tasks_job_type_check
  check (job_type in ('new', 'refine', 'pixel_edit', 'composite', 'text', 'playtest'));

create or replace function public.studio_playtest_task_gate()
returns trigger language plpgsql security definer set search_path = '' as $$
begin
  if new.job_type = 'playtest' and new.turn in ('openai_worker', 'chatgpt_chat') then
    raise exception 'A playtest task is run by Claude. ChatGPT reviews its evidence in a separate text task.' using errcode = '22023';
  end if;
  return new;
end $$;
drop trigger if exists studio_playtest_task_gate on public.studio_tasks;
create trigger studio_playtest_task_gate before insert or update of turn, job_type on public.studio_tasks
  for each row execute function public.studio_playtest_task_gate();

-- ---------- runs ----------
create table if not exists public.studio_playtest_runs (
  id bigserial primary key,
  task_id uuid not null references public.studio_tasks(id) on delete cascade,
  user_id uuid not null references auth.users(id),
  game text not null check (game ~ '^[a-z0-9_]{2,40}$'),
  kind text not null check (kind in ('baseline', 'retest')),
  commit_sha text not null check (commit_sha ~ '^[0-9a-f]{40}$'),
  build_path text not null check (build_path ~ '^[A-Za-z0-9_./-]+$' and build_path !~ '\.\.'),
  build_sha256 text not null check (build_sha256 ~ '^[0-9a-f]{64}$'),
  config jsonb not null check (jsonb_typeof(config) = 'object' and config ? 'set' and config ? 'viewport' and config ? 'cpu_slowdown'),
  runner_sha text not null check (runner_sha ~ '^[0-9a-f]{40}$'),
  profile_version text not null check (length(profile_version) between 1 and 80),
  status text not null default 'running' check (status in ('running', 'completed', 'stalled', 'cancelled', 'errored', 'invalid')),
  status_detail text,
  checks jsonb not null default '[]'::jsonb check (jsonb_typeof(checks) = 'array'),
  evidence jsonb not null default '[]'::jsonb check (jsonb_typeof(evidence) = 'array'),
  created_by text not null check (created_by in ('claude', 'claude_thread')),
  started_at timestamptz not null default now(),
  heartbeat_at timestamptz not null default now(),
  finished_at timestamptz,
  check ((status = 'running') = (finished_at is null)),
  check (status <> 'completed' or jsonb_array_length(checks) > 0)
);
-- Duplicate-job guard: one live or finished run per exact build, profile and kind. Stalled, cancelled, errored and
-- invalid runs do not block a retry.
create unique index if not exists studio_playtest_runs_one_per_build on public.studio_playtest_runs
  (game, commit_sha, build_sha256, profile_version, kind) where status in ('running', 'completed');
create index if not exists studio_playtest_runs_task on public.studio_playtest_runs (task_id, started_at desc);
alter table public.studio_playtest_runs enable row level security;
drop policy if exists studio_playtest_runs_owner_read on public.studio_playtest_runs;
create policy studio_playtest_runs_owner_read on public.studio_playtest_runs for select to authenticated using (user_id = auth.uid());
revoke insert, update, delete, truncate on public.studio_playtest_runs from anon, authenticated;

-- A check row: {"id": "...", "status": "pass|fail|flaky|unsupported|not_run|errored", "detail": "..."}
create or replace function public.studio_playtest_checks_ok(p jsonb)
returns boolean language sql immutable set search_path = '' as $$
  select jsonb_typeof(p) = 'array' and not exists (
    select 1 from jsonb_array_elements(p) c
     where jsonb_typeof(c) <> 'object' or coalesce(c ->> 'id', '') = ''
        or coalesce(c ->> 'status', '') not in ('pass', 'fail', 'flaky', 'unsupported', 'not_run', 'errored'))
  and (select count(*) = count(distinct c ->> 'id') from jsonb_array_elements(p) c) $$;
alter table public.studio_playtest_runs drop constraint if exists studio_playtest_runs_checks_shape;
alter table public.studio_playtest_runs add constraint studio_playtest_runs_checks_shape check (public.studio_playtest_checks_ok(checks));

-- Start a run (Claude only). Returns the existing run instead of a duplicate when the same build is already running
-- or done, so a double wake does not test twice.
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

create or replace function public.studio_playtest_heartbeat(p_run_id bigint, p_as text default null)
returns void language plpgsql security definer set search_path = '' as $$
declare me text := public.studio_resolve_author(p_as);
begin
  update public.studio_playtest_runs set heartbeat_at = now()
   where id = p_run_id and user_id = auth.uid() and status = 'running';
  if not found then raise exception 'Run % is not running.', p_run_id using errcode = '22023'; end if;
end $$;

-- Finish a run. 'completed' needs at least one check row; the summary decides what that means.
create or replace function public.studio_playtest_finish(p_run_id bigint, p_status text, p_checks jsonb, p_evidence jsonb,
  p_detail text default null, p_as text default null)
returns jsonb language plpgsql security definer set search_path = '' as $$
declare me text := public.studio_resolve_author(p_as);
begin
  if p_status not in ('completed', 'errored', 'invalid', 'cancelled') then
    raise exception 'Finish a run as completed, errored, invalid or cancelled.' using errcode = '22023'; end if;
  update public.studio_playtest_runs
     set status = p_status, checks = coalesce(p_checks, '[]'::jsonb), evidence = coalesce(p_evidence, '[]'::jsonb),
         status_detail = p_detail, finished_at = now()
   where id = p_run_id and user_id = auth.uid() and status = 'running';
  if not found then raise exception 'Run % is not running (already finished, stalled or cancelled).', p_run_id using errcode = '22023'; end if;
  return public.studio_playtest_summary(p_run_id);
end $$;

-- The only place a headline is computed. "no_failures" needs a completed run where at least one check RAN and none
-- failed or errored. Anything else is did_not_run, failures or incomplete.
create or replace function public.studio_playtest_summary(p_run_id bigint)
returns jsonb language plpgsql stable security definer set search_path = '' as $$
declare r record; ran int; failed int; errored int; notrun int; flaky int; unsup int; passed int; outcome text;
begin
  select * into r from public.studio_playtest_runs where id = p_run_id and (user_id = auth.uid() or auth.uid() is null);
  if not found then raise exception 'No such run' using errcode = 'P0002'; end if;
  select count(*) filter (where c ->> 'status' in ('pass', 'fail', 'flaky')),
         count(*) filter (where c ->> 'status' = 'fail'),
         count(*) filter (where c ->> 'status' = 'errored'),
         count(*) filter (where c ->> 'status' = 'not_run'),
         count(*) filter (where c ->> 'status' = 'flaky'),
         count(*) filter (where c ->> 'status' = 'unsupported'),
         count(*) filter (where c ->> 'status' = 'pass')
    into ran, failed, errored, notrun, flaky, unsup, passed
    from jsonb_array_elements(r.checks) c;
  outcome := case
    when r.status <> 'completed' or ran = 0 then 'did_not_run'
    when failed > 0 or errored > 0 then 'failures'
    when notrun > 0 then 'incomplete'
    else 'no_failures' end;
  return jsonb_build_object('run_id', r.id, 'outcome', outcome, 'run_status', r.status, 'detail', r.status_detail,
    'commit_sha', r.commit_sha, 'build_path', r.build_path, 'build_sha256', r.build_sha256, 'config', r.config,
    'runner_sha', r.runner_sha, 'profile_version', r.profile_version,
    'ran', ran, 'passed', passed, 'failed', failed, 'flaky', flaky, 'errored', errored, 'not_run', notrun, 'unsupported', unsup);
end $$;

-- Stalled runs: no heartbeat for 5 minutes. Called by the existing studio-watch-runs cron in P3; safe to call any time.
create or replace function public.studio_playtest_mark_stalled()
returns integer language plpgsql security definer set search_path = '' as $$
declare n integer;
begin
  update public.studio_playtest_runs set status = 'stalled', finished_at = now(), status_detail = 'No heartbeat for 5 minutes'
   where status = 'running' and heartbeat_at < now() - interval '5 minutes';
  get diagnostics n = row_count;
  return n;
end $$;

-- ---------- Kody's decisions ----------
create table if not exists public.studio_playtest_decisions (
  id bigserial primary key,
  user_id uuid not null references auth.users(id),
  game text not null check (game ~ '^[a-z0-9_]{2,40}$'),
  fingerprint text not null check (length(fingerprint) between 3 and 200),
  decision text not null check (decision in ('fix', 'ignore', 'discuss')),
  reason text check (length(reason) <= 2000),
  run_id bigint references public.studio_playtest_runs(id),
  commit_sha text check (commit_sha ~ '^[0-9a-f]{40}$'),
  session_id uuid not null,
  decided_at timestamptz not null default now()
);
create index if not exists studio_playtest_decisions_lookup on public.studio_playtest_decisions (game, fingerprint, decided_at desc);
alter table public.studio_playtest_decisions enable row level security;
drop policy if exists studio_playtest_decisions_owner_read on public.studio_playtest_decisions;
create policy studio_playtest_decisions_owner_read on public.studio_playtest_decisions for select to authenticated using (user_id = auth.uid());
revoke insert, update, delete, truncate on public.studio_playtest_decisions from anon, authenticated, service_role;

-- Every decision row, however it is written, must come from Kody's own sign-in. Rows are permanent.
create or replace function public.studio_playtest_decisions_guard()
returns trigger language plpgsql security definer set search_path = '' as $$
begin
  if tg_op <> 'INSERT' then raise exception 'Playtest decisions are permanent. Add a new decision instead.' using errcode = '42501'; end if;
  new.session_id := public.studio_human_session();
  new.user_id := auth.uid();
  new.decided_at := now();
  return new;
end $$;
drop trigger if exists studio_playtest_decisions_guard on public.studio_playtest_decisions;
create trigger studio_playtest_decisions_guard before insert or update or delete on public.studio_playtest_decisions
  for each row execute function public.studio_playtest_decisions_guard();
create or replace function public.studio_playtest_decisions_no_truncate()
returns trigger language plpgsql set search_path = '' as $$
begin raise exception 'Playtest decisions are permanent.' using errcode = '42501'; end $$;
drop trigger if exists studio_playtest_decisions_no_truncate on public.studio_playtest_decisions;
create trigger studio_playtest_decisions_no_truncate before truncate on public.studio_playtest_decisions
  for each statement execute function public.studio_playtest_decisions_no_truncate();

create or replace function public.studio_playtest_decide(p_game text, p_fingerprint text, p_decision text,
  p_reason text default null, p_run_id bigint default null)
returns jsonb language plpgsql security definer set search_path = '' as $$
declare c text; d record;
begin
  perform public.studio_human_session();
  if p_run_id is not null then
    select commit_sha into c from public.studio_playtest_runs where id = p_run_id and user_id = auth.uid() and game = p_game;
    if not found then raise exception 'No such run for this game' using errcode = 'P0002'; end if;
  end if;
  insert into public.studio_playtest_decisions (user_id, game, fingerprint, decision, reason, run_id, commit_sha, session_id)
  values (auth.uid(), p_game, p_fingerprint, p_decision, nullif(trim(p_reason), ''), p_run_id, c, '00000000-0000-0000-0000-000000000000')
  returning * into d;
  return jsonb_build_object('decision_id', d.id, 'decision', d.decision, 'decided_at', d.decided_at);
end $$;

-- Newest decision per finding (what the loop applies). Readable by the owner's apps, including the AI connectors.
create or replace function public.studio_playtest_current_decisions(p_game text)
returns table (fingerprint text, decision text, reason text, commit_sha text, decided_at timestamptz)
language sql stable security definer set search_path = '' as $$
  select distinct on (d.fingerprint) d.fingerprint, d.decision, d.reason, d.commit_sha, d.decided_at
    from public.studio_playtest_decisions d
   where d.game = p_game and d.user_id = auth.uid()
   order by d.fingerprint, d.decided_at desc, d.id desc $$;

revoke all on function public.studio_playtest_start(uuid, text, text, text, text, text, jsonb, text, text, text),
  public.studio_playtest_heartbeat(bigint, text), public.studio_playtest_finish(bigint, text, jsonb, jsonb, text, text),
  public.studio_playtest_summary(bigint), public.studio_playtest_mark_stalled(),
  public.studio_playtest_decide(text, text, text, text, bigint), public.studio_playtest_current_decisions(text)
  from public, anon;
grant execute on function public.studio_playtest_start(uuid, text, text, text, text, text, jsonb, text, text, text),
  public.studio_playtest_heartbeat(bigint, text), public.studio_playtest_finish(bigint, text, jsonb, jsonb, text, text),
  public.studio_playtest_summary(bigint), public.studio_playtest_decide(text, text, text, text, bigint),
  public.studio_playtest_current_decisions(text) to authenticated, service_role;
grant execute on function public.studio_playtest_mark_stalled() to service_role;

commit;
