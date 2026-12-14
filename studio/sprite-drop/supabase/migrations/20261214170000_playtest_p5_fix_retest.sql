-- spitz.dev Playtest Loop P5 (2026-12-14, NOT applied until Kody's "push"): Send fixes, one branch + draft PR per
-- playtest, auto retest, and the limits from the spec's "Safety and limits" table.
-- Spec: https://claude.ai/artifact/G7b7Kx2PKsUS9fMGSsuPWS ("Fix and retest", "Safety and limits").
--   * studio_playtest_fix_rounds: one row per "Send fixes" (at most 2 per playtest). Kody's page writes it through
--     studio_playtest_send_fixes (his own sign-in only); Claude adds the branch, draft PR and test copy with
--     studio_playtest_record_fix_pr. Nothing here merges or deploys.
--   * Limits on new runs (trigger): at most 3 retests per playtest, at most 3 playtests started a day.
--   * studio_playtest_review_budget: the month's OpenAI spend against the cap; the playbook skips the AI review at 80%.
-- Rollback: supabase/rollback/20261214170000_playtest_p5_fix_retest_rollback.sql
begin;

create table if not exists public.studio_playtest_fix_rounds (
  id bigserial primary key,
  task_id uuid not null references public.studio_tasks(id) on delete cascade,
  user_id uuid not null references auth.users(id),
  round integer not null check (round between 1 and 2),
  run_id bigint not null references public.studio_playtest_runs(id),
  commit_sha text not null check (commit_sha ~ '^[0-9a-f]{40}$'),
  fingerprints text[] not null check (cardinality(fingerprints) between 1 and 30),
  decision_ids bigint[] not null check (cardinality(decision_ids) between 1 and 30),   -- the exact Fix rows sent; never sent twice
  branch text check (branch ~ '^claude/playtest-[0-9a-f]{8}$'),
  pr_url text check (pr_url ~ '^https://github\.com/spitz-math/spitz-math\.github\.io/pull/[0-9]{1,6}$'),
  test_copy text check (length(test_copy) between 3 and 300 and test_copy !~ '\.\.'),
  sent_at timestamptz not null default now(),
  pr_at timestamptz,
  unique (task_id, round),
  check ((pr_url is null) = (pr_at is null))
);
alter table public.studio_playtest_fix_rounds enable row level security;
drop policy if exists studio_playtest_fix_rounds_owner_read on public.studio_playtest_fix_rounds;
create policy studio_playtest_fix_rounds_owner_read on public.studio_playtest_fix_rounds for select to authenticated using (user_id = auth.uid());
revoke insert, update, delete, truncate on public.studio_playtest_fix_rounds from anon, authenticated, service_role;
grant select on public.studio_playtest_fix_rounds to authenticated;

-- Kody's "Send fixes": the findings he tapped Fix on in the newest completed run of this playtest (not sent before) go
-- to Claude as one round. Only his own sign-in. At most 2 rounds; not while Claude still holds the task.
create or replace function public.studio_playtest_send_fixes(p_task_id uuid)
returns jsonb language plpgsql security definer set search_path = '' as $$
declare t record; r record; n integer; fps text[]; ids bigint[]; res jsonb; body text;
begin
  perform public.studio_human_session();
  select * into t from public.studio_tasks where id = p_task_id and user_id = auth.uid() for update;
  if not found then raise exception 'No such task' using errcode = 'P0002'; end if;
  if t.job_type is distinct from 'playtest' then raise exception 'Task % is not a playtest task.', p_task_id using errcode = '22023'; end if;
  if t.status <> 'open' then raise exception 'This playtest was cancelled or is finished.' using errcode = '22023'; end if;
  if t.turn in ('claude', 'claude_thread') then raise exception 'Claude is still working on this playtest. Send fixes once it hands it back.' using errcode = '22023'; end if;
  select count(*) into n from public.studio_playtest_fix_rounds where task_id = p_task_id;
  if n >= 2 then raise exception 'This playtest already had 2 fix rounds. Start a new playtest for more fixes.' using errcode = '22023'; end if;
  -- fixes come from the newest completed run: that is the build Claude fixes and the retest compares against
  select * into r from public.studio_playtest_runs where task_id = p_task_id and status = 'completed' order by started_at desc, id desc limit 1;
  if not found then raise exception 'No completed run on this playtest, so there is nothing to fix yet.' using errcode = '22023'; end if;
  -- his NEWEST decision per finding (any playtest of this game) must be Fix, made on THIS run, and not sent before
  select array_agg(x.fingerprint order by x.fingerprint), array_agg(x.id order by x.fingerprint) into fps, ids
    from (select distinct on (d.fingerprint) d.id, d.fingerprint, d.decision, d.run_id
            from public.studio_playtest_decisions d
           where d.user_id = auth.uid() and d.game = r.game
           order by d.fingerprint, d.decided_at desc, d.id desc) x
   where x.decision = 'fix'
     and x.run_id = r.id
     and not exists (select 1 from public.studio_playtest_fix_rounds f where f.task_id = p_task_id and x.id = any(f.decision_ids));
  if fps is null then raise exception 'Tap Fix on at least one finding first.' using errcode = '22023'; end if;
  if cardinality(fps) > 30 then raise exception 'Send at most 30 fixes in one round.' using errcode = '22023'; end if;
  insert into public.studio_playtest_fix_rounds (task_id, user_id, round, run_id, commit_sha, fingerprints, decision_ids)
  values (p_task_id, auth.uid(), n + 1, r.id, r.commit_sha, fps, ids);
  body := format('Send fixes (round %s of 2): run %s on commit %s. Fix: %s. Branch claude/playtest-%s, one draft PR, then retest (playbook "Playtest tasks", step 11).',
                 n + 1, r.id, left(r.commit_sha, 7), array_to_string(fps, ', '), left(p_task_id::text, 8));
  res := public.studio_post_message(p_task_id, format('kody-sendfixes-%s-%s', p_task_id, n + 1), 'decision', body, '[]'::jsonb, null, 'claude', t.version);
  if coalesce((res ->> 'conflict')::boolean, false) then raise exception 'The playtest changed while sending. Refresh and try again.' using errcode = '40001'; end if;
  return jsonb_build_object('round', n + 1, 'run_id', r.id, 'commit_sha', r.commit_sha, 'fingerprints', to_jsonb(fps));
end $$;

-- Claude records the branch, draft PR and test copy of a round (once per round; the PR is reused in round 2).
create or replace function public.studio_playtest_record_fix_pr(p_task_id uuid, p_round integer, p_pr_url text,
  p_test_copy text default null, p_as text default null)
returns jsonb language plpgsql security definer set search_path = '' as $$
declare me text := public.studio_resolve_author(p_as); f record; first text;
begin
  if me is null or me not in ('claude', 'claude_thread') then raise exception 'Only Claude records a fix PR.' using errcode = '42501'; end if;
  -- one recorder at a time per playtest (row locks on all its rounds), so rounds 1 and 2 cannot record different PRs
  perform 1 from public.studio_playtest_fix_rounds where task_id = p_task_id and user_id = auth.uid() order by round for update;
  if p_round > 1 then
    select pr_url into first from public.studio_playtest_fix_rounds where task_id = p_task_id and user_id = auth.uid() and round = 1;
    if first is null then raise exception 'Record round 1''s draft PR first.' using errcode = '22023'; end if;
    if first <> p_pr_url then raise exception 'Round % must reuse the draft PR of round 1 (%).', p_round, first using errcode = '22023'; end if;
  end if;
  update public.studio_playtest_fix_rounds
     set pr_url = p_pr_url, test_copy = nullif(trim(p_test_copy), ''), branch = 'claude/playtest-' || left(p_task_id::text, 8), pr_at = now()
   where task_id = p_task_id and user_id = auth.uid() and round = p_round and pr_url is null
  returning * into f;
  if not found then
    perform 1 from public.studio_playtest_fix_rounds where task_id = p_task_id and user_id = auth.uid() and round = p_round;
    if not found then raise exception 'No fix round % on this playtest.', p_round using errcode = 'P0002'; end if;
    raise exception 'Round % already has its PR.', p_round using errcode = '22023';
  end if;
  return jsonb_build_object('round', f.round, 'branch', f.branch, 'pr_url', f.pr_url, 'test_copy', f.test_copy);
end $$;

-- Limits on new runs (spec "Safety and limits"): 3 retests per playtest; 3 playtests started per day (Central time).
create or replace function public.studio_playtest_runs_limits()
returns trigger language plpgsql security definer set search_path = '' as $$
declare n integer; day_start timestamptz := date_trunc('day', now() at time zone 'America/Chicago') at time zone 'America/Chicago';
begin
  -- one admission at a time per owner, so two starts at once cannot both slip under a limit
  perform pg_advisory_xact_lock(hashtextextended('studio_playtest_runs_limits:' || new.user_id::text, 0));
  if new.kind = 'retest' then
    select count(*) into n from public.studio_playtest_runs where task_id = new.task_id and kind = 'retest';
    if n >= 3 then raise exception 'This playtest already had 3 retests. Ask Kody before testing again.' using errcode = '22023'; end if;
  end if;
  if not exists (select 1 from public.studio_playtest_runs where task_id = new.task_id) then
    -- playtests whose FIRST run started today (Central): a retest of an older playtest does not use a slot
    select count(*) into n from (select task_id from public.studio_playtest_runs where user_id = new.user_id
                                   group by task_id having min(started_at) >= day_start) x;
    if n >= 3 then raise exception 'Three playtests were started today already (the daily limit). Try again tomorrow or ask Kody to raise it.' using errcode = '22023'; end if;
  end if;
  return new;
end $$;
drop trigger if exists studio_playtest_runs_limits on public.studio_playtest_runs;
create trigger studio_playtest_runs_limits before insert on public.studio_playtest_runs
  for each row execute function public.studio_playtest_runs_limits();

-- The month's estimated OpenAI spend (the same sum as the API worker's cap check: all runs since the 1st, UTC).
-- ok = under 80% of the cap. Only numbers come back, no task data.
create or replace function public.studio_playtest_review_budget()
returns jsonb language sql stable security definer set search_path = '' as $$
  select jsonb_build_object('spent_usd', round(s.usd, 4), 'limit_usd', st.monthly_limit_usd,
         'ok', s.usd < 0.8 * st.monthly_limit_usd, 'month_start', s.m)
    from public.studio_worker_settings st,
         lateral (select date_trunc('month', now() at time zone 'UTC') at time zone 'UTC' as m) mm,
         lateral (select mm.m, coalesce(sum(w.est_cost_usd), 0) as usd from public.studio_worker_runs w
                   where w.created_at >= mm.m) s
   where st.id = 1 $$;

revoke all on function public.studio_playtest_send_fixes(uuid), public.studio_playtest_record_fix_pr(uuid, integer, text, text, text),
  public.studio_playtest_review_budget(), public.studio_playtest_runs_limits() from public, anon;
grant execute on function public.studio_playtest_send_fixes(uuid), public.studio_playtest_record_fix_pr(uuid, integer, text, text, text),
  public.studio_playtest_review_budget() to authenticated, service_role;

commit;
