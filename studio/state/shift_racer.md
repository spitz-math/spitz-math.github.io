# Shift Racer Turbo

Remake v39 · Score ID 3 · Reviewed December 17, 2026

- **Owner** — Unassigned. Ask Kody before editing.
- **Catalog build** — [games/shift_racer.html](https://github.com/spitz-math/spitz-math.github.io/blob/ad546e07f7693dc950f91ac510a3f5f8d7f58df2/games/shift_racer.html)
- **Git blob** — `b7342409f91778888f7f8cfb8acc958286202c41`

## Current behavior and decisions

Pit answers unlock higher gears. A wrong answer leaves the car moving and the clock intact. Crashes cost speed.

**Set aside** — Avoid blocking rivals so another car cannot strand the player.

## Test evidence

[Quick checks for #432](https://github.com/spitz-math/spitz-math.github.io/actions/runs/49722601519/job/153169710812) on [e820b05c](https://github.com/spitz-math/spitz-math.github.io/commit/e820b05c2dca99a6f6d4ff097d3fc6e3f4cf086b) passed the [shift_racer adapter](../../tools/qa/adapters/shift_racer.js) baseline at Chromebook size. The log shows 9 passing checks for this target, including the baseline.

## Open work

Watch whether first-time players recognize when to shift and what the shield saved.
