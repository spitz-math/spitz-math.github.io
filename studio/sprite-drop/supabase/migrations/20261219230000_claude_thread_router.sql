-- spitz.dev: instant wake for Claude PROJECT THREADS (turn 'claude_thread'), Sprite Drop task 0607b7f7. Revision 2.
-- NOT APPLIED. Ships SWITCHED OFF: nothing is sent and nothing can be claimed until the owner sets
-- studio_thread_router.enabled = true and routine_id (studio/router/README.md). Go-live needs ChatGPT's review and
-- Kody's "push it". Rollback: supabase/rollback/20261219230000_claude_thread_router_rollback.sql
--
-- Each hand-off INTO claude_thread becomes one row in studio_thread_routes (task id + incoming message seq).
--   queued  -> waiting for a slot (switched off, no token, or the task already had 6 wakes in the last 60 min)
--   fired   -> the Claude board router was woken for it (counts toward the 6)
--   claimed -> the router took it with studio_claim_thread_route() and posts it for the coordinator (exactly once)
--   superseded / stale / expired -> never delivered (newer hand-off on the same task, task left claude_thread or
--   closed, or queued for more than 24 h)
-- The router can only claim rows the database already fired, so another task's wake can never deliver a capped
-- hand-off. A minute job (studio-thread-router-tick) fires queued rows as soon as a slot opens, with no new board
-- event, and re-wakes the router once or twice if a fired row is not claimed within 10 minutes.
-- Audit rows hold ids, numbers, states and times only. Token = Vault 'claude_router_token' (empty body is sent).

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
  state text not null default 'queued' check (state in ('queued', 'fired', 'claimed', 'superseded', 'stale', 'expired')),
  last_skip text check (last_skip in ('off', 'no_token', 'capped')),
  attempts integer not null default 0,
  request_id bigint,
  created_at timestamptz not null default now(),
  fired_at timestamptz,
  last_attempt_at timestamptz,
  claimed_at timestamptz,
  unique (task_id, incoming_seq)
);
create index if not exists studio_thread_routes_open on public.studio_thread_routes (state, created_at) where state in ('queued', 'fired');
create index if not exists studio_thread_routes_task on public.studio_thread_routes (task_id, fired_at);
alter table public.studio_thread_routes enable row level security;
revoke all on public.studio_thread_routes from anon, authenticated;

-- Still deliverable? Task open, on claude_thread, and this row is the task's newest hand-off.
create or replace function public.studio_thread_route_valid(r public.studio_thread_routes)
returns boolean language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.studio_tasks t where t.id = r.task_id and t.status = 'open' and t.turn = 'claude_thread')
     and not exists (select 1 from public.studio_thread_routes n where n.task_id = r.task_id and n.incoming_seq > r.incoming_seq);
$$;
revoke all on function public.studio_thread_route_valid(public.studio_thread_routes) from public, anon, authenticated;

-- One send attempt for one row (row must be locked by the caller). Returns the pg_net request id or null.
create or replace function public.studio_thread_route_fire(p_id bigint)
returns bigint language plpgsql volatile security definer set search_path = '' as $$
declare
  r public.studio_thread_routes; cfg public.studio_thread_router; tok text; rid bigint; used integer;
begin
  select * into r from public.studio_thread_routes where id = p_id;
  if r.id is null or r.state not in ('queued', 'fired') then return null; end if;
  if not public.studio_thread_route_valid(r) then
    update public.studio_thread_routes set state = case when r.state = 'queued' and exists (
        select 1 from public.studio_thread_routes n where n.task_id = r.task_id and n.incoming_seq > r.incoming_seq) then 'superseded' else 'stale' end
     where id = p_id;
    return null;
  end if;
  select * into cfg from public.studio_thread_router where id = 1;
  if cfg.id is null or not cfg.enabled or cfg.routine_id is null then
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
  update public.studio_thread_routes
     set state = 'fired', last_skip = null, request_id = rid, attempts = attempts + 1, last_attempt_at = now(),
         fired_at = case when r.state = 'queued' then now() else fired_at end
   where id = p_id;
  perform public.studio_log_event(r.task_id, null, 'claude_thread', 'wake', 'Wake request sent to the Claude board router', rid);
  return rid;
