# Football Buds BLITZ

Remake v92 · Score ID 29 · Reviewed December 17, 2026

- **Owner** — Unassigned. Ask Kody before editing.
- **Catalog build** — [games/football_buds.html](https://github.com/spitz-math/spitz-math.github.io/blob/ad546e07f7693dc950f91ac510a3f5f8d7f58df2/games/football_buds.html)
- **Git blob** — `0fbb1967e3c6ddfa2e10379d0c650fc405023171`

## Current behavior and decisions

One question per drive is intentional. Two correct answers unlock Monster. The final 30 seconds award double points.

**Set aside** — Keep the emphasis on speed and bouncing tackles. Freeze powers and an All-Pro switch were declined.

## Test evidence

[Quick checks for #432](https://github.com/spitz-math/spitz-math.github.io/actions/runs/49722601519/job/153169710784) on [e820b05c](https://github.com/spitz-math/spitz-math.github.io/commit/e820b05c2dca99a6f6d4ff097d3fc6e3f4cf086b) passed the [football_buds adapter](../../tools/qa/adapters/football_buds.js) baseline at Chromebook size. This run shows baseline coverage only.

## Open work

Check that players spot the double-points window while tracking the ball.
