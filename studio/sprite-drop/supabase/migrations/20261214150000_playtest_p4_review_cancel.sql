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
create or replace function public.studio_playtest_review_ok(p jsonb)
returns boolean language sql immutable set search_path = '' as $$
  select p is null or (
    jsonb_typeof(p) = 'object'
    and p ->> 'format' = 'spitz-playtest-review/1'
    and p ->> 'state' in ('ok', 'unusable')
    and jsonb_typeof(coalesce(p -> 'findings', 'null')) = 'array'
    and jsonb_array_length(p -> 'findings') <= 30
    and (p ->> 'state' = 'ok' or (jsonb_array_length(p -> 'findings') = 0 and length(coalesce(p ->> 'reason', '')) between 3 and 500))
    and (p ->> 'subtask_id' is null or p ->> 'subtask_id' ~ '^[0-9a-f-]{36}$')
    and not exists (
      select 1 from jsonb_array_elements(p -> 'findings') f
       where jsonb_typeof(f) <> 'object'
          or coalesce(f ->> 'fingerprint', '') !~ '^(r:[a-z0-9][a-z0-9-]{0,79}|ai:[a-z0-9]+(-[a-z0-9]+){0,7})$'
          or coalesce(f ->> 'verdict', '') not in ('ok', 'concern', 'cannot_tell')
          or coalesce(f ->> 'severity', '') not in ('none', 'low', 'medium', 'high')
          or coalesce(f ->> 'confidence', '') not in ('low', 'medium', 'high')
          or (f ->> 'verdict' = 'concern') = (f ->> 'severity' = 'none')
          or (f -> 'evidence' is not null and jsonb_typeof(f -> 'evidence') not in ('string', 'null'))
          or length(coalesce(f ->> 'note', '')) not between 3 and 400)
    and (select count(*) = count(distinct f ->> 'fingerprint') from jsonb_array_elements(p -> 'findings') f)) $$;
alter table public.studio_playtest_runs drop constraint if exists studio_playtest_runs_review_shape;
alter table public.studio_playtest_runs add constraint studio_playtest_runs_review_shape
  check (public.studio_playtest_review_ok(review) and (review is null or status = 'completed'));

-- Claude saves the checked review once. A run that did not complete never gets one (no review was requested).
create or replace function public.studio_playtest_save_review(p_run_id bigint, p_review jsonb, p_as text default null)
returns jsonb language plpgsql security definer set search_path = '' as $$
declare me text := public.studio_resolve_author(p_as); r record;
begin
  if me not in ('claude', 'claude_thread') then raise exception 'Only Claude saves a playtest review.' using errcode = '42501'; end if;
  select * into r from public.studio_playtest_runs where id = p_run_id and user_id = auth.uid();
  if not found then raise exception 'No such run' using errcode = 'P0002'; end if;
  if r.status <> 'completed' then raise exception 'Run % did not complete (%), so it has no AI review.', p_run_id, r.status using errcode = '22023'; end if;
  if r.review is not null then raise exception 'Run % already has its review.', p_run_id using errcode = '22023'; end if;
  if p_review is null or not public.studio_playtest_review_ok(p_review) then
    raise exception 'The review is not in the spitz-playtest-review/1 shape (state ok with checked findings, or unusable with a reason).' using errcode = '22023'; end if;
  update public.studio_playtest_runs set review = p_review where id = p_run_id;
  return jsonb_build_object('run_id', p_run_id, 'findings', jsonb_array_length(p_review -> 'findings'), 'state', p_review ->> 'state');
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
