-- Kody 2026-12-14 (card "Raise to 6 a day"): up to 6 new playtests a day (Central time). Retest limit (3 per playtest) unchanged.
begin;

create or replace function public.studio_playtest_runs_limits()
returns trigger language plpgsql security definer set search_path = '' as $$
declare n integer; day_start timestamptz := date_trunc('day', now() at time zone 'America/Chicago') at time zone 'America/Chicago';
begin
  -- one admission at a time per owner, so two starts at once cannot both slip under a limit
  perform pg_advisory_xact_lock(hashtextextended('studio_playtest_runs_limits:' || new.user_id::text, 0));
  if new.kind = 'retest' then
    select count(*) into n from public.studio_playtest_runs where task_id = new.task_id and kind = 'retest';
    if n >= 3 then raise exception 'This playtest already had 3 retests. Ask Kody before testing again.' using errcode = '22023'; end if;
  end if;
  if not exists (select 1 from public.studio_playtest_runs where task_id = new.task_id) then
    -- playtests whose FIRST run started today (Central): a retest of an older playtest does not use a slot
    select count(*) into n from (select task_id from public.studio_playtest_runs where user_id = new.user_id
                                   group by task_id having min(started_at) >= day_start) x;
    if n >= 6 then raise exception 'Six playtests were started today already (the daily limit). Try again tomorrow or ask Kody to raise it.' using errcode = '22023'; end if;
  end if;
  return new;
end $$;

commit;
