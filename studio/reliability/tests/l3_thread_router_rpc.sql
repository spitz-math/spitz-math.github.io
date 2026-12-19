-- Rev 3 regression through the REAL board functions (studio_create_task / studio_post_message), ChatGPT review seq 11.
-- Run: ../drift/zero_test.sh l3_thread_router_rpc.sql
insert into auth.users (id) values ('00000000-0000-0000-0000-00000000000a') on conflict do nothing;
insert into auth.oauth_clients values ('00000000-0000-0000-0000-0000000000c1', 'https://claude.ai/api/mcp/auth_callback', null),
                                      ('00000000-0000-0000-0000-0000000000c2', 'https://chatgpt.com/connector_platform_oauth_redirect', null) on conflict do nothing;
insert into auth.oauth_consents values ('00000000-0000-0000-0000-0000000000c1', '00000000-0000-0000-0000-00000000000a', null),
                                       ('00000000-0000-0000-0000-0000000000c2', '00000000-0000-0000-0000-00000000000a', null);
create function t.new_task(p_turn text) returns uuid language plpgsql as $$ declare j jsonb; begin perform t.as_app('chatgpt');
  j := public.studio_create_task('rpc-' || gen_random_uuid()::text, 'router-test', 'RPC test', 'brief', p_turn, '[]', null, 'text', null, '[]');
  return (j->'task'->>'id')::uuid; end $$;
create function t.post(p uuid, p_app text, p_turn text, p_status text default null) returns void language plpgsql as $$ declare j jsonb; begin
  perform t.as_app(p_app);
  j := public.studio_post_message(p, 'rpc-' || gen_random_uuid()::text, 'note', 'synthetic', '[]', p_status, p_turn, t.ver(p),
                                   case when p_app = 'claude' then 'claude_thread' end);
  if j ? 'conflict' then raise exception 'post conflict: %', j; end if; end $$;
create function t.away_back(p uuid) returns void language sql as $$ select t.post(p, 'claude', 'chatgpt_chat'); select t.post(p, 'chatgpt', 'claude_thread') $$;
create function t.claim() returns jsonb language plpgsql as $$ begin perform t.as_app('claude'); return public.studio_claim_thread_route('claude_thread'); end $$;
create function t.confirm(j jsonb) returns jsonb language plpgsql as $$ begin perform t.as_app('claude');
  return public.studio_confirm_thread_route((j->>'route_id')::bigint, (j->>'task_id')::uuid, (j->>'seq')::int, 'claude_thread'); end $$;
create function t.deliver() returns uuid language plpgsql as $$ declare j jsonb; begin j := t.claim(); if j is null then return null; end if;
  if (t.confirm(j)->>'ok')::boolean then return (j->>'task_id')::uuid; end if; return null; end $$;
