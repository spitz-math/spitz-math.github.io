-- Rev 3: a failure while queueing the wake can never roll back the board post (ChatGPT review seq 11, finding 2).
-- Run: ../drift/zero_test.sh l3_thread_router_send_error.sql
insert into auth.users (id) values ('00000000-0000-0000-0000-00000000000a') on conflict do nothing;
insert into auth.oauth_clients values ('00000000-0000-0000-0000-0000000000c1', 'https://claude.ai/api/mcp/auth_callback', null),
                                      ('00000000-0000-0000-0000-0000000000c2', 'https://chatgpt.com/connector_platform_oauth_redirect', null) on conflict do nothing;
insert into auth.oauth_consents values ('00000000-0000-0000-0000-0000000000c1', '00000000-0000-0000-0000-00000000000a', null),
                                       ('00000000-0000-0000-0000-0000000000c2', '00000000-0000-0000-0000-00000000000a', null);
create or replace function net.http_post(url text, body jsonb default '{}', params jsonb default '{}', headers jsonb default '{}', timeout_milliseconds int default 5000)
returns bigint language plpgsql as $$ begin raise exception 'queue unavailable: secret detail must not be stored' using errcode = '53300'; end $$;
do $$
declare tk uuid; j jsonb; r jsonb;
begin
  perform vault.create_secret('router-token', 'claude_router_token');
  update public.studio_thread_router set enabled = true, routine_id = 'trig_RouterTest0001';
  perform t.as_app('chatgpt');
  j := public.studio_create_task('err-task-0001', 'router-test', 'Send error', 'brief', 'chatgpt_chat', '[]', null, 'text', null, '[]');
  tk := (j->'task'->>'id')::uuid;
  r := public.studio_post_message(tk, 'err-msg-0001', 'note', 'over to Claude', '[]', null, 'claude_thread', (j->'task'->>'version')::int, null);
  perform t.check(not (r ? 'conflict') and (r->'task'->>'turn') = 'claude_thread', 'the board post succeeds while sending fails', r::text);
  perform t.check((select count(*) from public.studio_messages where task_id = tk) = 1 and (select turn from public.studio_tasks where id = tk) = 'claude_thread', 'message and new turn are stored');
  perform t.check((select state || ':' || last_skip || ':' || last_error from public.studio_thread_routes where task_id = tk) = 'queued:error:53300', 'pending row kept with a sanitized reason (SQLSTATE only)');
  perform t.check(not exists (select 1 from public.studio_thread_routes where last_error like '%secret%'), 'no error text stored');
  perform t.check(public.studio_thread_router_tick() = 0, 'tick while the queue is still down: nothing sent, no error raised');
end $$;
-- the queue recovers: the next tick (a new database session, like each pg_cron run) sends it, delivered once
create or replace function net.http_post(url text, body jsonb default '{}', params jsonb default '{}', headers jsonb default '{}', timeout_milliseconds int default 5000)
returns bigint language sql as $$ insert into net.http_request_queue (url, headers, body) values (url, headers, body) returning id $$;
\connect
do $$
declare tk uuid := (select id from public.studio_tasks where request_key = 'err-task-0001'); j jsonb; r jsonb; n int;
begin
  n := public.studio_thread_router_tick();
  perform t.check(n = 1 and (select state from public.studio_thread_routes where task_id = tk) = 'fired', 'recovered on the next tick');
  perform t.as_app('claude'); j := public.studio_claim_thread_route('claude_thread');
  r := public.studio_confirm_thread_route((j->>'route_id')::bigint, tk, (j->>'seq')::int, 'claude_thread');
  perform t.check((r->>'ok')::boolean and j->>'task_id' = tk::text and public.studio_claim_thread_route('claude_thread') is null, 'delivered once after recovery', r::text);
  -- recording itself failing (route table refuses rows) still never blocks the post
  perform set_config('request.jwt.claims', '', false);
  alter table public.studio_thread_routes add constraint t_block check (false) not valid;
  perform t.as_app('chatgpt');
  j := public.studio_create_task('err-task-0002', 'router-test', 'Record error', 'brief', 'claude_thread', '[]', null, 'text', null, '[]');
  perform t.check((j->'task'->>'turn') = 'claude_thread' and not exists (select 1 from public.studio_thread_routes where task_id = (j->'task'->>'id')::uuid),
                  'even a failed record never fails the board post');
  perform set_config('request.jwt.claims', '', false);
end $$;
