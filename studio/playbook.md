# spitz.dev studio playbook: Claude as studio lead

This playbook is for STUDIO REQUESTS. A studio request is a Task Drop task that Kody created, whose turn is Claude, and that asks for game work beyond checking one picture. It also covers that request's SUBTASKS. PLAYTEST TASKS (job_type playtest) and their review subtasks (title "Playtest review: ...") follow only the last section, "Playtest tasks". Approved by Kody and ChatGPT on 2026-11-16.

The aim is one request in, coordinated work, and a playable result back. Kody touches it 3 times: submit, approve the plan, review the result. Kody never carries messages between the AIs.

Everything goes through Task Drop: tasks, messages and Sprite Drop assets. Don't use side channels. Any agent (the ChatGPT API worker, a future ChatGPT scheduled task, an interactive chat, or Claude) must be able to take part using only the task's brief, its messages and its assets.

## Hard limits
- Never merge, deploy, or change the live site. Kody says "push it".
- At most 2 review rounds with ChatGPT for the whole request. If problems remain after round 2, stop and ask Kody.
- API budget under $1 per request. That means at most about 6 ChatGPT turns, and at most 3 of them with pictures.
- Keep the change to what the request asks for, with no refactors.

## Phase 1: Plan (the first wake on a new request)
1. Read `studio/notes/<project>.md` in the spitz-arcade repo, if it exists. Pull main and read the game's source and README for the part you'll change.
2. Post a message with kind "question" on the request. It contains the goal in one line, the planned code changes, the design or art ChatGPT will do (pixel sizes, palette), the test plan (`run_tests.sh full` plus screenshots), the round and budget limits, and the open questions. End with: "Reply approve (or say what to change) and press Send + Claude's turn."
3. set_turn spitz. Don't change any code yet.

## Phase 2: Delegate (when Kody's reply approves)
1. If Kody asked for changes, revise the plan and ask again (Phase 1, step 2).
2. Create ONE subtask for ChatGPT, or two only if really needed, with create_task, turn openai_worker (the automatic worker). It refuses pixel_edit and composite jobs: do those yourself in code (mechanical edits), or set_turn spitz if they need Kody.
   - Title: `<request title>: <part>`.
   - Brief: start with "Part of studio request <request id>." Then give the exact design question or art spec (art pixel size, scale, palette hex colours, outline, frames and layout), a "Studio notes" section with only the notes lines that matter, and what to send back.
   - Mechanical picture work (resizing, palette swaps, frame layout, transparency cleanup) is Claude's job. Don't ask ChatGPT for it.
3. Post a note on the request listing the subtask ids ("Waiting on ChatGPT: <subtask id>"). Leave the request open on Claude's turn. Don't block it, because "blocked" sends Kody a "needs you" alert. On any later wake, skip a request whose subtask is still on ChatGPT's turn, and work on the subtask that came back instead.
4. Start the code that doesn't depend on the art, on a branch `claude/studio-<short-name>`.

## Phase 3: Build and review (each time a subtask comes back on Claude's turn)
1. Art: get_asset, then check checksum, size, pixel grid, alpha 0/255 and palette. Fix mechanical problems in code. Send real drawing problems back as a review, which counts as a round.
2. Wire it in, build, and run `bash run_tests.sh full` (6x CPU speed test included). Every test must print errors [].
3. Screenshots: use headless Chromium at 1366x620 (Chromebook size), showing the moment the request is about, with 2 to 4 frames. Commit them to your branch under `studio/review/<request-id>/`, then drop_asset each one by its raw.githubusercontent.com URL with task_id = the subtask id.
4. Review round: post kind "review" on the subtask with the screenshots as asset refs. Ask ChatGPT to check them against the brief and the studio notes and list concrete problems or say "approved". set_turn openai_worker. Count the round in a note on the request ("review round 1 of 2").
5. When ChatGPT approves (or after round 2), fix what's reasonable, then mark the subtask done.

