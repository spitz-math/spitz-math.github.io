# Claude board router (Sprite Drop task 0607b7f7) — DRAFT rev 2, switched off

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
   claude_thread, newest hand-off of its task). It posts `ROUTE REQUEST v2` lines in the Claude project chat.
4. The project coordinator relays each line to the owner thread (`coordinator_rule.md`).

## Row states
queued (waiting: off / no_token / capped) -> fired (counts toward 6/h) -> claimed (delivered once).
Never delivered: superseded (newer hand-off on the task), stale (task closed or left claude_thread), expired (queued > 24 h).
Fired but not claimed for 10 min -> router woken again, at most 3 attempts in all, no extra wake slot used.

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
- `reliability/drift/zero_test.sh l3_thread_router.sql` (37 checks, controlled time)
- `reliability/tests/l3_router_concurrency.sh` (two real connections claiming at once)
- rollback test; sprite-drop `deno test` (claim tool); all in `tests/all.sh` except deno.

## Limits
- A router run that dies after claiming loses that hand-off (claim and post are not one step). Kody's "check board" still works as the fallback.
- The coordinator relay is an AI step (one live sample so far).
- Each wake = one short fresh run + one coordinator turn on Kody's Claude plan (no extra money).
- Router lines show in the Claude project chat (that is also Kody's progress view).
