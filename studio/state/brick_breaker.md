# Brick Breaker Overdrive

Remake v11 · Score ID 11 · Reviewed December 17, 2026

- **Owner** — Assignment unconfirmed.
- **Catalog build** — [games/brick_breaker.html](https://github.com/spitz-math/spitz-math.github.io/blob/ad546e07f7693dc950f91ac510a3f5f8d7f58df2/games/brick_breaker.html)
- **Git blob** — `bd2c94c7c26adf0e1641062a60896e84eba3546c`

## Current behavior and decisions

The wall refills below 30 bricks. The eight-second clear window gives skilled players a chance to earn a bonus wave before refill resumes. See [#437](https://github.com/spitz-math/spitz-math.github.io/pull/437).

## Test evidence

[Quick checks for #437](https://github.com/spitz-math/spitz-math.github.io/actions/runs/50076560518/job/154386021654) on [820508b3](https://github.com/spitz-math/spitz-math.github.io/commit/820508b3294947e9455d19cf0e27041b8fc1f414) passed the [brick_breaker adapter](../../tools/qa/adapters/brick_breaker.js) baseline at Chromebook size. The log shows 15 passing checks for this target, including the baseline.

### Separate test build

[Race build #440](https://github.com/spitz-math/spitz-math.github.io/pull/440) uses v11. The author reported a two-tab test with a gold wave visible on the opposing board. The [workflow](https://github.com/spitz-math/spitz-math.github.io/actions/runs/50081281396) skipped gameplay for this page.

## Open work

Verify refill and the gold bonus wave separately in solo and race. A solo result cannot establish opponent synchronization.
