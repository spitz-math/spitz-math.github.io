-- spitz.dev Playtest Loop P4 (2026-12-14, NOT applied until Kody's "push"): what the conversation view needs.
-- Spec: https://claude.ai/artifact/G7b7Kx2PKsUS9fMGSsuPWS ("Conversation UI", "Measurements vs opinions", "Safety").
--   * studio_playtest_runs.review: the checked AI review of a completed run (tools/qa/playtest_review.js check output),
--     stored next to the measurements but in its own column, so the page can show opinions apart from checks and put
--     Fix / Discuss / Ignore on each one. Only Claude saves it, once, and only on a completed run.
--   * studio_playtest_cancel: Kody's Cancel button. Only his own spitz.dev sign-in can cancel; a cancelled run never
--     reads as passed (studio_playtest_summary already says did_not_run).
-- Rollback: supabase/rollback/20261214150000_playtest_p4_review_cancel_rollback.sql
begin;

alter table public.studio_playtest_runs add column if not exists review jsonb;

-- {"format": "spitz-playtest-review/1", "state": "ok" | "unusable", "reason": "...", "subtask_id": "<uuid>",
--  "findings": [{"fingerprint": "r:<question>" | "ai:<slug>", "question": "<id>" | null, "verdict": "ok|concern|cannot_tell",
--                "severity": "none|low|medium|high", "confidence": "low|medium|high", "evidence": "<asset id>" | null, "note": "..."}]}
-- "unusable" = the reviewer failed the format twice: no findings, only the reason.
-- plpgsql with early returns: always a definite true/false (never SQL NULL), and array functions only run on arrays.
create or replace function public.studio_playtest_review_ok(p jsonb)
returns boolean language plpgsql immutable set search_path = '' as $$
declare f jsonb; fps text[] := '{}'; fp text;
begin
  if p is null then return true; end if;
  if jsonb_typeof(p) is distinct from 'object' then return false; end if;
  if jsonb_typeof(p -> 'format') is distinct from 'string' or p ->> 'format' <> 'spitz-playtest-review/1' then return false; end if;
  if jsonb_typeof(p -> 'state') is distinct from 'string' or p ->> 'state' not in ('ok', 'unusable') then return false; end if;
  if jsonb_typeof(p -> 'findings') is distinct from 'array' then return false; end if;
  if jsonb_array_length(p -> 'findings') > 30 then return false; end if;
  if p ->> 'state' = 'unusable' and (jsonb_array_length(p -> 'findings') <> 0
     or jsonb_typeof(p -> 'reason') is distinct from 'string' or length(p ->> 'reason') not between 3 and 500) then return false; end if;
  if p ? 'subtask_id' and jsonb_typeof(p -> 'subtask_id') <> 'null' and (jsonb_typeof(p -> 'subtask_id') <> 'string'
     or p ->> 'subtask_id' !~ '^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$') then return false; end if;
  for f in select * from jsonb_array_elements(p -> 'findings') loop
    if jsonb_typeof(f) is distinct from 'object' then return false; end if;
    if jsonb_typeof(f -> 'fingerprint') is distinct from 'string'
       or f ->> 'fingerprint' !~ '^(r:[a-z0-9][a-z0-9-]{0,79}|ai:[a-z0-9]+(-[a-z0-9]+){0,7})$' then return false; end if;
    if jsonb_typeof(f -> 'verdict') is distinct from 'string' or f ->> 'verdict' not in ('ok', 'concern', 'cannot_tell') then return false; end if;
    if jsonb_typeof(f -> 'severity') is distinct from 'string' or f ->> 'severity' not in ('none', 'low', 'medium', 'high') then return false; end if;
    if jsonb_typeof(f -> 'confidence') is distinct from 'string' or f ->> 'confidence' not in ('low', 'medium', 'high') then return false; end if;
    if (f ->> 'verdict' = 'concern') = (f ->> 'severity' = 'none') then return false; end if;
    if f ? 'evidence' and jsonb_typeof(f -> 'evidence') not in ('string', 'null') then return false; end if;
    if jsonb_typeof(f -> 'note') is distinct from 'string' or length(f ->> 'note') not between 3 and 400 then return false; end if;
    fp := f ->> 'fingerprint';
    if fp = any(fps) then return false; end if;
    fps := fps || fp;
  end loop;
  return true;
end $$;
alter table public.studio_playtest_runs drop constraint if exists studio_playtest_runs_review_shape;
alter table public.studio_playtest_runs add constraint studio_playtest_runs_review_shape
  check (public.studio_playtest_review_ok(review) is true and (review is null or status = 'completed'));

-- Claude saves the checked review once. A run that did not complete never gets one (no review was requested).
create or replace function public.studio_playtest_save_review(p_run_id bigint, p_review jsonb, p_as text default null)
returns jsonb language plpgsql security definer set search_path = '' as $$
declare me text := public.studio_resolve_author(p_as); r record;
begin
  if me is null or me not in ('claude', 'claude_thread') then raise exception 'Only Claude saves a playtest review.' using errcode = '42501'; end if;
  if p_review is null or public.studio_playtest_review_ok(p_review) is not true then
    raise exception 'The review is not in the spitz-playtest-review/1 shape (state ok with checked findings, or unusable with a reason).' using errcode = '22023'; end if;
  -- one conditional update (no read-then-write race): two saves at once cannot both land
  update public.studio_playtest_runs set review = p_review
   where id = p_run_id and user_id = auth.uid() and status = 'completed' and review is null;
  if found then
    return jsonb_build_object('run_id', p_run_id, 'findings', jsonb_array_length(p_review -> 'findings'), 'state', p_review ->> 'state');
  end if;
  select * into r from public.studio_playtest_runs where id = p_run_id and user_id = auth.uid();
  if not found then raise exception 'No such run' using errcode = 'P0002'; end if;
  if r.status <> 'completed' then raise exception 'Run % did not complete (%), so it has no AI review.', p_run_id, r.status using errcode = '22023'; end if;
  raise exception 'Run % already has its review.', p_run_id using errcode = '22023';
end $$;

-- Kody's Cancel: stops a running run. Only his own sign-in (not a connector, not a worker).
create or replace function public.studio_playtest_cancel(p_run_id bigint)
returns jsonb language plpgsql security definer set search_path = '' as $$
begin
  perform public.studio_human_session();
  update public.studio_playtest_runs set status = 'cancelled', status_detail = 'Cancelled by Kody', finished_at = now()
   where id = p_run_id and user_id = auth.uid() and status = 'running';
  if not found then raise exception 'Run % is not running.', p_run_id using errcode = '22023'; end if;
  return public.studio_playtest_summary(p_run_id);
end $$;

revoke all on function public.studio_playtest_save_review(bigint, jsonb, text), public.studio_playtest_cancel(bigint) from public, anon;
grant execute on function public.studio_playtest_save_review(bigint, jsonb, text), public.studio_playtest_cancel(bigint) to authenticated, service_role;

commit;
