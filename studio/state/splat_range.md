# Splat Carnival

Remake v20 · Score ID 1 · Reviewed December 22, 2026

- **Owner** — Unassigned. Ask Kody before editing.
- **Catalog build** — `games/splat_range.html`
- **Git blob** — `415e534971fee5f3753817f4aeed504911352aa1` (December 22 fix PR)

## Current behavior and decisions

Stage one starts with shooting. Practice gives players a chance to aim before quotas cost tickets. Answer Alley uses four questions. Three correct answers earn a pick.

December 22 fixes in Answer Alley: the cannon waits while an answer is showing, and a shot only counts for the question it was fired at. Before, a late click could answer the next question or add a fifth answer, and clicks on answered balloons gave hits and points.

## Test evidence

The adapter games/splat_range_remake now also checks clicks in the pause, late clicks on all four questions, and a shot in the air when time runs out.

[Quick checks for #432](https://github.com/spitz-math/spitz-math.github.io/actions/runs/49722601519/job/153169710784) on [e820b05c](https://github.com/spitz-math/spitz-math.github.io/commit/e820b05c2dca99a6f6d4ff097d3fc6e3f4cf086b) passed the [splat_range adapter](../../tools/qa/adapters/splat_range.js) baseline at Chromebook size. The log shows 9 passing checks for this target, including the baseline.

## Open work

Check that a player who misses the final quota still reaches the Giant Canvas and can tell what it awards.
