# Snake Arena

Classic · Score ID 16 · Reviewed December 17, 2026

- **Owner** — Assignment unconfirmed.
- **Catalog build** — [games/snake_arena.html](https://github.com/spitz-math/spitz-math.github.io/blob/ad546e07f7693dc950f91ac510a3f5f8d7f58df2/games/snake_arena.html)
- **Git blob** — `f993e0638fc0da0269f8abaead666dd6f2f66e4a`

## Current behavior and decisions

The catalog game and the multiplayer test have separate saves. The test build adds a shared arena with the host running the match.

**Set aside** — Keep keyboard steering in the test build. Mouse steering was declined.

## Test evidence

[Quick checks for #432](https://github.com/spitz-math/spitz-math.github.io/actions/runs/49722601519/job/153169710669) on [e820b05c](https://github.com/spitz-math/spitz-math.github.io/commit/e820b05c2dca99a6f6d4ff097d3fc6e3f4cf086b) passed the [snake_arena adapter](../../tools/qa/adapters/snake_arena.js) baseline at Chromebook size. This run shows baseline coverage only.

### Separate test build

[Friends build #441](https://github.com/spitz-math/spitz-math.github.io/pull/441) adds two to four players to the v6 test game. The author reported four-player games locally and over the network. The [workflow](https://github.com/spitz-math/spitz-math.github.io/actions/runs/50087530346) skipped gameplay for this page. School device testing is still open.

## Open work

Run a full match on separate school Chromebooks. Check guest departure, host departure and the shared question timeout.
