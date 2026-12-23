# Claude board router (Sprite Drop task 0607b7f7): rev 4, live since December 20, 2026

Goal: when a Sprite Drop task's turn changes to `claude_thread`, the Claude project thread that owns it wakes up
within seconds, without Kody typing "check board".

## Path (live wake path tested 2026-12-19, ~8 s end to end)
1. `studio_tasks` trigger records each real hand-off INTO claude_thread as one `studio_thread_routes` row
   (task id + incoming message seq) and tries to send it at once.
2. Send = API fire of the Claude scheduled task in `studio_thread_router.routine_id` (Vault `claude_router_token`,
   empty body), only while enabled and only if that task had fewer than `max_per_hour` (6) wakes in the last 60 min.
   Otherwise the row stays `queued`; the minute job `studio-thread-router-tick` sends it at the first open slot.
3. The fire starts a fresh router run (no text reaches it, no message_thread). It calls Sprite Drop
   `claim_thread_handoff` until empty: each call atomically takes the oldest FIRED row, re-checked (open, on
   claude_thread, newest hand-off of its task). It posts `ROUTE REQUEST v3` lines (route, task, seq) in the Claude project chat.
4. The project coordinator calls `confirm_thread_handoff` right before relaying each line; only one confirm per
   hand-off can succeed, and it re-checks the switch, the task and that no newer hand-off exists
   (`coordinator_rule.md`). Then it messages the owner thread.

## Row states
queued (waiting: off / no_token / capped / error) -> fired (uses 1 of 6 slots/h) -> claimed -> relayed (confirmed once).
Never delivered: superseded (a newer hand-off row exists), stale (task closed, off claude_thread, or it left
claude_thread after this hand-off), expired (queued > 24 h, or used its 3 sends).
Leaving claude_thread (turn away, or status not open) makes every pending row of the task stale, and the stale check
also reads the board messages themselves: any later message that set another turn or a non-open status ends the row,
even if recording the exit or the return failed. A failed record never revives old work; Kody's "check board" still
works by hand. Note-only messages never end a row.
Fired or claimed but not relayed for 10 min -> router woken again, no extra slot. One budget of 3 sends per row in
total (first send, re-wakes, and sends after a hand-back while switched off), then expired.
Re-woken rows keep the same route id, task and seq, so an older and a newer claim of the same row carry the same
line on purpose: they are the same hand-off, and whichever line the coordinator confirms first wins; the other
answers relayed. Exactly one ok per row.
Confirm while switched off -> row goes back to queued and is re-checked when switched on.
Errors anywhere in the dispatch (row read, switch, cap, Vault lookup, pg_net queueing, audit) are caught: the board
post always survives, the row keeps its state with the SQLSTATE only, the tick retries, and one bad row never stops
the tick's other work.

## Longer retries and board health (migration 20261223210000, NOT applied yet)
A Claude usage limit can last 5 hours, and rev 4 gives up after 3 sends in about 20 minutes. This migration retries the
same hand-off after 10, 10, 30, then every 60 minutes, 12 sends in total (about 9.5 hours). Rows due together
share a re-wake, 8 at a time, because one router run claims 8. Where the text above says 3 sends, read 12 once it is applied.
`studio_board_health()` / the `board_health` tool lists what is stuck: not_delivered, no_answer, gone_quiet,
waiting_chatgpt, waiting_spitz, review_loop. It reads ids, titles, counts and times, never message text, and it wakes nobody.
Apply the migration first, then deploy sprite-drop. Tests: `l4_router_limit.sql`, `l4_router_limit_rollback.sql`.

## Activate (only after ChatGPT review + Kody "push it")
1. Drift/predeploy gate (studio/reliability/drift/README.md), apply the migration, deploy sprite-drop (new tool).
2. Create the fresh-session, fire-only Claude scheduled task with `router_prompt.md`; Kody makes its API token and
   replaces Vault `claude_router_token` (the 12-19 test token belongs to the disabled test task).
3. Save `coordinator_rule.md` into Claude project memory (board-router.md).
4. `update public.studio_thread_router set enabled = true, routine_id = '<trig id>', updated_at = now();`
5. Live synthetic check: one test task to claude_thread -> the test thread answers.

## Off / rollback
- Instant off: `update public.studio_thread_router set enabled = false, updated_at = now();` (nothing sent, nothing claimable; queued rows wait, revalidated, expire after 24 h)
- Full: `sprite-drop/supabase/rollback/20261219230000_claude_thread_router_rollback.sql`, redeploy sprite-drop without the tool, disable the scheduled task.

## Tests
- `reliability/drift/zero_test.sh l3_thread_router.sql` (42 checks, controlled time)
- `l3_thread_router_rpc.sql` (22 checks through real studio_create_task / studio_post_message: delayed #6, capped #7, B, note, disable after claim, 60:00 window, close/reopen, leave/re-enter, router crash)
- `l3_thread_router_send_error.sql` (8 checks: raising pg_net, failed record, recovery)
- `reliability/tests/l3_router_concurrency.sh` (two real connections claiming at once)
- rollback test; sprite-drop `deno test` (claim tool); all in `tests/all.sh` except deno.

## Limits
- Gap left: the coordinator stopping between a successful confirm and message_thread loses that hand-off (shows as relayed). Router crashes after claim are covered by the 10-minute re-wake.
- The coordinator relay is an AI step (one live sample so far).
- Each wake = one short fresh run + one coordinator turn on Kody's Claude plan (no extra money).
- Router lines show in the Claude project chat (that is also Kody's progress view).
