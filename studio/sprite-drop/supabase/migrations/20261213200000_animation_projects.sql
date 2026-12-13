-- Animation Studio P2: animation projects saved apart from the artwork, with permanent revisions and their own approvals.
--
-- A project animates ONE stored Sprite Drop file (asset id + its exact SHA-256). The artwork is never copied or changed.
-- * studio_anim_projects   one row per animation project (a character can have many: jump_shot, dribble, idle...)
--                          holds the shared working draft (autosave) and the review/approval state of the head revision
-- * studio_anim_revisions  permanent snapshots of the editor document (version 2 JSON). Never updated or deleted.
-- * studio_anim_approvals  Kody's decisions on one exact revision (by revision number + document SHA-256).
--                          Separate from artwork approvals: approving an animation never approves the sheet, and an
--                          animation can only be approved once the sheet itself is approved.
-- Writes go through the functions below only (no table write grants). ChatGPT and Claude may create, autosave, commit,
-- restore and ask for review through their own sign-ins (P3 adds the Sprite Drop tools); only Kody's direct spitz.dev
-- sign-in can decide (studio_human_session, the same check art approvals use).

create table public.studio_anim_projects (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  asset_id uuid not null references public.studio_assets(id),
  source_sha256 text not null check (source_sha256 ~ '^[0-9a-f]{64}$'),
  character text not null check (character ~ '^[a-z][a-z0-9_]{0,39}$'),
  name text not null check (name ~ '^[a-z][a-z0-9_]{0,39}$'),
  status text not null default 'draft' check (status in ('draft', 'in_review', 'approved', 'changes', 'rejected')),
  head_rev int not null default 0,
  approved_rev int,
  review_rev int, review_note text, review_by text, review_at timestamptz,
  draft jsonb, draft_version int not null default 0, draft_by text, draft_at timestamptz,
  created_by text not null, created_at timestamptz not null default clock_timestamp(), updated_at timestamptz not null default clock_timestamp(),
  unique (user_id, character, name)
);
create index studio_anim_projects_asset on public.studio_anim_projects (asset_id);

create table public.studio_anim_revisions (
  id bigserial primary key,
  project_id uuid not null references public.studio_anim_projects(id) on delete restrict,
  rev int not null check (rev >= 1),
  doc jsonb not null,
  doc_sha256 text not null check (doc_sha256 ~ '^[0-9a-f]{64}$'),
  source_sha256 text not null,
  summary text,
  restored_from int,
  by_agent text not null, by_app text, user_id uuid,
  at timestamptz not null default clock_timestamp(),
  unique (project_id, rev)
);

create table public.studio_anim_approvals (
  id bigserial primary key,
  project_id uuid not null references public.studio_anim_projects(id) on delete restrict,
  rev int not null,
  doc_sha256 text not null,
  source_sha256 text not null,
  verdict text not null check (verdict in ('approved', 'changes', 'rejected')),
  note text,
  user_id uuid not null, session_id uuid not null,
  method text not null, device text,
  at timestamptz not null default clock_timestamp()
);

alter table public.studio_anim_projects enable row level security;
alter table public.studio_anim_revisions enable row level security;
alter table public.studio_anim_approvals enable row level security;
create policy studio_anim_projects_own on public.studio_anim_projects for select to authenticated using (user_id = (select auth.uid()));
create policy studio_anim_revisions_own on public.studio_anim_revisions for select to authenticated
  using (exists (select 1 from public.studio_anim_projects p where p.id = project_id and p.user_id = (select auth.uid())));
create policy studio_anim_approvals_own on public.studio_anim_approvals for select to authenticated
  using (exists (select 1 from public.studio_anim_projects p where p.id = project_id and p.user_id = (select auth.uid())));
revoke all on public.studio_anim_projects, public.studio_anim_revisions, public.studio_anim_approvals from anon, authenticated;
grant select on public.studio_anim_projects, public.studio_anim_revisions, public.studio_anim_approvals to authenticated;

