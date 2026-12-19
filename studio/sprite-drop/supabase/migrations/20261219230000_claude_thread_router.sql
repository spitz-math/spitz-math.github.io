-- spitz.dev: instant wake for Claude PROJECT THREADS (turn 'claude_thread'), Sprite Drop task 0607b7f7. Revision 4.
-- NOT APPLIED. Ships SWITCHED OFF: nothing is sent, claimed or confirmed until the owner sets
-- studio_thread_router.enabled = true and routine_id (studio/router/README.md). Go-live needs ChatGPT's review and
-- Kody's "push it". Rollback: supabase/rollback/20261219230000_claude_thread_router_rollback.sql
--
-- Each real hand-off INTO claude_thread (insert on it, or a turn/status change into claude_thread + open) is one row
-- in studio_thread_routes. Its id is the exact transition; the newest row of a task is its only live hand-off.
--   queued  -> waiting for a slot (switched off, no token, send error, or 6 wakes for this task in the last 60 min)
--   fired   -> the Claude board router was woken for it (uses one of the 6 slots)
--   claimed -> a router run took it (studio_claim_thread_route) and posts it for the coordinator
--   relayed -> the coordinator confirmed it (studio_confirm_thread_route) right before messaging the owner thread
--   superseded / stale / expired -> never delivered (newer hand-off on the task; task closed or off claude_thread, or
--   it left claude_thread after this hand-off; queued more than 24 h or used its 3 sends)
-- Router and coordinator only ever see rows the database fired, and every step re-checks: switched on, task open on
-- claude_thread, row is still the task's newest hand-off. Notes never change any of that.
-- A minute job (studio-thread-router-tick) sends queued rows when a slot opens, and wakes the router again (no new
-- slot) for a row fired or claimed but not relayed within 10 min. Every row has ONE budget of 3 sends in total
-- (first send, re-wakes, and sends after being handed back while switched off); then it is expired.
-- Leaving claude_thread (turn away, or status not open) ends every pending hand-off of the task twice over: the
-- trigger marks them stale, and studio_thread_route_dead also sees the later board message that moved the task, so
-- an old claim can never be confirmed even if recording the exit or the return failed.
-- Sending can never undo the board post: the whole dispatch (row read, switch, cap, Vault lookup, queueing) runs
-- inside an exception block; any error leaves the row as it was with a sanitized reason (SQLSTATE only), and the
-- tick retries it. Audit rows hold ids, numbers, states and times only.

create table if not exists public.studio_thread_router (
  id integer primary key default 1 check (id = 1),
  enabled boolean not null default false,
  routine_id text check (routine_id is null or routine_id ~ '^trig_[A-Za-z0-9]{10,60}$'),
  max_per_hour integer not null default 6 check (max_per_hour between 1 and 12),
  updated_at timestamptz not null default now()
);
insert into public.studio_thread_router (id) values (1) on conflict (id) do nothing;
alter table public.studio_thread_router enable row level security;
revoke all on public.studio_thread_router from anon, authenticated;

create table if not exists public.studio_thread_routes (
  id bigserial primary key,
  task_id uuid not null references public.studio_tasks (id) on delete cascade,
  user_id uuid not null,
  incoming_seq integer not null,
  task_version integer not null,
  state text not null default 'queued'
    check (state in ('queued', 'fired', 'claimed', 'relayed', 'superseded', 'stale', 'expired')),
  last_skip text check (last_skip in ('off', 'no_token', 'capped', 'error')),
  last_error text check (last_error is null or last_error ~ '^[0-9A-Z]{5}$'),
  attempts integer not null default 0,
  request_id bigint,
  created_at timestamptz not null default now(),
  fired_at timestamptz,
  last_attempt_at timestamptz,
  claimed_at timestamptz,
  relayed_at timestamptz
);
create index if not exists studio_thread_routes_open on public.studio_thread_routes (state, created_at) where state in ('queued', 'fired', 'claimed');
create index if not exists studio_thread_routes_task on public.studio_thread_routes (task_id, id);
alter table public.studio_thread_routes enable row level security;
revoke all on public.studio_thread_routes from anon, authenticated;

create or replace function public.studio_thread_router_on()
returns boolean language sql stable security definer set search_path = '' as $$
  select coalesce((select enabled and routine_id is not null from public.studio_thread_router where id = 1), false);
