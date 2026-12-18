# Mini Golf

Classic · Score ID 9 · Reviewed December 17, 2026

- **Owner** — Unassigned. Ask Kody before editing.
- **Catalog build** — [games/mini_golf.html](https://github.com/spitz-math/spitz-math.github.io/blob/ad546e07f7693dc950f91ac510a3f5f8d7f58df2/games/mini_golf.html)
- **Git blob** — `73b28320f07231645cd75ef308952294e5fd9fa3`

## Current behavior and decisions

The player aims a putt. The shop must stay closed after Escape even when Enter or Space follows.

**Set aside** — Leave the windmill out of descriptions of the current course. There is no windmill hole.

**Keys (maintenance pass, 2026-12-18)** — The Pro Shop key moved from S to B, so WASD aims like the arrows. Holding B opens the shop once instead of flickering it open and shut on key repeat. The controls card and the button label say B.

## Test evidence

[Quick checks for #432](https://github.com/spitz-math/spitz-math.github.io/actions/runs/49722601519/job/153169710669) on [e820b05c](https://github.com/spitz-math/spitz-math.github.io/commit/e820b05c2dca99a6f6d4ff097d3fc6e3f4cf086b) passed the [mini_golf adapter](../../tools/qa/adapters/mini_golf.js) baseline at Chromebook size. The log shows 2 passing checks for this target, including the baseline.

## Open work

Check whether the player can aim and take a shot using only the keyboard.