-- revisions and approvals are permanent; approvals only come from Kody's own sign-in, for the exact revision shown
create function public.studio_anim_permanent() returns trigger language plpgsql set search_path = '' as $$
begin raise exception '% rows are permanent: they cannot be changed or deleted.', tg_table_name using errcode = '42501'; end $$;
create trigger studio_anim_revisions_permanent before update or delete on public.studio_anim_revisions for each row execute function public.studio_anim_permanent();
create trigger studio_anim_revisions_no_truncate before truncate on public.studio_anim_revisions for each statement execute function public.studio_anim_permanent();
create trigger studio_anim_approvals_permanent before update or delete on public.studio_anim_approvals for each row execute function public.studio_anim_permanent();
create trigger studio_anim_approvals_no_truncate before truncate on public.studio_anim_approvals for each statement execute function public.studio_anim_permanent();

create function public.studio_anim_approvals_guard() returns trigger language plpgsql security definer set search_path = '' as $$
declare sid uuid := public.studio_human_session(); r public.studio_anim_revisions;
begin
  if new.user_id is distinct from auth.uid() or new.session_id is distinct from sid then
    raise exception 'An animation decision must record the signed-in user and session that made it.' using errcode = '42501'; end if;
  select * into r from public.studio_anim_revisions where project_id = new.project_id and rev = new.rev;
  if not found or r.doc_sha256 is distinct from new.doc_sha256 or r.source_sha256 is distinct from new.source_sha256 then
    raise exception 'The decision must name the exact stored revision (number and checksum).' using errcode = '42501'; end if;
  if not exists (select 1 from public.studio_anim_projects p where p.id = new.project_id and p.user_id = auth.uid()) then
    raise exception 'Not your animation.' using errcode = '42501'; end if;
  new.at := clock_timestamp();
  return new;
end $$;
create trigger studio_anim_approvals_guard before insert on public.studio_anim_approvals for each row execute function public.studio_anim_approvals_guard();

-- the checksum of a stored document: SHA-256 of its jsonb text (what the editor loads back)
create function public.studio_anim_doc_sha(p_doc jsonb) returns text language sql immutable set search_path = '' as $$
  select encode(pg_catalog.sha256(convert_to(p_doc::text, 'UTF8')), 'hex') $$;

-- shape checks shared by every write. The editor checks the full document; this keeps the database honest about
-- the parts other things rely on: it is an animation document, for this exact sheet, and not huge.
create function public.studio_anim_check_doc(p_doc jsonb, p_source_sha256 text) returns void language plpgsql immutable set search_path = '' as $$
begin
  if p_doc is null or jsonb_typeof(p_doc) <> 'object' then raise exception 'The animation must be a JSON object.' using errcode = '22023'; end if;
  if octet_length(p_doc::text) > 524288 then raise exception 'The animation document is over 512 KB.' using errcode = '22023'; end if;
  if p_doc ->> 'kind' is distinct from 'spitz.animation' or p_doc ->> 'version' is distinct from '2' then
    raise exception 'Not an Animation Studio document (kind spitz.animation, version 2).' using errcode = '22023'; end if;
  if p_doc ->> 'sha256' is distinct from p_source_sha256 then
    raise exception 'This document is for a different sheet (its sha256 is not the stored file''s).' using errcode = '22023'; end if;
  if jsonb_typeof(p_doc -> 'sequences') <> 'array' or jsonb_array_length(p_doc -> 'sequences') < 1 or jsonb_typeof(p_doc -> 'cells') <> 'array' then
    raise exception 'The document needs cells and at least one sequence.' using errcode = '22023'; end if;
end $$;

create function public.studio_anim_get(p_project_id uuid) returns public.studio_anim_projects language plpgsql security definer set search_path = '' as $$
declare p public.studio_anim_projects;
begin
  select * into p from public.studio_anim_projects where id = p_project_id and user_id = auth.uid() for update;
  if not found then raise exception 'No animation project %', p_project_id using errcode = '22023'; end if;
  return p;
end $$;
revoke all on function public.studio_anim_get(uuid) from public, anon, authenticated;

