-- Tests for 20261219230000_claude_thread_router (Sprite Drop 0607b7f7). Run: ../drift/zero_test.sh l3_thread_router.sql
-- Synthetic tasks only; pg_net requests are queued locally and never sent.
insert into auth.users (id) values ('00000000-0000-0000-0000-00000000000a') on conflict do nothing;
create function t.rtask(p_turn text) returns uuid language sql as $$
  insert into public.studio_tasks (user_id, project, title, brief, turn, created_by, request_key, job_type, created_by_app)
  values ('00000000-0000-0000-0000-00000000000a', 'router-test', 'Router test', 'brief', p_turn, 'chatgpt_chat', gen_random_uuid()::text, 'text', 'chatgpt.com')
  returning id $$;
-- same order as studio_post_message: message first, then the task row
create function t.say(p_task uuid, p_author text, p_turn text) returns void language plpgsql as $$
declare n int;
begin
  select coalesce(max(seq), 0) + 1 into n from public.studio_messages where task_id = p_task;
  insert into public.studio_messages (task_id, user_id, seq, author, author_app, kind, body, set_turn, request_key)
  values (p_task, '00000000-0000-0000-0000-00000000000a', n, p_author, case when p_author like 'claude%' then 'claude.ai' else 'chatgpt.com' end, 'note', 'synthetic', p_turn, gen_random_uuid()::text);
  update public.studio_tasks set turn = coalesce(p_turn, turn), version = version + 1, updated_at = now() where id = p_task;
