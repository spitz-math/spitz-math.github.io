-- Full rollback of 20261219230000_claude_thread_router.sql. Nothing else depends on these objects.
-- Instant OFF without removing anything:  update public.studio_thread_router set enabled = false, updated_at = now();
drop trigger if exists studio_tasks_route_claude_thread on public.studio_tasks;
drop function if exists public.studio_tasks_route_claude_thread();
drop function if exists public.studio_route_claude_thread(uuid);
drop table if exists public.studio_thread_routes;
drop table if exists public.studio_thread_router;
-- Then: disable or delete the Claude scheduled task named in routine_id, and remove Vault secret 'claude_router_token'
-- if the router is retired for good. The worker wake (turn 'claude') is untouched by all of this.
