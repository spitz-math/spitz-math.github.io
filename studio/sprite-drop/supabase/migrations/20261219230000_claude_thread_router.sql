-- spitz.dev: instant wake for Claude PROJECT THREADS (turn 'claude_thread'), Sprite Drop task 0607b7f7.
-- NOT APPLIED. Ships SWITCHED OFF: nothing is sent until the owner sets studio_thread_router.enabled = true and
-- routine_id (see studio/router/README.md). Kody approves go-live with "push it" after ChatGPT's review.
--
-- How it works: when a task's turn CHANGES to claude_thread (or a task is created on claude_thread), fire the
-- Claude "board router" scheduled task through its API. The API always starts a fresh router run, which cannot
-- receive text, so the router finds pending hand-offs itself from the board (studio/router/router_prompt.md) and
-- asks the project coordinator to relay each one to its owner thread.
--
-- Guards (ChatGPT, seq 7): transition only (Claude's own notes, or re-setting claude_thread, never fire);
-- one fire per task + incoming message seq (unique key); turn/status/version re-read under a row lock before
-- firing; at most 3 fires per task per rolling hour; audit rows hold ids, numbers and outcomes only, never
-- message text or secrets. Token = Vault 'claude_router_token' (already stored 2026-12-19 by Kody).

create table if not exists public.studio_thread_router (
  id integer primary key default 1 check (id = 1),
  enabled boolean not null default false,
  routine_id text check (routine_id is null or routine_id ~ '^trig_[A-Za-z0-9]{10,60}$'),
  max_per_hour integer not null default 3 check (max_per_hour between 1 and 10),
  updated_at timestamptz not null default now()
);
insert into public.studio_thread_router (id) values (1) on conflict (id) do nothing;
alter table public.studio_thread_router enable row level security;
revoke all on public.studio_thread_router from anon, authenticated;

create table if not exists public.studio_thread_routes (
  id bigserial primary key,
  task_id uuid not null references public.studio_tasks (id) on delete cascade,
  task_version integer not null,
  incoming_seq integer not null,
  outcome text not null check (outcome in ('sent', 'off', 'no_token', 'capped', 'stale')),
  request_id bigint,
  created_at timestamptz not null default now(),
  unique (task_id, incoming_seq)
);
create index if not exists studio_thread_routes_recent on public.studio_thread_routes (task_id, created_at);
alter table public.studio_thread_routes enable row level security;
revoke all on public.studio_thread_routes from anon, authenticated;

-- Returns the pg_net request id when a wake was sent, else null. Writes one audit row per (task, incoming seq).
create or replace function public.studio_route_claude_thread(p_task_id uuid)
returns bigint
language plpgsql
volatile
security definer
set search_path = ''
as $$
declare
  cfg public.studio_thread_router;
  t public.studio_tasks;
  in_seq integer;
  tok text;
  rid bigint;
  res text;
begin
  -- re-read the task under a lock so two hand-offs on the same task are judged one after the other
  select * into t from public.studio_tasks where id = p_task_id for update;
  if not found then return null; end if;
  select coalesce(max(seq), 0) into in_seq from public.studio_messages where task_id = p_task_id;
  -- already judged this exact hand-off (task + incoming message): never fire twice
  if exists (select 1 from public.studio_thread_routes where task_id = p_task_id and incoming_seq = in_seq) then
    return null;
  end if;
  select * into cfg from public.studio_thread_router where id = 1;
  if t.turn is distinct from 'claude_thread' or t.status is distinct from 'open' then
    res := 'stale';
  elsif cfg.id is null or not cfg.enabled or cfg.routine_id is null then
    res := 'off';
  elsif (select count(*) from public.studio_thread_routes
          where task_id = p_task_id and outcome = 'sent' and created_at > now() - interval '1 hour') >= cfg.max_per_hour then
    res := 'capped';
  else
    select btrim(decrypted_secret, E' \t\r\n') into tok from vault.decrypted_secrets where name = 'claude_router_token';
    if tok is null or tok = '' then
      res := 'no_token';
    else
      rid := net.http_post(
        url := 'https://api.anthropic.com/v1/claude_code/routines/' || cfg.routine_id || '/fire',
        headers := jsonb_build_object('Content-Type', 'application/json', 'Authorization', 'Bearer ' || tok,
                                      'anthropic-version', '2023-06-01'),
        body := '{}'::jsonb,
        timeout_milliseconds := 10000);
      res := 'sent';
    end if;
  end if;
  insert into public.studio_thread_routes (task_id, task_version, incoming_seq, outcome, request_id)
  values (p_task_id, t.version, in_seq, res, rid)
  on conflict (task_id, incoming_seq) do nothing;
  if res = 'sent' then
    perform public.studio_log_event(p_task_id, null, 'claude_thread', 'wake', 'Wake request sent to the Claude board router', rid);
  end if;
  return rid;
end;
$$;
revoke all on function public.studio_route_claude_thread(uuid) from public, anon, authenticated;

create or replace function public.studio_tasks_route_claude_thread()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if new.turn = 'claude_thread' and new.status = 'open'
     and (tg_op = 'INSERT' or old.turn is distinct from new.turn or old.status is distinct from new.status) then
    perform public.studio_route_claude_thread(new.id);
  end if;
  return new;
end;
$$;
revoke all on function public.studio_tasks_route_claude_thread() from public, anon, authenticated;

drop trigger if exists studio_tasks_route_claude_thread on public.studio_tasks;
create trigger studio_tasks_route_claude_thread after insert or update of turn, status on public.studio_tasks
  for each row execute function public.studio_tasks_route_claude_thread();
