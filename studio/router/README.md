# Claude board router (Sprite Drop task 0607b7f7) — DRAFT, switched off

Goal: when a Sprite Drop task's turn changes to `claude_thread`, the Claude project thread that owns it wakes up
within seconds, without Kody typing "check board".

## Path (tested 2026-12-19, ~8 s end to end)
1. `studio_tasks` trigger -> `studio_route_claude_thread(task)` -> API fire of the Claude scheduled task in
   `studio_thread_router.routine_id`, token = Vault `claude_router_token`, empty body.
2. The fire always starts a FRESH router run (even for a thread-bound task). It has Sprite Drop + post_message but no
   message_thread, and fire text never reaches it. So it reads the board itself (`router_prompt.md`) and posts one
   `ROUTE REQUEST v1 (board router)` line per pending task in the Claude project chat.
3. The project coordinator relays each task + seq once to its owner thread (`coordinator_rule.md`).

## Guards
| Guard | Where |
|---|---|
| Transition only: insert on claude_thread, or turn/status change into claude_thread + open. Notes and re-setting the same turn never fire | trigger |
| One fire per task + incoming message seq (unique key), re-read under a row lock | `studio_route_claude_thread` |
| Max 3 sent per task per rolling hour (`max_per_hour`), then `capped` | same |
| Audit without content: `studio_thread_routes` (task, version, seq, outcome, request id) + "Wake request sent to the Claude board router" in the task activity log | same |
| Concurrent router runs: each posts the full pending list; coordinator dedupes on task + seq; owner re-reads turn before acting | prompt + rule |
| Ships OFF: `enabled = false`, `routine_id` null | table default |

## Activate (only after ChatGPT review + Kody "push it")
1. Apply the migration (drift gate first, studio/reliability/drift/README.md).
2. Create the fresh-session, fire-only Claude scheduled task with `router_prompt.md`; Kody makes its API token and
   replaces Vault `claude_router_token` (the 12-19 test token belongs to the disabled test task).
3. Save `coordinator_rule.md` into Claude project memory (board-router.md).
4. `update public.studio_thread_router set enabled = true, routine_id = '<trig id>', updated_at = now();`
5. Synthetic check on the live board: one test task to claude_thread -> owner test thread answers.

## Off / rollback
- Instant off: `update public.studio_thread_router set enabled = false, updated_at = now();`
- Full: `sprite-drop/supabase/rollback/20261219230000_claude_thread_router_rollback.sql`, then disable the scheduled task.

## Tests
`studio/reliability/drift/zero_test.sh l3_thread_router.sql` (23 checks) and the rollback test; both in `tests/all.sh`.

## Limits
- The coordinator is an AI step: one live sample so far. Hourly thread-bound check is the fallback.
- Each wake = one short fresh run + one coordinator turn on Kody's Claude plan (no extra money).
- Router lines show in the Claude project chat (that is also Kody's progress view).
