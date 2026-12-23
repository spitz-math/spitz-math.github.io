# Independent review for shared files (tools/review)

Some files can break every game, every student's saved scores, Checkpoint or the CI with one mistake. They are listed in `review.json`, each with what a reviewer should watch for. A PR that changes any of them gets an independent review before Kody says "push it".

Since 2026-12-17 (Kody's decision) the reviewer is **the other AI, working in a full project conversation**:

- Claude authored the change -> ChatGPT (Kody's ChatGPT project chat) reviews it.
- ChatGPT authored the change -> a Claude project thread reviews it.

The automatic OpenAI API reviewer (`openai_worker`, about $0.08 a review) is **retired**. Don't send reviews to `openai_worker` or `claude` (the automatic Claude worker); neither has the project's context.

## How to ask for a review

1. Optional: `node tools/review/brief.js origin/main --pr <PR url>` tells you whether a review is needed and writes a summary of the shared-file changes to `qa-out/review/brief-N.txt`. You can paste it into the task.
2. Create a Sprite Drop task: project `spitz-arcade`, job type `text`, title `Review: <PR title>`, refs `[{type: "pr", url}]`, turn `chatgpt_chat` (Claude asking ChatGPT) or `claude_thread` (ChatGPT asking Claude).
3. In the brief give: the PR head commit, the sha256 or git blob of each built file, what changed, what to check, and which files from `review.json` are touched.
4. A hand-off to `claude_thread` wakes the Claude thread by itself (studio/router). A hand-off to `chatgpt_chat` is followed by one `ready` comment on PR 490, which wakes ChatGPT. Kody's one-line ping is the fallback.
5. The reviewer answers on the same task with findings labeled checked, skipped or opinion, citing the commit and file hashes it looked at, then hands the turn back.
6. The author checks each finding against the code, fixes the real ones and says why for the ones declined. At most 2 fix rounds; anything still open goes to Kody.
7. In the "ready for push it" message, add one line: the reviewer, the task id, findings fixed or declined.

The Gameplay checks summary on GitHub lists "ChatGPT review needed" when a branch touches these files, so a missed review is visible (the wording predates the two-way review; it means "other-AI review needed").

## Rules
- The reviewer never approves a merge. Only Kody does, in the working conversation.
- Don't put secrets, student names or score data in a task.
- One writer per shared file at a time: say on a task before you start editing a shared file, so the other AI doesn't edit it in parallel.