end $$;
revoke all on function public.studio_thread_route_fire(bigint) from public, anon, authenticated;

-- Trigger: record a real hand-off INTO claude_thread, retire older open rows for the task, try to send now.
create or replace function public.studio_tasks_route_claude_thread()
returns trigger language plpgsql security definer set search_path = '' as $$
declare in_seq integer; rid bigint;
begin
  if new.turn = 'claude_thread' and new.status = 'open'
     and (tg_op = 'INSERT' or old.turn is distinct from new.turn or old.status is distinct from new.status) then
    select coalesce(max(seq), 0) into in_seq from public.studio_messages where task_id = new.id;
    insert into public.studio_thread_routes (task_id, user_id, incoming_seq, task_version)
    values (new.id, new.user_id, in_seq, new.version)
    on conflict (task_id, incoming_seq) do nothing
    returning id into rid;
    if rid is not null then
      update public.studio_thread_routes set state = 'superseded'
       where task_id = new.id and incoming_seq < in_seq and state in ('queued', 'fired');
      perform public.studio_thread_route_fire(rid);
    end if;
  end if;
  return new;
end $$;
revoke all on function public.studio_tasks_route_claude_thread() from public, anon, authenticated;
drop trigger if exists studio_tasks_route_claude_thread on public.studio_tasks;
create trigger studio_tasks_route_claude_thread after insert or update of turn, status on public.studio_tasks
  for each row execute function public.studio_tasks_route_claude_thread();

-- Every minute: expire, then send queued rows whose slot opened, oldest first; re-wake the router for rows fired
-- but not claimed within 10 minutes (at most 3 attempts in all). Does nothing while switched off.
create or replace function public.studio_thread_router_tick()
returns integer language plpgsql volatile security definer set search_path = '' as $$
declare r record; n integer := 0;
begin
  if not coalesce((select enabled from public.studio_thread_router where id = 1), false) then return 0; end if;
  update public.studio_thread_routes set state = 'expired' where state = 'queued' and created_at < now() - interval '24 hours';
  for r in select id from public.studio_thread_routes
            where state = 'queued' or (state = 'fired' and attempts < 3 and last_attempt_at < now() - interval '10 minutes')
            order by created_at, id
            for update skip locked loop
    if public.studio_thread_route_fire(r.id) is not null then n := n + 1; end if;
  end loop;
  return n;
end $$;
revoke all on function public.studio_thread_router_tick() from public, anon, authenticated;
do $$ begin
  if not exists (select 1 from cron.job where jobname = 'studio-thread-router-tick') then
    perform cron.schedule('studio-thread-router-tick', '* * * * *', 'select public.studio_thread_router_tick()');
  end if;
end $$;

-- The router's only way to learn what to deliver: atomically take the oldest FIRED hand-off of this account,
-- re-checked at claim time. Each row can be claimed once (row lock + state change), so concurrent router runs never
-- get the same hand-off. Claude project threads only (as 'claude_thread' from claude.ai). Returns null when none.
create or replace function public.studio_claim_thread_route(p_as text default null)
returns jsonb language plpgsql volatile security definer set search_path = '' as $$
declare r public.studio_thread_routes; uid uuid := auth.uid();
begin
  if public.studio_current_app() <> 'claude.ai' or public.studio_current_agent(p_as) <> 'claude_thread' then
    raise exception 'Only a Claude project thread (as claude_thread) can claim hand-offs' using errcode = '42501';
  end if;
  if not coalesce((select enabled from public.studio_thread_router where id = 1), false) then return null; end if;
  loop
    select * into r from public.studio_thread_routes
     where user_id = uid and state = 'fired' order by fired_at, id limit 1 for update skip locked;
    if r.id is null then return null; end if;
    if public.studio_thread_route_valid(r) then
      update public.studio_thread_routes set state = 'claimed', claimed_at = now() where id = r.id;
      return jsonb_build_object('task_id', r.task_id, 'seq', r.incoming_seq, 'task_version', r.task_version,
                                'current_version', (select version from public.studio_tasks where id = r.task_id));
    end if;
    update public.studio_thread_routes set state = 'stale' where id = r.id;
  end loop;
end $$;
revoke all on function public.studio_claim_thread_route(text) from public, anon;
grant execute on function public.studio_claim_thread_route(text) to authenticated;
