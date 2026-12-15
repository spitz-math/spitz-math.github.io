-- Tests for 20261215120000_playtest_evidence_bucket.sql. Run from zero: ../drift/zero_test.sh playtest_evidence.sql
-- Private bucket for playtest screenshots + playtest.json; each owner reads and adds only in their own folder; nothing replaces a file.
insert into auth.users (id) values ('00000000-0000-0000-0000-00000000000a'), ('00000000-0000-0000-0000-00000000000b');
grant usage on schema storage, auth to authenticated; grant execute on all functions in schema auth to authenticated; grant select, insert, update, delete on storage.objects to authenticated;

select t.check((select not public and file_size_limit = 10485760 and allowed_mime_types = array['image/png','image/jpeg','application/json']
                from storage.buckets where id = 'studio-playtest'), 'bucket studio-playtest is private, 10 MB, png/jpeg/json only');
select t.check((select array_agg(policyname order by policyname) from pg_policies where schemaname = 'storage' and tablename = 'objects' and policyname like 'studio_playtest%')
               = array['studio_playtest_delete_own','studio_playtest_insert_own','studio_playtest_select_own']::name[], 'select, insert and delete policies only (no update: a stored file is never replaced)');
select t.check((select allowed_mime_types from storage.buckets where id = 'studio-assets') = array['image/png','image/jpeg','image/webp','image/gif'], 'the art bucket is unchanged');

select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-00000000000a","role":"authenticated"}', false);
set role authenticated;
insert into storage.objects (bucket_id, name) values ('studio-playtest', '00000000-0000-0000-0000-00000000000a/run-10/playtest.json');
reset role;
select t.check((select count(*) from storage.objects where bucket_id = 'studio-playtest') = 1, 'the owner adds a file in their own folder');

create function t.try_other() returns text language plpgsql as $$
begin
  perform set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-00000000000a","role":"authenticated"}', true);
  set local role authenticated;
  insert into storage.objects (bucket_id, name) values ('studio-playtest', '00000000-0000-0000-0000-00000000000b/run-10/x.png');
  return 'none';
exception when others then return sqlerrm; end $$;
select t.check(t.try_other() like '%row-level security%', 'nobody adds a file in someone else''s folder', t.try_other());

select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-00000000000b","role":"authenticated"}', false);
set role authenticated;
create temp table seen as select count(*) n from storage.objects where bucket_id = 'studio-playtest';
reset role;
select t.check((select n from seen) = 0, 'another account cannot see the owner''s evidence');