-- writes a new permanent revision; the caller has locked the project
create function public.studio_anim_write_rev(p public.studio_anim_projects, p_doc jsonb, p_summary text, p_restored_from int, p_as text)
returns public.studio_anim_revisions language plpgsql security definer set search_path = '' as $$
declare r public.studio_anim_revisions; who text := public.studio_current_agent(p_as);
begin
  perform public.studio_anim_check_doc(p_doc, p.source_sha256);
  insert into public.studio_anim_revisions (project_id, rev, doc, doc_sha256, source_sha256, summary, restored_from, by_agent, by_app, user_id)
  values (p.id, p.head_rev + 1, p_doc, public.studio_anim_doc_sha(p_doc), p.source_sha256, nullif(left(trim(coalesce(p_summary, '')), 500), ''),
          p_restored_from, who, public.studio_current_app(), auth.uid())
  returning * into r;
  -- a new head means nothing has been decided about it yet; the last approved revision stays approved
  update public.studio_anim_projects set head_rev = r.rev, status = 'draft', draft = null, draft_version = draft_version + 1,
         draft_by = who, draft_at = r.at, updated_at = r.at, review_rev = null, review_note = null, review_by = null, review_at = null
   where id = p.id;
  return r;
end $$;
revoke all on function public.studio_anim_write_rev(public.studio_anim_projects, jsonb, text, int, text) from public, anon, authenticated;

create function public.studio_anim_create(p_asset_id uuid, p_character text, p_name text, p_doc jsonb, p_summary text default null, p_as text default null)
returns jsonb language plpgsql security definer set search_path = '' as $$
declare a public.studio_assets; p public.studio_anim_projects; r public.studio_anim_revisions; who text := public.studio_current_agent(p_as);
begin
  select * into a from public.studio_assets where id = p_asset_id and user_id = auth.uid();
  if not found then raise exception 'No picture with id %', p_asset_id using errcode = '22023'; end if;
  if a.status in ('rejected', 'failed') then raise exception 'That picture is %, so it cannot be animated. A fix is a new file.', a.status using errcode = '22023'; end if;
  if coalesce(p_character, '') !~ '^[a-z][a-z0-9_]{0,39}$' or coalesce(p_name, '') !~ '^[a-z][a-z0-9_]{0,39}$' then
    raise exception 'Character and name use lowercase letters, numbers and _ (start with a letter).' using errcode = '22023'; end if;
  if exists (select 1 from public.studio_anim_projects x where x.user_id = auth.uid() and x.character = p_character and x.name = p_name) then
    raise exception 'There is already an animation %/%.', p_character, p_name using errcode = '23505'; end if;
  insert into public.studio_anim_projects (user_id, asset_id, source_sha256, character, name, created_by, draft_by)
  values (auth.uid(), a.id, a.sha256, p_character, p_name, who, who) returning * into p;
  r := public.studio_anim_write_rev(p, p_doc, coalesce(p_summary, 'First version'), null, p_as);
  return jsonb_build_object('project_id', p.id, 'rev', r.rev, 'doc_sha256', r.doc_sha256, 'draft_version', p.draft_version + 1);
end $$;

-- autosave: the shared working draft. draft_version guards against two editors overwriting each other.
create function public.studio_anim_autosave(p_project_id uuid, p_doc jsonb, p_draft_version int, p_as text default null)
returns jsonb language plpgsql security definer set search_path = '' as $$
declare p public.studio_anim_projects := public.studio_anim_get(p_project_id); who text := public.studio_current_agent(p_as);
begin
  if p_draft_version is distinct from p.draft_version then
    return jsonb_build_object('conflict', true, 'draft_version', p.draft_version, 'draft_by', p.draft_by, 'draft_at', p.draft_at, 'head_rev', p.head_rev); end if;
  perform public.studio_anim_check_doc(p_doc, p.source_sha256);
  update public.studio_anim_projects set draft = p_doc, draft_version = draft_version + 1, draft_by = who, draft_at = clock_timestamp(), updated_at = clock_timestamp()
   where id = p.id returning draft_version into p.draft_version;
  return jsonb_build_object('draft_version', p.draft_version, 'head_rev', p.head_rev);
