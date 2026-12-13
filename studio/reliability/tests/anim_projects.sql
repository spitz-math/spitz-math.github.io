-- Tests for 20261213200000_animation_projects.sql (Animation Studio P2), on top of locked approvals + proofs.
-- Run with the reliability harness (studio/reliability/tests/run.sh, kept on branch claude/project-thread-1yi1un):
--   ./run.sh anim_projects.sql $M/20261118000000_worker_identities.sql $M/20261118010000_typed_tasks_refs_status.sql \
--     m1_legacy_seed.sql m1_sessions_stub.sql $M/20261118020000_locked_approvals.sql $M/20261118030000_parents_and_proofs.sql \
--     $M/20261213200000_animation_projects.sql
create function t.who(name text) returns void language plpgsql as $$
begin
  perform set_config('request.jwt.claims', case name
    when 'kody'      then '{"sub":"00000000-0000-0000-0000-00000000000a","role":"authenticated","session_id":"00000000-0000-0000-0000-0000000005a1"}'
    when 'kody_old'  then '{"sub":"00000000-0000-0000-0000-00000000000a","role":"authenticated","session_id":"00000000-0000-0000-0000-0000000005e0"}'
    when 'claude'    then '{"sub":"00000000-0000-0000-0000-00000000000a","role":"authenticated","client_id":"00000000-0000-0000-0000-0000000000c1","session_id":"00000000-0000-0000-0000-0000000005c1"}'
    when 'chatgpt'   then '{"sub":"00000000-0000-0000-0000-00000000000a","role":"authenticated","client_id":"00000000-0000-0000-0000-0000000000c2","session_id":"00000000-0000-0000-0000-0000000005c2"}'
    when 'forged'    then '{"sub":"00000000-0000-0000-0000-00000000000a","role":"authenticated","session_id":"00000000-0000-0000-0000-0000000005c2"}'
    when 'stranger'  then '{"sub":"00000000-0000-0000-0000-00000000000b","role":"authenticated","session_id":"00000000-0000-0000-0000-0000000005b1"}'
    when 'worker'    then '{"role":"service_role"}'
    else '' end, false);
end $$;
insert into auth.users values ('00000000-0000-0000-0000-00000000000b');
insert into auth.sessions values ('00000000-0000-0000-0000-0000000005b1', '00000000-0000-0000-0000-00000000000b', null, null);
create function t.err(sql text) returns text language plpgsql as $$ begin execute sql; return 'none'; exception when others then return sqlerrm; end $$;
create function t.drop(name text) returns uuid language sql as $$
  insert into public.studio_assets (user_id, task_id, file_name, original_name, sha256)
  values ('00000000-0000-0000-0000-00000000000a', 'loose', name, name, encode(digest(name || clock_timestamp()::text, 'sha256'), 'hex')) returning id $$;
create function t.sha(id uuid) returns text language sql as $$ select sha256 from public.studio_assets where studio_assets.id = $1 $$;
create function t.doc(sheet uuid, frames int default 8, extra text default '') returns jsonb language sql as $$
  select jsonb_build_object('kind', 'spitz.animation', 'version', 2, 'sha256', t.sha(sheet), 'cols', frames, 'rows', 1, 'note', extra,
    'cells', (select jsonb_agg(jsonb_build_object('points', '{}'::jsonb, 'offset', jsonb_build_object('x', 0, 'y', 0))) from generate_series(1, frames)),
    'sequences', jsonb_build_array(jsonb_build_object('name', 'main', 'frames', (select jsonb_agg(jsonb_build_object('cell', i - 1, 'ms', 100)) from generate_series(1, frames) i)))) $$;
create function t.p(id uuid) returns public.studio_anim_projects language sql as $$ select * from public.studio_anim_projects where studio_anim_projects.id = $1 $$;

