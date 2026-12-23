-- Rev 4 (ChatGPT review seq 13): Vault lookup failure, a failed exit/return record cannot revive an old claim,
-- one retry budget per row. Run: ../drift/zero_test.sh l3_thread_router_rev4.sql
insert into auth.users (id) values ('00000000-0000-0000-0000-00000000000a') on conflict do nothing;
insert into auth.oauth_clients values ('00000000-0000-0000-0000-0000000000c1', 'https://claude.ai/api/mcp/auth_callback', null),
                                      ('00000000-0000-0000-0000-0000000000c2', 'https://chatgpt.com/connector_platform_oauth_redirect', null) on conflict do nothing;
insert into auth.oauth_consents values ('00000000-0000-0000-0000-0000000000c1', '00000000-0000-0000-0000-00000000000a', null),
                                       ('00000000-0000-0000-0000-0000000000c2', '00000000-0000-0000-0000-00000000000a', null);
select vault.create_secret('router-token', 'claude_router_token');
update public.studio_thread_router set enabled = true, routine_id = 'trig_RouterTest0001';
-- 1. the Vault read itself raises (SQLSTATE 58000)
create function vault.t_boom() returns text language plpgsql as $$ begin raise exception 'vault down: secret detail' using errcode = '58000'; end $$;
create or replace view vault.decrypted_secrets as select id, name, vault.t_boom() as decrypted_secret, description from vault.secrets;
do $$
declare j jsonb; r jsonb; tk uuid; tk2 uuid; n int;
begin
  perform t.as_app('chatgpt');
  j := public.studio_create_task('v4-task-0001', 'router-test', 'Vault error', 'brief', 'chatgpt_chat', '[]', null, 'text', null, '[]');
  tk := (j->'task'->>'id')::uuid;
  r := public.studio_post_message(tk, 'v4-msg-0001', 'note', 'over to Claude', '[]', null, 'claude_thread', (j->'task'->>'version')::int, null);
  perform t.check(not (r ? 'conflict') and (r->'task'->>'turn') = 'claude_thread', 'board post succeeds while the Vault read fails', r::text);
  perform t.check((select count(*) from public.studio_messages where task_id = tk) = 1, 'message stored');
  perform t.check((select state || ':' || last_skip || ':' || last_error from public.studio_thread_routes where task_id = tk) = 'queued:error:58000', 'pending row kept, SQLSTATE only');
  j := public.studio_create_task('v4-task-0002', 'router-test', 'Vault error 2', 'brief', 'claude_thread', '[]', null, 'text', null, '[]');
  tk2 := (j->'task'->>'id')::uuid;
  perform t.check((select state || ':' || last_error from public.studio_thread_routes where task_id = tk2) = 'queued:58000', 'create on claude_thread also survives');
  perform set_config('request.jwt.claims', '', false);
  update public.studio_thread_routes set created_at = now() - interval '25 hours' where task_id = tk2;
  n := public.studio_thread_router_tick();
  perform t.check(n = 0, 'tick during the failure raises nothing');
  perform t.check((select state from public.studio_thread_routes where task_id = tk) = 'queued'
              and (select state from public.studio_thread_routes where task_id = tk2) = 'expired', 'tick keeps the other row queued and still does its other work');
  perform t.check(not exists (select 1 from public.studio_thread_routes where last_error like '%secret%'), 'no error text stored');
end $$;
create or replace view vault.decrypted_secrets as select id, name, secret as decrypted_secret, description from vault.secrets;
\connect
do $$
declare tk uuid := (select id from public.studio_tasks where request_key = 'v4-task-0001'); n int; c jsonb; r jsonb;
begin
  n := public.studio_thread_router_tick();
  perform t.check(n = 1 and (select state from public.studio_thread_routes where task_id = tk) = 'fired', 'Vault back: next tick sends it');
  perform t.as_app('claude'); c := public.studio_claim_thread_route('claude_thread');
  r := public.studio_confirm_thread_route((c->>'route_id')::bigint, tk, (c->>'seq')::int, 'claude_thread');
  perform t.check((r->>'ok')::boolean, 'and it is delivered once', r::text);
  perform set_config('request.jwt.claims', '', false);
