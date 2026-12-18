# Snake Arena

Classic catalog game · mp8 release candidate test · Score ID 16 · Reviewed December 18, 2026

- **Owner** — Claude for the rebuild. Ask Kody before editing Classic.
- **Catalog build** — [games/snake_arena.html](https://github.com/spitz-math/spitz-math.github.io/blob/dc361efc28d450724a93ee1ed01650f805048cc3/games/snake_arena.html)
- **Git blob** — `f993e0638fc0da0269f8abaead666dd6f2f66e4a`

## Current behavior and decisions

The catalog game and the separate friends build use different saves. The test build combines solo v6 with two-to-four-player matches. Keep keyboard steering. Mouse steering was declined. The host decides collisions. Each guest predicts its own movement so a turn can appear before the next host update.

- **Test build** — mp8 release candidate · `games/snake_arena_test.html` · `c81990d6763ba4df0c489bb1e4b8a748d28b181a` (mp7 was [#466](https://github.com/spitz-math/spitz-math.github.io/pull/466))
- **Changes** — mp8 puts Play with friends beside START (Brick Breaker's layout), makes equal-length head-on hits in friends matches a symmetric bounce with 0.6 s protection (unequal lengths unchanged, solo unchanged), shares crown points between humans tied for the top length, sends a full arena snapshot before each question freeze, and stops the friends lobby from rewriting a saved solo run. The public port build (questions.js + scorecode.js, score code on the solo end screen only, save key snake_arena_v1) is prepared but not in this PR. mp7 gave tied leaders a shared #1 and the first-place bonus, used whole lengths everywhere, refit the results and enlarged the ring arrow. Multiplayer stays off the leaderboard, score codes and Class Stats.

## Test evidence

[Quick checks for #432](https://github.com/spitz-math/spitz-math.github.io/actions/runs/49722601519/job/153169710669) on [e820b05c](https://github.com/spitz-math/spitz-math.github.io/commit/e820b05c2dca99a6f6d4ff097d3fc6e3f4cf086b) passed the [snake_arena adapter](../../tools/qa/adapters/snake_arena.js) baseline at Chromebook size. This run shows baseline coverage only.

Author checks for mp8 (not independent; scripts kept with the private multiplayer source): staged head-on 100 vs 100 and 100.05 vs 100.95 both survive with 22 ticks of protection (mp7: guest died), 101 vs 100 and 100 vs 101 still end the shorter snake; tied crown in Act 2 host +84 / guest +70 (mp7 +90 / +30); title at 1366×620 and 1093×496 keeps START and Play with friends on one row, Tab, Enter and clicks reach both; held direction 10-11 guest sends per 2 s, auto-repeat 10-15; tap after a bounce kept; ties incl. 4-way and 108 results layouts on screen; seeded solo bots equal mp7 (2,944 and 1,350); one full four-player Firebase match finished with no page errors. Public port build: solo score code decodes as Snake Arena with the right score and counts, answer log rows filled, friends match makes no code, save or log. The current tools/qa/adapters/snake_arena.js targets the classic game and fails on the port build, so the port needs a new adapter. CI for the test page plays nothing because it has no tools/qa/apps.json entry.

Independent evidence: ChatGPT's mp7 retest (December 17, 8.7/10, multiplayer 9.0, recommended for release) found the equal-length head-on host advantage that mp8 addresses. ChatGPT's mp6 retest (December 17, 8.5/10, "ready for a small classroom pilot") found the tie bonus, mixed length precision and late-tip clipping that mp7 addresses.

## Open work

Verify mp8 head-on bounce, crown sharing and title layout independently. Before the port: new snake_arena adapter (QA runner change, needs the other AI's review), Kody's calls on dropping the classic shop/cash/eggs/challenges/Energy/All-Pro and on moving old scores to "Snake Arena (before)", and delete the test page when the port goes live. Verify fast taps, close crossings, both kinds of disconnect and the shared question timeout on separate school Chromebooks. Decide whether the unlisted page gets its own tools/qa/apps.json entry (QA runner change, needs the other AI's review). Reproduce the outstanding Shift+R report with exact press spacing before changing restart behavior. The author reports a 250 ms minimum. Later design ideas from the retests, not started: solo points and accuracy beside the length title, crown income on results, a last-mistake review for early finishers, one longer algebra problem per break, showing what quiet powers earned.
