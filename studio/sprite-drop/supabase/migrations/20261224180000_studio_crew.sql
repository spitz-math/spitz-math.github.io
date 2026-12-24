-- spitz.dev: the crew. One line for each AI worker, saying what it is doing right now. NOT APPLIED.
-- Needs ChatGPT's review and Kody's "push it". Rollback: supabase/rollback/20261224180000_studio_crew_rollback.sql
--
-- Why: most work happens in project chats that have no task on the board, so the Office cannot show it.
-- A worker checks in with one short line, and the next check-in replaces it. It is a sign on a desk, not a record:
-- no history, no turn, no approval, and it wakes nobody.

-- What a check-in may not say: links and addresses, passwords and keys, phone and student numbers, hidden characters.
-- The crew_check_in tool and the Office (spitz-dev office/desk.js) carry the same two patterns, character for character.
create function public.studio_crew_plain(p_text text) returns boolean language sql immutable set search_path = '' as $f$
  -- Read as written, and as a screen shows it, where several spaces are one.
  select bool_and(regexp_replace(x, '(?<![a-z0-9_.@/-])spitz[.]dev(?![/:.-]*[a-z0-9_])', 'spitz', 'gi')
    !~* '@|://|www[.]|localhost|[a-z0-9-][.][a-z]{2,}|[0-9]+[.][0-9]+[.][0-9]+[.][0-9]+|[\u0001-\u001f\u007f-\u009f\u00ad\u200b-\u200f\u2028-\u202e\u2060-\u2069\ufeff]|pass[ _-]*(word|code|phrase)|(?<![a-z0-9])(pwd|bearer|secrets?)(?![a-z0-9])|(api|access|private|secret)[ _/|:-]*(key|token)|student[s\u0027\u2019]*[ _/|:#.-]*(id|number)s?(?![a-z0-9])|(?<![a-z0-9])student .{0,50} ?score[ds]?( of| was)?[: ]+[0-9]|(?<![a-z0-9])(sk-|gh[a-z]_|eyj|xox[a-z]-)[a-z0-9_-]{10}|github_pat_|akia[a-z0-9]{16}|[a-z0-9_]{32}|(?<![a-z0-9])(?=[0-9]*[a-f])(?=[a-f]*[0-9])[0-9a-f]{7,}(?![a-z0-9])|[0-9]{9}|(?<![0-9])[0-9]{3}[)]?[ .-]*[0-9]{3}[ .-]*[0-9]{4}(?![0-9])|(?<![0-9])[0-9]{3}[.-][0-9]{4}(?![0-9])|(?<![0-9])[0-9]{3}-[0-9]{2}-[0-9]{4}(?![0-9])')
  from (select normalize(p_text, NFKC) as n) s, lateral (values (n), (regexp_replace(n, '[ \u1680]+', ' ', 'g'))) v(x)
$f$;
revoke all on function public.studio_crew_plain(text) from public, anon, authenticated;

create table public.studio_crew (
  user_id uuid not null references auth.users (id) on delete cascade,
  key text not null check (key ~ '^[a-z0-9][a-z0-9-]{0,39}$'),
  who text not null check (who in ('spitz', 'chatgpt_chat', 'openai_worker', 'claude', 'claude_thread')),
  thing text not null check (length(btrim(thing)) between 1 and 60),
  doing text not null check (length(btrim(doing)) between 1 and 140),
  state text not null check (state in ('working', 'needs_spitz', 'waiting', 'resting')),
  since timestamptz not null default now(),  -- when it took up this state
  seen timestamptz not null default now(),   -- when it last checked in
  joined timestamptz not null default now(),
  primary key (user_id, key),
  -- The line goes on a screen people may walk past.
  constraint studio_crew_plain_words check (public.studio_crew_plain(key || ' | ' || thing || ' | ' || doing))
);
alter table public.studio_crew enable row level security;
revoke all on public.studio_crew from public, anon, authenticated;
grant select on public.studio_crew to authenticated;
create policy crew_own_read on public.studio_crew for select to authenticated using (user_id = (select auth.uid()));

-- p_crew: [{key, thing, doing, state, minutes_ago?}], or {key, gone: true} to take a line down. All of it is saved, or none.
-- minutes_ago is for someone who reports on others: when that worker was last really active.
create function public.studio_crew_check_in(p_crew jsonb, p_as text default null)
returns jsonb language plpgsql volatile security definer set search_path = '' as $$
declare me text := public.studio_resolve_author(p_as); u uuid := auth.uid(); x jsonb; k text; at timestamptz; ago integer;
begin
  if u is null then raise exception 'Not signed in' using errcode = '42501'; end if;
  if p_crew is null or jsonb_typeof(p_crew) <> 'array' then raise exception 'Send a list of check-ins' using errcode = '22023'; end if;
  if jsonb_array_length(p_crew) not between 1 and 40 then raise exception 'Send 1 to 40 check-ins' using errcode = '22023'; end if;
  perform pg_advisory_xact_lock(hashtextextended('studio_crew:' || u::text, 0));
  for x in select value from jsonb_array_elements(p_crew) loop
    k := x ->> 'key';
    if k is null then raise exception 'Every check-in needs a key' using errcode = '22023'; end if;
    if x -> 'gone' = 'true'::jsonb then delete from public.studio_crew where user_id = u and key = k; continue; end if;
    if not coalesce(public.studio_crew_plain(k || ' | ' || (x ->> 'thing') || ' | ' || (x ->> 'doing')), true) then
      raise exception 'Not saved. Use plain words only: no links, web or file names, passwords, keys, phone numbers or student details' using errcode = '22023';
    end if;
    ago := coalesce((x ->> 'minutes_ago')::integer, 0);
    if ago not between 0 and 43200 then raise exception 'minutes_ago must be 0 to 43200' using errcode = '22023'; end if;
    at := now() - make_interval(mins => ago);
    insert into public.studio_crew as c (user_id, key, who, thing, doing, state, since, seen)
    values (u, k, me, btrim(x ->> 'thing'), btrim(x ->> 'doing'), x ->> 'state', at, at)
    on conflict (user_id, key) do update set who = excluded.who, thing = excluded.thing, doing = excluded.doing, state = excluded.state,
      since = case when c.state = excluded.state and c.seen > excluded.seen - interval '3 hours' then c.since else excluded.since end, seen = excluded.seen
    where excluded.seen >= c.seen;  -- an older report never replaces a newer one
  end loop;
  if (select count(*) from public.studio_crew where user_id = u) > 60 then
    raise exception 'The crew is full (60). Take down lines nobody uses with gone: true' using errcode = '22023';
  end if;
  return jsonb_build_object('crew', (select coalesce(jsonb_agg(jsonb_build_object('key', key, 'who', who, 'thing', thing, 'doing', doing,
    'state', state, 'since', since, 'seen', seen) order by joined, key), '[]') from public.studio_crew where user_id = u));
end $$;
revoke all on function public.studio_crew_check_in(jsonb, text) from public, anon;
grant execute on function public.studio_crew_check_in(jsonb, text) to authenticated;