end $$;
create function t.fires() returns bigint language sql as $$ select count(*) from net.http_request_queue where url like '%/routines/trig_RouterTest0001/fire' $$;
create function t.outcomes(p uuid) returns text language sql as $$ select string_agg(outcome || '@' || incoming_seq, ',' order by id) from public.studio_thread_routes where task_id = p $$;
do $$
declare a uuid; b uuid; c uuid; w uuid; before bigint;
begin
  -- 1. ships OFF: a hand-off is audited as 'off' and nothing is sent
  delete from net.http_request_queue;
  a := t.rtask('chatgpt_chat');
  perform t.say(a, 'chatgpt_chat', 'claude_thread');
  perform t.check(t.fires() = 0 and (select count(*) from net.http_request_queue) = 0, 'switched off by default: nothing sent');
  perform t.check(t.outcomes(a) = 'off@1', 'off hand-off is audited', t.outcomes(a));
  perform t.check(not (select enabled from public.studio_thread_router), 'router row starts disabled');

  -- 2. on, but no token yet
  update public.studio_thread_router set enabled = true, routine_id = 'trig_RouterTest0001';
  b := t.rtask('chatgpt_chat'); perform t.say(b, 'chatgpt_chat', 'claude_thread');
  perform t.check(t.fires() = 0 and t.outcomes(b) = 'no_token@1', 'enabled without Vault token: no call, audited', t.outcomes(b));

  -- 3. on + token: one fire, right URL, trimmed token, empty body
  perform vault.create_secret(E'router-token\n', 'claude_router_token');
  c := t.rtask('chatgpt_chat'); perform t.say(c, 'chatgpt_chat', 'claude_thread');
  perform t.check(t.fires() = 1, 'hand-off into claude_thread fires the router once');
  perform t.check((select headers->>'Authorization' from net.http_request_queue order by id desc limit 1) = 'Bearer router-token', 'token is trimmed');
  perform t.check((select body::text from net.http_request_queue order by id desc limit 1) in ('{}', ''), 'no task text is sent');
  perform t.check(t.outcomes(c) = 'sent@1', 'sent hand-off is audited with its incoming seq', t.outcomes(c));
  perform t.check(exists (select 1 from public.studio_run_events where task_id = c and actor = 'claude_thread' and kind = 'wake'), 'wake shows in the task activity log');

  -- 4. Claude's own notes and re-setting claude_thread never fire
  before := t.fires();
  perform t.say(c, 'claude_thread', null);
  perform t.say(c, 'claude_thread', 'claude_thread');
  perform t.check(t.fires() = before, 'no fire for notes or for re-setting the same turn');

  -- 5. back and forth: each new hand-off fires, up to 3 per rolling hour, then capped
  perform t.say(c, 'claude_thread', 'chatgpt_chat'); perform t.say(c, 'chatgpt_chat', 'claude_thread');
  perform t.say(c, 'claude_thread', 'chatgpt_chat'); perform t.say(c, 'chatgpt_chat', 'claude_thread');
  perform t.check(t.fires() = before + 2, 'second and third hand-offs fire');
  perform t.say(c, 'claude_thread', 'chatgpt_chat'); perform t.say(c, 'chatgpt_chat', 'claude_thread');
  perform t.check(t.fires() = before + 2, '4th hand-off within an hour is capped');
  perform t.check(t.outcomes(c) like 'sent@1,sent@%,sent@%,capped@%', 'cap is audited', t.outcomes(c));
  -- an hour later the cap lifts
  update public.studio_thread_routes set created_at = created_at - interval '61 minutes' where task_id = c;
  perform t.say(c, 'claude_thread', 'chatgpt_chat'); perform t.say(c, 'chatgpt_chat', 'claude_thread');
  perform t.check(t.fires() = before + 3, 'cap is a rolling hour');

  -- 6. same hand-off judged twice (status flip with no new message): one row, one fire at most
  before := t.fires();
  update public.studio_tasks set status = 'blocked' where id = c;
  update public.studio_tasks set status = 'open' where id = c;
  perform t.check(t.fires() = before, 'reopening without a new message does not fire again (task + seq dedupe)');
  perform t.check(public.studio_route_claude_thread(c) is null, 'direct re-call for the same seq is a no-op');

  -- 7. a task created straight on claude_thread fires (seq 0)
  before := t.fires();
  a := t.rtask('claude_thread');
  perform t.check(t.fires() = before + 1 and t.outcomes(a) = 'sent@0', 'task created on claude_thread fires once', t.outcomes(a));

  -- 8. stale: task no longer on claude_thread / not open when judged
  before := t.fires();
  b := t.rtask('chatgpt_chat'); perform t.say(b, 'chatgpt_chat', null);
  perform t.check(public.studio_route_claude_thread(b) is null and t.fires() = before and t.outcomes(b) = 'stale@1', 'task not on claude_thread when judged: nothing sent, audited stale', t.outcomes(b));

  -- 9. the worker wake for turn 'claude' is untouched; claude never routes to the thread router
  before := t.fires();
  w := t.rtask('chatgpt_chat'); perform t.say(w, 'chatgpt_chat', 'claude');
  perform t.check(t.fires() = before and not exists (select 1 from public.studio_thread_routes where task_id = w), 'turn claude does not use the thread router');

  -- 10. switch off again = immediate stop
  update public.studio_thread_router set enabled = false;
  before := t.fires();
  perform t.say(c, 'claude_thread', 'chatgpt_chat'); perform t.say(c, 'chatgpt_chat', 'claude_thread');
  perform t.check(t.fires() = before, 'enabled=false stops sends at once');

  -- 11. nothing is reachable from the browser roles
  perform t.check(not has_function_privilege('anon', 'public.studio_route_claude_thread(uuid)', 'execute')
              and not has_function_privilege('authenticated', 'public.studio_route_claude_thread(uuid)', 'execute'), 'route function not callable by anon/authenticated');
  perform t.check(not has_table_privilege('authenticated', 'public.studio_thread_router', 'select')
              and not has_table_privilege('authenticated', 'public.studio_thread_routes', 'select'), 'router tables hidden from browser roles');
  perform t.check(not exists (select 1 from information_schema.columns where table_name = 'studio_thread_routes' and column_name in ('body','detail','token','text')), 'audit table has no content columns');
end $$;
