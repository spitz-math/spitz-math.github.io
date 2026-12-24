-- spitz.dev: the newest playable build of each game, with a picture, for the Office. NOT APPLIED.
-- Needs ChatGPT's review and Kody's "push it". Rollback: supabase/rollback/20261224230000_studio_builds_rollback.sql
-- Needs 20261224180000 (studio_crew_plain).
--
-- One row per game. A newer build replaces the last one: this is a shortcut to a page that already exists, not a store of
-- builds, and not an approval. The page itself stays where it is, behind its own sign-in.

create table public.studio_builds (
  user_id uuid not null references auth.users (id) on delete cascade,
  key text not null check (key ~ '^[a-z0-9][a-z0-9-]{0,39}$'),
  who text not null check (who in ('spitz', 'chatgpt_chat', 'openai_worker', 'claude', 'claude_thread')),
  thing text not null check (length(btrim(thing)) between 1 and 60),
  note text not null check (length(btrim(note)) between 1 and 140),
  -- Only a Claude artifact or a page on spitzmath.com. The connector tool and the Office carry the same pattern.
  play text not null constraint studio_builds_play_link check (length(play) <= 200 and play ~ '^https://(claude[.]ai/(code/)?artifact/[A-Za-z0-9-]{8,80}|spitzmath[.]com/([a-z0-9_-]+/)*[a-z0-9_-]+[.]html)$'),
  pic text check (pic ~ '^[0-9a-f-]{36}/[a-z0-9-]{1,40}/[0-9]{10,16}[.]jpg$'),  -- a path in the private bucket studio-builds
  at timestamptz not null default now(),
  primary key (user_id, key),
  constraint studio_builds_plain_words check (public.studio_crew_plain(key || ' | ' || thing || ' | ' || note)),
  constraint studio_builds_own_picture check (pic like user_id::text || '/' || key || '/%')
);
alter table public.studio_builds enable row level security;
revoke all on public.studio_builds from public, anon, authenticated;
grant select on public.studio_builds to authenticated;
create policy builds_own_read on public.studio_builds for select to authenticated using (user_id = (select auth.uid()));

-- p_build: {key, thing, note, play, picture?: true}, or {key, gone: true} to take it down.
-- picture: true makes room for one new picture and returns its path. Without it the last picture stays.
create function public.studio_build_post(p_build jsonb, p_as text default null)
returns jsonb language plpgsql volatile security definer set search_path = '' as $$
declare me text := public.studio_resolve_author(p_as); u uuid := auth.uid(); k text := p_build ->> 'key'; old text; p text; ms bigint;
begin
  if u is null then raise exception 'Not signed in' using errcode = '42501'; end if;
  if p_build is null or jsonb_typeof(p_build) <> 'object' or k is null then raise exception 'Send one build with a key' using errcode = '22023'; end if;
  perform pg_advisory_xact_lock(hashtextextended('studio_builds:' || u::text, 0));
  select pic into old from public.studio_builds where user_id = u and key = k;
  if p_build -> 'gone' = 'true'::jsonb then
    delete from public.studio_builds where user_id = u and key = k;
  else
    if not coalesce(public.studio_crew_plain(k || ' | ' || (p_build ->> 'thing') || ' | ' || (p_build ->> 'note')), true) then
      raise exception 'Not saved. Use plain words only: no links, web or file names, passwords, keys, phone numbers or student details' using errcode = '22023';
    end if;
    p := old;
    if p_build -> 'picture' = 'true'::jsonb then
      -- Always a path nobody has used, also when two builds come in the same moment.
      ms := floor(extract(epoch from clock_timestamp()) * 1000);
      if old is not null then ms := greatest(ms, substring(old from '([0-9]+)[.]jpg$')::bigint + 1); end if;
      p := u::text || '/' || k || '/' || ms || '.jpg';
    end if;
    insert into public.studio_builds as b (user_id, key, who, thing, note, play, pic, at)
    values (u, k, me, btrim(p_build ->> 'thing'), btrim(p_build ->> 'note'), p_build ->> 'play', p, now())
    on conflict (user_id, key) do update set who = excluded.who, thing = excluded.thing, note = excluded.note, play = excluded.play, pic = excluded.pic, at = excluded.at;
    if (select count(*) from public.studio_builds where user_id = u) > 60 then
      raise exception 'The list is full (60). Take down games nobody plays with gone: true' using errcode = '22023';
    end if;
  end if;
  return jsonb_build_object('pic', p, 'old_pic', case when old is distinct from p then old end,
    'builds', (select coalesce(jsonb_agg(jsonb_build_object('key', key, 'who', who, 'thing', thing, 'note', note, 'play', play, 'has_picture_slot', pic is not null, 'at', at) order by at desc, key), '[]')
               from public.studio_builds where user_id = u));
end $$;
revoke all on function public.studio_build_post(jsonb, text) from public, anon;
grant execute on function public.studio_build_post(jsonb, text) to authenticated;

-- Pictures: private, small, one waiting place per game. Nothing is ever replaced in place.
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('studio-builds', 'studio-builds', false, 409600, array['image/jpeg'])
on conflict (id) do update set public = false, file_size_limit = 409600, allowed_mime_types = array['image/jpeg'];

create policy "studio_builds_select_own" on storage.objects for select to authenticated
using (bucket_id = 'studio-builds' and (storage.foldername(name))[1] = (select auth.uid())::text);
-- An upload link is only given for the path the newest build is waiting for. A link given earlier works until it runs out
-- (2 hours); a picture sent with it after a newer build is stored but shown nowhere.
create policy "studio_builds_insert_own" on storage.objects for insert to authenticated
with check (bucket_id = 'studio-builds' and exists (select 1 from public.studio_builds b where b.user_id = (select auth.uid()) and b.pic = name));
-- Only pictures no build uses any more.
create policy "studio_builds_delete_unused" on storage.objects for delete to authenticated
using (bucket_id = 'studio-builds' and (storage.foldername(name))[1] = (select auth.uid())::text
  and not exists (select 1 from public.studio_builds b where b.user_id = (select auth.uid()) and b.pic = name));
