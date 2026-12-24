# spitz.dev: what is live (operations reference)

Last checked: 2026-12-13 (read-only, Supabase project `klbbcwlddgtsolvsxvwe`, Postgres 17).
This file names secrets but never holds their values. Both repos are public.

If this file and production disagree, production wins until someone checks why. Re-run the drift check
(`studio/reliability/drift/`, Phase 0 PR D) before trusting any line here.

## 1. Edge functions

| Function | Live version | verify_jwt | Source of truth in git | Expected sha256 of the source file |
|---|---|---|---|---|
| `sprite-drop` | v25 (deployed 2026-12-24 19:29 UTC with PR 500: new tool crew_check_in and migration 20261224180000_studio_crew, applied the same minute; Kody approved it with a "Push it" card tap). Same loader method, pinned to commit 059e76b9; schema equal to main before and after; crew_check_in called live through the connector the same day. Rollback: same loader pinned to 17218296, then the crew rollback file. Before that: v24 (deployed 2026-12-23 22:16 UTC with PR 499: new read-only tool board_health; Kody approved it with a "Push it" card tap). Same loader method, pinned to commit 17218296; schema equal to main before and after; bundle bytes at that URL checked; whoami and the signed-out refusal checked after; board_health tried through SQL as the signed-in owner, not yet through the connector. Rollback: same loader pinned to cb6be3f7. Before that: v23 (deployed 2026-12-22 19:31 UTC with PR 497: new read-only tool recall_memory; Kody approved it ("Push it: both", then "do it for me")). Deployed by Claude through the Supabase connector as a four-line `index.ts` that imports the bundle from raw GitHub pinned to commit cb6be3f7, NOT as the pasted file, so the dashboard shows only the loader. Bundle bytes at that URL checked before the deploy; sign-in refusal, whoami and task reads checked after. Predeploy drift check NOT run; recall_memory itself not yet called live. Rollback: same loader pinned to commit 755c52aa, or paste that commit's bundle. Before that: v22 (deployed 2026-12-20 ~01:55 UTC with PR 488: tools claim_thread_handoff + confirm_thread_handoff; Kody pasted the main bundle from raw GitHub into the dashboard on his "push it" card; schema drift EQUAL before and after; live bytes not re-downloaded, dashboard source_sha256 ab4f3f16…a15568 is the platform's own hash) | off (MCP OAuth inside) | `studio/sprite-drop/sprite-drop.bundle.ts` (built by `make_bundle.py` from `supabase/functions/sprite-drop/`) | bundle `82300bd63c1f4d5e3c71596ff5bfece9664c09b34b7923b3d034cec4e418c7c1` (v24 was `bbd3913719d95ac40c2089a5d332d2599328ecc56231e3cc707ea0bcb82fc76f`, v23 was `f5bdfe20e0e1fb86df6a407591dab0995fc9d416f152da993bc0436f2d9f6311`, v22 was `ed9859aba69945bc9e507fae1c40f677ef816cf25978ad6780c1ed4c7f8d82d3`, v21 was `7053bfee…39b62c62`, v20 was `26028f6f…a10182d1`, v19 was `6772b9b9…129df6b7`, v18 `d5a9301e…50d4d4`, v17 `7f93c4b8…1f7a3e`, v16 `52e2c22f…2f390da16e3`, v15 `91e36a0b…af4dea9c90`, v14 `359fa01e…f7cfd8`, v13 `c82677f0…96dcfb`) |
| `chatgpt-worker` | v15 | off (checks `x-worker-secret`) | `studio/sprite-drop/supabase/functions/chatgpt-worker/` | index.ts `00daf31df04b47ab5aa6aacdc6481356eb766b3e88c7ab9ef5aa39f540ddf7bc`, models.ts `ee3959d9…098902`, pixel.ts `98ba34c5…67cddb` |
| `push-notify` | v4 | off | `studio/sprite-drop/supabase/functions/push-notify/index.ts` | `89e1e350f02dc57a98371a4f6e62c6f83d48fdc863408f3e8147642486ac6e22` |

`main` holds the live `sprite-drop` sources since PR 378 (2026-12-13; v15 = PR 384, commit bf913ed; v16 = PR 394, commit ecb99af; v17 = PR 403, commit cc694e2; v18 = PR 410, commit d5dad17; v19 = PR 414, commit 86bab5e; v20 = PR 418, commit e93bcab). Until Phase 0 PR B merges, `main` holds an
OLDER `chatgpt-worker` (old turn names); deploying it from `main` would roll production back.

