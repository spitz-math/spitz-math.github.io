-- Playtest evidence off git (Kody 2026-12-15, card "Build it (upload to spitz.dev)").
-- The Claude worker's git push of playtest screenshots was refused again and again by its permission check, so a
-- playtest's screenshots and playtest.json now go to this PRIVATE bucket through one-use signed upload links
-- (Sprite Drop tool playtest_upload_links) instead of a git branch. Nothing here is public.
-- Folder = <owner id>/run-<run id>/<file>; the tools only hand out links for a run the caller can read.
-- No update or delete policy: a stored file is never replaced or removed by a signed-in caller (cleanup = dashboard only).
-- Insert only at the canonical path <uid>/run-<id>/<name> for a run the caller can read (ChatGPT review 2026-12-15). Rollback: rollback/20261215120000_playtest_evidence_bucket_rollback.sql
begin;

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('studio-playtest', 'studio-playtest', false, 10485760, array['image/png','image/jpeg','application/json'])
on conflict (id) do update set public = false, file_size_limit = 10485760, allowed_mime_types = array['image/png','image/jpeg','application/json'];

drop policy if exists "studio_playtest_select_own" on storage.objects;
drop policy if exists "studio_playtest_insert_own" on storage.objects;
drop policy if exists "studio_playtest_delete_own" on storage.objects;

create policy "studio_playtest_select_own" on storage.objects
for select to authenticated
using (bucket_id = 'studio-playtest' and (storage.foldername(name))[1] = (select auth.uid())::text);

create policy "studio_playtest_insert_own" on storage.objects
for insert to authenticated
with check (
  bucket_id = 'studio-playtest'
  and (storage.foldername(name))[1] = (select auth.uid())::text
  and name ~ '^[0-9a-f-]{36}/run-[1-9][0-9]{0,11}/[a-z0-9][a-z0-9_-]{0,79}\.(png|jpg|json)$'
  and exists (select 1 from public.studio_playtest_runs r
              where r.id::text = substring(name from '/run-([1-9][0-9]{0,11})/') and r.status in ('running', 'completed'))
);

commit;
