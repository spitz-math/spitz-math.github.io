# Star Swarm HD

Remake v88 · Score ID 30 · Reviewed December 17, 2026

- **Owner** — Unassigned. Ask Kody before editing.
- **Catalog build** — [games/star_swarm.html](https://github.com/spitz-math/spitz-math.github.io/blob/ad546e07f7693dc950f91ac510a3f5f8d7f58df2/games/star_swarm.html)
- **Git blob** — `cbd6dec37a54c6f3c141e7314b3f86e90d5c7302`

## Current behavior and decisions

A broken boss part restores one hull point. The hangar has a separate revive question.

**Set aside** — Keep boss silhouettes readable. Extra lighting and focus effects were set aside.

## Test evidence

[Quick checks for #432](https://github.com/spitz-math/spitz-math.github.io/actions/runs/49722601519/job/153169710784) on [e820b05c](https://github.com/spitz-math/spitz-math.github.io/commit/e820b05c2dca99a6f6d4ff097d3fc6e3f4cf086b) passed the [star_swarm adapter](../../tools/qa/adapters/star_swarm.js) baseline at Chromebook size. This run shows baseline coverage only.

## Open work

Resolve what a missed revive should do before changing the end of a run.
