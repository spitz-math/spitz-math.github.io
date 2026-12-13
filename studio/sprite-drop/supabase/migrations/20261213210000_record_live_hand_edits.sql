-- RECORD ONLY (Phase 0, 2026-12-13). Two changes were made in production by hand (SQL Editor) and were in no
-- migration file. The drift check (studio/reliability/drift) found them. This file writes down exactly what
-- production already has, so a replay from zero equals production.
-- Running it in production changes nothing. It has NOT been applied or added to the migration history;
-- do that only with Kody's OK.

-- 1. One-thread Claude worker wake (added ~2026-11-16/17): prefer routine trig_016Ysw... when Vault has
--    'claude_worker_token_one', else fall back to the old routine. (Phase 0 L2 proposes removing the fallback.)
CREATE OR REPLACE FUNCTION public.studio_wake_claude_now(p_task_id uuid)
 RETURNS bigint
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare
  tok text; trig text := 'trig_01R3xPcYUranZyW4ba6r11yg';
  ver integer;
  rid bigint;
begin
  select version into ver from public.studio_tasks where id = p_task_id and turn = 'claude' and status = 'open';
  if ver is null then return null; end if;
  if exists (
    select 1 from public.studio_claude_wakes w left join net._http_response r on r.id = w.request_id
     where w.task_id = p_task_id and w.task_version = ver
       and ((r.status_code between 200 and 299) or (r.id is null and w.created_at > now() - interval '2 minutes'))
  ) then return null; end if;
  if (select count(*) from public.studio_claude_wakes where task_id = p_task_id and task_version = ver) >= 4 then return null; end if;
  -- one-thread worker: once Kody saves its token as 'claude_worker_token_one', wakes go to the single worker thread
  select decrypted_secret into tok from vault.decrypted_secrets where name = 'claude_worker_token_one';
  if tok is not null and tok <> '' then
    trig := 'trig_016YswDPzEezFT34FYnDZpgg';
  else
    select decrypted_secret into tok from vault.decrypted_secrets where name = 'claude_worker_token';
  end if;
  if tok is null or tok = '' then return null; end if;
  rid := net.http_post(
    url := 'https://api.anthropic.com/v1/claude_code/routines/' || trig || '/fire',
    headers := jsonb_build_object('Content-Type', 'application/json', 'Authorization', 'Bearer ' || tok, 'anthropic-version', '2023-06-01'),
    body := '{}'::jsonb,
    timeout_milliseconds := 10000);
  insert into public.studio_claude_wakes (task_id, task_version, request_id) values (p_task_id, ver, rid);
  perform public.studio_log_event(p_task_id, null, 'claude', 'wake', 'Wake request sent to Claude', rid);
  return rid;
end;
$function$;

-- 2. Worker settings: the column default for rates no longer lists gpt-5 text rates (the row itself holds the
--    real rates; this is only the default for a new row).
alter table public.studio_worker_settings
  alter column rates set default '{"text": {}, "gpt-image": {"text_in": 5, "image_in": 8, "image_out": 30}}'::jsonb;
