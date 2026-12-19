-- Tests for 20261219230000_claude_thread_router rev 3 (Sprite Drop 0607b7f7). Run: ../drift/zero_test.sh l3_thread_router.sql
-- Synthetic tasks only; pg_net requests are queued locally and never sent. Time is controlled by moving the rows'
-- timestamps back (now() is fixed inside the test).
insert into auth.users (id) values ('00000000-0000-0000-0000-00000000000a') on conflict do nothing;
insert into auth.oauth_clients values ('00000000-0000-0000-0000-0000000000c1', 'https://claude.ai/api/mcp/auth_callback', null),
                                      ('00000000-0000-0000-0000-0000000000c2', 'https://chatgpt.com/connector_platform_oauth_redirect', null) on conflict do nothing;
insert into auth.oauth_consents values ('00000000-0000-0000-0000-0000000000c1', '00000000-0000-0000-0000-00000000000a', null),
                                       ('00000000-0000-0000-0000-0000000000c2', '00000000-0000-0000-0000-00000000000a', null);
create function t.rtask(p_turn text) returns uuid language sql as $$
  insert into public.studio_tasks (user_id, project, title, brief, turn, created_by, request_key, job_type, created_by_app)
  values ('00000000-0000-0000-0000-00000000000a', 'router-test', 'Router test', 'brief', p_turn, 'chatgpt_chat', gen_random_uuid()::text, 'text', 'chatgpt.com')
  returning id $$;
-- same order as studio_post_message: message first, then the task row
create function t.say(p_task uuid, p_author text, p_turn text, p_status text default null) returns void language plpgsql as $$
declare n int;
begin
  select coalesce(max(seq), 0) + 1 into n from public.studio_messages where task_id = p_task;
  insert into public.studio_messages (task_id, user_id, seq, author, author_app, kind, body, set_turn, set_status, request_key)
  values (p_task, '00000000-0000-0000-0000-00000000000a', n, p_author, case when p_author like 'claude%' then 'claude.ai' else 'chatgpt.com' end,
          'note', 'synthetic', p_turn, p_status, gen_random_uuid()::text);
  update public.studio_tasks set turn = coalesce(p_turn, turn), status = coalesce(p_status, status), version = version + 1, updated_at = now() where id = p_task;
end $$;
-- one full hand-off back to Claude: Claude hands to ChatGPT, ChatGPT hands back
create function t.handback(p uuid) returns void language sql as $$ select t.say(p, 'claude_thread', 'chatgpt_chat'); select t.say(p, 'chatgpt_chat', 'claude_thread') $$;
create function t.fires() returns bigint language sql as $$ select count(*) from net.http_request_queue where url like '%/routines/trig_RouterTest0001/fire' $$;
create function t.st(p uuid) returns text language sql as $$ select string_agg(state || coalesce(':' || last_skip, '') || '@' || incoming_seq, ',' order by id) from public.studio_thread_routes where task_id = p $$;
create function t.claim() returns jsonb language plpgsql as $$ declare j jsonb; begin perform t.as_app('claude'); j := public.studio_claim_thread_route('claude_thread'); perform set_config('request.jwt.claims', '', false); return j; end $$;
create function t.confirm(j jsonb) returns jsonb language plpgsql as $$ declare r jsonb; begin perform t.as_app('claude');
  r := public.studio_confirm_thread_route((j->>'route_id')::bigint, (j->>'task_id')::uuid, (j->>'seq')::int, 'claude_thread'); perform set_config('request.jwt.claims', '', false); return r; end $$;
-- one router run + coordinator: claim, then confirm right before relaying; returns the delivered task id or null
create function t.deliver() returns uuid language plpgsql as $$ declare j jsonb; begin j := t.claim(); if j is null then return null; end if;
  if (t.confirm(j)->>'ok')::boolean then return (j->>'task_id')::uuid; end if; return null; end $$;
