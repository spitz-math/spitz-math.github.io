-- Tests for 20261214000000_playtest_loop_p1.sql. Run from zero: ../drift/zero_test.sh playtest_p1.sql
-- Fixtures: Kody, his phone session, claude.ai + chatgpt.com connectors (same ids as stubs.sql / anim_projects.sql).
insert into auth.users (id) values ('00000000-0000-0000-0000-00000000000a');
insert into auth.oauth_clients values ('00000000-0000-0000-0000-0000000000c1', 'https://claude.ai/api/mcp/auth_callback', null),
                                      ('00000000-0000-0000-0000-0000000000c2', 'https://chatgpt.com/connector_platform_oauth_redirect', null);
insert into auth.oauth_consents values ('00000000-0000-0000-0000-0000000000c1', '00000000-0000-0000-0000-00000000000a', null),
                                       ('00000000-0000-0000-0000-0000000000c2', '00000000-0000-0000-0000-00000000000a', null);
insert into auth.sessions values
  ('00000000-0000-0000-0000-0000000005a1', '00000000-0000-0000-0000-00000000000a', null, null),
  ('00000000-0000-0000-0000-0000000005c1', '00000000-0000-0000-0000-00000000000a', '00000000-0000-0000-0000-0000000000c1', null),
  ('00000000-0000-0000-0000-0000000005c2', '00000000-0000-0000-0000-00000000000a', '00000000-0000-0000-0000-0000000000c2', null),
  ('00000000-0000-0000-0000-0000000005e0', '00000000-0000-0000-0000-00000000000a', null, now() - interval '1 day');

create function t.who(name text) returns void language plpgsql as $$
begin
  perform set_config('request.jwt.claims', case name
    when 'kody'     then '{"sub":"00000000-0000-0000-0000-00000000000a","role":"authenticated","session_id":"00000000-0000-0000-0000-0000000005a1"}'
    when 'kody_old' then '{"sub":"00000000-0000-0000-0000-00000000000a","role":"authenticated","session_id":"00000000-0000-0000-0000-0000000005e0"}'
    when 'claude'   then '{"sub":"00000000-0000-0000-0000-00000000000a","role":"authenticated","client_id":"00000000-0000-0000-0000-0000000000c1","session_id":"00000000-0000-0000-0000-0000000005c1"}'
    when 'chatgpt'  then '{"sub":"00000000-0000-0000-0000-00000000000a","role":"authenticated","client_id":"00000000-0000-0000-0000-0000000000c2","session_id":"00000000-0000-0000-0000-0000000005c2"}'
    when 'forged'   then '{"sub":"00000000-0000-0000-0000-00000000000a","role":"authenticated","session_id":"00000000-0000-0000-0000-0000000005c2"}'
    when 'worker'   then '{"role":"service_role"}'
    else '' end, false);
end $$;
create function t.err(sql text) returns text language plpgsql as $$ begin execute sql; return 'none'; exception when others then return sqlerrm; end $$;
create function t.task(job text, turn text) returns uuid language sql as $$
  insert into public.studio_tasks (user_id, project, title, brief, turn, created_by, request_key, job_type, created_by_app)
  values ('00000000-0000-0000-0000-00000000000a', 'spitz-arcade', 'Playtest', 'brief', turn, 'spitz', gen_random_uuid()::text, job, 'dashboard')
  returning id $$;
create function t.cfg() returns jsonb language sql as $$ select '{"set":"mult","viewport":"1366x620","cpu_slowdown":6,"seed":1}'::jsonb $$;

-- Tests for 20261214150000_playtest_p4_review_cancel.sql (fixtures above copied from playtest_p1.sql).
create function t.rev(state text, findings jsonb, reason text default null) returns jsonb language sql as $$
  select jsonb_strip_nulls(jsonb_build_object('format', 'spitz-playtest-review/1', 'state', state, 'findings', findings, 'reason', reason,
    'subtask_id', '11111111-2222-3333-4444-555555555555')) $$;
create function t.f(fp text, verdict text, sev text, note text default 'The King bar covers the score.') returns jsonb language sql as $$
  select jsonb_build_object('fingerprint', fp, 'question', null, 'verdict', verdict, 'severity', sev, 'confidence', 'medium', 'evidence', 'asset-1', 'note', note) $$;

do $$
declare tk uuid; done_run bigint; live_run bigint; bad_run bigint; e text; r jsonb; c40 text := repeat('a', 40); b64 text := repeat('c', 64);
  good jsonb;
