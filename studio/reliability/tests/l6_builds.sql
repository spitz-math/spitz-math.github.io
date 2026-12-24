-- Tests for 20261224230000: the newest playable builds. Run in this folder: ../drift/zero_test.sh l6_builds.sql
\set lines `cat crew-lines.json`
select set_config('t.lines', :'lines', false);
grant usage on schema auth, storage to authenticated; grant execute on all functions in schema auth to authenticated;
grant select, insert, update, delete on storage.objects to authenticated;
insert into auth.users (id) values ('00000000-0000-0000-0000-00000000000a'), ('00000000-0000-0000-0000-00000000000b') on conflict do nothing;
insert into auth.oauth_clients values ('00000000-0000-0000-0000-0000000000c1', 'https://claude.ai/api/mcp/auth_callback', null) on conflict do nothing;
insert into auth.oauth_consents values ('00000000-0000-0000-0000-0000000000c1', '00000000-0000-0000-0000-00000000000a', null);
create function t.b(more jsonb default '{}') returns jsonb language sql as $$
  select '{"key":"golf","thing":"Mini Golf","note":"New holes","play":"https://claude.ai/artifact/AbCdEfGh1234"}'::jsonb || more $$;
create function t.no(p jsonb, a text default 'claude_thread') returns text language plpgsql as $$
begin perform public.studio_build_post(p, a); return null; exception when others then return sqlstate; end $$;
-- What a signed-in account can do with one stored picture. The row is undone.
create function t.put(path text, who text default '00000000-0000-0000-0000-00000000000a') returns boolean language plpgsql as $$
begin
  perform set_config('request.jwt.claims', jsonb_build_object('sub', who, 'role', 'authenticated')::text, true); set local role authenticated;
  insert into storage.objects (bucket_id, name) values ('studio-builds', path); raise exception 'accepted';
