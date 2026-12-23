-- 20261223210000 applied while hand-offs are under way. Run: ../drift/zero_test.sh l4_inflight_apply.sql <rollback> l4_inflight_seed.sql <migration>
select t.check(t.confirm('claimed young') = 'ok' and t.confirm('claimed young') = 'relayed', 'a claim from before still confirms, once');
select public.studio_thread_router_tick();
select t.check((t.row('fired 1')).attempts = 1, 'a fresh send is left alone');
select t.check((t.row('fired due')).attempts = 3 and (t.row('fired due')).state = 'fired', 'a row at 3 sends lives on and waits its 30 minutes');
select t.check((t.row('relayed')).state = 'relayed' and (t.row('expired')).state = 'expired', 'finished rows do not move');
update public.studio_thread_routes set last_attempt_at = last_attempt_at - interval '20 minutes', claimed_at = claimed_at - interval '20 minutes' where state in ('fired', 'claimed');
select public.studio_thread_router_tick();
select t.check((t.row('fired due')).attempts = 4 and (t.row('claimed due')).attempts = 4 and (t.row('claimed due')).state = 'fired', 'then gets its fourth send');
