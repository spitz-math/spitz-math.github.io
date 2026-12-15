---
profile_version: 1
---
# Monster Hill Climb playtest profile (second pilot game, 2026-12-15)

Game: `games/hill_climb.html` (built from `games/new/hill_climb_v2/` by `build_site.py`), adapter `tools/qa/adapters/hill_climb.js`
(the same checks as `hill_climb_remake.js`). It's a dirt bike on Trial Bikes physics with lean keys. Chosen as the second pilot because
physics, the camera and the terrain test how well the motion strip shows movement.
Rules that are already decided and are not findings: gas is life (flags, cans and flips refill it, never answers);
the flag card is 2 questions plus a spare, and right answers buy turbo canisters and leg points; one neutral rider is
bent by the lean in code (never swap pose sprites); skies are drawn in code.

## Checks

- `t:flag-card-2-right-gives-2-turbo-canisters-and-a-pick-answers-never-change-gas-zero-right-s` (measured) Flag card: 2 right gives 2 canisters and a pick; answers never change gas; zero right still drives.
- `t:a-crash-puts-the-bike-back-on-the-road-just-behind-the-crash-and-keeps-the-score` (measured) A crash respawns the bike just behind the crash and keeps the score.
- `t:out-of-gas-ends-the-run-on-the-end-screen-and-says-which-leg` (measured) Out of gas ends the run and says which leg.
- `t:a-reload-mid-leg-comes-back-on-the-same-leg-with-the-same-canisters` (measured) A reload mid-leg returns to the same leg with the same canisters.
- `r:bike-motion-readable` (review) In the motion strip, does the bike move and lean smoothly over the terrain, with no jumps, jitter or the rider changing size between frames?
- `r:camera-follows` (review) Does the camera keep the bike and the road ahead in view, so a player can see the next hill coming?
- `r:gas-and-turbo-clear` (review) Are the gas meter and turbo canisters easy to read, and is it clear that gas comes from flags, cans and flips?
- `r:flag-card-clear-of-the-ride` (review) Does the flag question card stay readable without hiding the bike or the road?
