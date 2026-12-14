---
profile_version: 1
---
# Burger Blaster Deluxe playtest profile (pilot game)

Game: `games/burger_blaster.html` (v41, built from `games/src/burger_blaster_remake/`), adapter `tools/qa/adapters/burger_blaster.js` (tier 2).
Rules that are already decided and are not findings: 2 questions before each fort, no spare third; burgers are lives;
the question card design is the one Kody likes and other games copy.

## Checks

- `t:question-card-exactly-two-questions-never-a-spare` (measured) Two questions before each fort, never a spare.
- `t:question-card-guards-fresh-card-miss-waits-right-moves-on-reload-keeps-the-miss` (measured) Card guards: fresh card, a miss waits, right moves on, reload keeps the miss.
- `t:graph-questions-big-graph-answers-on-one-line-card-clear-of-the-fort` (measured) Graph questions fit and stay clear of the fort.
- `t:tall-story-questions-the-whole-card-stays-on-the-screen-before-and-after-a-miss` (measured) Tall story questions stay on screen.
- `t:firing-aim-first-a-wrong-answer-run-still-plays-space-after-a-set-off-does-not-fling` (measured) Firing: aim first; a wrong-answer run still plays; no fling after a set-off.
- `t:forts-start-at-different-aims-and-the-king-drops-in-then-gets-a-question-card` (measured) Forts vary; the King drops in and gets a question card.
- `t:v41-low-ammo-keeps-both-specials-and-the-shot-coach-shows-a-shot-that-feeds-a-muncher` (measured) Low ammo keeps both specials; the shot coach appears after dry shots.
- `t:end-screen-digits-font-kind-line-and-a-practice-tip-after-a-rough-run` (measured) End screen: digits font, kind line, practice tip after a rough run.
- `r:king-fight-fair` (review) Does the King fight feel fair and readable: can a player tell what to hit and when the roar is coming?
- `r:shot-coach-helpful` (review) Is the shot coach helpful without nagging?
- `r:burgers-as-lives-clear` (review) Is it obvious that burgers are both ammo and lives, and when the last one is gone?
- `r:specials-feel-earned` (review) Do right answers feel like they earn something cool (specials), and do wrong answers sting without stranding?
