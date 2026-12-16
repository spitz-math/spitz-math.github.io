-- Rollback of 20261215120000_playtest_evidence_bucket.sql. Stops new uploads; the owner can still READ stored evidence
-- (select policy kept), and the bucket is removed only when empty. To remove everything: delete the files in the dashboard,
-- then drop "studio_playtest_select_own" and the bucket row.
begin;
drop policy if exists "studio_playtest_insert_own" on storage.objects;
drop policy if exists "studio_playtest_delete_own" on storage.objects;
do $$ begin
  if not exists (select 1 from storage.objects where bucket_id = 'studio-playtest') then
    drop policy if exists "studio_playtest_select_own" on storage.objects;
    delete from storage.buckets where id = 'studio-playtest';
  end if;
end $$;
commit;
