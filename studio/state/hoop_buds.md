# Hoop Buds

Classic catalog game · STREET test · Score ID 22 · Reviewed December 17, 2026

- **Owner** — Claude for STREET. Ask Kody before editing Classic.
- **Catalog build** — [games/hoop_buds.html](https://github.com/spitz-math/spitz-math.github.io/blob/dc361efc28d450724a93ee1ed01650f805048cc3/games/hoop_buds.html)
- **Git blob** — `c917fc53c93676be8e5120aaa348365ac27bddf4`

## Current behavior and decisions

The catalog game plays to 21. Score ID 22 records points. Preserve the separate historical scoring format for ID 6.

**STREET** is a separate timed 2v2 game with a fourth-quarter opponent change when earned. Originally [#448](https://github.com/spitz-math/spitz-math.github.io/pull/448). Updated in [#459](https://github.com/spitz-math/spitz-math.github.io/pull/459) (Git blob `405178a857920fb7a532d4581661e73e551dccaa`, independently reviewed). Updated again by the balance pass PR on December 17: `games/hoop_buds_street.html` has Git blob `c2c5190bc9508fce5184938a3c82bfedaf77c5d4`. The 36 art files did not change.

### STREET roster decisions · December 17

1. Wait for gameplay approval before building the separate school sign-in test. Verify one account on two devices, two accounts on one device and guest fallback before integrating persistent profiles. The current browser-local store is temporary.
2. The six-match roster ladder is a game-specific exception to cosmetic-only persistence. Count each completed timed 2v2 match once, win or loss, regardless of accuracy. Quits, restarts and practice earn no credit. A reload must preserve match identity.
3. If sign-in fails, offer Ace, Lucky, Tank and Peaches with no persistent guest progress.
4. Keep one leaderboard for the eligible roster. Monitor passive balance and retain existing score submission and multiplayer exclusions.

### STREET balance pass · December 17

- **Rebuilt on the current remake kit.** After a missed answer a number key continues once the explanation unlocks.
- **Cold Hands reaches dunks.** No right answer in a huddle already made jump shots harder for 15 seconds. During that time 35 of 100 dunks now slip too. Reason: in author bot games a missed huddle cost a shooting team about 20 points and a rim-only team about 10. With the change both lose about 20.
- **Tried and left off.** A longer Cold Hands, tougher Rivals after a missed huddle, a curve that waits after a lost quarter, and a comeback rule earned with two right answers. Each is a testing switch (`&dev=1&math=`), off for students.
- **Open questions.** A skilled player still wins with every answer wrong, by a smaller margin and a much lower score. A simulated beginner loses even with every answer right, because the Rivals step up every quarter. Both need real players before another change.

## Test evidence

[Quick checks for #432](https://github.com/spitz-math/spitz-math.github.io/actions/runs/49722601519/job/153169710695) on [e820b05c](https://github.com/spitz-math/spitz-math.github.io/commit/e820b05c2dca99a6f6d4ff097d3fc6e3f4cf086b) passed the [hoop_buds adapter](../../tools/qa/adapters/hoop_buds.js) baseline at Chromebook size. This run shows baseline coverage only.

- **STREET CI** — [The plan](https://github.com/spitz-math/spitz-math.github.io/actions/runs/50107354902/job/154494817519) at [6c8a5b37](https://github.com/spitz-math/spitz-math.github.io/commit/6c8a5b377fbfcb0f0a1bc666ce33ed824c1d0b87) selected no games. Classic coverage does not extend to STREET.
- **Earlier reconstruction (#448)** — The page and all 36 art files matched the repository. The local browser suite passed 19 of 21 checks initially. Two network assertions passed on targeted reruns with answer logging mocked. The four-quarter opponent swap worked. A separate HTTPS test verified offline title recovery with the site worker. Full offline play remains unverified.

- **#459 recovery** — The rebuilt page and 36 art files matched. Independent checks passed for site behavior (21/21), isolation (15/15), fixes (14/14) and simulated host (7/7). Student and developer test paths generated no score code. The release preview generated one. No scores were submitted. Offline play remains unverified.

- **Balance pass (author report, not yet independently reviewed)** — The rebuilt page matched a second build from the same source commit. Local suite on the final build: math switches 27/27, missed-answer keys 5/5, fixes 14/14, quarter curve 25/25, passives 278/278, picker and unlocks 50/50, reload 23/23 on both paths, site behavior 21/21 on both pages, simulated host 7/7, isolation 15/15, one real-time match, 18 soak matches with no bad state. About 690 simulated matches compared three skill levels and four answer levels on the same seeds. With the switches off the game matched the #459 build tick for tick. Student and developer test paths generated no score code. No scores were submitted. No student has played it. Offline play, sound and school devices remain unverified.

## Open work

Independent review of the balance pass. Add dedicated STREET coverage and check sound and performance on school devices. Test with students before tuning further: how beginners do against the quarter curve, and whether skilled players engage with the math.
