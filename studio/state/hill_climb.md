# Monster Hill Climb

Remake v26 · Score ID 19 · Reviewed December 17, 2026

- **Owner** — Unassigned. Ask Kody before editing.
- **Catalog build** — [games/hill_climb.html](https://github.com/spitz-math/spitz-math.github.io/blob/ad546e07f7693dc950f91ac510a3f5f8d7f58df2/games/hill_climb.html)
- **Git blob** — `a582591d74d56d7d13fc65da04b42ef6639e37fb`

## Current behavior and decisions

The dirt bike runs ten legs. Flag answers award turbo and upgrades. Gas stays independent of accuracy so a miss cannot drain the tank.

**Set aside** — Keep the bike. The earlier truck controls felt choppy.

## Test evidence

[Quick checks for #432](https://github.com/spitz-math/spitz-math.github.io/actions/runs/49722601519/job/153169710812) on [e820b05c](https://github.com/spitz-math/spitz-math.github.io/commit/e820b05c2dca99a6f6d4ff097d3fc6e3f4cf086b) passed the [hill_climb adapter](../../tools/qa/adapters/hill_climb.js) baseline at Chromebook size. The log shows 5 passing checks for this target, including the baseline.

## Open work

Look for places where a crash and restart make the next obstacle hard to read.
