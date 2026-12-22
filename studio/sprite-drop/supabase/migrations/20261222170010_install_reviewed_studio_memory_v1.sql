-- Spitz Memory table. Already applied to the live project on 2026-12-22 under this version and name;
-- this file records it. The statements between begin and commit are the live ones, byte for byte.
begin;
do $$
begin
 if (select count(*) from pg_class c join pg_namespace n on n.oid=c.relnamespace
     where n.nspname='public' and c.relname in ('studio_tasks','studio_messages')
     and c.relkind in ('r','p') and c.relrowsecurity)<>2 then
   raise exception 'Source RLS required';
 end if;
end $$;

-- No client writes or automatic trust of message text. Entries are independently
-- reviewed source annotations, one per source. A correction is a new source.
create table public.studio_memory_v1(
 project text not null check(project ~ '^[A-Za-z0-9][A-Za-z0-9._-]{0,127}$'),
 task_id uuid not null,
 seq integer not null check(seq>=0),
 category text not null check(category in ('decision','build','test','document','context')),
 -- ECMAScript trim characters plus U+0085, bidi controls and UTF-16 length including astral pairs.
 summary text not null check(
    length(btrim(summary,U&'\0009\000A\000B\000C\000D\0020\0085\00A0\1680\2000\2001\2002\2003\2004\2005\2006\2007\2008\2009\200A\2028\2029\202F\205F\3000\FEFF'))>0
    and length(regexp_replace(summary collate "C",U&'[\+010000-\+10FFFF]','xx','g'))<=600
    and summary collate "C" !~ U&'[\0001-\001F\007F\202A-\202E\2066-\2069]'),
 build text check(build collate "C" ~ '^[a-zA-Z0-9._-]{1,80}$'),
 check((summary || ' ' || coalesce(build,'')) collate "C" !~* '@|://|\y(bearer|password|secret|api[_ -]?key|access[_ -]?token|student[_ -]?id)\y|(sk-|ghp_|eyJ)[a-z0-9_-]{10}|github_pat_|AKIA[a-z0-9]{16}|www[.]|[(]?[0-9]{3}[)]?[ .-][0-9]{3}[ .-][0-9]{4}|\ystudent .{0,50}\yscor(e|ed)[: ]+[0-9]'),
 replaces integer,
 reviewed_at timestamptz not null default now(),
 reviewed_by uuid not null,
 search_text tsvector generated always as
   (to_tsvector('simple'::regconfig, category || ' ' || coalesce(build,'') || ' ' || summary)) stored,
 primary key(reviewed_by,project,task_id,seq),
 -- A replacement must point to a decision, including when a parent is updated.
 replaces_kind text generated always as ('decision'::text) stored,
 unique(reviewed_by,project,task_id,seq,category),
 foreign key(reviewed_by,project,task_id,replaces,replaces_kind)
   references public.studio_memory_v1(reviewed_by,project,task_id,seq,category),
 unique(reviewed_by,project,task_id,replaces),
 check(replaces is null or (category='decision' and replaces>=0 and replaces<seq))
);
create index studio_memory_text_v1 on public.studio_memory_v1 using gin(search_text);
alter table public.studio_memory_v1 enable row level security;
revoke all on public.studio_memory_v1 from public, anon, authenticated;
grant select(project,task_id,seq,category,summary,build,replaces,reviewed_at,search_text)
 on public.studio_memory_v1 to authenticated;
-- Limit initial reads to the reviewer with source access. Both partners must use
-- their own verified user session. Never give the browser or a model a service key.
create policy memory_source_read on public.studio_memory_v1 for select to authenticated using (
 reviewed_by=(select auth.uid()) and exists (
   select 1 from public.studio_tasks t where t.id=studio_memory_v1.task_id
     and t.project=studio_memory_v1.project and t.version>studio_memory_v1.seq
     and (studio_memory_v1.seq=0 or exists (
      select 1 from public.studio_messages m where m.task_id=t.id
        and m.seq=studio_memory_v1.seq))
 )
);
-- No grants to anon, no insert/update/delete policy or privileged function.
commit;