`studio-pricing-test` (Nov 16 experiment, no spend-cap check) was DELETED 2026-12-13 (L1). Its v4 source is in the
private project archive `spitz_dev/phase0_archive/`.

### Deploy rules
1. Never deploy from a branch that is not `main` (exception: an approved hotfix, recorded here the same day).
2. Before any deploy, run the predeploy check (PR D). It must compare against production. If the
   production comparison cannot run, the check FAILS; it never counts as a pass.
3. `sprite-drop`: deploy the bundle (one file). Rebuild it with `python3 make_bundle.py` and confirm
   `git diff --exit-code sprite-drop.bundle.ts` is clean first.
4. After a deploy, record the new version and sha256 here in the same PR or the next one.
5. Deploys need Kody's "push it". So do migrations, routine changes and Vault changes.

## 2. Database migrations

Files live in `studio/sprite-drop/supabase/migrations/`. Rollbacks live in `studio/sprite-drop/supabase/rollback/`.
Production's migration history (`supabase_migrations.schema_migrations`) does NOT match the files.
Some files were pasted in the SQL Editor (no history row). History timestamps are apply times, not file names.

| File | In history as | Notes |
|---|---|---|
| 20261115000000_sprite_drop | 20261115170336 sprite_drop | |
| 20261115120000_task_drop | 20261115204601 task_drop | |
| 20261115120100_task_drop_revoke_check_refs | 20261115204629 | |
| 20261115220000_studio_dashboard | 20261115223500 | |
| 20261115230000_chatgpt_worker | 20261115230105 | |
| 20261115235000_worker_settings_costs | 20261115234819 | |
| 20261116001500_claude_worker_wake | 20261116001337 | |
| 20261116004500_claude_wake_retry | 20261116004057 | |
| 20261116010000_phone_push | 20261116013445 | |
| 20261116012500_claude_wake_once_per_version | 20261116012058 | |
| 20261116025000_stuck_task_alert | 20261116024851 | |
| 20261116030000_now_view_and_alert_fixes | 20261116031800 | |
| 20261116040000_worker_progress | 20261116040250 | |
| 20261116130000_project_costs_view | 20261116133106 | |
| (no file) | 20261116133133 project_costs_view_old_usage | applied live only; body reproduced by later functions |
| 20261117010000_void_ideas | not in history | pasted in SQL Editor |
| (no file) | 20261117190527 backup_before_worker_identities | backup tables before identities |
| 20261118000000_worker_identities | not in history | on main after PR A; pasted |
| 20261118010000_typed_tasks_refs_status | not in history | on main after PR A; pasted |
| 20261118020000_locked_approvals | not in history | on main after PR A; pasted |
| 20261118030000_parents_and_proofs | not in history | on main after PR A; pasted |
| 20261118040000_hold_legacy_drafts | not in history | on main after PR A; pasted |
| 20261121000000_push_names_owner | not in history | pasted |
| 20261213000000_worker_text_model_gpt62sol | not in history | rate row for gpt-6.2-sol |
| 20261213200000_animation_projects | 20261213201318 animation_projects | applied with apply_migration |
| 20261214010000_wake_one_thread_only | wake_one_thread_only | applied 2026-12-13 ~21:20 UTC with apply_migration (L2); drift schema EQUAL after |
| 20261214000000_playtest_loop_p1 | playtest_loop_p1 | applied 2026-12-13 ~21:55 UTC with apply_migration (Kody "Push it", PR 386); drift schema EQUAL after |
| 20261214120000_playtest_p3_stalled_cron | playtest_p3_stalled_cron | applied 2026-12-14 ~13:05 UTC with apply_migration (Kody "Push", PR 403); drift schema EQUAL after (4 cron jobs) |
| 20261214150000_playtest_p4_review_cancel | playtest_p4_review_cancel | applied 2026-12-14 ~15:15 UTC with apply_migration (Kody "push", PR 410); drift schema EQUAL after (519 objects); spitz-dev PR 34 (playtest view) merged the same morning |
| 20261214170000_playtest_p5_fix_retest | playtest_p5_fix_retest | applied 2026-12-14 ~17:30 UTC with apply_migration (Kody "push", PR 414); drift schema EQUAL after (551 objects); spitz-dev PR 35 (Fixes card) merged the same day |
| 20261214190000_playtest_p6_run_per_task | playtest_p6_run_per_task | applied 2026-12-14 ~19:00 UTC with apply_migration (Kody "Push PR 416" card, pilot fix: finished runs block reruns only on the same playtest); drift schema EQUAL after (552 objects); no function deploy |
| 20261214200000_playtest_task_branch | playtest_task_branch | applied 2026-12-14 ~20:50 UTC with apply_migration (Kody "Push PR 418" card; pilot fix: the worker may push claude/task-<8> only); drift predeploy exit 0 before the v20 deploy |
| 20261214220000_playtest_six_a_day | playtest_six_a_day | applied 2026-12-14 ~22:20 UTC with apply_migration (Kody "Raise to 6 a day" + "Push PR 421" cards; daily limit 3 -> 6 new playtests per Central day, retests stay 3); drift schema EQUAL after |
| 20261215120000_playtest_evidence_bucket | playtest_evidence_bucket | applied 2026-12-17 ~02:05 UTC with apply_migration (Kody "Push" on PR 430 + "Go"); the file's 3 `drop policy if exists` lines were left out of the applied text (no such policies existed; the tool asked a confirmation that cannot show in Hearth). Private bucket studio-playtest + select/insert policies; drift schema EQUAL after |
| 20261219230000_claude_thread_router | claude_thread_router | applied 2026-12-20 ~01:54 UTC with apply_migration (Kody "Yes, push it and test" card, ChatGPT PASS rev 4 seq 15); drift schema EQUAL after (598 objects). Switched ON 01:55 UTC (routine trig_01AP9jH5q8KzY99322Tsvzza, 6/task/60 min). Synthetic test c0bad35e delivered once to the test thread. Off switch: `update studio_thread_router set enabled=false`. See studio/router/README.md |
| 20261223210000_router_outlasts_usage_limit | router_outlasts_usage_limit | applied 2026-12-23 22:15 UTC with apply_migration (Kody "Push it" card, ChatGPT PASS on the same tree, PR 499); the leading comment block was left out of the applied text; functions, grants and security settings EQUAL to the replay after (96 functions) |

