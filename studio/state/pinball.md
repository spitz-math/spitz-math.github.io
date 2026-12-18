# Pinball

Classic · Score ID 25 · Reviewed December 17, 2026

- **Owner** — Unassigned. Ask Kody before editing.
- **Catalog build** — [games/pinball.html](https://github.com/spitz-math/spitz-math.github.io/blob/ad546e07f7693dc950f91ac510a3f5f8d7f58df2/games/pinball.html)
- **Git blob** — `04e8a6f6fa5e004885e0d4f4af0abd11dd7be108`

## Current behavior and decisions

The current board uses ID 25 and stores points in tens. Legacy ID 18 hit its score ceiling.

**Keys (maintenance pass, 2026-12-18)** — Holding S opens the shop once instead of toggling it on key repeat.

## Test evidence

[Quick checks for #432](https://github.com/spitz-math/spitz-math.github.io/actions/runs/49722601519/job/153169710695) on [e820b05c](https://github.com/spitz-math/spitz-math.github.io/commit/e820b05c2dca99a6f6d4ff097d3fc6e3f4cf086b) passed the [pinball adapter](../../tools/qa/adapters/pinball.js) baseline at Chromebook size. This run shows baseline coverage only.

## Open work

Verify the end-screen score and decoded points together if scoring changes.
