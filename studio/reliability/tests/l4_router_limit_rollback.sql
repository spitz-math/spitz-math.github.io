-- After the rollback of 20261223210000: the router is the 20261219230000 one again, nothing of the new part is left.
select t.check(to_regprocedure('public.studio_board_health()') is null and to_regprocedure('public.studio_thread_route_wait(integer)') is null, 'health report and wait helper are gone');
select t.check(pg_get_functiondef('public.studio_thread_route_fire(bigint)'::regprocedure) like '%attempts >= 3 %', '3 sends again');
select t.check(pg_get_functiondef('public.studio_thread_router_tick()'::regprocedure) like '%interval ''10 minutes''%', '10 minutes again');
select t.check(public.studio_thread_router_tick() = 0, 'tick still runs');