end $$;

-- save a version: a new permanent revision from the given document (normally the current draft)
create function public.studio_anim_commit(p_project_id uuid, p_doc jsonb, p_base_rev int, p_summary text default null, p_as text default null)
returns jsonb language plpgsql security definer set search_path = '' as $$
declare p public.studio_anim_projects := public.studio_anim_get(p_project_id); r public.studio_anim_revisions; head_sha text;
begin
  if p_base_rev is distinct from p.head_rev then
    return jsonb_build_object('conflict', true, 'head_rev', p.head_rev, 'draft_version', p.draft_version); end if;
  select doc_sha256 into head_sha from public.studio_anim_revisions where project_id = p.id and rev = p.head_rev;
  if head_sha = public.studio_anim_doc_sha(p_doc) then
    update public.studio_anim_projects set draft = null, draft_version = draft_version + 1 where id = p.id;
    return jsonb_build_object('unchanged', true, 'rev', p.head_rev, 'doc_sha256', head_sha, 'draft_version', p.draft_version + 1); end if;
  r := public.studio_anim_write_rev(p, p_doc, p_summary, null, p_as);
  return jsonb_build_object('rev', r.rev, 'doc_sha256', r.doc_sha256, 'draft_version', p.draft_version + 1);
end $$;

-- restore: an old revision becomes the newest one again (history is never rewritten)
create function public.studio_anim_restore(p_project_id uuid, p_rev int, p_base_rev int, p_as text default null)
returns jsonb language plpgsql security definer set search_path = '' as $$
declare p public.studio_anim_projects := public.studio_anim_get(p_project_id); old public.studio_anim_revisions; r public.studio_anim_revisions;
begin
  if p_base_rev is distinct from p.head_rev then
    return jsonb_build_object('conflict', true, 'head_rev', p.head_rev, 'draft_version', p.draft_version); end if;
  select * into old from public.studio_anim_revisions where project_id = p.id and rev = p_rev;
  if not found then raise exception 'No revision % in this project', p_rev using errcode = '22023'; end if;
  r := public.studio_anim_write_rev(p, old.doc, 'Restored revision ' || p_rev, p_rev, p_as);
  return jsonb_build_object('rev', r.rev, 'doc_sha256', r.doc_sha256, 'restored_from', p_rev, 'draft_version', p.draft_version + 1);
end $$;

-- ask Kody to look at the newest revision. Anyone working on it can ask; a phone alert goes out when Kody has one saved.
create function public.studio_anim_request_review(p_project_id uuid, p_rev int, p_note text default null, p_as text default null)
returns jsonb language plpgsql security definer set search_path = '' as $$
declare p public.studio_anim_projects := public.studio_anim_get(p_project_id); who text := public.studio_current_agent(p_as);
begin
  if p_rev is distinct from p.head_rev then
    raise exception 'Only the newest revision (%) can be sent for review. Save a version first.', p.head_rev using errcode = '22023'; end if;
  if p.status = 'approved' and p.approved_rev = p_rev then
    return jsonb_build_object('status', 'approved', 'already', true); end if;
  update public.studio_anim_projects set status = 'in_review', review_rev = p_rev, review_note = nullif(left(trim(coalesce(p_note, '')), 1000), ''),
         review_by = who, review_at = clock_timestamp(), updated_at = clock_timestamp() where id = p.id;
  begin
    perform public.studio_send_push(p.user_id, 'Animation to review', p.character || ' · ' || p.name || ' (revision ' || p_rev || ')', 'anim-' || p.id);
  exception when others then null; -- no phone saved, or push not set up: the request still stands
  end;
  return jsonb_build_object('status', 'in_review', 'rev', p_rev);
end $$;

-- Kody's decision on the newest revision. Only his own spitz.dev sign-in; never an AI app, a worker or a server key.
create function public.studio_anim_decide(p_project_id uuid, p_rev int, p_doc_sha256 text, p_verdict text, p_note text default null,
                                          p_method text default 'spitz_dev_page', p_device text default null)