end $$;
-- 2. a failed exit and/or return record can never revive an older claim
do $$
declare j jsonb; c jsonb; r jsonb; tk uuid; v int;
begin
  perform t.as_app('chatgpt');
  -- 2a ChatGPT's repro: only the return insert fails
  j := public.studio_create_task('v4-task-0003', 'router-test', 'Revive', 'brief', 'claude_thread', '[]', null, 'text', null, '[]');
  tk := (j->'task'->>'id')::uuid; v := (j->'task'->>'version')::int;
  perform t.as_app('claude'); c := public.studio_claim_thread_route('claude_thread');
  perform t.check(c->>'task_id' = tk::text, 'claimed', c::text);
  r := public.studio_post_message(tk, 'v4-msg-0003', 'note', 'away', '[]', null, 'chatgpt_chat', v, 'claude_thread'); v := (r->'task'->>'version')::int;
  perform t.check((select state from public.studio_thread_routes where id = (c->>'route_id')::bigint) = 'stale', 'leaving claude_thread ends the pending claim');
  perform set_config('request.jwt.claims', '', false);
  alter table public.studio_thread_routes add constraint t_block check (false) not valid;
  perform t.as_app('chatgpt');
  r := public.studio_post_message(tk, 'v4-msg-0004', 'note', 'back', '[]', null, 'claude_thread', v, null); v := (r->'task'->>'version')::int;
  perform t.check((r->'task'->>'turn') = 'claude_thread', 'return commits although its record failed');
  perform set_config('request.jwt.claims', '', false);
  alter table public.studio_thread_routes drop constraint t_block;
  perform t.as_app('claude');
  r := public.studio_confirm_thread_route((c->>'route_id')::bigint, tk, (c->>'seq')::int, 'claude_thread');
  perform t.check(not (r->>'ok')::boolean, 'old claim is not confirmed', r::text);
  -- 2b both the exit AND the return records fail: the board message is independent evidence
  perform t.as_app('chatgpt');
  j := public.studio_create_task('v4-task-0005', 'router-test', 'Revive 2', 'brief', 'claude_thread', '[]', null, 'text', null, '[]');
  tk := (j->'task'->>'id')::uuid; v := (j->'task'->>'version')::int;
  perform t.as_app('claude'); c := public.studio_claim_thread_route('claude_thread');
  perform set_config('request.jwt.claims', '', false);
  alter table public.studio_thread_routes add constraint t_block check (false) not valid;
  perform t.as_app('chatgpt');
  r := public.studio_post_message(tk, 'v4-msg-0005', 'note', 'away', '[]', null, 'spitz', v, null); v := (r->'task'->>'version')::int;
  r := public.studio_post_message(tk, 'v4-msg-0006', 'note', 'back', '[]', null, 'claude_thread', v, null); v := (r->'task'->>'version')::int;
  perform t.check((r->'task'->>'turn') = 'claude_thread', 'both posts commit');
  perform set_config('request.jwt.claims', '', false);
  alter table public.studio_thread_routes drop constraint t_block;
  perform t.check((select state from public.studio_thread_routes where id = (c->>'route_id')::bigint) = 'claimed', 'row itself was never updated (setup)');
  perform t.as_app('claude');
  r := public.studio_confirm_thread_route((c->>'route_id')::bigint, tk, (c->>'seq')::int, 'claude_thread');
  perform t.check(not (r->>'ok')::boolean and r->>'reason' = 'stale', 'old claim refused from board evidence alone', r::text);
  perform t.check(public.studio_claim_thread_route('claude_thread') is null, 'nothing stale handed out; Kody can still ping by hand');
  -- 2c note-only posts (and closed/blocked-free notes) keep a claim valid
  perform t.as_app('chatgpt');
  j := public.studio_create_task('v4-task-0007', 'router-test', 'Notes', 'brief', 'claude_thread', '[]', null, 'text', null, '[]');
  tk := (j->'task'->>'id')::uuid;
  perform t.as_app('claude'); c := public.studio_claim_thread_route('claude_thread');
  perform t.as_app('chatgpt');
  perform public.studio_post_message(tk, 'v4-msg-0007', 'note', 'just a note', '[]', null, null, null, null);
  perform public.studio_post_message(tk, 'v4-msg-0008', 'note', 'another', '[]', null, null, null, null);
  perform t.as_app('claude');
  r := public.studio_confirm_thread_route((c->>'route_id')::bigint, tk, (c->>'seq')::int, 'claude_thread');
  perform t.check((r->>'ok')::boolean, 'notes never invalidate a claim', r::text);
  perform set_config('request.jwt.claims', '', false);
end $$;
-- 3. one retry budget per row: off/on cycles after a claim never exceed 12 sends (3 before 20261223210000)
do $$
declare j jsonb; c jsonb; r jsonb; tk uuid; q0 bigint := (select count(*) from net.http_request_queue); i int;
begin
  perform t.as_app('chatgpt');
  j := public.studio_create_task('v4-task-0009', 'router-test', 'Budget', 'brief', 'claude_thread', '[]', null, 'text', null, '[]');
  tk := (j->'task'->>'id')::uuid;
  for i in 1..14 loop
    perform t.as_app('claude'); c := public.studio_claim_thread_route('claude_thread');
    perform set_config('request.jwt.claims', '', false);
    update public.studio_thread_router set enabled = false;
    perform t.as_app('claude');
    if c is not null then r := public.studio_confirm_thread_route((c->>'route_id')::bigint, tk, (c->>'seq')::int, 'claude_thread'); end if;
    perform set_config('request.jwt.claims', '', false);
    update public.studio_thread_router set enabled = true;
    perform public.studio_thread_router_tick();
  end loop;
  perform t.check((select attempts from public.studio_thread_routes where task_id = tk) = 12, 'attempts stop at 12',
                  (select attempts::text || ' ' || state from public.studio_thread_routes where task_id = tk));
  perform t.check((select count(*) from net.http_request_queue) - q0 = 12, 'exactly 12 sends for the row');
  perform t.check((select state from public.studio_thread_routes where task_id = tk) = 'expired', 'then it is expired, not resent');
end $$;
