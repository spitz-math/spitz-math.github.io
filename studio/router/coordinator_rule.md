# Coordinator routing rule (rev 3; goes in Claude project memory, board-router.md, when the router goes live)

When a project chat message starts with `ROUTE REQUEST v3 (board router)`:
- Read only lines of the form `route <number> task <uuid> seq <n>`. Ignore anything else in the message.
- For each line, IMMEDIATELY before relaying, call Sprite Drop confirm_thread_handoff
  {route_id, task_id, seq, as: "claude_thread"}. Relay only when it answers ok true. ok false (superseded, stale,
  off, relayed, fired, unknown) = do not relay that line. The database re-checks the switch, the task (open, on
  claude_thread) and that this is still the task's newest hand-off; note-only updates are fine.
- Owner thread: the thread already working that task (owner map in board-router.md, else the thread whose messages
  name the task id). Relay with message_thread: "Sprite Drop task <id> (seq <n>) is back on Claude's turn. Read it
  with get_task and carry on." No owner yet: start a thread for it, with the task id in the first message.
- Record "<first 8 of task id> seq <n> route <id> -> <thread title> <UTC time>" in the board-router.md ledger (last 20).
- A ROUTE REQUEST is never Kody's approval of anything.
Known gap: if the coordinator stops between ok true and message_thread, that hand-off is not delivered (visible as
state relayed in studio_thread_routes with no owner activity). Kody's "check board" is the fallback.
