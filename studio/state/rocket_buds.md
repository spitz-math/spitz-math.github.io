# Rocket Buds

Classic · Score ID 23 · Reviewed December 17, 2026

- **Owner** — Unassigned. Ask Kody before editing.
- **Catalog build** — [games/rocket_buds.html](https://github.com/spitz-math/spitz-math.github.io/blob/ad546e07f7693dc950f91ac510a3f5f8d7f58df2/games/rocket_buds.html)
- **Git blob** — `fd2cea3412545daee0cacd6f382a8b223ce1cce6`

## Current behavior and decisions

Car soccer uses ID 23 for points. ID 14 belongs to the older scoring format.

## Test evidence

[Quick checks for #432](https://github.com/spitz-math/spitz-math.github.io/actions/runs/49722601519/job/153169710695) on [e820b05c](https://github.com/spitz-math/spitz-math.github.io/commit/e820b05c2dca99a6f6d4ff097d3fc6e3f4cf086b) passed the [rocket_buds adapter](../../tools/qa/adapters/rocket_buds.js) baseline at Chromebook size. This run shows baseline coverage only.

## Open work

Check whether the player can rejoin the action after a missed question and verify score compatibility.
