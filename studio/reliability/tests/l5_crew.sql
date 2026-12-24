-- Tests for 20261224180000: the crew. Run in this folder: ../drift/zero_test.sh l5_crew.sql
-- crew-lines.json: lines a check-in may and may not say. The tool's tests and the Office's use the same ones.
\set lines `cat crew-lines.json`
select set_config('t.lines', :'lines', false);
grant usage on schema auth to authenticated; -- Supabase has this; the stand-in schema does not
insert into auth.users (id) values ('00000000-0000-0000-0000-00000000000a'), ('00000000-0000-0000-0000-00000000000b') on conflict do nothing;
insert into auth.oauth_clients values ('00000000-0000-0000-0000-0000000000c1', 'https://claude.ai/api/mcp/auth_callback', null),
                                      ('00000000-0000-0000-0000-0000000000c2', 'https://chatgpt.com/connector_platform_oauth_redirect', null) on conflict do nothing;
insert into auth.oauth_consents values ('00000000-0000-0000-0000-0000000000c1', '00000000-0000-0000-0000-00000000000a', null),
                                       ('00000000-0000-0000-0000-0000000000c2', '00000000-0000-0000-0000-00000000000a', null);
create function t.one(k text, s text default 'working', d text default 'Building', ago int default null) returns jsonb language sql as $$
  select jsonb_build_array(jsonb_strip_nulls(jsonb_build_object('key', k, 'thing', 'Mini Golf', 'doing', d, 'state', s, 'minutes_ago', ago))) $$;
