-- spitz.dev: hand-offs to Claude survive a usage-limit pause, and one read-only health report. NOT APPLIED.
-- Needs ChatGPT's review and Kody's "push it". Rollback: supabase/rollback/20261223210000_router_outlasts_usage_limit_rollback.sql
--
-- Why: on 2026-12-23 two hand-offs were lost. Claude had reached its usage limit, which lasts up to 5 hours, and the
-- router used all 3 sends within 22 minutes, then gave up for good. Six failed router threads were left behind.
-- 1. The same hand-off is now retried after 10, 10, 30, then every 60 minutes, 12 sends in total (about 9.5 hours).
-- 2. One router run claims up to 8 waiting hand-offs, so one re-wake now covers up to 8 rows that are due together, or
--    nearly due (the last sixth of their wait). A claimed row is never taken back before its full wait: a coordinator may
--    be about to confirm it. That keeps the number of router threads small in a long pause.
-- 3. studio_board_health(): what is stuck, for ChatGPT, Claude threads and Kody's dashboard. Ids, titles, counts and
--    times only, never message text. Reads only. It starts nothing and notifies nobody.
-- Everything else (switch, 6 per hour cap, one claim, one confirm, stale checks) is unchanged.

create or replace function public.studio_thread_route_wait(p_attempts integer)
returns interval language sql immutable set search_path = '' as $$
  select case when p_attempts <= 2 then interval '10 minutes' when p_attempts = 3 then interval '30 minutes' else interval '60 minutes' end;
$$;
revoke all on function public.studio_thread_route_wait(integer) from public, anon, authenticated;

-- Same function as 20261219230000 except the send budget: 3 -> 12.
create or replace function public.studio_thread_route_fire(p_id bigint)
returns bigint language plpgsql volatile security definer set search_path = '' as $$
declare
  r public.studio_thread_routes; cfg public.studio_thread_router; tok text; rid bigint; used integer; dead text; err text;
begin
  begin
    select * into r from public.studio_thread_routes where id = p_id;
    if r.id is null or r.state not in ('queued', 'fired', 'claimed') then return null; end if;
    dead := public.studio_thread_route_dead(r);
    if dead is not null then update public.studio_thread_routes set state = dead where id = p_id; return null; end if;
    if r.attempts >= 12 then
      update public.studio_thread_routes set state = 'expired', claimed_at = null where id = p_id; return null;
    end if;
    select * into cfg from public.studio_thread_router where id = 1;
    if not public.studio_thread_router_on() then
      update public.studio_thread_routes set last_skip = 'off' where id = p_id; return null;
    end if;
    if r.state = 'queued' then
      select count(*) into used from public.studio_thread_routes
       where task_id = r.task_id and fired_at > now() - interval '60 minutes';
      if used >= cfg.max_per_hour then
        update public.studio_thread_routes set last_skip = 'capped' where id = p_id; return null;
      end if;
    end if;
    select btrim(decrypted_secret, E' \t\r\n') into tok from vault.decrypted_secrets where name = 'claude_router_token';
    if tok is null or tok = '' then
      update public.studio_thread_routes set last_skip = 'no_token' where id = p_id; return null;
    end if;
    rid := net.http_post(
      url := 'https://api.anthropic.com/v1/claude_code/routines/' || cfg.routine_id || '/fire',
      headers := jsonb_build_object('Content-Type', 'application/json', 'Authorization', 'Bearer ' || tok, 'anthropic-version', '2023-06-01'),
      body := '{}'::jsonb,
      timeout_milliseconds := 10000);
    -- a re-wake of a claimed row hands it back to the next router run
    update public.studio_thread_routes
       set state = 'fired', last_skip = null, last_error = null, request_id = rid, attempts = attempts + 1, last_attempt_at = now(),
           fired_at = case when r.state = 'queued' then now() else fired_at end, claimed_at = null
     where id = p_id;
    perform public.studio_log_event(r.task_id, null, 'claude_thread', 'wake', 'Wake request sent to the Claude board router', rid);
    return rid;
  exception when others then
    err := sqlstate;
  end;
  begin
    update public.studio_thread_routes set last_skip = 'error', last_error = err where id = p_id;
  exception when others then
    raise warning 'studio thread router: send error not recorded (%)', sqlstate;
  end;
  return null;
