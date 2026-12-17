# Splat Carnival

Remake v20 · Score ID 1 · Reviewed December 17, 2026

- **Owner** — Unassigned. Ask Kody before editing.
- **Catalog build** — [games/splat_range.html](https://github.com/spitz-math/spitz-math.github.io/blob/ad546e07f7693dc950f91ac510a3f5f8d7f58df2/games/splat_range.html)
- **Git blob** — `9220eed5b0bca731f99663f3f1794db8f9395bd0`

## Current behavior and decisions

Stage one starts with shooting. Practice gives players a chance to aim before quotas cost tickets. Answer Alley uses four questions. Three correct answers earn a pick.

## Test evidence

[Quick checks for #432](https://github.com/spitz-math/spitz-math.github.io/actions/runs/49722601519/job/153169710784) on [e820b05c](https://github.com/spitz-math/spitz-math.github.io/commit/e820b05c2dca99a6f6d4ff097d3fc6e3f4cf086b) passed the [splat_range adapter](../../tools/qa/adapters/splat_range.js) baseline at Chromebook size. The log shows 9 passing checks for this target, including the baseline.

## Open work

Check that a player who misses the final quota still reaches the Giant Canvas and can tell what it awards.
