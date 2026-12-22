# Football Buds BLITZ

Remake v92 · Score ID 29 · Reviewed December 22, 2026

- **Owner** — Unassigned. Ask Kody before editing.
- **Catalog build** — `games/football_buds.html`
- **Git blob** — `949b2c055dd4b4d7081794ef454de26f0d31bea9` (December 22 fix PR)

## Current behavior and decisions

One question per drive is intentional. Two correct answers unlock Monster. The final 30 seconds award double points.

**Set aside** — Keep the emphasis on speed and bouncing tackles. Freeze powers and an All-Pro switch were declined.

December 22 fixes: the "Run for 40 yards" challenge counts handoffs and reverses, not only quarterback runs; passes still do not count. Shift+R restarts after Y twice, like the other games (it took three).

## Test evidence

The adapter now also checks rushing yards (quarterback, handoff, pass) and the Shift+R box.

[Quick checks for #432](https://github.com/spitz-math/spitz-math.github.io/actions/runs/49722601519/job/153169710784) on [e820b05c](https://github.com/spitz-math/spitz-math.github.io/commit/e820b05c2dca99a6f6d4ff097d3fc6e3f4cf086b) passed the [football_buds adapter](../../tools/qa/adapters/football_buds.js) baseline at Chromebook size. This run shows baseline coverage only.

## Open work

Check that players spot the double-points window while tracking the ball.