exception when others then return sqlerrm = 'accepted'; end $$;
do $$
declare j jsonb; r public.studio_builds; x text; first text; second text; b jsonb; before jsonb; n bigint; w0 bigint; w1 bigint; saved boolean;
begin
  select count(*) into w0 from net.http_request_queue;
  perform t.as_app('claude');
  j := public.studio_build_post(t.b(), 'claude_thread'); select * into r from public.studio_builds;
  perform t.check(r.who = 'claude_thread' and r.pic is null and r.at = now() and j -> 'pic' = 'null' and jsonb_array_length(j -> 'builds') = 1, 'a build without a picture', j::text);
  j := public.studio_build_post(t.b('{"picture":true}'), 'claude_thread'); first := j ->> 'pic';
  perform t.check(first ~ '^00000000-0000-0000-0000-00000000000a/golf/[0-9]+[.]jpg$' and j -> 'old_pic' = 'null', 'a place for its picture', j::text);
  perform t.check(t.put(first), 'the picture can be stored there');
  perform t.check(not t.put(first, '00000000-0000-0000-0000-00000000000b'), 'not by another account');
  perform t.check(not t.put('00000000-0000-0000-0000-00000000000a/golf/1700000000000.jpg') and not t.put('00000000-0000-0000-0000-00000000000a/x.html'), 'and nowhere else');
  j := public.studio_build_post(t.b('{"note":"Fixed"}'), 'claude_thread'); select * into r from public.studio_builds;
  perform t.check(r.note = 'Fixed' and r.pic = first and j -> 'old_pic' = 'null', 'a build without a new picture keeps the last one');
  j := public.studio_build_post(t.b('{"picture":true}'), 'claude_thread'); second := j ->> 'pic';
  perform t.check(second <> first and j ->> 'old_pic' = first and (select count(*) from public.studio_builds) = 1, 'a new picture gets a new place and names the old one', j::text);
  perform t.check(not t.put(first) and t.put(second), 'only the newest place is open');
  insert into storage.objects (bucket_id, name) values ('studio-builds', first), ('studio-builds', second), ('studio-assets', 'other');
  select jsonb_agg(to_jsonb(s)) into before from public.studio_builds s;
  foreach b in array array[null, '[]'::jsonb, '{}'::jsonb, '"x"'::jsonb, t.b('{"key":"Bad Key"}'), t.b('{"note":" "}'), t.b('{"note":null}'), t.b('{"thing":null}'), t.b('{"play":null}'), t.b(jsonb_build_object('note', repeat('x', 141)))] loop
    perform t.check(t.no(b) is not null, 'refused: ' || left(coalesce(b::text, 'null'), 70));
  end loop;
  perform t.check(t.no(t.b(), null) is not null, 'Claude has to say which one it is');
  for x in select jsonb_array_elements_text(current_setting('t.lines')::jsonb -> 'badLinks') loop
    perform t.check(t.no(t.b(jsonb_build_object('play', x))) is not null, 'link refused: ' || x);
    begin update public.studio_builds set play = x; saved := true; exception when check_violation then saved := false; end;
    perform t.check(not saved, 'also by the table itself');
  end loop;
  for x in select jsonb_array_elements_text(current_setting('t.lines')::jsonb -> 'private') loop
    if t.no(t.b(jsonb_build_object('note', x))) is null then perform t.check(false, 'private words saved: ' || x); end if;
    begin update public.studio_builds set note = left(x, 140); saved := true; exception when check_violation then saved := false; end;
    if saved then perform t.check(false, 'private words saved by hand: ' || x); end if;
  end loop;
  begin update public.studio_builds set pic = '00000000-0000-0000-0000-00000000000b/golf/1700000000000.jpg'; saved := true; exception when check_violation then saved := false; end;
  perform t.check(not saved, 'a build never points at another account''s picture');
  perform t.check((select jsonb_agg(to_jsonb(s)) from public.studio_builds s) = before, 'nothing refused changed anything');
  for x in select jsonb_array_elements_text(current_setting('t.lines')::jsonb -> 'goodLinks') loop perform t.check(t.no(t.b(jsonb_build_object('play', x))) is null, 'link saved: ' || x); end loop;
  perform t.check((select count(*) from net.http_request_queue) = w0, 'it wakes nobody');
  for i in 1..59 loop perform public.studio_build_post(t.b(jsonb_build_object('key', 'k' || i)), 'claude_thread'); end loop;
  perform t.check(t.no(t.b('{"key":"more"}')) is not null and (select count(*) from public.studio_builds) = 60, 'at most 60 games');
  delete from public.studio_builds where key like 'k%';
  insert into public.studio_builds (user_id, key, who, thing, note, play) values ('00000000-0000-0000-0000-00000000000b', 'theirs', 'claude', 'Other', 'Other', 'https://spitzmath.com/a.html');
  j := public.studio_build_post(t.b(), 'claude_thread');
  perform t.check(j::text not like '%theirs%', 'the list holds only your own games');
end $$;
select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-00000000000a","role":"authenticated"}', false);
set role authenticated;
create temp table seen as select (select count(*) from public.studio_builds) mine, (select count(*) from storage.objects) files;
create temp table gone as with d as (delete from storage.objects returning name) select name from d;
create temp table moved as with d as (update storage.objects set name = 'x' returning name) select name from d;
do $$ begin insert into public.studio_builds (user_id, key, who, thing, note, play) values (auth.uid(), 'x', 'spitz', 'x', 'x', 'https://spitzmath.com/a.html'); raise exception 'accepted'; exception when insufficient_privilege then null; end $$;
reset role;
select t.check((select mine = 1 and files = 2 from seen), 'an account reads its own builds and pictures only');
select t.check((select count(*) from gone) = 1 and (select name from storage.objects where bucket_id = 'studio-builds') = (select pic from public.studio_builds where key = 'golf'), 'only a picture no build uses can be removed');
select t.check((select count(*) from moved) = 0, 'a stored picture never changes');
select t.check(has_table_privilege('anon', 'public.studio_builds', 'select') = false and has_function_privilege('anon', 'public.studio_build_post(jsonb,text)', 'execute') = false, 'signed out: nothing');
select t.check((select not public and file_size_limit = 409600 and allowed_mime_types = array['image/jpeg'] from storage.buckets where id = 'studio-builds'), 'the bucket is private, small and JPEG only');
do $$ declare j jsonb; begin perform t.as_app('claude'); j := public.studio_build_post('{"key":"golf","gone":true}', 'claude_thread');
  perform t.check(j ->> 'old_pic' is not null and jsonb_array_length(j -> 'builds') = 0, 'a build can be taken down', j::text); end $$;
