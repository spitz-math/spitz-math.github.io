-- Rollback of 20261223210000: 3 sends 10 minutes apart again (the functions exactly as in 20261219230000), no health report.
-- Waiting hand-offs carry over by themselves. The old router gives up at 3 sends, so rows with 2 or more are set back to 1
-- and get its last 2 sends. A row that is claimed right now stays claimed and can still be confirmed, once.
-- Never relay a queued, fired or claimed row by hand around a rollback: the router may still deliver it, and that would
-- be twice. Only after a row reads expired: confirm no thread has it (studio_messages after incoming_seq), then relay it.
-- One transaction: the minute job sees either the new router or the old one, never half of each.
begin;
lock table public.studio_thread_routes in share row exclusive mode;
update public.studio_thread_routes set attempts = 1 where state in ('queued', 'fired', 'claimed') and attempts > 1;

create or replace function public.studio_thread_route_fire(p_id bigint)
returns bigint language plpgsql volatile security definer set search_path = '' as $$
declare
  r public.studio_thread_routes; cfg public.studio_thread_router; tok text; rid bigint; used integer; dead text; err text;
begin
  begin
    select * into r from public.studio_thread_routes where id = p_id;
    if r.id is null or r.state not in ('queued', 'fired', 'claimed') then return null; end if;
    dead := public.studio_thread_route_dead(r);
    if dead is not null then update public.studio_thread_routes set state = dead where id = p_id; return null; end if;
    if r.attempts >= 3 then
      update public.studio_thread_routes set state = 'expired', claimed_at = null where id = p_id; return null;
    end if;
    select * into cfg from public.studio_thread_router where id = 1;
    if not public.studio_thread_router_on() then
      update public.studio_thread_routes set last_skip = 'off' where id = p_id; return null;
    end if;
    if r.state = 'queued' then
      select count(*) into used from public.studio_thread_routes
       where task_id = r.task_id and fired_at > now() - interval '60 minutes';
      if used >= cfg.max_per_hour then
        update public.studio_thread_routes set last_skip = 'capped' where id = p_id; return null;
      end if;
    end if;
    select btrim(decrypted_secret, E' \t\r\n') into tok from vault.decrypted_secrets where name = 'claude_router_token';
    if tok is null or tok = '' then
      update public.studio_thread_routes set last_skip = 'no_token' where id = p_id; return null;
    end if;
    rid := net.http_post(
      url := 'https://api.anthropic.com/v1/claude_code/routines/' || cfg.routine_id || '/fire',
      headers := jsonb_build_object('Content-Type', 'application/json', 'Authorization', 'Bearer ' || tok, 'anthropic-version', '2023-06-01'),
      body := '{}'::jsonb,
      timeout_milliseconds := 10000);
    -- a re-wake of a claimed row hands it back to the next router run
    update public.studio_thread_routes
       set state = 'fired', last_skip = null, last_error = null, request_id = rid, attempts = attempts + 1, last_attempt_at = now(),
           fired_at = case when r.state = 'queued' then now() else fired_at end, claimed_at = null
     where id = p_id;
    perform public.studio_log_event(r.task_id, null, 'claude_thread', 'wake', 'Wake request sent to the Claude board router', rid);
    return rid;
  exception when others then
    err := sqlstate;
  end;
  begin
    update public.studio_thread_routes set last_skip = 'error', last_error = err where id = p_id;
  exception when others then
    raise warning 'studio thread router: send error not recorded (%)', sqlstate;
  end;
  return null;
end $$;
revoke all on function public.studio_thread_route_fire(bigint) from public, anon, authenticated;

create or replace function public.studio_thread_router_tick()
returns integer language plpgsql volatile security definer set search_path = '' as $$
declare r record; n integer := 0;
begin
  if not public.studio_thread_router_on() then return 0; end if;
  update public.studio_thread_routes set state = 'expired' where state = 'queued' and created_at < now() - interval '24 hours';
  for r in select id from public.studio_thread_routes
            where state = 'queued'
               or (state in ('fired', 'claimed') and coalesce(claimed_at, last_attempt_at) < now() - interval '10 minutes')
            order by created_at, id
            for update skip locked loop
    begin
      if public.studio_thread_route_fire(r.id) is not null then n := n + 1; end if;
    exception when others then
      raise warning 'studio thread router: tick skipped a row (%)', sqlstate;
    end;
  end loop;
  return n;
end $$;
revoke all on function public.studio_thread_router_tick() from public, anon, authenticated;

drop function if exists public.studio_board_health();
drop function if exists public.studio_thread_route_wait(integer);
commit;