end $$;
revoke all on function public.studio_thread_route_fire(bigint) from public, anon, authenticated;

create or replace function public.studio_thread_router_tick()
returns integer language plpgsql volatile security definer set search_path = '' as $$
declare r record; n integer := 0; sent jsonb := '{}'; room jsonb := '{}'; who text; rid bigint;
begin
  if not public.studio_thread_router_on() then return 0; end if;
  update public.studio_thread_routes set state = 'expired' where state = 'queued' and created_at < now() - interval '24 hours';
  for r in select x.*, (x.state = 'queued' or coalesce(x.claimed_at, x.last_attempt_at) < now() - public.studio_thread_route_wait(x.attempts)) as due
             from public.studio_thread_routes x
            where x.state = 'queued'
               or (x.state in ('fired', 'claimed') and coalesce(x.claimed_at, x.last_attempt_at) < now() - public.studio_thread_route_wait(x.attempts))
               or (x.state = 'fired' and x.last_attempt_at < now() - public.studio_thread_route_wait(x.attempts) * 5 / 6)
            order by due desc, x.created_at, x.id
            for update of x skip locked loop
    begin
      who := r.user_id::text;
      -- a router run claims up to 8 fired rows of its account: re-woken rows ride along while there is room
      if r.state <> 'queued' and r.attempts < 12 and coalesce((room ->> who)::integer, 0) > 0
         and public.studio_thread_route_dead((select z from public.studio_thread_routes z where z.id = r.id)) is null then
        update public.studio_thread_routes set state = 'fired', attempts = attempts + 1, last_attempt_at = now(), claimed_at = null,
               last_skip = null, last_error = null, request_id = (sent ->> who)::bigint where id = r.id;
        room := room || jsonb_build_object(who, (room ->> who)::integer - 1);
      elsif r.due then
        rid := public.studio_thread_route_fire(r.id);
        if rid is not null then
          n := n + 1; sent := sent || jsonb_build_object(who, rid); room := room || jsonb_build_object(who, 7);
        end if;
      end if;
    exception when others then
      raise warning 'studio thread router: tick skipped a row (%)', sqlstate;
    end;
  end loop;
  return n;
end $$;
revoke all on function public.studio_thread_router_tick() from public, anon, authenticated;