begin
  tk := t.task('playtest', 'claude');
  perform t.who('claude');
  done_run := (public.studio_playtest_start(tk, 'burger_blaster', 'baseline', c40, 'games/burger_blaster.html', b64, t.cfg(), c40, 'v1', 'claude') ->> 'run_id')::bigint;
  perform public.studio_playtest_finish(done_run, 'completed', '[{"id":"baseline","status":"pass"}]', '[]', null, 'claude');
  live_run := (public.studio_playtest_start(tk, 'burger_blaster', 'retest', c40, 'games/burger_blaster.html', b64, t.cfg(), c40, 'v1', 'claude') ->> 'run_id')::bigint;
  bad_run := (public.studio_playtest_start(tk, 'burger_blaster', 'baseline', repeat('b', 40), 'games/burger_blaster.html', b64, t.cfg(), c40, 'v1', 'claude') ->> 'run_id')::bigint;
  perform public.studio_playtest_finish(bad_run, 'errored', '[]', '[]', 'browser did not start', 'claude');
  good := t.rev('ok', jsonb_build_array(t.f('r:king-fight-fair', 'concern', 'medium'), t.f('ai:tiny-hud-text', 'concern', 'low'), t.f('r:end-screen', 'ok', 'none')));

  -- 1. who can save, and when
  perform t.who('chatgpt');
  e := t.err(format($q$ select public.studio_playtest_save_review(%s, %L) $q$, done_run, good));
  perform t.check(e like '%Only Claude%', 'ChatGPT cannot save a review (it only writes the answer)', e);
  perform t.who('kody');
  e := t.err(format($q$ select public.studio_playtest_save_review(%s, %L) $q$, done_run, good));
  perform t.check(e like '%Only Claude%', 'Kody''s page does not save reviews either', e);
  perform t.who('claude');
  e := t.err(format($q$ select public.studio_playtest_save_review(%s, %L, 'claude') $q$, bad_run, good));
  perform t.check(e like '%did not complete%', 'a run that did not complete gets no review', e);
  e := t.err(format($q$ select public.studio_playtest_save_review(%s, %L, 'claude') $q$, live_run, good));
  perform t.check(e like '%did not complete%', 'a running run gets no review', e);

  -- 2. the shape is enforced (same rules as tools/qa/lib/playtest_review.js check)
  e := t.err(format($q$ select public.studio_playtest_save_review(%s, %L, 'claude') $q$, done_run, good - 'format' || '{"format":"other/2"}'));
  perform t.check(e like '%shape%', 'another format is refused', e);
  e := t.err(format($q$ select public.studio_playtest_save_review(%s, %L, 'claude') $q$, done_run, t.rev('ok', jsonb_build_array(t.f('r:x', 'concern', 'none')))));
  perform t.check(e like '%shape%', 'a concern without a severity is refused', e);
  e := t.err(format($q$ select public.studio_playtest_save_review(%s, %L, 'claude') $q$, done_run, t.rev('ok', jsonb_build_array(t.f('r:x', 'ok', 'high')))));
  perform t.check(e like '%shape%', 'an ok with a severity is refused', e);
  e := t.err(format($q$ select public.studio_playtest_save_review(%s, %L, 'claude') $q$, done_run, t.rev('ok', jsonb_build_array(t.f('Tiny HUD', 'concern', 'low')))));
  perform t.check(e like '%shape%', 'a fingerprint that is not r:<id> or ai:<slug> is refused', e);
  e := t.err(format($q$ select public.studio_playtest_save_review(%s, %L, 'claude') $q$, done_run, t.rev('ok', jsonb_build_array(t.f('ai:a', 'concern', 'low'), t.f('ai:a', 'concern', 'high')))));
  perform t.check(e like '%shape%', 'the same fingerprint twice is refused', e);
  e := t.err(format($q$ select public.studio_playtest_save_review(%s, %L, 'claude') $q$, done_run, t.rev('ok', jsonb_build_array(t.f('ai:a', 'concern', 'low', '..')))));
  perform t.check(e like '%shape%', 'a finding without a sentence is refused', e);
  e := t.err(format($q$ select public.studio_playtest_save_review(%s, %L, 'claude') $q$, done_run, t.rev('unusable', jsonb_build_array(t.f('ai:a', 'concern', 'low')), 'bad format twice')));
  perform t.check(e like '%shape%', 'an unusable review cannot carry findings', e);
  e := t.err(format($q$ select public.studio_playtest_save_review(%s, %L, 'claude') $q$, done_run, t.rev('unusable', '[]')));
  perform t.check(e like '%shape%', 'an unusable review needs a reason', e);
  -- review round 1 (ChatGPT): missing / JSON-null / wrong-type fields must be a clear "no", never SQL NULL
  perform t.check(public.studio_playtest_review_ok(good - 'format') is false, 'a review with no format is false, not null');
  perform t.check(public.studio_playtest_review_ok(good - 'state' || '{"state":null}') is false, 'a JSON-null state is false, not null');
  perform t.check(public.studio_playtest_review_ok(good - 'findings' || '{"findings":{"a":1}}') is false, 'findings that are not a list are false (no error)');
  perform t.check(public.studio_playtest_review_ok(t.rev('ok', jsonb_build_array(t.f('ai:a', 'concern', 'low') - 'note' || '{"note":12345}'))) is false, 'a number is not a note');
  perform t.check(public.studio_playtest_review_ok(t.rev('unusable', '[]') || '{"reason":{"x":"long enough"}}') is false, 'an object is not a reason');
  perform t.check(public.studio_playtest_review_ok(good || '{"subtask_id":"------------------------------------"}') is false, 'a subtask id must be a real uuid');
  perform t.check(public.studio_playtest_review_ok(good || '{"subtask_id":"6fb45752-d44b-4a39-b90c-6a2f7583ae6a"}') is true, 'a real subtask uuid is fine');
  e := t.err(format($q$ select public.studio_playtest_save_review(%s, %L, 'claude') $q$, done_run, good - 'format'));
  perform t.check(e like '%shape%', 'save refuses a review with no format', e);
  e := t.err(format($q$ update public.studio_playtest_runs set review = %L where id = %s $q$, good - 'state', done_run));
  perform t.check(e <> 'none', 'the table refuses a review with no state', e);
  e := t.err(format($q$ update public.studio_playtest_runs set review = %L where id = %s $q$, good, live_run));
  perform t.check(e <> 'none', 'the table itself refuses a review on a run that is not completed', e);

  -- 3. a good review saves once
  r := public.studio_playtest_save_review(done_run, good, 'claude');
  perform t.check((r ->> 'findings')::int = 3 and r ->> 'state' = 'ok', 'a checked review saves', r::text);
  perform t.check((select review -> 'findings' -> 0 ->> 'fingerprint' from public.studio_playtest_runs where id = done_run) = 'r:king-fight-fair', 'it is stored on the run, next to the checks');
  e := t.err(format($q$ select public.studio_playtest_save_review(%s, %L, 'claude') $q$, done_run, good));
  perform t.check(e like '%already has%', 'a run keeps its first review', e);
  perform t.check((public.studio_playtest_summary(done_run) ->> 'outcome') = 'no_failures', 'a review never changes the measured outcome');

  -- 4. Cancel: only Kody's own sign-in, only a running run, never reads as passed
  perform t.who('claude');
  e := t.err(format($q$ select public.studio_playtest_cancel(%s) $q$, live_run));
  perform t.check(e <> 'none', 'Claude cannot press Cancel', e);
  perform t.who('chatgpt');
  e := t.err(format($q$ select public.studio_playtest_cancel(%s) $q$, live_run));
  perform t.check(e <> 'none', 'ChatGPT cannot press Cancel', e);
  perform t.who('forged');
  e := t.err(format($q$ select public.studio_playtest_cancel(%s) $q$, live_run));
  perform t.check(e <> 'none', 'a forged session cannot press Cancel', e);
  perform t.who('kody');
  r := public.studio_playtest_cancel(live_run);
  perform t.check(r ->> 'outcome' = 'did_not_run' and r ->> 'run_status' = 'cancelled', 'Kody cancels; the run reads did_not_run', r::text);
  e := t.err(format($q$ select public.studio_playtest_cancel(%s) $q$, done_run));
  perform t.check(e like '%not running%', 'a finished run cannot be cancelled', e);
  perform t.who('claude');
  e := t.err(format($q$ select public.studio_playtest_heartbeat(%s, 'claude') $q$, live_run));
  perform t.check(e like '%not running%', 'a cancelled run takes no more heartbeats', e);
  e := t.err(format($q$ select public.studio_playtest_finish(%s, 'completed', '[{"id":"x","status":"pass"}]', '[]', null, 'claude') $q$, live_run));
  perform t.check(e like '%not running%', 'a cancelled run cannot be finished as completed later', e);
end $$;
