# Snake Arena

Classic catalog game · mp7 test · Score ID 16 · Reviewed December 17, 2026

- **Owner** — Claude for the rebuild. Ask Kody before editing Classic.
- **Catalog build** — [games/snake_arena.html](https://github.com/spitz-math/spitz-math.github.io/blob/dc361efc28d450724a93ee1ed01650f805048cc3/games/snake_arena.html)
- **Git blob** — `f993e0638fc0da0269f8abaead666dd6f2f66e4a`

## Current behavior and decisions

The catalog game and the separate friends build use different saves. The test build combines solo v6 with two-to-four-player matches. Keep keyboard steering. Mouse steering was declined. The host decides collisions. Each guest predicts its own movement so a turn can appear before the next host update.

- **Test build** — [#466](https://github.com/spitz-math/spitz-math.github.io/pull/466) · `games/snake_arena_test.html` · `245b5b40e158c031976dbf5c6a28748f0f4ab4a3`
- **Changes** — mp7 gives every snake tied for the top length (whole lengths) #1 and the first-place bonus, uses whole lengths for rank, bonus and room awards, refits the friends results after the tip line and enlarges the ring arrow with a white outline. mp6 limited guest input traffic, fit results on screen and labeled the rank by length. Multiplayer stays off the leaderboard.

## Test evidence

[Quick checks for #432](https://github.com/spitz-math/spitz-math.github.io/actions/runs/49722601519/job/153169710669) on [e820b05c](https://github.com/spitz-math/spitz-math.github.io/commit/e820b05c2dca99a6f6d4ff097d3fc6e3f4cf086b) passed the [snake_arena adapter](../../tools/qa/adapters/snake_arena.js) baseline at Chromebook size. This run shows baseline coverage only.

Author checks for mp7 (not independent; scripts kept with the private multiplayer source): held direction 10-11 guest sends per 2 s and key auto-repeat 10 (mp5: about 123); a same-direction tap after a wall bounce is kept; staged final-tick ties 100 vs 100 and 100.05 vs 100.95 give both players #1 and 5,890 at Math ×1 (mp6 100 vs 100: host 5,890, guest 5,300); 108 crowded friends-results layouts at 1366×620 and 1093×496 keep the whole panel on screen; one full four-player Firebase match finished with no page errors; seeded solo bot scores equal mp6. CI for this page plays nothing because it has no tools/qa/apps.json entry.

Independent evidence: ChatGPT's mp6 retest (December 17, 8.5/10, "ready for a small classroom pilot") found the tie bonus, mixed length precision and late-tip clipping that mp7 addresses.

## Open work

Verify mp7 ties and layout independently. Verify fast taps, close crossings, both kinds of disconnect and the shared question timeout on separate school Chromebooks. Decide whether the unlisted page gets its own tools/qa/apps.json entry (QA runner change, needs the other AI's review). Reproduce the outstanding Shift+R report with exact press spacing before changing restart behavior. The author reports a 250 ms minimum. Later design ideas from the retests, not started: solo points and accuracy beside the length title, crown income on results, a last-mistake review for early finishers, one longer algebra problem per break, showing what quiet powers earned.
