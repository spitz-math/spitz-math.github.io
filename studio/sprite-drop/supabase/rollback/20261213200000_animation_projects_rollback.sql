-- Undo 20261213200000_animation_projects.sql. Drops every animation project, revision and decision: export anything worth
-- keeping first (select doc from studio_anim_revisions). Artwork, art approvals and tasks are not touched.
begin;
drop function if exists public.studio_anim_decide(uuid, int, text, text, text, text, text);
drop function if exists public.studio_anim_request_review(uuid, int, text, text);
drop function if exists public.studio_anim_restore(uuid, int, int, text);
drop function if exists public.studio_anim_commit(uuid, jsonb, int, text, text);
drop function if exists public.studio_anim_autosave(uuid, jsonb, int, text);
drop function if exists public.studio_anim_create(uuid, text, text, jsonb, text, text);
drop function if exists public.studio_anim_write_rev(public.studio_anim_projects, jsonb, text, int, text);
drop function if exists public.studio_anim_get(uuid);
-- the permanence triggers block deletes, so drop the tables (not their rows) with them
drop table if exists public.studio_anim_approvals;
drop table if exists public.studio_anim_revisions;
drop table if exists public.studio_anim_projects;
drop function if exists public.studio_anim_approvals_guard();
drop function if exists public.studio_anim_permanent();
drop function if exists public.studio_anim_check_doc(jsonb, text);
drop function if exists public.studio_anim_doc_sha(jsonb);
create or replace function public.studio_schema() returns jsonb language sql stable set search_path = '' as $$
  select jsonb_build_object('identities', 2, 'typed_tasks', 1, 'asset_status', 1, 'approvals', 2, 'proofs', 1, 'legacy_held', 1,
    'turns', jsonb_build_array('spitz', 'chatgpt_chat', 'openai_worker', 'claude', 'claude_thread'))
$$;
commit;
