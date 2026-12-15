-- After rollback/20261215120000_playtest_evidence_bucket_rollback.sql on an EMPTY bucket: policies gone, bucket gone, art bucket untouched.
select t.check(not exists (select 1 from pg_policies where schemaname = 'storage' and tablename = 'objects' and policyname like 'studio_playtest%'), 'the playtest policies are removed');
select t.check(not exists (select 1 from storage.buckets where id = 'studio-playtest'), 'the empty playtest bucket is removed');
select t.check(exists (select 1 from storage.buckets where id = 'studio-assets'), 'the art bucket stays');
