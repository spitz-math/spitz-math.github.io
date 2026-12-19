-- Full rollback of 20261219230000_claude_thread_router.sql (revision 3). Nothing else depends on these objects.
-- Instant OFF without removing anything:  update public.studio_thread_router set enabled = false, updated_at = now();
do $$ begin
  if exists (select 1 from cron.job where jobname = 'studio-thread-router-tick') then perform cron.unschedule('studio-thread-router-tick'); end if;
end $$;
drop trigger if exists studio_tasks_route_claude_thread on public.studio_tasks;
drop function if exists public.studio_tasks_route_claude_thread();
drop function if exists public.studio_confirm_thread_route(bigint, uuid, integer, text);
drop function if exists public.studio_claim_thread_route(text);
drop function if exists public.studio_thread_route_caller(text);
drop function if exists public.studio_thread_router_tick();
drop function if exists public.studio_thread_route_fire(bigint);
drop function if exists public.studio_thread_route_dead(public.studio_thread_routes);
drop function if exists public.studio_thread_router_on();
drop table if exists public.studio_thread_routes;
drop table if exists public.studio_thread_router;
-- Then disable the Claude router scheduled task and, if retired for good, delete Vault secret 'claude_router_token'.
-- The worker wake (turn 'claude') is untouched.