-- What is stuck on this account's open tasks. Reasons:
--   not_delivered   on Claude's turn, but no thread was told (gave up, never recorded, or still trying after 15 min).
--                   last_claude_post = Claude's newest post on the task: read from there first, it may be answered already
--   no_answer       it was passed on over 3 h ago and Claude has posted nothing since
--   gone_quiet      Claude answered, still has the turn, and has posted nothing for over 24 h
--   waiting_chatgpt on ChatGPT's turn for over 2 h
--   waiting_spitz   on Kody's turn for over 24 h
--   review_loop     4 or more reviews in a row without a pass
-- last_review and review_loop read the first HOLD / REVISE / CHANGES / PASS / CLEAR / APPROVE in capitals in the first
-- 400 characters of a review: a hint, not proof. After a pass, no_answer and gone_quiet often mean parked work.
create or replace function public.studio_board_health()
returns jsonb language sql stable security definer set search_path = '' as $$
  with me as (select auth.uid() uid),
  open_t as (select t.* from public.studio_tasks t, me where t.user_id = me.uid and t.status = 'open'),
  turned as (  -- the post that put the task on this turn AND open, most recently: the later of its last turn change and its
               -- last reopening. Posting again on the same turn does not count. No such post = the task itself.
               -- The board does not store which turn a task was created on. So with no earlier turn change, the first post that
               -- names this turn is taken as the start. Exception: on ChatGPT's turn and never on Claude's (no hand-off row), it
               -- was most likely created there, so its creation is the start.
    select t.id, coalesce(m.seq, 0) seq, coalesce(m.created_at, t.created_at) since
      from open_t t
      left join lateral (select max(seq) filter (where set_turn <> t.turn) away, max(seq) filter (where set_status <> 'open') shut
                           from public.studio_messages where task_id = t.id) o on true
      left join lateral (select greatest(
          coalesce(min(seq) filter (where set_turn = t.turn and seq > o.away
                     or o.away is null and set_turn = t.turn
                        and (t.turn <> 'chatgpt_chat' or exists (select 1 from public.studio_thread_routes x where x.task_id = t.id))), o.away),
          coalesce(min(seq) filter (where set_status = 'open' and seq > o.shut), o.shut)) seq
                           from public.studio_messages where task_id = t.id) e on true
      left join public.studio_messages m on m.task_id = t.id and m.seq = e.seq),
  verdicts as (
    select m.task_id, m.seq, (regexp_match(left(m.body, 400), '\m(HOLD|REVISE|CHANGES|PASS|PASSED|CLEAR|APPROVED?)\M'))[1] in ('HOLD', 'REVISE', 'CHANGES') held
      from public.studio_messages m join open_t t on t.id = m.task_id where m.kind = 'review' and m.set_turn is not null),
  last_v as (select distinct on (task_id) task_id, case when held then 'hold' when not held then 'pass' end v from verdicts order by task_id, seq desc),
  runs as (select v.task_id, count(*) n from verdicts v
            where v.held and v.seq > coalesce((select max(p.seq) from verdicts p where p.task_id = v.task_id and not p.held), -1)
            group by v.task_id),
  mine as (  -- Claude's turn: the newest hand-off (alive = it still belongs to this turn) and Claude's last post since it began.
             -- While the newest row is alive the task has not left since, so that row is the beginning, whatever was posted later.
    select t.id, t.title, b.seq, b.since, r.state, r.attempts, r.relayed_at,
           b.alive, l.seq last_post,
           (select max(m.created_at) from public.studio_messages m where m.task_id = t.id and m.author = 'claude_thread'
              and (m.seq > b.seq or (m.seq = b.seq and m.created_at >= b.since))) posted
      from open_t t join turned u on u.id = t.id
      left join lateral (select x.* from public.studio_thread_routes x where x.task_id = t.id order by x.id desc limit 1) r on true
      cross join lateral (select case when a.alive then r.incoming_seq else u.seq end seq, case when a.alive then r.created_at else u.since end since, a.alive
                            from (select r.id is not null and public.studio_thread_route_dead(r) is null alive) a) b
      left join lateral (select max(seq) seq from public.studio_messages where task_id = t.id and author = 'claude_thread') l on true
     where t.turn = 'claude_thread'),
  found as (
    select 1 rank, 'not_delivered' reason, id, title, seq, since,
           jsonb_build_object('state', case when alive then state else 'not recorded' end, 'sends', case when alive then attempts else 0 end, 'last_claude_post', last_post) extra
      from mine where posted is null and not (alive and state = 'relayed')
        and ((alive and state = 'expired') or since < now() - interval '15 minutes')
    union all
    select 2, 'no_answer', mine.id, title, seq, relayed_at, jsonb_build_object('last_review', v)
      from mine left join last_v on last_v.task_id = mine.id
     where posted is null and alive and state = 'relayed' and relayed_at < now() - interval '3 hours'
    union all
    select 3, 'gone_quiet', mine.id, title, seq, posted, jsonb_build_object('last_review', v)
      from mine left join last_v on last_v.task_id = mine.id where posted < now() - interval '24 hours'
    union all
    select 4, 'waiting_chatgpt', t.id, t.title, u.seq, u.since, '{}' from open_t t join turned u on u.id = t.id
     where t.turn = 'chatgpt_chat' and u.since < now() - interval '2 hours'
    union all
    select 5, 'waiting_spitz', t.id, t.title, u.seq, u.since, '{}' from open_t t join turned u on u.id = t.id
     where t.turn = 'spitz' and u.since < now() - interval '24 hours'
    union all
    select 6, 'review_loop', t.id, t.title, u.seq, u.since, jsonb_build_object('reviews_without_pass', runs.n)
      from open_t t join turned u on u.id = t.id join runs on runs.task_id = t.id where runs.n >= 4)
  select jsonb_build_object('checked_at', now(), 'router_on', public.studio_thread_router_on(), 'open_tasks', (select count(*) from open_t),
    'problems', coalesce((select jsonb_agg(jsonb_build_object('reason', reason, 'task_id', id, 'title', title, 'seq', seq,
        'hours', round(extract(epoch from now() - since)::numeric / 3600, 1)) || extra order by rank, since) from found), '[]'));
$$;
revoke all on function public.studio_board_health() from public, anon;
grant execute on function public.studio_board_health() to authenticated;
