# Burger Shop

Classic · Score ID 12 · Reviewed December 17, 2026

- **Owner** — Unassigned. Ask Kody before editing.
- **Catalog build** — [games/burger_shop.html](https://github.com/spitz-math/spitz-math.github.io/blob/ad546e07f7693dc950f91ac510a3f5f8d7f58df2/games/burger_shop.html)
- **Git blob** — `d3e4d4ba7ef67109ee2a9e570f0754d00b7ea977`

## Current behavior and decisions

The core action is stacking orders.

**Keys (maintenance pass, 2026-12-18)** — A/D pick a layer like ←/→, and W drops like Space/↑. Bacon's key moved from A to E so A can move. Holding S opens the shop once instead of toggling it on key repeat. The controls card and bin labels are updated.

## Test evidence

[Quick checks for #432](https://github.com/spitz-math/spitz-math.github.io/actions/runs/49722601519/job/153169710695) on [e820b05c](https://github.com/spitz-math/spitz-math.github.io/commit/e820b05c2dca99a6f6d4ff097d3fc6e3f4cf086b) passed the [burger_shop adapter](../../tools/qa/adapters/burger_shop.js) baseline at Chromebook size. This run shows baseline coverage only.

## Open work

Check whether a missed question leaves a playable order and a clear next action.
