-- 20261223210000 rolled back while hand-offs are under way. Run: ../drift/zero_test.sh l4_inflight_rollback.sql l4_inflight_seed.sql <rollback>
select t.check((t.row('claimed many young')).state = 'claimed' and t.confirm('claimed many young') = 'ok' and t.confirm('claimed many young') = 'relayed', 'a claim at 4 sends still confirms, once');
select public.studio_thread_router_tick();
select t.check(not exists (select 1 from public.studio_thread_routes r join t.seed s on s.id = r.task_id where r.state = 'expired' and s.name <> 'expired'), 'nothing under way is dropped by the old router');
select t.check((t.row('fired many')).state = 'fired' and (t.row('fired many')).attempts = 2 and (t.row('claimed many due')).attempts = 2, 'due rows get a new send');
do $$ declare j jsonb; n int := 0; seen uuid[] := '{}'; begin perform t.as_app('claude');
  loop j := public.studio_claim_thread_route('claude_thread'); exit when j is null; n := n + 1; seen := seen || (j->>'task_id')::uuid;
    perform t.check((public.studio_confirm_thread_route((j->>'route_id')::bigint, (j->>'task_id')::uuid, (j->>'seq')::int, 'claude_thread')->>'ok')::boolean, 'delivered ' || n); end loop;
  perform set_config('request.jwt.claims', '', false);
  perform t.check((select count(distinct x) from unnest(seen) x) = n and n = 5, 'every waiting row is delivered exactly once', n::text); end $$;
update public.studio_thread_routes set state = 'fired', attempts = 1, claimed_at = null, last_attempt_at = now() - interval '11 minutes' where task_id = (t.row('fired 1')).task_id;
select public.studio_thread_router_tick(); update public.studio_thread_routes set last_attempt_at = now() - interval '11 minutes' where state = 'fired'; select public.studio_thread_router_tick();
update public.studio_thread_routes set last_attempt_at = now() - interval '11 minutes' where state = 'fired'; select public.studio_thread_router_tick();
select t.check((t.row('fired 1')).state = 'expired' and (t.row('fired 1')).attempts = 3, 'and the old limit of 3 is back');