do $$
declare sheet uuid; other uuid; held uuid; r jsonb; pid uuid; pid2 uuid; e text; who text; d1 jsonb; d2 jsonb; n bigint; sha1 text; sha3 text; dv int;
begin
  perform t.who('claude'); sheet := t.drop('hoop_buds_sheet.png'); other := t.drop('other_sheet.png'); held := t.drop('held_sheet.png');
  d1 := t.doc(sheet);

  -- 1. create: by an AI or by Kody, tied to the exact stored file
  perform t.who('chatgpt');
  r := public.studio_anim_create(sheet, 'hoop_bud', 'jump_shot', d1, null, null);
  pid := (r ->> 'project_id')::uuid;
  perform t.check((r ->> 'rev')::int = 1 and (t.p(pid)).head_rev = 1 and (t.p(pid)).source_sha256 = t.sha(sheet) and (t.p(pid)).asset_id = sheet,
                  'create: ChatGPT starts a project, revision 1, linked to the asset id and SHA-256', r::text);
  perform t.check((t.p(pid)).created_by = 'chatgpt_chat' and (select by_agent from public.studio_anim_revisions where project_id = pid and rev = 1) = 'chatgpt_chat',
                  'create: who made it is recorded', (t.p(pid)).created_by);
  perform t.check((select doc_sha256 from public.studio_anim_revisions where project_id = pid) = encode(sha256(convert_to(d1::text, 'UTF8')), 'hex'),
                  'create: document checksum is the SHA-256 of the stored JSON', null);
  perform t.who('claude');
  r := public.studio_anim_create(sheet, 'hoop_bud', 'dribble', t.doc(sheet), null, 'claude_thread');
  pid2 := (r ->> 'project_id')::uuid;
  perform t.check((select count(*) from public.studio_anim_projects where asset_id = sheet) = 2 and (t.p(pid2)).created_by = 'claude_thread',
                  'create: several animations per character, Claude can start one too', null);
  e := t.err(format($q$ select public.studio_anim_create(%L, 'hoop_bud', 'jump_shot', %L) $q$, sheet, d1));
  perform t.check(e like 'There is already%', 'create: names are unique per character', e);
  e := t.err(format($q$ select public.studio_anim_create(%L, 'hoop_bud', 'other', %L) $q$, other, d1));
  perform t.check(e like '%different sheet%', 'create: a document made for another sheet is refused', e);
  e := t.err(format($q$ select public.studio_anim_create(%L, 'Hoop Bud!', 'x', %L) $q$, sheet, d1));
  perform t.check(e like 'Character and name%', 'create: names are checked', e);
  e := t.err(format($q$ select public.studio_anim_create(%L, 'hoop_bud', 'big', %L) $q$, sheet, jsonb_set(d1, '{note}', to_jsonb(repeat('x', 600000)))));
  perform t.check(e like '%over 512 KB%', 'create: documents over 512 KB are refused', e);
  e := t.err(format($q$ select public.studio_anim_create(%L, 'hoop_bud', 'bad', '{"kind":"other"}') $q$, sheet));
  perform t.check(e like 'Not an Animation Studio document%', 'create: other JSON is refused', e);
  perform t.who('worker');
  e := t.err(format($q$ select public.studio_anim_create(%L, 'hoop_bud', 'worker', %L) $q$, sheet, d1));
  perform t.check(e <> 'none', 'create: a server key with no sign-in cannot write', e);
  perform t.who('stranger');
  e := t.err(format($q$ select public.studio_anim_create(%L, 'hoop_bud', 'theirs', %L) $q$, sheet, d1));
  perform t.check(e like 'No picture%', 'create: another account cannot animate Kody''s file', e);

  -- 2. autosave: shared draft with a version guard, nothing permanent yet
  perform t.who('kody');
  dv := (t.p(pid)).draft_version;
  r := public.studio_anim_autosave(pid, t.doc(sheet, 8, 'edit 1'), dv);
  perform t.check((r ->> 'draft_version')::int = dv + 1 and (t.p(pid)).draft ->> 'note' = 'edit 1' and (t.p(pid)).draft_by = 'spitz',
                  'autosave: Kody''s edit lands in the draft', r::text);
  perform t.check((select count(*) from public.studio_anim_revisions where project_id = pid) = 1, 'autosave: does not add revisions', null);
  perform t.who('claude');
  r := public.studio_anim_autosave(pid, t.doc(sheet, 8, 'stale'), dv);
  perform t.check((r ->> 'conflict')::boolean and (t.p(pid)).draft ->> 'note' = 'edit 1' and r ->> 'draft_by' = 'spitz',
                  'autosave: an editor holding an old version gets a conflict, not an overwrite', r::text);

  -- 3. commit: permanent revisions, conflicts, no empty revisions
  perform t.who('kody');
  r := public.studio_anim_commit(pid, t.doc(sheet, 8, 'edit 1'), 1, 'Smoother gather');
  perform t.check((r ->> 'rev')::int = 2 and (t.p(pid)).head_rev = 2 and (t.p(pid)).draft is null, 'commit: revision 2 saved, draft cleared', r::text);
  r := public.studio_anim_commit(pid, t.doc(sheet, 8, 'edit 1'), 2, 'same again');
  perform t.check((r ->> 'unchanged')::boolean and (t.p(pid)).head_rev = 2, 'commit: the same document again makes no new revision', r::text);
  r := public.studio_anim_commit(pid, t.doc(sheet, 8, 'old base'), 1, 'from an old copy');
  perform t.check((r ->> 'conflict')::boolean and (t.p(pid)).head_rev = 2, 'commit: from an old revision is a conflict', r::text);
  perform t.who('chatgpt');
  r := public.studio_anim_commit(pid, t.doc(sheet, 8, 'gpt pass'), 2, 'ChatGPT timing pass');
  perform t.check((r ->> 'rev')::int = 3, 'commit: ChatGPT can add a revision', r::text);
  sha3 := r ->> 'doc_sha256';

  -- 4. revisions are permanent, even for the table owner
  e := t.err(format($q$ update public.studio_anim_revisions set summary = 'x' where project_id = %L $q$, pid));
  perform t.check(e like '%permanent%', 'history: revisions cannot be edited', e);
  e := t.err(format($q$ delete from public.studio_anim_revisions where project_id = %L $q$, pid));
  perform t.check(e like '%permanent%', 'history: revisions cannot be deleted', e);
  e := t.err('truncate public.studio_anim_revisions cascade');
  perform t.check(e like '%permanent%', 'history: revisions cannot be truncated', e);

  -- 5. restore: an old revision comes back as the newest one; history stays
  perform t.who('kody');
  r := public.studio_anim_restore(pid, 1, 3);
  perform t.check((r ->> 'rev')::int = 4 and (r ->> 'restored_from')::int = 1
                  and (select doc from public.studio_anim_revisions where project_id = pid and rev = 4) = (select doc from public.studio_anim_revisions where project_id = pid and rev = 1)
                  and (select count(*) from public.studio_anim_revisions where project_id = pid) = 4,
                  'restore: revision 1 restored as revision 4, all four kept', r::text);
  r := public.studio_anim_restore(pid, 2, 3);
  perform t.check((r ->> 'conflict')::boolean, 'restore: from an old head is a conflict', r::text);
  r := public.studio_anim_commit(pid, t.doc(sheet, 8, 'gpt pass'), 4, 'back to the ChatGPT pass');
  perform t.check((r ->> 'rev')::int = 5, 'commit after restore', r::text);
  sha3 := r ->> 'doc_sha256';

  -- 6. review: anyone working on it can ask; only the newest revision
  perform t.who('claude');
  e := t.err(format($q$ select public.studio_anim_request_review(%L, 4) $q$, pid));
  perform t.check(e like 'Only the newest%', 'review: an older revision cannot be sent', e);
  r := public.studio_anim_request_review(pid, 5, 'Jump shot ready', 'claude_thread');
  perform t.check((t.p(pid)).status = 'in_review' and (t.p(pid)).review_rev = 5 and (t.p(pid)).review_by = 'claude_thread', 'review: Claude sends revision 5 to Kody', r::text);

  -- 7. nobody but Kody's own sign-in can decide
  foreach who in array array['chatgpt', 'claude', 'forged', 'kody_old', 'worker', 'none'] loop
    perform t.who(who);
    e := t.err(format($q$ select public.studio_anim_decide(%L, 5, %L, 'approved') $q$, pid, sha3));
    perform t.check(e <> 'none' and (t.p(pid)).status = 'in_review', 'decide refused: ' || who, left(e, 90));
  end loop;
  foreach who in array array['chatgpt', 'claude', 'worker', 'none'] loop
    perform t.who(who);
    e := t.err(format($q$ insert into public.studio_anim_approvals (project_id, rev, doc_sha256, source_sha256, verdict, user_id, session_id, method)
                         values (%L, 5, %L, %L, 'approved', '00000000-0000-0000-0000-00000000000a', '00000000-0000-0000-0000-0000000005a1', 'spitz_dev_page') $q$, pid, sha3, t.sha(sheet)));
    perform t.check(e <> 'none', 'direct approval insert refused: ' || who, left(e, 90));
  end loop;
  perform t.check((select count(*) from public.studio_anim_approvals) = 0, 'decide: no approval rows were written by anyone else', null);

  -- 8. Kody decides on the exact revision; the artwork must be approved first and is never approved by this
  perform t.who('kody');
  e := t.err(format($q$ select public.studio_anim_decide(%L, 5, %L, 'approved') $q$, pid, repeat('0', 64)));
  perform t.check(e like 'The page showed a different revision%', 'decide: wrong checksum refused', e);
  e := t.err(format($q$ select public.studio_anim_decide(%L, 4, %L, 'approved') $q$, pid, sha3));
  perform t.check(e like 'Revision 4 is no longer the newest%', 'decide: an older revision refused', e);
  e := t.err(format($q$ select public.studio_anim_decide(%L, 5, %L, 'approved') $q$, pid, sha3));
  perform t.check(e like 'Approve the sprite sheet itself first%' and (select status from public.studio_assets where id = sheet) = 'held',
                  'decide: animation approval needs the sheet approved first, and does not approve it', e);
  e := t.err(format($q$ select public.studio_anim_decide(%L, 5, %L, 'changes') $q$, pid, sha3));
  perform t.check(e = 'Say what to change.', 'decide: changes needs a note', e);
  r := public.studio_anim_decide(pid, 5, sha3, 'changes', 'Release one frame later', 'spitz_dev_page', 'iPhone Safari');
  perform t.check((t.p(pid)).status = 'changes' and (t.p(pid)).approved_rev is null, 'decide: changes recorded on revision 5', r::text);
  perform public.studio_approve(sheet, t.sha(sheet), 'approved');
  r := public.studio_anim_decide(pid, 5, sha3, 'approved', null, 'spitz_dev_page', 'iPhone Safari');
  perform t.check((t.p(pid)).status = 'approved' and (t.p(pid)).approved_rev = 5, 'decide: Kody approves revision 5 once the sheet is approved', r::text);
  perform t.check((select count(*) from public.studio_anim_approvals where project_id = pid) = 2
                  and (select bool_and(user_id = '00000000-0000-0000-0000-00000000000a' and session_id = '00000000-0000-0000-0000-0000000005a1' and doc_sha256 = sha3) from public.studio_anim_approvals),
                  'decide: each decision records Kody, his session and the revision checksum', null);
  e := t.err(format($q$ update public.studio_anim_approvals set verdict = 'rejected' where project_id = %L $q$, pid));
  perform t.check(e like '%permanent%', 'decide: decisions cannot be changed', e);
  perform t.check((select count(*) from public.studio_approvals where asset_id = sheet) = 1, 'separate: the sheet has only its own art approval', null);

  -- 9. new work after approval: head goes back to draft, the approved revision stays approved
  perform t.who('chatgpt');
  r := public.studio_anim_commit(pid, t.doc(sheet, 8, 'v6'), 5, 'tweak');
  perform t.check((t.p(pid)).status = 'draft' and (t.p(pid)).approved_rev = 5 and (t.p(pid)).head_rev = 6, 'after approval: new revision is a draft, approved revision 5 kept', null);

  -- 10. rows are private to the owner
  perform t.who('stranger');
  e := t.err(format($q$ select public.studio_anim_autosave(%L, %L, 0) $q$, pid, d1));
  perform t.check(e like 'No animation project%', 'private: another account cannot write', e);
  e := t.err(format($q$ select public.studio_anim_commit(%L, %L, 6) $q$, pid, d1));
  perform t.check(e like 'No animation project%', 'private: another account cannot commit', e);
