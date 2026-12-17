# Hoop Buds

Classic catalog game · STREET test · Score ID 22 · Reviewed December 17, 2026

- **Owner** — Claude for STREET. Ask Kody before editing Classic.
- **Catalog build** — [games/hoop_buds.html](https://github.com/spitz-math/spitz-math.github.io/blob/dc361efc28d450724a93ee1ed01650f805048cc3/games/hoop_buds.html)
- **Git blob** — `c917fc53c93676be8e5120aaa348365ac27bddf4`

## Current behavior and decisions

The catalog game plays to 21. Score ID 22 records points. Preserve the separate historical scoring format for ID 6.

**STREET** is a separate timed 2v2 game with a fourth-quarter opponent change when earned. Originally [#448](https://github.com/spitz-math/spitz-math.github.io/pull/448). Updated in [#459](https://github.com/spitz-math/spitz-math.github.io/pull/459). The reviewed `games/hoop_buds_street.html` has Git blob `405178a857920fb7a532d4581661e73e551dccaa`.

### STREET roster decisions · December 17

1. Wait for gameplay approval before building the separate school sign-in test. Verify one account on two devices, two accounts on one device and guest fallback before integrating persistent profiles. The current browser-local store is temporary.
2. The six-match roster ladder is a game-specific exception to cosmetic-only persistence. Count each completed timed 2v2 match once, win or loss, regardless of accuracy. Quits, restarts and practice earn no credit. A reload must preserve match identity.
3. If sign-in fails, offer Ace, Lucky, Tank and Peaches with no persistent guest progress.
4. Keep one leaderboard for the eligible roster. Monitor passive balance and retain existing score submission and multiplayer exclusions.

## Test evidence

[Quick checks for #432](https://github.com/spitz-math/spitz-math.github.io/actions/runs/49722601519/job/153169710695) on [e820b05c](https://github.com/spitz-math/spitz-math.github.io/commit/e820b05c2dca99a6f6d4ff097d3fc6e3f4cf086b) passed the [hoop_buds adapter](../../tools/qa/adapters/hoop_buds.js) baseline at Chromebook size. This run shows baseline coverage only.

- **STREET CI** — [The plan](https://github.com/spitz-math/spitz-math.github.io/actions/runs/50107354902/job/154494817519) at [6c8a5b37](https://github.com/spitz-math/spitz-math.github.io/commit/6c8a5b377fbfcb0f0a1bc666ce33ed824c1d0b87) selected no games. Classic coverage does not extend to STREET.
- **Earlier reconstruction (#448)** — The page and all 36 art files matched the repository. The local browser suite passed 19 of 21 checks initially. Two network assertions passed on targeted reruns with answer logging mocked. The four-quarter opponent swap worked. A separate HTTPS test verified offline title recovery with the site worker. Full offline play remains unverified.

- **#459 recovery** — The rebuilt page and 36 art files matched. Independent checks passed for site behavior (21/21), isolation (15/15), fixes (14/14) and simulated host (7/7). Student and developer test paths generated no score code. The release preview generated one. No scores were submitted. Offline play remains unverified.

## Open work

Rebuild with the current remake kit (the embedded copy predates #432) and verify missed-answer controls. Add dedicated STREET coverage and check sound and performance on school devices.
