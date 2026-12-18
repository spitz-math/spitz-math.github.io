# Brick Breaker Overdrive

Overdrive v13 with Race entry · Score ID 11 · Reviewed December 17, 2026

- **Owner** — Claude for solo and 1v1 Race.
- **Catalog build** — [games/brick_breaker.html](https://github.com/spitz-math/spitz-math.github.io/blob/dc361efc28d450724a93ee1ed01650f805048cc3/games/brick_breaker.html)
- **Git blob** — `57b472f6f860ffa90d368ad98a56dbef274c5ad3`

## Current behavior and decisions

Solo stays the default. The wall refills below 30 bricks. The clear window lasts 10 seconds before Overdrive and 8 during it. A clear cancels pending rows. Timeout applies them. The short paddle still applies after a zero-right card. See [#453](https://github.com/spitz-math/spitz-math.github.io/pull/453).

[#456](https://github.com/spitz-math/spitz-math.github.io/pull/456) added the 1v1 Race button to the catalog game's title screen. It carries the question selection and passes the typed name through session storage. Race has no score code or leaderboard submission.

- **Race build** — [games/brick_breaker_1v1.html](https://github.com/spitz-math/spitz-math.github.io/blob/dc361efc28d450724a93ee1ed01650f805048cc3/games/brick_breaker_1v1.html)
- **Git blob** — `5f484aa35b85a352deae8cb3023fd26a50a01bf1`

**Backdrop size (maintenance pass, 2026-12-18)** — The backdrop canvas (bb-bg) now matches the play canvas size (cv.k) instead of a fixed 1920x1080, and the board well copies it 1:1 in screen pixels. Solo play went from about 22 to about 30 fps at 6x CPU slowdown in headless Chromium, with the same picture. The 1v1 Race page was not rebuilt in this pass.

**1v1 Race tab (maintenance pass, 2026-12-18)** — The tab title is now "Spitz Arcade - Brick Breaker Overdrive 1v1" without "(test)". The same change was made in the duel build.py in project files (games/multiplayer/brick_breaker_duel/).

## Test evidence

- **Solo** — [Catalog checks](https://github.com/spitz-math/spitz-math.github.io/actions/runs/50130931365/job/154578030477) at [281ca20a](https://github.com/spitz-math/spitz-math.github.io/commit/281ca20a20be417a4b6ea321cd42f9bcc818f50e) passed the Chromebook-size baseline, Smash, wall pressure, question rewards and reload checks. The [source suite](https://github.com/spitz-math/spitz-math.github.io/actions/runs/50130931365/job/154578030543) also ran.
- **Race** — Neither adapter opens the race page. The author reported a local button-to-menu check in [#456](https://github.com/spitz-math/spitz-math.github.io/pull/456) and a two-tab race in [#453](https://github.com/spitz-math/spitz-math.github.io/pull/453). Synchronization needs separate evidence.

## Open work

Verify the title-to-race flow with selected topics on two devices. Check the bonus wave on both boards, opponent departure, no restored solo save and no level-up card in the last five seconds. Keep race coverage separate in the QA plan.
