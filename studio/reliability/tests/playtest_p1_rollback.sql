-- Rollback test for 20261214000000_playtest_loop_p1. Run: ../drift/zero_test.sh playtest_p1_rollback.sql ../../sprite-drop/supabase/rollback/20261214000000_playtest_loop_p1_rollback.sql
-- (the zero build applies the migration, the extra applies the rollback, then this file checks nothing is left)
do $$
declare e text;
begin
  perform t.check(to_regclass('public.studio_playtest_runs') is null, 'runs table is gone');
  perform t.check(to_regclass('public.studio_playtest_decisions') is null, 'decisions table is gone');
  perform t.check(not exists (select 1 from pg_proc where proname like 'studio_playtest%'), 'every playtest function is gone');
  perform t.check(not exists (select 1 from pg_trigger where tgname like 'studio_playtest%'), 'every playtest trigger is gone');
  insert into auth.users (id) values ('00000000-0000-0000-0000-00000000000a') on conflict do nothing;
  begin
    insert into public.studio_tasks (user_id, project, title, brief, turn, created_by, request_key, job_type, created_by_app)
    values ('00000000-0000-0000-0000-00000000000a', 'spitz-arcade', 'x', 'b', 'claude_thread', 'spitz', gen_random_uuid()::text, 'playtest', 'dashboard');
    e := null;
  exception when others then e := sqlerrm; end;
  perform t.check(e like '%studio_tasks_job_type_check%', 'playtest job type is refused again', e);
  begin
    insert into public.studio_tasks (user_id, project, title, brief, turn, created_by, request_key, job_type, created_by_app)
    values ('00000000-0000-0000-0000-00000000000a', 'spitz-arcade', 'x', 'b', 'claude_thread', 'spitz', gen_random_uuid()::text, 'text', 'dashboard');
    e := null;
  exception when others then e := sqlerrm; end;
  perform t.check(e is null, 'older job types still work', e);
end $$;