create function t.fires() returns bigint language sql as $$ select count(*) from net.http_request_queue where url like '%/routines/trig_RouterTest0001/fire' $$;
create function t.st(p uuid) returns text language sql as $$ select string_agg(state || coalesce(':' || last_skip, '') || '@' || incoming_seq, ',' order by id) from public.studio_thread_routes where task_id = p $$;
do $$
declare a uuid; b uuid; c uuid; d uuid; e uuid; j jsonb; j6 jsonb; k jsonb; i int; before bigint; nrows bigint;
begin
  perform vault.create_secret('router-token', 'claude_router_token');
  update public.studio_thread_router set enabled = true, routine_id = 'trig_RouterTest0001';

  -- A: created on claude_thread (#1), then 4 more round trips (#2-#5), each delivered
  a := t.new_task('claude_thread'); perform t.check(t.deliver() = a, '#1 delivered');
  for i in 2..5 loop perform t.away_back(a); perform t.check(t.deliver() = a, '#' || i || ' delivered'); end loop;
  -- #6 is claimed by the router, but the coordinator is slow
  perform t.away_back(a); j6 := t.claim();
  perform t.check(j6->>'task_id' = a::text and t.fires() = 6, '#6 fired and claimed, not yet relayed', j6::text);
  -- meanwhile A goes away and comes back (#7): over the cap, so it waits
  perform t.away_back(a);
  perform t.check(t.fires() = 6 and t.st(a) like '%superseded@%,queued:capped@%', '#7 capped and queued; #6 superseded', t.st(a));
  -- the delayed #6 line finally reaches the coordinator: refused, so the owner is not woken for capped work
  k := t.confirm(j6);
  perform t.check(not (k->>'ok')::boolean and k->>'reason' = 'superseded', 'delayed #6 relay is refused (superseded by #7)', k::text);

  -- unrelated B: fires and is delivered; A is not
  b := t.new_task('chatgpt_chat'); perform t.post(b, 'chatgpt', 'claude_thread');
  perform t.check(t.deliver() = b and t.deliver() is null, 'B delivered alone, capped A not leaked');

  -- note only on A (ChatGPT adds context, no turn change): no new hand-off, version moves, nothing breaks
  before := (select count(*) from public.studio_thread_routes);
  perform t.post(a, 'chatgpt', null);
  perform t.check((select count(*) from public.studio_thread_routes) = before and t.st(a) like '%queued:capped@%', 'note-only update adds nothing; #7 still waiting');

  -- disable after a claim: confirm refuses and hands the row back to the queue; re-enabled, it is delivered once
  c := t.new_task('claude_thread'); j := t.claim();
  update public.studio_thread_router set enabled = false;
  k := t.confirm(j);
  perform t.check(not (k->>'ok')::boolean and k->>'reason' = 'off' and t.st(c) = 'queued:off@0', 'confirm while off: refused, back in the queue', k::text);
  perform t.check(public.studio_thread_router_tick() = 0, 'tick idle while off');
  update public.studio_thread_router set enabled = true;
  perform public.studio_thread_router_tick();
  perform t.check(t.deliver() = c and t.deliver() is null, 'C delivered once after re-enable');

  -- the window opens for A with no further events: exactly one valid #7
  update public.studio_thread_routes set fired_at = fired_at - interval '60 minutes'
   where id = (select id from public.studio_thread_routes where task_id = a and fired_at is not null order by fired_at limit 1);
  before := t.fires();
  perform public.studio_thread_router_tick();
  j := t.claim();
  perform t.check(t.fires() = before + 1 and j->>'task_id' = a::text and (j->>'seq')::int = (select max(seq) from public.studio_messages where task_id = a and set_turn = 'claude_thread'),
                  '#7 sent at 60:00 for the exact transition seq', j::text);
  perform t.check((t.confirm(j)->>'ok')::boolean and t.deliver() is null, '#7 relayed exactly once');
  perform t.check((select count(*) from public.studio_thread_routes where task_id = a and state = 'relayed') = 6, 'A: six relays (#1-#5, #7), #6 never', t.st(a));

  -- close/reopen and leave/re-enter both supersede an earlier claim
  d := t.new_task('claude_thread'); j := t.claim();
  perform t.post(d, 'chatgpt', null, 'done'); perform t.post(d, 'chatgpt', null, 'open');
  k := t.confirm(j);
  perform t.check(not (k->>'ok')::boolean and k->>'reason' = 'superseded', 'close + reopen supersedes the old claim', k::text);
  perform t.check(t.deliver() = d, 'the reopened hand-off is delivered instead');
  perform t.away_back(d); j := t.claim(); perform t.away_back(d);
  perform t.check(not (t.confirm(j)->>'ok')::boolean and t.deliver() = d, 'leave + re-enter: old claim refused, new one delivered');

  -- router crash after claim: re-woken after 10 min, the old line is refused, the new claim is delivered once
  e := t.new_task('claude_thread'); j := t.claim();
  update public.studio_thread_routes set claimed_at = claimed_at - interval '11 minutes' where task_id = e;
  before := t.fires(); perform public.studio_thread_router_tick();
  perform t.check(t.fires() = before + 1 and t.st(e) = 'fired@0', 'claimed but never relayed: router woken again (no new slot)', t.st(e));
  k := t.confirm(j);
  perform t.check(not (k->>'ok')::boolean and k->>'reason' = 'fired', 'the crashed run''s old line is refused', k::text);
  perform t.check(t.deliver() = e and t.deliver() is null, 'delivered once by the next run');
  perform set_config('request.jwt.claims', '', false);
end $$;