create function t.refused(p jsonb, a text default 'claude_thread') returns text language plpgsql as $$
begin perform public.studio_crew_check_in(p, a); return null; exception when others then return sqlstate; end $$;
do $$
declare x text; c text; saved boolean; before jsonb; j jsonb; r public.studio_crew; b jsonb; n bigint; w0 bigint; w1 bigint;
begin
  select count(*) into w0 from net.http_request_queue;
  perform t.as_app('claude');
  j := public.studio_crew_check_in(t.one('golf'), 'claude_thread');
  perform t.check(jsonb_array_length(j -> 'crew') = 1 and j #>> '{crew,0,who}' = 'claude_thread', 'a check-in comes back with its author', j::text);
  update public.studio_crew set since = now() - interval '1 hour', seen = now() - interval '1 hour';
  perform public.studio_crew_check_in(t.one('golf', 'working', 'Testing'), 'claude_thread'); select * into r from public.studio_crew;
  perform t.check(r.doing = 'Testing' and r.seen = now() and r.since = now() - interval '1 hour', 'a new line replaces the old one and keeps when the state began');
  update public.studio_crew set since = now() - interval '3 days', seen = now() - interval '3 days';
  perform public.studio_crew_check_in(t.one('golf'), 'claude_thread'); select * into r from public.studio_crew;
  perform t.check(r.since = now(), 'after three silent hours the same state starts a new clock');
  perform public.studio_crew_check_in(t.one('golf', 'needs_spitz'), 'claude_thread'); select * into r from public.studio_crew;
  perform t.check(r.since = now(), 'a new state starts its own clock');
  perform public.studio_crew_check_in(t.one('golf', 'resting', 'Old news', 30), 'claude_thread'); select * into r from public.studio_crew;
  perform t.check(r.state = 'needs_spitz', 'an older report never replaces a newer line');
  perform t.check(t.refused(t.one('golf'), null) is not null, 'Claude has to say which one it is');
  perform t.as_app('chatgpt');
  perform public.studio_crew_check_in(t.one('review'));
  perform t.check((select who from public.studio_crew where key = 'review') = 'chatgpt_chat', 'ChatGPT is recorded as ChatGPT');
  perform t.as_app('claude');
  foreach b in array array[null, '{}'::jsonb, '[]'::jsonb, '[{}]'::jsonb, '["x"]'::jsonb, t.one('Bad Key'), t.one('a', 'done'), t.one('a', 'working', ' '), t.one('a', 'working', repeat('x', 141)),
      t.one('a', 'working', 'see https://x.test'), t.one('a', 'working', 'mail a@b.test'), t.one('a', 'working', E'two\nlines'), t.one('a', 'working', 'x', -1), t.one('a', 'working', 'x', 99999),
      t.one('fine') || t.one('Bad Key')] loop
    perform t.check(t.refused(b) is not null, 'refused: ' || left(coalesce(b::text, 'null'), 70));
  end loop;
  perform t.check(not exists (select 1 from public.studio_crew where key in ('a', 'fine')), 'one bad line saves none of them');
  select jsonb_agg(to_jsonb(s) order by key) into before from public.studio_crew s;
  for x in select replace(l, ' ', g) from jsonb_array_elements_text(current_setting('t.lines')::jsonb -> 'private') l, unnest(array[' ', '  ', U&'\00a0', U&' \2003 ', U&'\3000\3000', U&'\1680']) g loop
    foreach b in array array[t.one('a', 'working', x), jsonb_set(t.one('a'), '{0,thing}', to_jsonb(left(x, 60))), t.one('fine') || t.one('golf', 'working', 'Safe words') || t.one('a', 'working', x)] loop
      begin perform public.studio_crew_check_in(b, 'claude_thread'); c := 'saved'; exception when others then c := sqlstate || sqlerrm; end;
      perform t.check(c like '22023Not saved.%' and position(x in c) = 0, 'private words refused, and not repeated: ' || x, c);
    end loop;
    begin insert into public.studio_crew (user_id, key, who, thing, doing, state) values ('00000000-0000-0000-0000-00000000000a', 'raw', 'claude', 'Mini Golf', x, 'working'); saved := true; exception when check_violation then saved := false; end;
    perform t.check(not saved, 'the table itself refuses: ' || x);
  end loop;
  perform t.check(t.refused(t.one('202-555-0142')) = '22023', 'a key is read too');
  perform t.check(t.refused(jsonb_set(t.one('a', 'working', 'ID 0000'), '{0,thing}', '"Student"')) = '22023', 'the two fields are read together');
  perform t.check((select jsonb_agg(to_jsonb(s) order by key) from public.studio_crew s) = before, 'a list with one private line in it changes nothing at all');
  for x in select replace(l, ' ', g) from jsonb_array_elements_text(current_setting('t.lines')::jsonb -> 'plain') l, unnest(array[' ', '  ', U&'\00a0', U&' \2003 ', U&'\3000\3000', U&'\1680']) g loop
    j := public.studio_crew_check_in(t.one('golf', 'working', x), 'claude_thread');
    perform t.check((select doing from public.studio_crew where key = 'golf') = x, 'ordinary words saved as written: ' || x);
  end loop;
  perform public.studio_crew_check_in(t.one('golf', 'needs_spitz'), 'claude_thread');
  select jsonb_agg((t.one('k' || i)) -> 0) into b from generate_series(1, 40) i; perform public.studio_crew_check_in(b, 'claude_thread');
  select jsonb_agg((t.one('m' || i)) -> 0) into b from generate_series(1, 30) i;
  perform t.check(t.refused(b) is not null and (select count(*) from public.studio_crew) = 42, 'at most 60 lines');
  perform public.studio_crew_check_in('[{"key":"golf","gone":true}]', 'claude_thread');
  perform t.check(not exists (select 1 from public.studio_crew where key = 'golf'), 'a line can be taken down');
  insert into public.studio_crew (user_id, key, who, thing, doing, state) values ('00000000-0000-0000-0000-00000000000b', 'other', 'claude_thread', 'Theirs', 'Private', 'working');
  j := public.studio_crew_check_in(t.one('golf'), 'claude_thread');
  perform t.check(j::text not like '%Theirs%', 'another account is never returned');
  set local role authenticated;
  select count(*) into n from public.studio_crew; perform set_config('t.n', n::text, true);
  begin insert into public.studio_crew (user_id, key, who, thing, doing, state) values (auth.uid(), 'x', 'spitz', 'x', 'x', 'working'); perform set_config('t.w', 'yes', true); exception when insufficient_privilege then perform set_config('t.w', 'no', true); end;
  reset role;
  perform t.check(current_setting('t.n')::int = 42, 'a signed-in reader sees only their own crew', current_setting('t.n'));
  perform t.check(current_setting('t.w') = 'no', 'nobody writes to the table directly');
  perform t.as_app('none');
  perform t.check(t.refused(t.one('golf')) is not null, 'signed out is refused');
  perform t.check(not has_table_privilege('anon', 'public.studio_crew', 'select') and not has_function_privilege('anon', 'public.studio_crew_check_in(jsonb,text)', 'execute')
    and not has_function_privilege('authenticated', 'public.studio_crew_plain(text)', 'execute'), 'anon gets nothing');
  select count(*) into w1 from net.http_request_queue;
  perform t.check(w0 = w1 and not exists (select 1 from public.studio_tasks), 'a check-in wakes nobody and makes no task');
end $$;
