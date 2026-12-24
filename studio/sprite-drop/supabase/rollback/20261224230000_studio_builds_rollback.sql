-- Undo 20261224230000_studio_builds.sql. Only the shortcuts and their pictures' places are lost; the games are untouched.
-- Redeploy sprite-drop without post_build first. The Office shows no Play buttons when the table is missing.
-- The private bucket stays, with nobody able to read or write it. Empty and delete it in the dashboard if wanted.
begin;
drop policy if exists "studio_builds_select_own" on storage.objects;
drop policy if exists "studio_builds_insert_own" on storage.objects;
drop policy if exists "studio_builds_delete_unused" on storage.objects;
drop function if exists public.studio_build_post(jsonb, text);
drop table if exists public.studio_builds;
commit;
