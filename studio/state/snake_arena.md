# Snake Arena

Classic catalog game · mp6 test · Score ID 16 · Reviewed December 17, 2026

- **Owner** — Claude for the rebuild. Ask Kody before editing Classic.
- **Catalog build** — [games/snake_arena.html](https://github.com/spitz-math/spitz-math.github.io/blob/dc361efc28d450724a93ee1ed01650f805048cc3/games/snake_arena.html)
- **Git blob** — `f993e0638fc0da0269f8abaead666dd6f2f66e4a`

## Current behavior and decisions

The catalog game and the separate friends build use different saves. The test build combines solo v6 with two-to-four-player matches. Keep keyboard steering. Mouse steering was declined. The host decides collisions. Each guest predicts its own movement so a turn can appear before the next host update.

- **Test build** — [#463](https://github.com/spitz-math/spitz-math.github.io/pull/463) · `games/snake_arena_test.html` · `a5552dc504f4d0b02f2e29dbbfc764df27659c60`
- **Changes** — mp6 limits guest input traffic, fits results on screen and ranks by length with shared ties. Multiplayer stays off the leaderboard.

## Test evidence

[Quick checks for #432](https://github.com/spitz-math/spitz-math.github.io/actions/runs/49722601519/job/153169710669) on [e820b05c](https://github.com/spitz-math/spitz-math.github.io/commit/e820b05c2dca99a6f6d4ff097d3fc6e3f4cf086b) passed the [snake_arena adapter](../../tools/qa/adapters/snake_arena.js) baseline at Chromebook size. This run shows baseline coverage only.

Historical evidence only. For mp3, [the plan](https://github.com/spitz-math/spitz-math.github.io/actions/runs/50129360444/job/154572181599) at [83999389](https://github.com/spitz-math/spitz-math.github.io/commit/83999389f999ac738e00f3ccb2a88c1252b6c247) selected no games. The author reported 8 of 8 quick taps received, equal seeded solo results and a full four-player network match. The classic checks above cover a different file.

## Open work

Verify mp6 guest input rates, tied ranks, full-room handling and results layout. Verify fast taps, close crossings, both kinds of disconnect and shared question timeout on separate school Chromebooks. Reproduce the outstanding Shift+R report with exact press spacing before changing restart behavior. The author reports a 250 ms minimum.
