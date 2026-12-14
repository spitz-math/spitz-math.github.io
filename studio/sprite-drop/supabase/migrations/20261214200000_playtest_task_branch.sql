-- Playtest Loop P6 pilot fix 2: a playtest's evidence and fix branch is claude/task-<first 8 of the task id>, the
-- branch name the automated Claude worker already pushes for every other task. Found in the pilot (2026-12-14): the
-- worker's permission check refused pushes to claude/playtest-<8> twice, so no screenshots and no review reached Kody.
begin;

alter table public.studio_playtest_fix_rounds drop constraint if exists studio_playtest_fix_rounds_branch_check;
update public.studio_playtest_fix_rounds set branch = regexp_replace(branch, '^claude/playtest-', 'claude/task-') where branch like 'claude/playtest-%';
alter table public.studio_playtest_fix_rounds add constraint studio_playtest_fix_rounds_branch_check check (branch ~ '^claude/task-[0-9a-f]{8}$');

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
  body := format('Send fixes (round %s of 2): run %s on commit %s. Fix: %s. Branch claude/task-%s, one draft PR, then retest (playbook "Playtest tasks", step 11).',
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
     set pr_url = p_pr_url, test_copy = nullif(trim(p_test_copy), ''), branch = 'claude/task-' || left(p_task_id::text, 8), pr_at = now()
   where task_id = p_task_id and user_id = auth.uid() and round = p_round and pr_url is null
  returning * into f;
  if not found then
    perform 1 from public.studio_playtest_fix_rounds where task_id = p_task_id and user_id = auth.uid() and round = p_round;
    if not found then raise exception 'No fix round % on this playtest.', p_round using errcode = 'P0002'; end if;
    raise exception 'Round % already has its PR.', p_round using errcode = '22023';
  end if;
  return jsonb_build_object('round', f.round, 'branch', f.branch, 'pr_url', f.pr_url, 'test_copy', f.test_copy);
end $$;

commit;