Proof that the files equal production (2026-12-13): replaying main + the 20261118 files + the animation
migration reproduces all 68 live `studio_*`/`void_*` function bodies and 17 triggers (md5 after stripping
`\r`: live bodies have CRLF from SQL Editor pastes). Columns, policies, indexes, constraints and grants
are checked by the PR D drift check.

Do not "repair" the history table without a plan: `supabase db push` would try to re-run pasted files.

## 3. Scheduled jobs (pg_cron)

| Job | Schedule | Runs |
|---|---|---|
| `studio-retry-claude-wakes` | every minute | `public.studio_retry_claude_wakes()` re-sends refused Claude wakes (max 10/task/hour) |
| `studio-watch-runs` | every minute | `public.studio_watch_runs()` marks stalled ChatGPT worker runs |
| `studio-stuck-task-alert` | every 5 min | `public.studio_alert_stuck_tasks()` phone alert for stuck tasks |
| `studio-playtest-stalled` | every minute | `public.studio_playtest_mark_stalled()` marks a playtest run with no heartbeat for 5 min as stalled (read as did_not_run) |

## 4. Identities and wakes

Turn values (since 2026-11-17): `spitz` (Kody), `chatgpt_chat` (Kody's own ChatGPT chat, never starts itself),
`openai_worker` (the automatic API worker), `claude` (the automatic Claude worker routine),
`claude_thread` (a Claude project thread, never starts itself). Old values `kody`/`chatgpt` are refused.

- **OpenAI worker**: trigger on `studio_tasks` (turn becomes `openai_worker` and open) -> `pg_net` POST to
  `chatgpt-worker` with `x-worker-secret`. Runs logged in `studio_worker_runs` (cost in `est_cost_usd`).
  Settings row `studio_worker_settings`: monthly limit $15, image cap 150. Daily cap env `WORKER_DAILY_CAP`.
- **Claude worker**: routine `trig_016YswDPzEezFT34FYnDZpgg` "spitz.dev Claude worker (one thread)",
  cron `CRON_TZ=America/Chicago 7 7,12,17 * * *`, one persistent session. Instant wake:
  `studio_wake_claude_now()` POSTs an empty `{}` body to the routine fire endpoint with the Vault token
  `claude_worker_token_one` (a text body gets 403 "project is paused"). Retries via the cron job above.
  Its stored prompt is archived privately (`spitz_dev/phase0_archive/`), not here.
- **Old routine** `trig_01R3x…` and Vault `claude_worker_token`: DELETED 2026-12-13 (L2). There is no fallback:
  if `claude_worker_token_one` is missing or empty, no wake is sent (the 3-a-day schedule still runs).
  The routine reads `studio/playbook.md` from `origin/main` only (L3, 2026-12-13). Since 2026-12-14 (Playtest P3, Kody "Push")
  its prompt also sends `job_type playtest` tasks to the playbook's "Playtest tasks" section (one playtest run per wake).
- **Phone alerts**: web push through `push-notify` (VAPID keys in Vault). No live database function mentions ntfy any more (checked 2026-12-13); if Kody still gets ntfy alerts, they come from somewhere this file does not cover yet.
- **Claude project threads** are never woken by the database. A thread that hands work away schedules its
  own checks (see the repo's CLAUDE.md).

## 5. Secret names (values never in git)

Vault: `studio_worker_secret`, `claude_worker_token_one` (active), `vapid_private`, `vapid_public`.

Edge function secrets: `OPENAI_API_KEY`, `OPENAI_MODEL` (default `gpt-6.2-sol`), `OPENAI_IMAGE_MODEL`,
`WORKER_DAILY_CAP`, `WORKER_STEP_BUDGET_MS`, `SPRITE_DROP_OWNER_EMAIL`, plus the platform's
`SUPABASE_URL` and `SUPABASE_SERVICE_ROLE_KEY`.

## 6. Approval and validation invariants (must never break)

1. Only Kody approves art: `studio_approve` requires a real spitz.dev sign-in (`studio_human_session`).
   No AI identity, worker or MCP tool can approve. Animation approvals (`studio_anim_decide`) follow the same rule.
2. New pictures start held. A held picture cannot be referenced, cited, fetched for a task or marked ready.
3. Proofs may auto-approve only pixel-preserving derivatives of an approved parent (checked in `proof.ts`).
4. `pixel_edit` and `composite` jobs never go to the API worker.
5. The worker checks `monthly_limit_usd` / `monthly_image_cap` before each image call and stops once either is reached. This is a soft cap: runs on different tasks can overlap (only one run per task), so the month can overshoot by the calls already in flight, a few cents to about $0.25 each. If the settings row cannot be read, the run errors instead of spending. The OpenAI account's own monthly limit is the hard stop.
6. Merges, deploys, migrations, Vault and routine changes need Kody's "push it".
7. A check that could not run is reported as "not run", never as a pass.

## 7. Recovery

- **Function broken after a deploy**: redeploy the previous version's file from git (the sha256 in section 1
  tells you which commit), or use the dashboard's version history.
- **Migration went wrong**: run its file in `supabase/rollback/` (20261118 files have tested rollbacks in
  `studio/reliability/tests/all.sh`). Backup tables from 2026-11-17 exist in schema `studio_backup_20261117` (tasks, messages, assets, worker runs, run events, Claude wakes).
- **Worker stuck**: `studio-watch-runs` marks it; re-hand the task to `openai_worker` to wake it again.
- **Claude wakes failing**: check `net._http_response` and `studio_claude_wakes`; the routine's 3x-daily
  schedule still runs as a backup.
- **Big pictures stall** in the worker's pixel check (1024x1536): known; retry, or ask for smaller art.

## 8. Deployment dependencies

- `sprite-drop` bundle depends on the 20261118 migrations (identities, typed tasks, locked approvals,
  parents/proofs; files land on main with Phase 0 PR A) and on the animation migration for the Animation Studio tools (P3, live in v14).
- `chatgpt-worker` depends on the identity migration (turn `openai_worker`) and the settings/costs tables.
- The dashboard (repo spitz-dev, dev.spitzmath.com) calls the RPCs directly with the signed-in user.

## 9. Live cleanups L1-L3 (DONE 2026-12-13, Kody's pick)

- **L1** `studio-pricing-test` deleted (source archived privately).
- **L2** wake migration applied; disabled routine `trig_01R3x…` and Vault `claude_worker_token` deleted
  (old prompt archived privately).
- **L3** active routine reads the playbook from `main` only.
