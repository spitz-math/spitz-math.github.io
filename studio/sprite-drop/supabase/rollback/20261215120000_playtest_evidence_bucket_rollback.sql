-- Rollback of 20261215120000_playtest_evidence_bucket.sql. Removes the policies; the bucket is removed only when empty
-- (stored evidence is kept: delete it in the dashboard first if Kody wants it gone).
begin;
drop policy if exists "studio_playtest_select_own" on storage.objects;
drop policy if exists "studio_playtest_insert_own" on storage.objects;
drop policy if exists "studio_playtest_delete_own" on storage.objects;
delete from storage.buckets b where b.id = 'studio-playtest' and not exists (select 1 from storage.objects o where o.bucket_id = 'studio-playtest');
commit;
