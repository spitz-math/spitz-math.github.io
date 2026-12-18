# Burger Blaster Deluxe

Remake v42 · Score ID 13 · Reviewed December 17, 2026

- **Owner** — Unassigned. Ask Kody before editing.
- **Catalog build** — [games/burger_blaster.html](https://github.com/spitz-math/spitz-math.github.io/blob/ad546e07f7693dc950f91ac510a3f5f8d7f58df2/games/burger_blaster.html)
- **Git blob** — `15e38349d7944625c8d5fc5cc966a166dbbe0d2e`

## Current behavior and decisions

The current card asks exactly two questions. The adapter checks that no spare appears. Keep the card layout separate from the question count when reusing it.

**Drawing size (maintenance pass, 2026-12-18)** — Both canvases are sized to what the screen shows (perf_patch.py), and the game still draws in its 1664x936 world with one scale. At 1366x620 that is 1165x655 instead of 1664x936 pixels, which brings launches from about 20 to about 34 fps at 6x CPU slowdown in headless Chromium. Rules, physics, aim and pictures are unchanged.

## Test evidence

[Quick checks for #432](https://github.com/spitz-math/spitz-math.github.io/actions/runs/49722601519/job/153169710695) on [e820b05c](https://github.com/spitz-math/spitz-math.github.io/commit/e820b05c2dca99a6f6d4ff097d3fc6e3f4cf086b) passed the [burger_blaster adapter](../../tools/qa/adapters/burger_blaster.js) baseline at Chromebook size. The log shows 9 passing checks for this target, including the baseline.

## Open work

Recheck graph prompts, long explanations and the shot coach if the card layout changes.
