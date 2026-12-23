-- Tests for 20261223210000: hand-offs outlast a 5-hour usage limit; board health. Run: ../drift/zero_test.sh l4_router_limit.sql
-- Synthetic tasks only. now() is fixed inside one transaction, so time moves by shifting the rows back.
insert into auth.users (id) values ('00000000-0000-0000-0000-00000000000a'), ('00000000-0000-0000-0000-00000000000b') on conflict do nothing;
insert into auth.oauth_clients values ('00000000-0000-0000-0000-0000000000c1', 'https://claude.ai/api/mcp/auth_callback', null),
                                      ('00000000-0000-0000-0000-0000000000c2', 'https://chatgpt.com/connector_platform_oauth_redirect', null) on conflict do nothing;
insert into auth.oauth_consents values ('00000000-0000-0000-0000-0000000000c1', '00000000-0000-0000-0000-00000000000a', null),
                                       ('00000000-0000-0000-0000-0000000000c2', '00000000-0000-0000-0000-00000000000a', null);
select vault.create_secret('router-token', 'claude_router_token');
update public.studio_thread_router set enabled = true, routine_id = 'trig_RouterTest0001';
create function t.mk(p_title text, p_turn text, p_user uuid default '00000000-0000-0000-0000-00000000000a') returns uuid language sql as $$
  insert into public.studio_tasks (user_id, project, title, brief, turn, created_by, request_key, job_type, created_by_app)
  values (p_user, 'router-test', p_title, 'brief', p_turn, 'chatgpt_chat', gen_random_uuid()::text, 'text', 'chatgpt.com') returning id $$;
create function t.say(p uuid, p_author text, p_turn text, p_kind text default 'note', p_body text default 'synthetic', p_status text default null) returns void language plpgsql as $$
declare n int; u uuid := (select user_id from public.studio_tasks where id = p);
begin
  select coalesce(max(seq), 0) + 1 into n from public.studio_messages where task_id = p;
  insert into public.studio_messages (task_id, user_id, seq, author, author_app, kind, body, set_turn, set_status, request_key)
  values (p, u, n, p_author, case when p_author like 'claude%' then 'claude.ai' else 'chatgpt.com' end, p_kind, p_body, p_turn, p_status, gen_random_uuid()::text);
  update public.studio_tasks set turn = coalesce(p_turn, turn), status = coalesce(p_status, status), version = version + 1 where id = p;
end $$;
create function t.pass(mins int) returns void language sql as $$
  update public.studio_thread_routes set created_at = created_at - make_interval(mins => mins), fired_at = fired_at - make_interval(mins => mins),
    last_attempt_at = last_attempt_at - make_interval(mins => mins), claimed_at = claimed_at - make_interval(mins => mins), relayed_at = relayed_at - make_interval(mins => mins);
  update public.studio_messages set created_at = created_at - make_interval(mins => mins);
  update public.studio_tasks set created_at = created_at - make_interval(mins => mins) $$;