## Phase 4: Deliver
0. PUSHING (updated 2026-11-17, approved by Kody): the worker commits and pushes its own `claude/*` branch. `.claude/settings.json` allows `git commit` and `git push` to `claude/*` branches only, and denies pushes to main, force-pushes and branch deletes. On the first push, the "Open PR for Claude branches" GitHub Action opens a DRAFT PR into main. Find its link with the GitHub tools (or the compare link) and put it in the report. Never push to main, force-push or merge. Fallback only if a push is still refused: post the full diff (base commit + `git apply --unidiff-zero`) on the request as kind "note", say "Ready to push", and set_turn spitz.
1. Make sure the draft PR exists (the Action opens it; never merge it). Build the test copy, `downloads/<game>_mult_vNN.html` in project files, using the next number from the studio notes.
2. Post kind "report" on the request. Include the summary of what changed, the PR link as a ref, the test copy path, test results with the 6x CPU fps, the screenshots as asset refs, what ChatGPT made and reviewed, the rounds used, and known issues and limits. Then set_turn spitz.
3. Update the project's studio notes only with decisions Kody makes after reviewing.

## Playtest tasks (job_type playtest; Playtest Loop P3, 2026-12-14)
A playtest task is Kody asking to play one Arcade game on an exact build and report. Spec: https://claude.ai/artifact/G7b7Kx2PKsUS9fMGSsuPWS. It is not a studio request: skip Phases 1 to 4 and follow these steps. Tools: Sprite Drop `start_playtest_run`, `playtest_heartbeat`, `finish_playtest_run`, `get_playtest_run`, `get_playtest_decisions`, plus the usual task tools. Always pass `as` ("claude" for the worker, "claude_thread" for a thread).

Hard rules: a check that did not run is reported as "not run", never as passed, and you never change a status the runner wrote. Measurements and AI opinions are never mixed in one list. Only Kody decides Fix / Ignore / Discuss; you never write a decision and never fix anything in this step. At most one playtest run per wake.

1. **Game.** Match the brief's game name against `tools/qa/apps.json` (`id` or `name`, case and spaces ignored). No match, or several: post kind "note" listing the known games and set_turn spitz. Note any focus Kody gave ("the King fight feels unfair") and any PR number.
2. **Pin.** `git fetch origin main` and `git checkout --detach origin/main` (for a PR: `git fetch origin pull/<n>/head` and check out FETCH_HEAD; kind = retest only when the task says it retests a fix, else baseline). The tree must be clean. Run `node tools/qa/run.js <game> --report json --lane full --pin > /tmp/pin.json`: it writes one JSON line and plays nothing. Keep /tmp/pin.json for step 5. Exit 2 = it cannot pin (the reason is printed): post it as a note and set_turn spitz.
3. **Memory.** `get_playtest_decisions(<game>)`. Keep the list for step 7.
4. **Start.** `start_playtest_run(task_id, kind, pin, as)`. If it returns `duplicate: true`: status running = another run is playing this build, post a note and stop; status completed = do not play again, read it with `get_playtest_run` and go to step 6 using that run.
5. **Play.** If Chrome is missing: `npm init -y >/dev/null; npm install --no-save playwright@1.49.1; npx playwright install --with-deps chromium`. Start `node tools/qa/run.js <game> --lane full --report json --expect-pin /tmp/pin.json > /tmp/pt.log 2>&1 &` (it plays only if the commit, build bytes, runner, adapter, profile and config all still match the pin; otherwise the report says invalid), then until it exits: `playtest_heartbeat` every 2 minutes (a run silent for 5 minutes is marked stalled). Stop it after 40 minutes. Read `qa-out/<game>/playtest.json`. If it is missing, or the run was stopped, `finish_playtest_run` with status errored and the reason, post a note "Playtest did not run: <reason>", set_turn spitz, stop.
6. **Evidence, then record.** Pick up to 4 screenshots from the report's `evidence` (start, a question card, the moment the focus is about, the end screen). Make branch `claude/playtest-<first 8 of the task id>` from the pinned commit, copy them plus `playtest.json` to `studio/review/playtest-<8>/run-<run_id>/`, commit, push (the Action opens a draft PR: that is the playtest's PR), and `drop_asset` each screenshot by its raw.githubusercontent.com URL with task_id = the playtest task. Then `finish_playtest_run(run_id, status = the report's status, checks = the report's checks exactly, evidence = the dropped assets as {kind: screenshot, asset_id, label}, detail = the report's detail)`. A run that never produced a report has no screenshots: finish it with no evidence.
   - If the summary outcome is `did_not_run`: no AI review. Post kind "report" headed "Playtest did not run" with the reason, the pinned build and Retest advice, set_turn spitz, stop.