create function t.ago(p uuid, mins int) returns void language sql as $$
  update public.studio_thread_routes set fired_at = fired_at - make_interval(mins => mins), last_attempt_at = last_attempt_at - make_interval(mins => mins),
         created_at = created_at - make_interval(mins => mins) where task_id = p $$;
do $$
declare a uuid; b uuid; c uuid; d uuid; e uuid; f uuid; g uuid; h uuid; w uuid; x uuid; j jsonb; k jsonb; before bigint; i int; ok boolean;
begin
  -- 1. ships OFF: hand-off is queued and audited, nothing sent, tick idle, nothing claimable
  delete from net.http_request_queue;
  e := t.rtask('chatgpt_chat'); perform t.say(e, 'chatgpt_chat', 'claude_thread');
  perform t.check((select count(*) from net.http_request_queue) = 0, 'off by default: nothing sent');
  perform t.check(t.st(e) = 'queued:off@1', 'off hand-off stays queued and audited', t.st(e));
  perform t.check(public.studio_thread_router_tick() = 0 and t.claim() is null, 'off: tick sends nothing, claim returns nothing');
  perform t.check((select max_per_hour from public.studio_thread_router) = 6 and not (select enabled from public.studio_thread_router), 'defaults: disabled, 6 per hour');
  -- superseded while off: a newer hand-off on the same task retires the older one
  perform t.handback(e);
  perform t.check(t.st(e) = 'superseded:off@1,queued:off@3', 'newer hand-off supersedes the older queued one', t.st(e));

  -- 2. on, no token yet
  update public.studio_thread_router set enabled = true, routine_id = 'trig_RouterTest0001';
  perform public.studio_thread_router_tick();
  perform t.check(t.fires() = 0 and t.st(e) like '%queued:no_token@3', 'enabled without Vault token: still queued, no call', t.st(e));

  -- 3. token arrives: the minute job delivers the pending hand-off with no new board event (only the newest one)
  perform vault.create_secret(E'router-token\n', 'claude_router_token');
  perform t.check(public.studio_thread_router_tick() = 1 and t.fires() = 1 and t.st(e) = 'superseded:off@1,fired@3', 'tick sends the waiting hand-off once', t.st(e));
  perform t.check((select headers->>'Authorization' from net.http_request_queue order by id desc limit 1) = 'Bearer router-token'
              and (select body::text from net.http_request_queue order by id desc limit 1) in ('{}', ''), 'trimmed token, empty body');
  j := t.claim();
  perform t.check(j->>'task_id' = e::text and (j->>'seq')::int = 3 and t.claim() is null and t.st(e) like '%claimed@3', 'router claims it exactly once', j::text);
  k := t.confirm(j);
  perform t.check((k->>'ok')::boolean and t.st(e) like '%relayed@3', 'coordinator confirms it right before relaying', k::text);
  k := t.confirm(j);
  perform t.check(not (k->>'ok')::boolean and k->>'reason' = 'relayed', 'a second confirm of the same hand-off is refused (dedupe)', k::text);
  perform t.check(not (t.confirm(jsonb_set(j, '{seq}', '2'))->>'ok')::boolean, 'confirm with the wrong seq is refused');

  -- 4. CAP: six wakes allowed for task A, the seventh waits
  delete from net.http_request_queue;
  a := t.rtask('chatgpt_chat'); perform t.say(a, 'chatgpt_chat', 'claude_thread'); perform t.deliver();
  for i in 1..5 loop perform t.handback(a); perform t.deliver(); end loop;  -- each wake: router claims, coordinator confirms
  perform t.check(t.fires() = 6 and (select count(*) from public.studio_thread_routes where task_id = a and state = 'relayed') = 6,
                  'six hand-offs within the hour: six wakes, six deliveries', t.st(a));
  perform t.handback(a);
  perform t.check(t.fires() = 6 and t.st(a) like '%queued:capped@13', 'seventh hand-off within 60 min is deferred, not sent', t.st(a));

  -- 5. CROSS-TASK: B's wake cannot deliver capped A
  b := t.rtask('chatgpt_chat'); perform t.say(b, 'chatgpt_chat', 'claude_thread');
  perform t.check(t.fires() = 7, 'unrelated task B fires');
  j := t.claim();
  perform t.check(j->>'task_id' = b::text and t.claim() is null, 'B''s router run claims only B, never capped A', j::text);
  perform t.check((t.confirm(j)->>'ok')::boolean, 'B relayed');
  perform t.check(t.st(a) like '%queued:capped@13', 'A still waiting');
  perform public.studio_thread_router_tick();
  perform t.check(t.fires() = 7, 'tick before the window opens: A still not sent');

  -- 6. STRANDED fixed: when A's oldest wake leaves the 60-minute window, the tick sends A once, no new event needed
  update public.studio_thread_routes set fired_at = fired_at - interval '61 minutes'
   where id = (select id from public.studio_thread_routes where task_id = a and fired_at is not null order by fired_at limit 1);
  perform t.check(public.studio_thread_router_tick() = 1 and t.fires() = 8, 'A sent at the earliest open slot');
  j := t.claim();
  perform t.check(j->>'task_id' = a::text and (j->>'seq')::int = 13 and t.claim() is null and (t.confirm(j)->>'ok')::boolean, 'A delivered exactly once', j::text);
  perform public.studio_thread_router_tick();
  perform t.check(t.fires() = 8, 'relayed hand-off is never sent again');

  -- 7. notes without a transition never create a hand-off
  before := (select count(*) from public.studio_thread_routes);
  perform t.say(a, 'chatgpt_chat', null); perform t.say(a, 'claude_thread', null); perform t.say(a, 'chatgpt_chat', 'claude_thread');
  perform t.check((select count(*) from public.studio_thread_routes) = before and t.fires() = 8, 'notes and re-setting claude_thread add nothing');

  -- 8. STALE: fired but the task left claude_thread before the claim; queued but the task was closed
  c := t.rtask('chatgpt_chat'); perform t.say(c, 'chatgpt_chat', 'claude_thread');
  perform t.say(c, 'chatgpt_chat', 'spitz');
  perform t.check(t.claim() is null and t.st(c) = 'stale@1', 'fired hand-off for a task that moved on is not delivered', t.st(c));
  d := t.rtask('chatgpt_chat'); for i in 1..6 loop perform t.handback(d); end loop;  -- 6 wakes, 7th... first say is from claude so 6 hand-offs
  perform t.handback(d);
  perform t.check(t.st(d) like '%queued:capped@%', 'D has a capped hand-off', t.st(d));
  perform t.say(d, 'chatgpt_chat', null, 'done');
  perform t.ago(d, 61); before := t.fires();
  perform public.studio_thread_router_tick();
  perform t.check(t.fires() = before and t.st(d) like '%,stale%@14', 'closed task: capped hand-off is dropped, not sent', t.st(d));
  while t.claim() is not null loop end loop;  -- clear D's earlier fired rows (claimed, never confirmed)
  update public.studio_thread_routes set state = 'relayed' where state = 'claimed';

  -- 9. DISABLE while pending: nothing sent or claimable while off; delivered after re-enable if still valid
  f := t.rtask('chatgpt_chat'); for i in 1..7 loop perform t.handback(f); perform t.deliver(); end loop;
  perform t.check(t.st(f) like '%queued:capped@%', 'F has a capped hand-off');
  update public.studio_thread_router set enabled = false;
  perform t.ago(f, 61); before := t.fires();
  perform t.check(public.studio_thread_router_tick() = 0 and t.fires() = before, 'off: window open but nothing sent');
  update public.studio_thread_router set enabled = true;
  perform t.check(public.studio_thread_router_tick() = 1 and t.deliver() = f and t.deliver() is null, 'back on: F sent and delivered once');

  -- 10. RETRY: fired but never claimed (router run failed) -> router woken again after 10 min, at most 3 attempts, no extra cap use
  g := t.rtask('chatgpt_chat'); perform t.say(g, 'chatgpt_chat', 'claude_thread'); before := t.fires();
  perform public.studio_thread_router_tick();
  perform t.check(t.fires() = before, 'no retry inside 10 minutes');
  update public.studio_thread_routes set last_attempt_at = last_attempt_at - interval '11 minutes' where task_id = g;
  perform public.studio_thread_router_tick();
  update public.studio_thread_routes set last_attempt_at = last_attempt_at - interval '11 minutes' where task_id = g;
  perform public.studio_thread_router_tick();
  update public.studio_thread_routes set last_attempt_at = last_attempt_at - interval '11 minutes' where task_id = g;
  perform public.studio_thread_router_tick();
  perform t.check(t.fires() = before + 2 and (select attempts from public.studio_thread_routes where task_id = g) = 3, 'two re-wakes then stop', t.fires()::text);
  perform t.check((select count(*) from public.studio_thread_routes where task_id = g and fired_at is not null) = 1, 'retries do not use extra wake slots');
  perform t.check(t.deliver() = g and t.deliver() is null, 'retried hand-off still delivered once');

  -- 11. EXPIRY: queued for over 24 h
  h := t.rtask('chatgpt_chat'); update public.studio_thread_router set enabled = false;
  perform t.say(h, 'chatgpt_chat', 'claude_thread'); update public.studio_thread_router set enabled = true;
  perform t.ago(h, 24*60 + 1);
  perform public.studio_thread_router_tick();
  perform t.check(t.st(h) like 'expired%@1', 'queued over 24 h expires', t.st(h));

  -- 12. task created straight on claude_thread counts (seq 0); turn 'claude' never uses the router
  before := t.fires();
  x := t.rtask('claude_thread');
  perform t.check(t.fires() = before + 1 and t.st(x) = 'fired@0', 'task created on claude_thread fires', t.st(x));
  perform t.deliver();
  w := t.rtask('chatgpt_chat'); perform t.say(w, 'chatgpt_chat', 'claude');
  perform t.check(not exists (select 1 from public.studio_thread_routes where task_id = w), 'turn claude does not use the router');

  -- 13. who may claim
  perform t.as_app('chatgpt');
  begin perform public.studio_claim_thread_route('claude_thread'); ok := false; exception when others then ok := true; end;
  perform t.check(ok, 'ChatGPT cannot claim');
  perform t.as_app('claude');
  begin perform public.studio_claim_thread_route(null); ok := false; exception when others then ok := true; end;
  perform t.check(ok, 'the automatic Claude worker (no as) cannot claim');
  begin perform public.studio_confirm_thread_route(1, x, 0, null); ok := false; exception when others then ok := true; end;
  perform t.check(ok, 'the automatic Claude worker cannot confirm');
  perform set_config('request.jwt.claims', '', false);
  perform t.check(not has_function_privilege('anon', 'public.studio_claim_thread_route(text)', 'execute')
              and not has_function_privilege('authenticated', 'public.studio_thread_route_fire(bigint)', 'execute')
              and not has_function_privilege('authenticated', 'public.studio_thread_router_tick()', 'execute')
              and not has_table_privilege('authenticated', 'public.studio_thread_routes', 'select')
              and not has_table_privilege('authenticated', 'public.studio_thread_router', 'select'), 'browser roles can only call claim and confirm, nothing else');
  perform t.check(not exists (select 1 from information_schema.columns where table_name = 'studio_thread_routes' and column_name in ('body','detail','token','text','title')), 'audit has no content columns');
  perform t.check(exists (select 1 from cron.job where jobname = 'studio-thread-router-tick'), 'minute job scheduled');
end $$;