returns jsonb language plpgsql security definer set search_path = '' as $$
declare sid uuid := public.studio_human_session(); p public.studio_anim_projects := public.studio_anim_get(p_project_id);
        r public.studio_anim_revisions; a public.studio_assets; ap public.studio_anim_approvals;
begin
  if p_verdict is null or p_verdict not in ('approved', 'changes', 'rejected') then raise exception 'verdict must be approved, changes or rejected' using errcode = '22023'; end if;
  if p_method is null or p_method not in ('spitz_dev_page', 'push') then raise exception 'method must be spitz_dev_page or push' using errcode = '22023'; end if;
  if p_verdict = 'changes' and length(trim(coalesce(p_note, ''))) < 2 then raise exception 'Say what to change.' using errcode = '22023'; end if;
  if p_rev is distinct from p.head_rev then
    raise exception 'Revision % is no longer the newest (%). Reload and look again.', p_rev, p.head_rev using errcode = '22023'; end if;
  select * into r from public.studio_anim_revisions where project_id = p.id and rev = p_rev;
  if p_doc_sha256 is distinct from r.doc_sha256 then
    raise exception 'The page showed a different revision (%) from the stored one (%). Reload and look again.', left(coalesce(p_doc_sha256, '?'), 12), left(r.doc_sha256, 12) using errcode = '22023'; end if;
  select * into a from public.studio_assets where id = p.asset_id;
  if a.sha256 is distinct from p.source_sha256 then raise exception 'The sheet''s stored checksum changed. This animation cannot be decided.' using errcode = '22023'; end if;
  if p_verdict = 'approved' and a.status not in ('approved', 'ready') then
    raise exception 'Approve the sprite sheet itself first (it is %). Animation approval never approves the artwork.', a.status using errcode = '22023'; end if;
  insert into public.studio_anim_approvals (project_id, rev, doc_sha256, source_sha256, verdict, note, user_id, session_id, method, device)
  values (p.id, r.rev, r.doc_sha256, r.source_sha256, p_verdict, nullif(left(trim(coalesce(p_note, '')), 2000), ''), auth.uid(), sid, p_method, left(p_device, 200))
  returning * into ap;
  update public.studio_anim_projects set status = p_verdict, approved_rev = case when p_verdict = 'approved' then r.rev else approved_rev end,
         updated_at = clock_timestamp() where id = p.id;
  return jsonb_build_object('status', p_verdict, 'rev', r.rev, 'doc_sha256', r.doc_sha256, 'approval_id', ap.id, 'at', ap.at,
    'approved_rev', case when p_verdict = 'approved' then r.rev else p.approved_rev end);
end $$;

revoke all on function public.studio_anim_create(uuid, text, text, jsonb, text, text), public.studio_anim_autosave(uuid, jsonb, int, text),
  public.studio_anim_commit(uuid, jsonb, int, text, text), public.studio_anim_restore(uuid, int, int, text),
  public.studio_anim_request_review(uuid, int, text, text), public.studio_anim_decide(uuid, int, text, text, text, text, text) from public, anon;
grant execute on function public.studio_anim_create(uuid, text, text, jsonb, text, text), public.studio_anim_autosave(uuid, jsonb, int, text),
  public.studio_anim_commit(uuid, jsonb, int, text, text), public.studio_anim_restore(uuid, int, int, text),
  public.studio_anim_request_review(uuid, int, text, text), public.studio_anim_decide(uuid, int, text, text, text, text, text) to authenticated;

-- the dashboard reads this to know which features the database has
create or replace function public.studio_schema() returns jsonb language sql stable set search_path = '' as $$
  select jsonb_build_object('identities', 2, 'typed_tasks', 1, 'asset_status', 1, 'approvals', 2, 'proofs', 1, 'legacy_held', 1, 'animation', 1,
    'turns', jsonb_build_array('spitz', 'chatgpt_chat', 'openai_worker', 'claude', 'claude_thread'))
$$;
