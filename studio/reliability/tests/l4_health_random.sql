-- studio_board_health against a simple second opinion: 80 tasks, 45 rounds of random posts, turns, closings and relays.
-- The second opinion keeps the true history as it happens; the report has to work it out from the board. Repeatable (fixed seed).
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

create table t.truth (id uuid primary key, turn text, status text default 'open', entry int, posted int, route text, relayed int);
do $$
declare clock int := 0; r record; op int; who text; nt text; ns text; wrong int := 0; seen int := 0; first text; k int; step int; h jsonb; got text; want text; entered boolean; kinds text[] := '{}';
begin
  perform setseed(0.42);
  for k in 1..80 loop nt := (array['claude_thread', 'chatgpt_chat'])[1 + k % 2];
    insert into t.truth (id, turn, entry, route) values (t.mk('Z' || k, nt), nt, 0, case nt when 'claude_thread' then 'fired' end); end loop;
  for k in 1..45 loop
    step := (array[1, 7, 16, 50, 125, 185, 1445])[1 + floor(random() * 7)::int]; perform t.pass(step); clock := clock + step;
    h := t.health();
    for r in select * from t.truth loop
      got := (select string_agg(x->>'reason', ',') from jsonb_array_elements(h->'problems') x where x->>'task_id' = r.id::text);
      want := case when r.status <> 'open' then null
        when r.turn = 'chatgpt_chat' then case when clock - r.entry > 120 then 'waiting_chatgpt' end
        when r.turn = 'spitz' then case when clock - r.entry > 1440 then 'waiting_spitz' end
        when r.posted is not null then case when clock - r.posted > 1440 then 'gone_quiet' end
        when r.route = 'relayed' then case when clock - r.relayed > 180 then 'no_answer' end
        when r.route = 'expired' or clock - r.entry > 15 then 'not_delivered' end;
      seen := seen + 1; if want is not null and not want = any(kinds) then kinds := kinds || want; end if;
      if got is distinct from want then wrong := wrong + 1; first := coalesce(first, format('round %s: got %s, want %s, %s', k, got, want, row_to_json(r))); end if;
    end loop;
    for r in select * from t.truth loop
      op := floor(random() * 10)::int; who := (array['claude_thread', 'chatgpt_chat'])[1 + floor(random() * 2)::int]; nt := null; ns := null;
      if op <= 1 then continue;
      elsif op = 2 then if r.route = 'fired' then update public.studio_thread_routes set state = 'relayed', relayed_at = now() where id = (t.route(r.id)).id; update t.truth set route = 'relayed', relayed = clock where id = r.id; end if; continue;
      elsif op = 3 then if r.route = 'fired' then update public.studio_thread_routes set state = 'expired' where id = (t.route(r.id)).id; update t.truth set route = 'expired' where id = r.id; end if; continue;
      elsif op <= 5 then null;                                     -- a plain note
      elsif op = 6 then nt := r.turn;                              -- names the same turn again
      elsif op <= 8 then nt := (array['claude_thread', 'chatgpt_chat', 'spitz'])[1 + floor(random() * 3)::int];
        if random() < 0.2 then ns := (array['open', 'blocked', 'done'])[1 + floor(random() * 3)::int]; end if;
      else ns := case when r.status = 'open' then (array['blocked', 'done'])[1 + floor(random() * 2)::int] else 'open' end; end if;
      perform t.say(r.id, who, nt, 'note', 'x', ns);
      nt := coalesce(nt, r.turn); ns := coalesce(ns, r.status);
      entered := ns = 'open' and (r.status <> 'open' or nt <> r.turn);
      update t.truth set turn = nt, status = ns, entry = case when entered then clock else entry end,
        posted = case when ns = 'open' and nt = 'claude_thread' and who = 'claude_thread' then clock when entered then null else posted end,
        route = case when entered and nt = 'claude_thread' then 'fired' when nt <> 'claude_thread' or ns <> 'open' then null else route end where id = r.id;
    end loop;
  end loop;
  perform t.check(wrong = 0, seen || ' answers agree with the second opinion', wrong || ' differ. First: ' || coalesce(first, 'none'));
  perform t.check(array_length(kinds, 1) = 5, 'all five waiting reasons came up', array_to_string(kinds, ','));
end $$;
