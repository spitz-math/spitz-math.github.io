# spitz.dev drift check and predeploy gate (Phase 0, PR D)

Answers two questions before anyone deploys or applies anything:
1. **Do the migration files in git build exactly the database that production has?**
2. **Is the function I'm about to deploy newer than what is live, and is what is live in git at all?**

## Files
| File | What it does |
|---|---|
| `stubs_zero.sql` | Stand-ins for Supabase's platform (auth, storage, pg_net, pg_cron, Vault, default grants) so plain Postgres 16 can load every migration |
| `replay_zero.sh` | Empty Postgres -> stubs -> every file in `studio/sprite-drop/supabase/migrations/` in name order -> `out/local.tsv` |
| `fingerprint.sql` | One row per object (functions, function grants, SECURITY DEFINER/search_path, tables+columns+defaults, views, RLS flags, table grants, constraints, indexes, policies, triggers, cron jobs, storage buckets) with an md5 of its definition. CR characters are stripped (SQL-Editor pastes have CRLF) |
| `fingerprint_summary.sql` | Same rows, one line per kind (count + hash). Generated from fingerprint.sql; small enough to run through the connector |
| `drift.py` | `schema` compares local vs a production capture; `predeploy` is the full gate |
| `captures/` | Production captures from 2026-12-13 (hashes only, no data). They go stale after 60 minutes on purpose |

## Exit codes (the rule that matters)
- `0` verified equal / safe
- `1` drift found or deploy unsafe
- `3` **NOT VERIFIED**: the production capture is missing, unreadable, empty, for another project, or older
  than `DRIFT_MAX_AGE_MIN` (default 60). This is never a pass. Anything but `0` means stop.

## Capture production (read-only)
1. Schema: run `fingerprint_summary.sql` in production (Supabase connector `execute_sql`, or SQL Editor).
   Save `{"project": "klbbcwlddgtsolvsxvwe", "captured_at": "<UTC now>", "kinds": [<the rows>]}`.
   To find which object differs, also run `fingerprint.sql` and add `"objects": [{kind,name,val}...]`.
2. Functions: for each function, download its files (connector `get_edge_function`, or
   `supabase functions download <slug>`) and record sha256 per file plus the version:
   `{"project": ..., "captured_at": ..., "functions": {"<slug>": {"version": N, "files": {"index.ts": "<sha256>"}}}}`.

## Predeploy procedure
```
git checkout main && git pull
python3 studio/reliability/drift/drift.py predeploy <slug> prod_functions.json prod_schema.json
```
It fails unless: HEAD is exactly origin/main; `studio/` has no uncommitted changes; for sprite-drop the
bundle rebuilds byte-identical; the live bytes of every file exist in some commit on main (otherwise someone
deployed out of band, recover first); every live file matches ONE commit on main (the live release), and
no extra live file exists that git does not map; HEAD descends from that release and brings back no bytes
from before it (no silent rollback: a deliberate rollback is done outside the gate with Kody's explicit OK);
the replay from zero succeeds into a fresh file; and the replayed schema equals production. Both captures must
still be under 60 minutes old when the verdict is printed (`DRIFT_MAX_AGE_MIN` can only lower that). HEAD must
equal main as GitHub reports it right now (`git ls-remote`), not a possibly stale local `origin/main`.
Only then ask Kody for "push it".

As of 2026-12-13 it correctly says STOP for every function: PR A and PR B are not merged yet, so the live
bytes are in no commit on main.

## Result on 2026-12-13
Replay from zero: 24 files load. Production comparison: all 13 kinds equal (433 objects: 68 functions with
grants and security settings, 20 tables, 1 view, 96 constraints, 32 indexes, 18 policies, 17 triggers,
3 cron jobs, 1 bucket) after adding `20261213210000_record_live_hand_edits.sql`, which records the two
hand edits the check found (one-thread Claude wake routing; worker settings rates default).

## Proven locally vs needs real Supabase
| Proven by local replay + fingerprint | Needs a real Supabase project (integration) |
|---|---|
| Every migration file loads, in order, from empty | Storage uploads, signed URLs, bucket RLS on real objects |
| Function bodies, grants, SECURITY DEFINER, search_path equal production | pg_net actually delivering HTTP (wakes, worker calls) |
| Tables, columns, defaults, constraints, indexes, RLS flags, policies, triggers equal production | pg_cron actually running on schedule |
| Cron job names/schedules/commands equal production | Vault encryption; real secret presence |
| Behaviour tests in `../tests/all.sh` (identities, locked approvals, proofs, rollbacks, animation) | OAuth sessions from claude.ai/chatgpt.com, `studio_human_session()` with a real browser login |
| | Edge functions end to end (`tasks.int.test.ts`, `tools.int.test.ts`), OpenAI calls, push delivery |
| | Postgres 17 specifics (local is 16) |

Out of scope: roles and schemas owned by the platform, `studio_backup_20261117` (backup copy), data rows.
