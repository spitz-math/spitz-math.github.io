-- Rows in every live state, on whatever router is installed. Used around apply and rollback of 20261223210000.
insert into auth.users (id) values ('00000000-0000-0000-0000-00000000000a') on conflict do nothing;
insert into auth.oauth_clients values ('00000000-0000-0000-0000-0000000000c1', 'https://claude.ai/api/mcp/auth_callback', null) on conflict do nothing;
insert into auth.oauth_consents values ('00000000-0000-0000-0000-0000000000c1', '00000000-0000-0000-0000-00000000000a', null);
select vault.create_secret('router-token', 'claude_router_token');
update public.studio_thread_router set enabled = true, routine_id = 'trig_RouterTest0001';
create table t.seed (name text, id uuid, state text, attempts int, mins int);
insert into t.seed select n, gen_random_uuid(), s, a, m from (values ('fired 1', 'fired', 1, 1), ('fired due', 'fired', 3, 11), ('claimed young', 'claimed', 3, 1),
  ('claimed due', 'claimed', 3, 11), ('fired many', 'fired', 7, 11), ('claimed many young', 'claimed', 4, 1), ('claimed many due', 'claimed', 4, 11), ('relayed', 'relayed', 5, 11), ('expired', 'expired', 3, 11)) v(n, s, a, m);
insert into public.studio_tasks (id, user_id, project, title, brief, turn, created_by, request_key, job_type, created_by_app)
  select id, '00000000-0000-0000-0000-00000000000a', 'router-test', name, 'brief', 'claude_thread', 'chatgpt_chat', 'seed-' || name || '-0001', 'text', 'chatgpt.com' from t.seed;
update public.studio_thread_routes r set state = s.state, attempts = s.attempts, last_attempt_at = now() - make_interval(mins => s.mins),
  claimed_at = case when s.state = 'claimed' then now() - make_interval(mins => s.mins) end, relayed_at = case when s.state = 'relayed' then now() end from t.seed s where s.id = r.task_id;
create function t.row(p text) returns public.studio_thread_routes language sql as $$ select r.* from public.studio_thread_routes r join t.seed s on s.id = r.task_id where s.name = p $$;
create function t.confirm(p text) returns text language plpgsql as $$ declare j jsonb; r public.studio_thread_routes := t.row(p); begin perform t.as_app('claude');
  j := public.studio_confirm_thread_route(r.id, r.task_id, r.incoming_seq, 'claude_thread'); perform set_config('request.jwt.claims', '', false); return coalesce(j->>'reason', 'ok'); end $$;
