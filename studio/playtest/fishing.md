---
profile_version: 1
---
# Go Fish: Midnight Trench playtest profile (first game through the playtest system, 2026-12-15)

Game: `games/fishing.html` (built from `games/src/go_fish_remake/` by `build_site.py`), adapter `tools/qa/adapters/fishing.js`
(the same checks as `go_fish_remake.js`). A painted watercolour fishing game with a cat in a boat: drop the line, dodge fish on the
way down (the first fish touched bites and turns the line home), hook every fish touched on the way up, land the haul, and hook
Old Midnight at 600 m. Five-minute rounds.
Rules that are already decided and are not findings: a Tackle card (2 questions plus a spare) comes before every second dive at the
dock with the clock stopped; right answers pick tackle (1 right = pick 1, 2 right = pick 2 of 3: Ghost Line, Magnet, Deep Line,
Lucky Lure, Big Haul, each for 2 dives); a miss tangles the line (shorter next dive); the Reel card at 600 m needs 1 right for a
head start, and 0 right makes Old Midnight fight harder (Kody 2026-12-14); he is landed once per run, then deep fish pay double.
The look (painted fish, washi-paper cards, vermilion START) and the koto music are approved.

## Checks

- `t:a-tackle-card-comes-before-the-first-dive-2-right-pick-2-tackle-then-space-drops-the-line-` (measured) The Tackle card opens before dive 1; 2 right picks 2 tackle; Space drops the line and arrows/A-D steer.
- `t:two-wrong-on-the-tackle-card-no-pick-the-line-is-tangled-shorter-next-dive-play-goes-on` (measured) Two wrong: no pick, a tangled (shorter) line, play goes on.
- `t:a-fish-touched-on-the-way-down-bites-and-turns-the-line-home-fish-touched-on-the-way-up-ar` (measured) A bite turns the line home, fish are hooked on the way up, and the haul lands.
- `t:old-midnight-at-600-m-the-reel-card-opens-a-right-answer-starts-the-fight-with-a-head-star` (measured) At 600 m the Reel card opens and a right answer starts the fight with a head start.
- `t:a-reload-mid-run-comes-back-at-the-dock-with-the-same-score-and-line` (measured) A reload comes back at the dock with the same score, fish and line.
- `r:dodge-and-catch-readable` (review) In the motion strip, can you tell which way the hook is going (down or up), which fish are close, and when a fish is hooked?
- `r:catch-labels-clear` (review) When several fish are hooked at once, do the name and points labels stay readable and clear of the HUD and the instruction line?
- `r:old-midnight-fight-clear` (review) In the fight, is it obvious where the ring is, that the hook must stay inside it, and how long is left?
- `r:card-clear-of-the-water` (review) Do the Tackle and Reel cards and the tackle pick stay readable on the painted background, and is it clear what a right answer buys?