create function t.wipe() returns void language sql as $$ update public.studio_tasks set status = 'done'; delete from public.studio_thread_routes $$;
create function t.fires() returns bigint language sql as $$ select count(*) from net.http_request_queue where url like '%/fire' $$;
create function t.route(p uuid) returns public.studio_thread_routes language sql as $$ select * from public.studio_thread_routes where task_id = p order by id desc limit 1 $$;
create function t.health() returns jsonb language plpgsql as $$ declare j jsonb; begin perform t.as_app('claude'); j := public.studio_board_health(); perform set_config('request.jwt.claims', '', false); return j; end $$;
create function t.why(j jsonb, p uuid) returns text language sql as $$ select string_agg(x->>'reason', ',') from jsonb_array_elements(j->'problems') x where x->>'task_id' = p::text $$;
do $$
declare a uuid; b uuid; c uuid; d uuid; e uuid; o uuid; j jsonb; k jsonb; i int; f0 bigint; sends text := ''; why text; ok boolean;
begin
  -- 1. the real 12-23 case: two hand-offs in the same second, every router run fails for 5 hours, then Claude is back
  a := t.mk('A', 'chatgpt_chat'); b := t.mk('B', 'chatgpt_chat'); f0 := t.fires();
  perform t.say(a, 'chatgpt_chat', 'claude_thread'); perform t.say(b, 'chatgpt_chat', 'claude_thread');
  perform t.check(t.fires() - f0 = 2, 'both hand-offs wake the router at once');
  perform t.check(t.why(t.health(), a) is null, 'no alarm in the first minutes');
  for i in 1..300 loop perform t.pass(1); if public.studio_thread_router_tick() > 0 then sends := sends || i || ' '; end if; end loop;
  perform t.check((t.route(a)).state = 'fired' and (t.route(b)).state = 'fired', 'after 5 hours without Claude both are still alive', (t.route(a)).state || ' ' || (t.route(b)).state);
  perform t.check(sends ~ '^1[01] 2[12] 5[1-4] ', 're-wakes back off: about 10, 20, 50 min, then hourly', sends);
  perform t.check(t.fires() - f0 = 2 + array_length(string_to_array(btrim(sends), ' '), 1), 'one re-wake covers both rows', (t.fires() - f0)::text);
  j := t.health();
  perform t.check(t.why(j, a) = 'not_delivered' and t.why(j, b) = 'not_delivered', 'health names both while they wait', j::text);
  for i in 1..61 loop perform t.pass(1); perform public.studio_thread_router_tick(); end loop;
  perform t.as_app('claude'); j := public.studio_claim_thread_route('claude_thread'); k := public.studio_claim_thread_route('claude_thread');
  perform t.check(j->>'task_id' <> k->>'task_id' and public.studio_claim_thread_route('claude_thread') is null, 'Claude is back: one run claims both, once each');
  perform t.check((public.studio_confirm_thread_route((j->>'route_id')::bigint, (j->>'task_id')::uuid, (j->>'seq')::int, 'claude_thread')->>'ok')::boolean
              and (public.studio_confirm_thread_route((k->>'route_id')::bigint, (k->>'task_id')::uuid, (k->>'seq')::int, 'claude_thread')->>'ok')::boolean
              and not (public.studio_confirm_thread_route((k->>'route_id')::bigint, (k->>'task_id')::uuid, (k->>'seq')::int, 'claude_thread')->>'ok')::boolean, 'both delivered exactly once');
  perform set_config('request.jwt.claims', '', false);
  f0 := t.fires(); for i in 1..90 loop perform t.pass(1); perform public.studio_thread_router_tick(); end loop;
  perform t.check(t.fires() = f0, 'delivered hand-offs are never sent again');

  -- 2. health: passed on but nothing posted
  perform t.check(t.why(t.health(), a) is null, 'quiet for 90 min is normal work');
  perform t.pass(100); perform t.check(t.why(t.health(), a) = 'no_answer', 'quiet for over 3 h shows as no_answer');
  perform t.say(a, 'claude_thread', null); perform t.check(t.why(t.health(), a) is null, 'any post by Claude clears it');
  perform t.say(b, 'claude_thread', null, 'note', 'x', 'done'); perform t.check(t.why(t.health(), b) is null, 'closed tasks never show');

  -- 3. a hand-off that moves on while waiting is dropped, not ridden along; send budget ends
  c := t.mk('C', 'chatgpt_chat'); d := t.mk('D', 'chatgpt_chat'); perform t.say(c, 'chatgpt_chat', 'claude_thread'); perform t.say(d, 'chatgpt_chat', 'claude_thread');
  perform t.say(d, 'chatgpt_chat', 'spitz'); perform t.pass(11); perform public.studio_thread_router_tick();
  perform t.check((t.route(d)).state = 'stale' and (t.route(c)).attempts = 2, 'a task that moved to Kody is not re-sent');
  f0 := t.fires(); for i in 1..14 loop perform t.pass(61); perform public.studio_thread_router_tick(); end loop;
  perform t.check((t.route(c)).state = 'expired' and (t.route(c)).attempts = 12 and t.fires() - f0 = 10, 'gives up after 12 sends', (t.route(c)).attempts || ' ' || (t.fires() - f0));
  j := t.health();
  perform t.check(t.why(j, c) = 'not_delivered', 'and a hand-off that gave up stays visible');
  perform t.check((select x->>'state' from jsonb_array_elements(j->'problems') x where x->>'task_id' = c::text and x->>'reason' = 'not_delivered') = 'expired', 'with its state');
  perform t.pass(700); perform t.check(t.why(t.health(), d) = 'waiting_spitz', 'Kody''s turn for over a day shows', t.why(t.health(), d));

  -- 4. ChatGPT side and review loops
  e := t.mk('E', 'chatgpt_chat'); perform t.pass(119); perform t.check(t.why(t.health(), e) is null, 'ChatGPT has 2 hours');
  perform t.pass(2); perform t.check(t.why(t.health(), e) = 'waiting_chatgpt', 'then it shows');
  for i in 1..3 loop perform t.say(e, 'claude_thread', 'chatgpt_chat', 'report', 'fixed the HOLD'); perform t.say(e, 'chatgpt_chat', 'claude_thread', 'review', 'STATUS: one thing left.' || chr(10) || 'HOLD on the new build. The old PASS stands.'); end loop;
  perform t.check(t.why(t.health(), e) is null, 'three holds are normal');
  perform t.say(e, 'claude_thread', 'chatgpt_chat', 'report'); perform t.say(e, 'chatgpt_chat', 'claude_thread', 'review', 'CHANGES needed');
  j := t.health(); perform t.check(t.why(j, e) = 'review_loop' and j::text like '%"reviews_without_pass": 4%', 'the fourth shows as a loop', j::text);
  perform t.say(e, 'claude_thread', 'chatgpt_chat', 'report'); perform t.say(e, 'chatgpt_chat', 'claude_thread', 'review', 'PRIVATE PASS. Closes the HOLD in 8.');
  perform t.check(t.why(t.health(), e) is null, 'a pass ends the loop');

  -- 5. many at once: a router run claims 8, so every 8 rows get their own wake and nobody waits an extra round
  perform t.wipe(); for i in 1..20 loop o := t.mk('M' || i, 'claude_thread'); end loop;
  f0 := t.fires(); perform t.pass(11);
  perform t.check(public.studio_thread_router_tick() = 3 and t.fires() - f0 = 3, '20 waiting rows: 3 wakes, room for all', (t.fires() - f0)::text);
  perform t.wipe(); for i in 1..45 loop o := t.mk('N' || i, 'claude_thread'); end loop;
  for i in 1..300 loop perform t.pass(1); perform public.studio_thread_router_tick(); end loop;
  for i in 1..60 loop perform t.pass(1); f0 := public.studio_thread_router_tick(); perform t.as_app('claude');
    for k2 in 1..f0 * 8 loop j := public.studio_claim_thread_route('claude_thread'); exit when j is null;
      perform public.studio_confirm_thread_route((j->>'route_id')::bigint, (j->>'task_id')::uuid, (j->>'seq')::int, 'claude_thread'); end loop;
    perform set_config('request.jwt.claims', '', false); end loop;
  perform t.check((select count(*) from public.studio_thread_routes where state = 'relayed') = 45, '45 hand-offs all survive a 5-hour pause', (select string_agg(distinct state, ',') from public.studio_thread_routes));
  -- 10 tasks, 7 minutes apart, nobody ever home: nearly due rows ride along, so wakes stay few
  perform t.wipe(); f0 := t.fires();
  for i in 1..720 loop if i % 7 = 1 and i < 70 then o := t.mk('S' || i, 'claude_thread'); end if; perform t.pass(1); perform public.studio_thread_router_tick(); end loop;
  perform t.check(t.fires() - f0 between 12 and 75, 'spread-out hand-offs share wakes in a long pause (was 116)', (t.fires() - f0)::text);
  perform t.check((select bool_and(state = 'expired' and attempts = 12) from public.studio_thread_routes), 'and all give up in the end');

  -- 6. health: work that no route row can show
  perform t.wipe(); o := t.mk('No row', 'claude_thread'); delete from public.studio_thread_routes where task_id = o; perform t.pass(16);
  perform t.check(t.why(t.health(), o) = 'not_delivered', 'a hand-off that was never recorded shows');
  perform t.wipe(); o := t.mk('Left and back', 'claude_thread'); perform t.say(o, 'chatgpt_chat', 'spitz'); perform t.say(o, 'chatgpt_chat', 'claude_thread');
  delete from public.studio_thread_routes where task_id = o and state <> 'stale'; perform t.pass(16);
  perform t.check(t.why(t.health(), o) = 'not_delivered', 'a return that was never recorded shows');
  perform t.say(o, 'claude_thread', null, 'note', 'On it'); perform t.check(t.why(t.health(), o) is null, 'Claude is on it');
  perform t.pass(1441); perform t.check(t.why(t.health(), o) = 'gone_quiet', 'then silent for over a day shows');
  perform t.say(o, 'claude_thread', 'chatgpt_chat'); perform t.pass(100); perform t.say(o, 'claude_thread', 'chatgpt_chat', 'note', 'one more file'); perform t.pass(30);
  perform t.check(t.why(t.health(), o) = 'waiting_chatgpt', 'a second post on the same turn does not restart the clock');
  for i in 1..4 loop perform t.say(o, 'claude_thread', 'chatgpt_chat', 'report'); perform t.say(o, 'chatgpt_chat', 'claude_thread', 'review', 'I reviewed the changes and it is clear: PASS'); end loop;
  perform t.check(t.why(t.health(), o) is null, 'everyday words are not verdicts');

  -- status-only returns: same turn all along, closed or blocked, then open again
  foreach why in array array['done', 'blocked'] loop
    perform t.wipe(); o := t.mk('Reopened ' || why, 'chatgpt_chat'); perform t.say(o, 'chatgpt_chat', 'claude_thread'); perform t.say(o, 'claude_thread', null);
    perform t.say(o, 'claude_thread', null, 'note', 'x', why); perform t.say(o, 'chatgpt_chat', null, 'note', 'x', 'open'); perform t.pass(20);
    perform t.check((t.route(o)).incoming_seq = 4 and t.why(t.health(), o) = 'not_delivered', why || ' then open again: an older answer does not hide it', t.health()::text);
    perform t.as_app('claude'); j := public.studio_claim_thread_route('claude_thread'); perform public.studio_confirm_thread_route((j->>'route_id')::bigint, o, 4, 'claude_thread'); perform set_config('request.jwt.claims', '', false);
    perform t.check(t.why(t.health(), o) is null, why || ' reopened and passed on is fine'); perform t.pass(181);
    perform t.check(t.why(t.health(), o) = 'no_answer', why || ' reopened, passed on, no answer for 3 h shows');
    perform t.say(o, 'chatgpt_chat', 'claude_thread'); perform t.say(o, 'claude_thread', null); perform t.check(t.why(t.health(), o) is null, why || ' reopened and answered is fine');
    -- the same, but the route was never recorded, and the older one is still there
    perform t.say(o, 'claude_thread', null, 'note', 'x', why); perform t.say(o, 'chatgpt_chat', null, 'note', 'x', 'open'); delete from public.studio_thread_routes where task_id = o and incoming_seq > 4; perform t.pass(20);
    perform t.check(t.why(t.health(), o) = 'not_delivered' and t.health()::text like '%not recorded%', why || ' reopened without a route row shows');
  end loop;
  perform t.wipe(); o := t.mk('Silent', 'claude_thread'); perform t.say(o, 'claude_thread', null); perform t.pass(5);
  update public.studio_tasks set status = 'blocked' where id = o; update public.studio_tasks set status = 'open' where id = o; perform t.pass(20);
  perform t.check(t.why(t.health(), o) = 'not_delivered', 'reopened without any post shows');
  perform t.wipe(); o := t.mk('GPT', 'chatgpt_chat'); perform t.pass(500); perform t.say(o, 'claude_thread', null, 'note', 'x', 'blocked'); perform t.say(o, 'claude_thread', null, 'note', 'x', 'open'); perform t.pass(60);
  perform t.check(t.why(t.health(), o) is null, 'reopening restarts ChatGPT''s clock'); perform t.pass(61); perform t.check(t.why(t.health(), o) = 'waiting_chatgpt', 'and it runs from there');

  -- created on Claude's turn, then someone posts again naming the same turn: no new hand-off, so nothing may change
  foreach why in array array['relayed', 'answered', 'expired', 'fired'] loop
    perform t.wipe(); o := t.mk('Same turn ' || why, 'claude_thread');
    if why in ('relayed', 'answered') then perform t.as_app('claude'); j := public.studio_claim_thread_route('claude_thread');
      perform public.studio_confirm_thread_route((j->>'route_id')::bigint, o, 0, 'claude_thread'); perform set_config('request.jwt.claims', '', false); end if;
    if why = 'answered' then perform t.say(o, 'claude_thread', null); end if;
    if why = 'expired' then update public.studio_thread_routes set state = 'expired', attempts = 12 where task_id = o; end if;
    perform t.pass(240); j := t.health(); perform t.say(o, 'chatgpt_chat', 'claude_thread'); perform t.pass(5); k := t.health(); perform t.pass(15);
    perform t.check(coalesce(t.why(j, o), '-') = case why when 'relayed' then 'no_answer' when 'answered' then '-' else 'not_delivered' end, why || ': right before the extra post', t.why(j, o));
    perform t.check(t.why(k, o) is not distinct from t.why(j, o) and t.why(t.health(), o) is not distinct from t.why(j, o), why || ': the same 5 and 20 minutes after it', t.health()::text);
    perform t.check((select count(*) from public.studio_thread_routes where task_id = o) = 1 and t.health()::text not like '%not recorded%', why || ': and never called unrecorded');
  end loop;
  -- the row is missing too: still shown, with Claude's last post so nobody sends it twice
  perform t.wipe(); o := t.mk('Same turn no row', 'claude_thread'); perform t.say(o, 'claude_thread', null); perform t.say(o, 'chatgpt_chat', 'claude_thread'); delete from public.studio_thread_routes; perform t.pass(20);
  perform t.check(t.health()::text like '%"last_claude_post": 1%' and t.why(t.health(), o) = 'not_delivered', 'no row: shown together with Claude''s last post', t.health()::text);
  perform t.wipe(); o := t.mk('GPT same turn', 'chatgpt_chat'); perform t.pass(100); perform t.say(o, 'claude_thread', 'chatgpt_chat'); perform t.pass(30);
  perform t.check(t.why(t.health(), o) = 'waiting_chatgpt', 'created on ChatGPT''s turn: an extra post does not restart its clock');
  perform t.wipe(); o := t.mk('Claude first', 'claude_thread'); perform t.pass(500); perform t.say(o, 'claude_thread', 'chatgpt_chat'); perform t.pass(30);
  perform t.check(t.why(t.health(), o) is null, 'created on Claude''s turn, then handed over: the clock starts at the hand-over');

  -- a claimed row is not taken back early to share another row's wake
  perform t.wipe(); a := t.mk('RA', 'claude_thread'); b := t.mk('RB', 'claude_thread'); perform t.pass(2);
  update public.studio_thread_routes set state = 'claimed', claimed_at = now() where task_id = b; perform t.pass(9);
  perform t.check(public.studio_thread_router_tick() = 1 and (t.route(a)).attempts = 2 and (t.route(b)).state = 'claimed', 'claimed 9 minutes ago stays claimed while its neighbour is re-sent');
  perform t.as_app('claude'); k := public.studio_confirm_thread_route((t.route(b)).id, b, 0, 'claude_thread'); perform set_config('request.jwt.claims', '', false);
  perform t.check((k->>'ok')::boolean, 'and can still be confirmed', k::text);
  perform t.wipe(); a := t.mk('RC', 'claude_thread'); b := t.mk('RD', 'claude_thread'); update public.studio_thread_routes set state = 'claimed', claimed_at = now() where task_id = b; perform t.pass(11);
  perform t.check(public.studio_thread_router_tick() = 1 and (t.route(b)).state = 'fired' and (t.route(b)).attempts = 2, 'a fully due claimed row shares the wake as before');

  -- 7. privacy
  o := t.mk('Other person', 'chatgpt_chat', '00000000-0000-0000-0000-00000000000b'); perform t.pass(3000); perform t.mk('Mine', 'chatgpt_chat');
  perform t.check(t.why(t.health(), o) is null, 'another account''s tasks are never shown');
  perform t.check(t.health()::text not like '%synthetic%' and t.health()::text not like '%brief%', 'no message text in the report');
  perform t.check((public.studio_board_health()->>'open_tasks')::int = 0, 'nobody signed in sees nothing');
  perform t.check(not has_function_privilege('anon', 'public.studio_board_health()', 'execute')
              and has_function_privilege('authenticated', 'public.studio_board_health()', 'execute')
              and not has_function_privilege('authenticated', 'public.studio_thread_router_tick()', 'execute')
              and not has_function_privilege('authenticated', 'public.studio_thread_route_fire(bigint)', 'execute'), 'only signed-in accounts can read it; nobody can send');
end $$;
