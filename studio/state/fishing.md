# Go Fish: Midnight Trench

Midnight Trench · Score ID 10 · Reviewed December 17, 2026

- **Owner** — Claude for Midnight Trench.
- **Catalog build** — [games/fishing.html](https://github.com/spitz-math/spitz-math.github.io/blob/dc361efc28d450724a93ee1ed01650f805048cc3/games/fishing.html)
- **Git blob** — `5311812ecd4d45ba89114aa15b9afb0ee27ab027`

## Current behavior and decisions

[#399](https://github.com/spitz-math/spitz-math.github.io/pull/399) replaced classic Go Fish in the catalog. The game retains score ID 10 and its leaderboard. The new save key is `go_fish_v2`. Classic saves are ignored. The hub uses the full title while the score decoder retains “Go Fish”.

The first dive is free. Tackle questions arrive before every second dive. Two misses shorten the next dive and play continues. The Reel card affects the Old Midnight fight at 600 m.

## Test evidence

- **Catalog** — [Catalog gameplay checks](https://github.com/spitz-math/spitz-math.github.io/actions/runs/50129173052/job/154571808846) at [336f6531](https://github.com/spitz-math/spitz-math.github.io/commit/336f6531b1e03ec3d58233e1bb37c105619d430a) exercised tackle choices, tangles, catches, the fight, reload on the Reel card at 600 m and return to the dock. The [remake source checks](https://github.com/spitz-math/spitz-math.github.io/actions/runs/50129173052/job/154571808855) ran separately.
- **Historical test** — [#451](https://github.com/spitz-math/spitz-math.github.io/pull/451) was the unlisted v19 candidate. Its [planner](https://github.com/spitz-math/spitz-math.github.io/actions/runs/50115212966/job/154522434812) selected no games. The old test path is absent from the reviewed main tree. Use the catalog build above for current reviews.

## Open work

On the next balance pass, check immediate reload after landing Old Midnight, refund of tackle alongside rollback of mid-dive catches, and replacement last casts. Distinguish these cases from a reload on the Reel card.
