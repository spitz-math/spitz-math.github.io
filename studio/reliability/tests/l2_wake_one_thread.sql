-- Tests for 20261214010000_wake_one_thread_only (L2 draft). Run: ../drift/zero_test.sh l2_wake_one_thread.sql
-- Calls studio_wake_claude_now directly and reads the queued pg_net requests (never sent locally).
insert into auth.users (id) values ('00000000-0000-0000-0000-00000000000a') on conflict do nothing;
create function t.ctask() returns uuid language sql as $$
  insert into public.studio_tasks (user_id, project, title, brief, turn, created_by, request_key, job_type, created_by_app)
  values ('00000000-0000-0000-0000-00000000000a', 'spitz-arcade', 'Wake test', 'brief', 'claude', 'spitz', gen_random_uuid()::text, 'text', 'dashboard')
  returning id $$;
create function t.q(pat text) returns bigint language sql as $$ select count(*) from net.http_request_queue where url like pat $$;
do $$
declare tk uuid; rid bigint; old0 bigint; new0 bigint;
begin
  -- only the OLD secret: the fallback is gone, so no wake and nothing sent to the old routine
  perform vault.create_secret('old-token', 'claude_worker_token');
  delete from net.http_request_queue;
  tk := t.ctask(); delete from public.studio_claude_wakes; delete from net.http_request_queue;
  rid := public.studio_wake_claude_now(tk);
  perform t.check(rid is null, 'old secret alone no longer wakes anything');
  perform t.check(t.q('%trig_01R3x%') = 0, 'nothing is ever sent to the old routine');
  -- the one-thread secret: wakes the one-thread routine with that token
  perform vault.create_secret('one-token', 'claude_worker_token_one');
  rid := public.studio_wake_claude_now(tk);
  perform t.check(rid is not null, 'one-thread secret wakes Claude');
  perform t.check(t.q('%/routines/trig_016YswDPzEezFT34FYnDZpgg/fire') = 1, 'the wake goes to the one-thread routine');
  perform t.check((select headers->>'Authorization' from net.http_request_queue order by id desc limit 1) = 'Bearer one-token', 'it uses the one-thread token');
  perform t.check(t.q('%trig_01R3x%') = 0, 'still nothing sent to the old routine');
  -- existing guards still hold: a pending wake for this version is not repeated
  perform t.check(public.studio_wake_claude_now(tk) is null, 'a second wake for the same version within 2 min is skipped');
  -- empty one-thread secret: no wake, no fallback
  update vault.secrets set secret = '' where name = 'claude_worker_token_one';
  tk := t.ctask(); delete from net.http_request_queue;
  perform t.check(public.studio_wake_claude_now(tk) is null and t.q('%') = 0, 'empty one-thread secret = no wake and no fallback');
  perform t.check(not exists (select 1 from pg_proc where proname = 'studio_wake_claude_now' and prosrc like '%claude_worker_token''%'), 'function body never reads the old secret');
end $$;
