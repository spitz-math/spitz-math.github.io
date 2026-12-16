-- Tests for 20261215120000_playtest_evidence_bucket.sql. Run from zero: ../drift/zero_test.sh playtest_evidence.sql
-- Private bucket for playtest screenshots + playtest.json; each owner reads and adds only in their own folder; nothing replaces a file.
insert into auth.users (id) values ('00000000-0000-0000-0000-00000000000a'), ('00000000-0000-0000-0000-00000000000b');
grant usage on schema storage, auth to authenticated; grant execute on all functions in schema auth to authenticated;
-- one running run (id 10) of Kody's, one cancelled run (id 11)
insert into public.studio_tasks (id, user_id, project, title, brief, turn, created_by, request_key, job_type, created_by_app)
values ('00000000-0000-0000-0000-0000000000f1', '00000000-0000-0000-0000-00000000000a', 'spitz-arcade', 'Playtest', 'brief', 'claude', 'spitz', 'evidence-test-1', 'playtest', 'dashboard');
insert into public.studio_playtest_runs (id, task_id, user_id, game, kind, commit_sha, build_path, build_sha256, config, runner_sha, profile_version, created_by, status, finished_at)
values (10, '00000000-0000-0000-0000-0000000000f1', '00000000-0000-0000-0000-00000000000a', 'fishing', 'baseline', repeat('a',40), 'games/fishing.html', repeat('b',64),
        '{"set":"mult","viewport":"1366x620","cpu_slowdown":1}', repeat('c',40), 'u@1', 'claude', 'running', null),
       (11, '00000000-0000-0000-0000-0000000000f1', '00000000-0000-0000-0000-00000000000a', 'fishing', 'baseline', repeat('d',40), 'games/fishing.html', repeat('b',64),
        '{"set":"mult","viewport":"1366x620","cpu_slowdown":1}', repeat('c',40), 'u@1', 'claude', 'cancelled', now()); grant select, insert, update, delete on storage.objects to authenticated;

select t.check((select not public and file_size_limit = 10485760 and allowed_mime_types = array['image/png','image/jpeg','application/json']
                from storage.buckets where id = 'studio-playtest'), 'bucket studio-playtest is private, 10 MB, png/jpeg/json only');
select t.check((select array_agg(policyname order by policyname) from pg_policies where schemaname = 'storage' and tablename = 'objects' and policyname like 'studio_playtest%')
               = array['studio_playtest_insert_own','studio_playtest_select_own']::name[], 'select and insert policies only (no update or delete: a stored file is never replaced)');
select t.check((select allowed_mime_types from storage.buckets where id = 'studio-assets') = array['image/png','image/jpeg','image/webp','image/gif'], 'the art bucket is unchanged');

select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-00000000000a","role":"authenticated"}', false);
set role authenticated;
insert into storage.objects (bucket_id, name) values ('studio-playtest', '00000000-0000-0000-0000-00000000000a/run-10/playtest.json');
reset role;
select t.check((select count(*) from storage.objects where bucket_id = 'studio-playtest') = 1, 'the owner adds playtest.json for their running run');
set role authenticated;
create temp table del as with d as (delete from storage.objects where bucket_id = 'studio-playtest' returning 1) select count(*) n from d;
reset role;
select t.check((select n from del) = 0, 'a signed-in caller cannot delete stored evidence');

create function t.try_put(path text) returns text language plpgsql as $$
begin
  perform set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-00000000000a","role":"authenticated"}', true);
  set local role authenticated;
  insert into storage.objects (bucket_id, name) values ('studio-playtest', path);
  raise exception 'accepted';  -- undo the row and the role switch
exception when others then return case when sqlerrm = 'accepted' then 'none' else sqlerrm end; end $$;
select t.check(t.try_put('00000000-0000-0000-0000-00000000000b/run-10/x.png') like '%row-level security%', 'nobody adds a file in someone else''s folder');
select t.check(t.try_put('00000000-0000-0000-0000-00000000000a/notes/x.png') like '%row-level security%', 'only the canonical run-<id>/ folder');
select t.check(t.try_put('00000000-0000-0000-0000-00000000000a/run-10/sub/x.png') like '%row-level security%', 'no sub-folders');
select t.check(t.try_put('00000000-0000-0000-0000-00000000000a/run-10/X.html') like '%row-level security%', 'only lowercase png/jpg/json names');
select t.check(t.try_put('00000000-0000-0000-0000-00000000000a/run-010/x.png') like '%row-level security%', 'one path per run: no zero-padded run number');
select t.check(t.try_put('00000000-0000-0000-0000-00000000000a/run-99/x.png') like '%row-level security%', 'only for a run that exists');
select t.check(t.try_put('00000000-0000-0000-0000-00000000000a/run-11/x.png') like '%row-level security%', 'not for a cancelled run');
select t.check(t.try_put('00000000-0000-0000-0000-00000000000a/run-10/x.png') = 'none', 'a screenshot for the running run is accepted');

select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-00000000000b","role":"authenticated"}', false);
set role authenticated;
create temp table seen as select count(*) n from storage.objects where bucket_id = 'studio-playtest';
reset role;
select t.check((select n from seen) = 0, 'another account cannot see the owner''s evidence');