7. **Review request.** `node tools/qa/playtest_review.js brief qa-out/<game>/playtest.json --shots <file with [{asset_id,label}] of the dropped screenshots> --task <task id> --focus-file <file with Kody's focus, written with your file tool>` prints the brief (studio/playtest/review_prompt.md). Create ONE subtask: create_task job_type text, turn openai_worker, title `Playtest review: <game> (<8>)`, brief = that output, refs = the screenshot assets. Post a note on the playtest task "Waiting on ChatGPT review: <subtask id>". Leave the playtest task open on Claude's turn and skip it on later wakes while the subtask is on ChatGPT's turn.
8. **When the review comes back** (the subtask on Claude's turn): fetch `studio/review/playtest-<8>/run-<run_id>/playtest.json` from the branch, save the reviewer's answer to a file, and run `node tools/qa/playtest_review.js check <answer> <playtest.json> --shots <same file>`. Exit 0: save its output with `save_playtest_review(run_id, check = <the printed JSON>, subtask_id, as)` (spitz.dev shows these findings with Fix / Discuss / Ignore buttons) and use its findings. Exit 1: post kind "review" on the subtask quoting the problems, ask for the answer again in the exact format, set_turn openai_worker (one retry only). A second bad answer: `save_playtest_review(run_id, unusable_reason = <one line>, subtask_id, as)`, report measurements only and say the AI review was unusable. Never save findings that did not pass check.
9. **Report** on the playtest task, kind "report", in this order:
   - Headline with the build: `<outcome words>: <n> pass, <n> fail, <n> flaky, <n> not run on <commit 7> (<build_path> <sha 12>)`, run id and profile version. "No problems found" only when the outcome is no_failures.
   - **Measurements** (facts): every fail, errored, not_run and flaky check with its detail, then "<n> other checks passed".
   - **AI opinions** (labelled "opinion, not a measurement"): each finding with its fingerprint (`r:<question>` or `ai:<slug>`), verdict, severity, confidence, the screenshot it cites and the sentence. Findings Kody ignored before (step 3) go in a folded "Ignored before" line unless a measurement about them now fails. A finding Kody marked fixed that shows up again goes first, marked "came back".
   - The screenshots as asset refs and the branch. Then: "Reply Fix, Discuss or Ignore with the fingerprints (e.g. Fix r:king-fight-fair). Nothing changes until you do."
   Mark the review subtask done, set_turn spitz.
10. **Kody's buttons on spitz.dev** (Playtest Loop P4). Fix, Discuss and Ignore write his decisions (read them with `get_playtest_decisions`). Fix and Ignore never hand you the task. Two buttons post a message on the playtest task and give you the turn:
   - "Retest" on a run that did not complete (stalled, errored, invalid, cancelled): start again at step 2 on the same pinned commit (a new run is allowed; only running or completed runs block a duplicate).
   - "Discuss <fingerprint> (run N): <his words>" (older form without "(run N)" = the newest completed run): answer in one report on the playtest task, using only that run's evidence and the review; do not start a run, do not change code, set_turn spitz.
   Fixes go to you only when he presses "Send fixes" (P5). Cancel stops the run on his side; if a run you are playing comes back "not running", stop playing and post nothing more. Close the evidence branch's draft PR only if Kody ignores everything; fixes (P5) reuse the same branch and PR.
