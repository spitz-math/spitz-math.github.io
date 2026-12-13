-- L2 (Phase 0 live cleanup). APPLIED 2026-12-13 ~21:20 UTC with apply_migration (Kody's pick). Wakes go only to the one-thread Claude worker routine
-- trig_016YswDPzEezFT34FYnDZpgg using Vault 'claude_worker_token_one'. Removes the fallback to the old, disabled
-- routine trig_01R3x and Vault 'claude_worker_token'. That Vault secret and routine were deleted the same day;
-- nothing else read them (checked 2026-12-13).
-- Behaviour today is unchanged: 'claude_worker_token_one' is set in production, so the fallback never runs.
CREATE OR REPLACE FUNCTION public.studio_wake_claude_now(p_task_id uuid)
 RETURNS bigint
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare
  tok text; trig constant text := 'trig_016YswDPzEezFT34FYnDZpgg';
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
  -- one-thread worker only (L2): the old routine trig_01R3x and Vault secret claude_worker_token are retired
  select decrypted_secret into tok from vault.decrypted_secrets where name = 'claude_worker_token_one';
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