$$;
revoke all on function public.studio_thread_router_on() from public, anon, authenticated;

-- Why a row can no longer be delivered: null = still deliverable, else 'superseded' or 'stale'.
create or replace function public.studio_thread_route_dead(r public.studio_thread_routes)
returns text language sql stable security definer set search_path = '' as $$
  select case
    when exists (select 1 from public.studio_thread_routes n where n.task_id = r.task_id and n.id > r.id) then 'superseded'
    when not exists (select 1 from public.studio_tasks t where t.id = r.task_id and t.status = 'open' and t.turn = 'claude_thread') then 'stale'
    -- independent evidence: a later board message moved the task off claude_thread or out of open (left and came
    -- back), even if no route row recorded the exit or the return
    when exists (select 1 from public.studio_messages m
                  where m.task_id = r.task_id and m.seq > r.incoming_seq
                    and ((m.set_turn is not null and m.set_turn <> 'claude_thread')
                      or (m.set_status is not null and m.set_status <> 'open'))) then 'stale'
  end;
$$;
revoke all on function public.studio_thread_route_dead(public.studio_thread_routes) from public, anon, authenticated;

-- One send attempt for one row. Returns the pg_net request id or null. Never raises: the complete dispatch path
-- (row read, switch, cap, Vault lookup, pg_net queueing, audit) is one exception block. On any error everything it
-- did is undone, the row keeps its state, and gets last_skip 'error' + SQLSTATE for the next tick to retry.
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
    if r.attempts >= 3 then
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

-- Trigger: record the hand-off and try to send it. Nothing in here can fail the board post that caused it.
create or replace function public.studio_tasks_route_claude_thread()
returns trigger language plpgsql security definer set search_path = '' as $$
declare in_seq integer; rid bigint;
begin
  -- leaving claude_thread (turn away, or no longer open): end its pending hand-offs, in their own block
  if tg_op = 'UPDATE' and old.turn = 'claude_thread' and old.status = 'open'
     and (new.turn is distinct from 'claude_thread' or new.status is distinct from 'open') then
    begin
      update public.studio_thread_routes set state = 'stale', claimed_at = null
       where task_id = new.id and state in ('queued', 'fired', 'claimed');
    exception when others then
      raise warning 'studio thread router: exit not recorded (%)', sqlstate;
    end;
  end if;
  if new.turn = 'claude_thread' and new.status = 'open'
     and (tg_op = 'INSERT' or old.turn is distinct from new.turn or old.status is distinct from new.status) then
    begin
      select coalesce(max(seq), 0) into in_seq from public.studio_messages where task_id = new.id;
      insert into public.studio_thread_routes (task_id, user_id, incoming_seq, task_version)
      values (new.id, new.user_id, in_seq, new.version) returning id into rid;
      update public.studio_thread_routes set state = 'superseded'
       where task_id = new.id and id < rid and state in ('queued', 'fired', 'claimed');
    exception when others then
      raise warning 'studio thread router: hand-off not recorded (%)', sqlstate;
      return new;
    end;
    begin
      perform public.studio_thread_route_fire(rid);
    exception when others then
      raise warning 'studio thread router: send not attempted (%)', sqlstate;
    end;
  end if;
  return new;
end $$;
revoke all on function public.studio_tasks_route_claude_thread() from public, anon, authenticated;
drop trigger if exists studio_tasks_route_claude_thread on public.studio_tasks;
create trigger studio_tasks_route_claude_thread after insert or update of turn, status on public.studio_tasks
  for each row execute function public.studio_tasks_route_claude_thread();

-- Every minute (idle while switched off): expire queued rows older than 24 h, send queued rows whose slot opened
-- (oldest first), and re-wake the router for rows fired or claimed but not relayed within 10 min. A row that has
-- used its 3 sends is expired (fire does that), whatever state it is in.
create or replace function public.studio_thread_router_tick()
returns integer language plpgsql volatile security definer set search_path = '' as $$
declare r record; n integer := 0;
begin
  if not public.studio_thread_router_on() then return 0; end if;
  update public.studio_thread_routes set state = 'expired' where state = 'queued' and created_at < now() - interval '24 hours';
  for r in select id from public.studio_thread_routes
            where state = 'queued'
               or (state in ('fired', 'claimed') and coalesce(claimed_at, last_attempt_at) < now() - interval '10 minutes')
            order by created_at, id
            for update skip locked loop
    begin
      if public.studio_thread_route_fire(r.id) is not null then n := n + 1; end if;
    exception when others then
      raise warning 'studio thread router: tick skipped a row (%)', sqlstate;
    end;
  end loop;
  return n;