end $$;

-- 11. row-level security as the real API role sees it
grant usage on schema t, auth to authenticated; grant all on all tables in schema t to authenticated; grant all on all sequences in schema t to authenticated;
grant execute on all functions in schema t, auth to authenticated;
set role authenticated;
select t.who('stranger');
do $$ begin
  perform t.check((select count(*) from public.studio_anim_projects) = 0 and (select count(*) from public.studio_anim_revisions) = 0
                  and (select count(*) from public.studio_anim_approvals) = 0, 'RLS: another account sees nothing', null);
end $$;
select t.who('kody');
do $$ declare e text; begin
  perform t.check((select count(*) from public.studio_anim_projects) = 2 and (select count(*) from public.studio_anim_revisions) = 7
                  and (select count(*) from public.studio_anim_approvals) = 2, 'RLS: Kody sees his projects, revisions and decisions', null);
  e := t.err($q$ update public.studio_anim_projects set status = 'approved' $q$);
  perform t.check(e like 'permission denied%', 'RLS: no direct status writes from the API', e);
  e := t.err($q$ insert into public.studio_anim_revisions (project_id, rev, doc, doc_sha256, source_sha256, by_agent) select id, 99, '{}', repeat('a', 64), source_sha256, 'spitz' from public.studio_anim_projects limit 1 $q$);
  perform t.check(e like 'permission denied%', 'RLS: no direct revision writes from the API', e);
  perform t.check(public.studio_schema() ->> 'animation' = '1', 'schema: dashboard can see the animation tables are there', null);
end $$;
reset role;
