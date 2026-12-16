-- Rollback with evidence stored: uploads stop, the owner can still read, the bucket stays.
select t.check((select array_agg(policyname) from pg_policies where schemaname = 'storage' and tablename = 'objects' and policyname like 'studio_playtest%') = array['studio_playtest_select_own']::name[], 'only the read policy stays');
select t.check(exists (select 1 from storage.buckets where id = 'studio-playtest'), 'a bucket holding evidence is kept');