end $$;
revoke all on function public.studio_thread_router_tick() from public, anon, authenticated;
do $$ begin
  if not exists (select 1 from cron.job where jobname = 'studio-thread-router-tick') then
    perform cron.schedule('studio-thread-router-tick', '* * * * *', 'select public.studio_thread_router_tick()');
  end if;
end $$;

create or replace function public.studio_thread_route_caller(p_as text)
returns void language plpgsql stable security definer set search_path = '' as $$
begin
  if public.studio_current_app() <> 'claude.ai' or public.studio_current_agent(p_as) <> 'claude_thread' then
    raise exception 'Only a Claude project thread (as claude_thread) can take hand-offs' using errcode = '42501';
  end if;
end $$;
revoke all on function public.studio_thread_route_caller(text) from public, anon, authenticated;

-- Router: atomically take the oldest FIRED hand-off of this account (re-checked). Each row can be claimed once.
create or replace function public.studio_claim_thread_route(p_as text default null)
returns jsonb language plpgsql volatile security definer set search_path = '' as $$
declare r public.studio_thread_routes; uid uuid := auth.uid(); dead text;
begin
  perform public.studio_thread_route_caller(p_as);
  if not public.studio_thread_router_on() then return null; end if;
  loop
    select * into r from public.studio_thread_routes
     where user_id = uid and state = 'fired' order by fired_at, id limit 1 for update skip locked;
    if r.id is null then return null; end if;
    dead := public.studio_thread_route_dead(r);
    if dead is null then
      update public.studio_thread_routes set state = 'claimed', claimed_at = now() where id = r.id;
      return jsonb_build_object('route_id', r.id, 'task_id', r.task_id, 'seq', r.incoming_seq);
    end if;
    update public.studio_thread_routes set state = dead where id = r.id;
  end loop;
end $$;
revoke all on function public.studio_claim_thread_route(text) from public, anon;
grant execute on function public.studio_claim_thread_route(text) to authenticated;

-- Coordinator: call right before messaging the owner thread. Exactly one caller ever gets ok = true for a route.
-- Rejects anything not claimed, superseded (any newer hand-off: leave/re-enter, close/reopen), stale, or a
-- mismatched task/seq. While switched off it hands the row back to the queue (delivered later, re-checked again).
create or replace function public.studio_confirm_thread_route(p_route_id bigint, p_task_id uuid, p_seq integer, p_as text default null)
returns jsonb language plpgsql volatile security definer set search_path = '' as $$
declare r public.studio_thread_routes; dead text;
begin
  perform public.studio_thread_route_caller(p_as);
  select * into r from public.studio_thread_routes where id = p_route_id and user_id = auth.uid() for update;
  if r.id is null or r.task_id <> p_task_id or r.incoming_seq <> p_seq then
    return jsonb_build_object('ok', false, 'reason', 'unknown');
  end if;
  if r.state <> 'claimed' then return jsonb_build_object('ok', false, 'reason', r.state); end if;
  dead := public.studio_thread_route_dead(r);
  if dead is not null then
    update public.studio_thread_routes set state = dead where id = r.id;
    return jsonb_build_object('ok', false, 'reason', dead);
  end if;
  if not public.studio_thread_router_on() then
    update public.studio_thread_routes set state = 'queued', last_skip = 'off', claimed_at = null where id = r.id;
    return jsonb_build_object('ok', false, 'reason', 'off');
  end if;
  update public.studio_thread_routes set state = 'relayed', relayed_at = now() where id = r.id;
  return jsonb_build_object('ok', true, 'task_id', r.task_id, 'seq', r.incoming_seq);
end $$;
revoke all on function public.studio_confirm_thread_route(bigint, uuid, integer, text) from public, anon;
grant execute on function public.studio_confirm_thread_route(bigint, uuid, integer, text) to authenticated;
