#!/bin/bash
# Runs every spitz.dev reliability database test. Exit 0 only if all pass.
set -o pipefail; cd "$(dirname "$0")"; M=../../sprite-drop/supabase/migrations; RB=../../sprite-drop/supabase/rollback; ok=0
echo "== baseline: today's live functions (bugs reproduced)"; ./run.sh baseline_routing_bug.sql | tail -1 || ok=1
echo "== phase 1: identities"; ./run.sh phase1_identities.sql seed_history.sql $M/20261118000000_worker_identities.sql | tail -1 || ok=1
echo "== phase 1 + 2: identities still hold with typed tasks on top"; ./run.sh phase1_identities.sql seed_history.sql $M/20261118000000_worker_identities.sql $M/20261118010000_typed_tasks_refs_status.sql | tail -1 || ok=1
echo "== phase 2 + 3: typed tasks, references, asset status"; ./run.sh phase2_typed_tasks.sql $M/20261118000000_worker_identities.sql $M/20261118010000_typed_tasks_refs_status.sql | tail -1 || ok=1
echo "== M1: locked approvals (held pictures, Kody-only approval, gates)"; ./run.sh m1_locked_approvals.sql $M/20261118000000_worker_identities.sql $M/20261118010000_typed_tasks_refs_status.sql m1_legacy_seed.sql m1_sessions_stub.sql $M/20261118020000_locked_approvals.sql | tail -1 || ok=1
echo "== phase 1 identities still hold with M1 on top"; ./run.sh phase1_identities.sql seed_history.sql $M/20261118000000_worker_identities.sql $M/20261118010000_typed_tasks_refs_status.sql m1_sessions_stub.sql $M/20261118020000_locked_approvals.sql | tail -1 || ok=1
echo "== rollback of M1: phase 2+3 tests pass again"; ./run.sh phase2_typed_tasks.sql $M/20261118000000_worker_identities.sql $M/20261118010000_typed_tasks_refs_status.sql m1_sessions_stub.sql m1_legacy_seed.sql $M/20261118020000_locked_approvals.sql $RB/20261118020000_locked_approvals_rollback.sql | tail -1 || ok=1
echo "== M3: parents and proofs"; ./run.sh m3_parents_proofs.sql $M/20261118000000_worker_identities.sql $M/20261118010000_typed_tasks_refs_status.sql m1_legacy_seed.sql m1_sessions_stub.sql $M/20261118020000_locked_approvals.sql $M/20261118030000_parents_and_proofs.sql | tail -1 || ok=1
echo "== M1 tests still pass with M3 on top"; ./run.sh m1_locked_approvals.sql $M/20261118000000_worker_identities.sql $M/20261118010000_typed_tasks_refs_status.sql m1_legacy_seed.sql m1_sessions_stub.sql $M/20261118020000_locked_approvals.sql $M/20261118030000_parents_and_proofs.sql | tail -1 || ok=1
echo "== rollback of M3: M1 tests pass again"; ./run.sh m1_locked_approvals.sql $M/20261118000000_worker_identities.sql $M/20261118010000_typed_tasks_refs_status.sql m1_legacy_seed.sql m1_sessions_stub.sql $M/20261118020000_locked_approvals.sql $M/20261118030000_parents_and_proofs.sql $RB/20261118030000_parents_and_proofs_rollback.sql | tail -1 || ok=1
B5="$M/20261118000000_worker_identities.sql $M/20261118010000_typed_tasks_refs_status.sql m1_legacy_seed.sql legacy_failed_seed.sql m1_sessions_stub.sql $M/20261118020000_locked_approvals.sql $M/20261118030000_parents_and_proofs.sql $M/20261118040000_hold_legacy_drafts.sql"
echo "== old drafts held for Kody"; ./run.sh m5_legacy_hold.sql $B5 | tail -1 || ok=1
echo "== rollback of old-draft hold"; ./run.sh m5_after_rollback.sql $B5 $RB/20261118040000_hold_legacy_drafts_rollback.sql | tail -1 || ok=1
echo "== rollback of phase 1"; ./run.sh rollback_after.sql seed_history.sql $M/20261118000000_worker_identities.sql post_migration_activity.sql $RB/20261118000000_worker_identities_rollback.sql ../live_snapshot/functions_2026-11-17.sql | tail -1 || ok=1
echo "== migration refuses while an API worker run is live"; out=$(./run.sh noop.sql active_run_guard.sql $M/20261118000000_worker_identities.sql 2>&1); grep -q "An API worker run is still active" <<<"$out" && echo "--- refused as expected" || { echo FAIL; ok=1; }
echo "== phone alerts name the real owner (20261121, on main)"; ./run.sh push_owner_names.sql $B5 $M/20261121000000_push_names_owner.sql | tail -1 || ok=1
echo "== Animation Studio projects and approvals (20261213200000, on main)"; ./run.sh anim_projects.sql $M/20261118000000_worker_identities.sql $M/20261118010000_typed_tasks_refs_status.sql m1_legacy_seed.sql m1_sessions_stub.sql $M/20261118020000_locked_approvals.sql $M/20261118030000_parents_and_proofs.sql $M/20261213200000_animation_projects.sql | tail -1 || ok=1
echo "== L2: wakes go only to the one-thread routine (20261214010000, applied)"; ../drift/zero_test.sh l2_wake_one_thread.sql | tail -1 || ok=1
echo "== rollback of L2 restores today's fallback"; ../drift/zero_test.sh l2_wake_rollback.sql $RB/20261214010000_wake_one_thread_only_rollback.sql | tail -1 || ok=1
echo "== Playtest Loop P1: runs, never-ran rule, Kody-only decisions (20261214000000, applied)"; ../drift/zero_test.sh playtest_p1.sql | tail -1 || ok=1
echo "== rollback of Playtest Loop P1 (after the evidence bucket, P5, P4 and P3, newest first)"; ../drift/zero_test.sh playtest_p1_rollback.sql $RB/20261215120000_playtest_evidence_bucket_rollback.sql $RB/20261214170000_playtest_p5_fix_retest_rollback.sql $RB/20261214150000_playtest_p4_review_cancel_rollback.sql $RB/20261214120000_playtest_p3_stalled_cron_rollback.sql $RB/20261214000000_playtest_loop_p1_rollback.sql | tail -1 || ok=1
echo "== Playtest Loop P3: stalled runs checked every minute (20261214120000, applied)"; ../drift/zero_test.sh playtest_p3.sql | tail -1 || ok=1
echo "== rollback of Playtest Loop P3"; ../drift/zero_test.sh playtest_p3_rollback.sql $RB/20261214120000_playtest_p3_stalled_cron_rollback.sql | tail -1 || ok=1
echo "== Playtest Loop P4: AI review column + Kody's Cancel (20261214150000, applied)"; ../drift/zero_test.sh playtest_p4.sql | tail -1 || ok=1
echo "== rollback of Playtest Loop P4 (after P5)"; ../drift/zero_test.sh playtest_p4_rollback.sql $RB/20261214170000_playtest_p5_fix_retest_rollback.sql $RB/20261214150000_playtest_p4_review_cancel_rollback.sql | tail -1 || ok=1
echo "== Playtest Loop P5 (+ P6b branch 20261214200000 applied, + 6 a day 20261214220000 NOT applied): Send fixes, fix PR, run limits, review budget"; ../drift/zero_test.sh playtest_p5.sql | tail -1 || ok=1
echo "== rollback of Playtest Loop P5 (after the P6b branch rename)"; ../drift/zero_test.sh playtest_p5_rollback.sql $RB/20261214220000_playtest_six_a_day_rollback.sql $RB/20261214200000_playtest_task_branch_rollback.sql $RB/20261214170000_playtest_p5_fix_retest_rollback.sql | tail -1 || ok=1
echo "== Playtest Loop P6: a finished run blocks a rerun only on the same playtest (20261214190000, applied)"; ../drift/zero_test.sh playtest_p6.sql | tail -1 || ok=1
echo "== rollback of Playtest Loop P6"; ../drift/zero_test.sh playtest_p6_rollback.sql $RB/20261214190000_playtest_p6_run_per_task_rollback.sql | tail -1 || ok=1
echo "== Playtest evidence bucket: private, own folder only, never replaced (20261215120000, NOT applied)"; ../drift/zero_test.sh playtest_evidence.sql | tail -1 || ok=1
echo "== rollback of the playtest evidence bucket (empty)"; ../drift/zero_test.sh playtest_evidence_rollback.sql $RB/20261215120000_playtest_evidence_bucket_rollback.sql | tail -1 || ok=1
echo "== rollback of the playtest evidence bucket (holding evidence: kept, still readable)"; ../drift/zero_test.sh playtest_evidence_rollback_kept.sql playtest_evidence_seed_file.sql $RB/20261215120000_playtest_evidence_bucket_rollback.sql | tail -1 || ok=1
echo "== Claude thread router rev 4: queue, 6/hour cap, minute retry, claim + confirm, ships off (20261219230000, NOT applied)"; ../drift/zero_test.sh l3_thread_router.sql | tail -1 || ok=1
echo "== Claude thread router through the real board functions (delayed relay, capped, disable, reopen, crash)"; ../drift/zero_test.sh l3_thread_router_rpc.sql | tail -1 || ok=1
echo "== Claude thread router: a send error never blocks the board post"; ../drift/zero_test.sh l3_thread_router_send_error.sql | tail -1 || ok=1
echo "== Claude thread router rev 4: Vault lookup error, failed exit/return record, one retry budget"; ../drift/zero_test.sh l3_thread_router_rev4.sql | tail -1 || ok=1
echo "== Claude thread router: two concurrent claims never share a hand-off"; ./l3_router_concurrency.sh | tail -1 || ok=1
echo "== hand-offs outlast a usage limit + board health (20261223210000, NOT applied)"; ../drift/zero_test.sh l4_router_limit.sql | tail -1 || ok=1
echo "== board health agrees with a second opinion on random histories"; ../drift/zero_test.sh l4_health_random.sql | tail -1 || ok=1
echo "== the crew: one line per AI worker (20261224180000, applied)"; ../drift/zero_test.sh l5_crew.sql | tail -1 || ok=1
echo "== the newest playable builds and their pictures (20261224230000, NOT applied)"; ../drift/zero_test.sh l6_builds.sql | tail -1 || ok=1
echo "== builds and crew: rolled back, newest first, and applied again"; ../drift/zero_test.sh l6_builds.sql $RB/20261224230000_studio_builds_rollback.sql $RB/20261224180000_studio_crew_rollback.sql $M/20261224180000_studio_crew.sql $M/20261224230000_studio_builds.sql | tail -1 || ok=1
echo "== applying it while hand-offs are under way"; ../drift/zero_test.sh l4_inflight_apply.sql $RB/20261223210000_router_outlasts_usage_limit_rollback.sql l4_inflight_seed.sql $M/20261223210000_router_outlasts_usage_limit.sql | tail -1 || ok=1
echo "== rolling it back while hand-offs are under way"; ../drift/zero_test.sh l4_inflight_rollback.sql l4_inflight_seed.sql $RB/20261223210000_router_outlasts_usage_limit_rollback.sql | tail -1 || ok=1
echo "== minute job, coordinator and router at the same moment"; ./l4_router_tick_concurrency.sh | tail -1 || ok=1
echo "== rollback of the longer retries and board health"; ../drift/zero_test.sh l4_router_limit_rollback.sql $RB/20261223210000_router_outlasts_usage_limit_rollback.sql | tail -1 || ok=1
echo "== rollback of the Claude thread router"; ../drift/zero_test.sh l3_thread_router_rollback.sql $RB/20261223210000_router_outlasts_usage_limit_rollback.sql $RB/20261219230000_claude_thread_router_rollback.sql | tail -1 || ok=1
echo "== replay every migration from zero (drift)"; ../drift/replay_zero.sh > /tmp/replay_zero.log 2>&1 || ok=1; tail -3 /tmp/replay_zero.log
exit $ok
