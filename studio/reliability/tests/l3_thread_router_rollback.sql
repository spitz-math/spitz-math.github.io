-- After the rollback file every router object is gone and a hand-off sends nothing.
-- Run: ../drift/zero_test.sh l3_thread_router_rollback.sql $RB/20261219230000_claude_thread_router_rollback.sql
insert into auth.users (id) values ('00000000-0000-0000-0000-00000000000a') on conflict do nothing;
do $$
declare tk uuid;
begin
  perform t.check(not exists (select 1 from pg_trigger where tgname = 'studio_tasks_route_claude_thread'), 'router trigger removed');
  perform t.check(to_regclass('public.studio_thread_routes') is null and to_regclass('public.studio_thread_router') is null, 'router tables removed');
  perform t.check(to_regprocedure('public.studio_claim_thread_route(text)') is null and to_regprocedure('public.studio_thread_router_tick()') is null
              and to_regprocedure('public.studio_thread_route_fire(bigint)') is null, 'router functions removed');
  perform t.check(not exists (select 1 from cron.job where jobname = 'studio-thread-router-tick'), 'minute job removed');
  delete from net.http_request_queue;
  insert into public.studio_tasks (user_id, project, title, brief, turn, created_by, request_key, job_type, created_by_app)
  values ('00000000-0000-0000-0000-00000000000a', 'router-test', 'x', 'brief', 'claude_thread', 'chatgpt_chat', gen_random_uuid()::text, 'text', 'chatgpt.com') returning id into tk;
  perform t.check((select count(*) from net.http_request_queue) = 0, 'claude_thread hand-off sends nothing after rollback');
end $$;
