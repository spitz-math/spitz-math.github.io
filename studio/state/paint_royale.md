# Paint Royale

Classic · Score ID 15 · Reviewed December 17, 2026

- **Owner** — Unassigned. Ask Kody before editing.
- **Catalog build** — [games/paint_royale.html](https://github.com/spitz-math/spitz-math.github.io/blob/ad546e07f7693dc950f91ac510a3f5f8d7f58df2/games/paint_royale.html)
- **Git blob** — `896ca89b54f1d097112288717605ead1cf8eb274`

## Current behavior and decisions

Players compete in a paint battle royale.

**Keys (maintenance pass, 2026-12-18)** — Holding B opens the shop once instead of toggling it on key repeat.

## Test evidence

[Quick checks for #432](https://github.com/spitz-math/spitz-math.github.io/actions/runs/49722601519/job/153169710669) on [e820b05c](https://github.com/spitz-math/spitz-math.github.io/commit/e820b05c2dca99a6f6d4ff097d3fc6e3f4cf086b) passed the [paint_royale adapter](../../tools/qa/adapters/paint_royale.js) baseline at Chromebook size. This run shows baseline coverage only.

## Open work

Before a rebuild, check how long an idle player survives compared with an active player.
