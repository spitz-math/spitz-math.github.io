-- After the L2 rollback the old fallback is back (matches production today). Run with the rollback as extra.
insert into auth.users (id) values ('00000000-0000-0000-0000-00000000000a') on conflict do nothing;
do $$
declare tk uuid; rid bigint;
begin
  perform vault.create_secret('old-token', 'claude_worker_token');
  insert into public.studio_tasks (user_id, project, title, brief, turn, created_by, request_key, job_type, created_by_app)
  values ('00000000-0000-0000-0000-00000000000a', 'spitz-arcade', 'Wake test', 'brief', 'claude', 'spitz', gen_random_uuid()::text, 'text', 'dashboard') returning id into tk;
  delete from public.studio_claude_wakes; delete from net.http_request_queue;
  rid := public.studio_wake_claude_now(tk);
  perform t.check(rid is not null and (select count(*) from net.http_request_queue where url like '%trig_01R3xPcYUranZyW4ba6r11yg%') = 1, 'rollback restores the old-routine fallback');
end $$;
