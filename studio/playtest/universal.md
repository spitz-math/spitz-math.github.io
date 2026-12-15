---
profile_version: 2
---
# Universal playtest profile (every Arcade game)

Read by `tools/qa/run.js <game> --report json` (lib/playtest.js) together with `studio/playtest/<game>.md`.
Spec: https://claude.ai/artifact/G7b7Kx2PKsUS9fMGSsuPWS ("Testing profiles and memory").

How a line works:
- `(measured)`: a check the report MUST contain. If no runner check produced that id, the report adds it as
  **not_run**, so the playtest reads "incomplete", never "no problems found". Ids are `t:<slug of the test name>`.
- `(review)`: a question for the AI reviewer about the screenshots and the motion strip (6 frames 0.2 s apart in one picture). An opinion, never a pass or fail.
- Bump `profile_version` when a line is added, removed or its meaning changes. Runs only compare within one version.

## Checks

- `t:baseline-play-through-chromebook` (measured) Start, answer with the number key, act with real input, game over, end screen, Play again resets, at 1366x620. Includes the dead-key self-test (F9 must not count as moving or acting).
- `u:fps-6x-cpu` (measured) Frame rate at 6x CPU slowdown stays playable: at least 20 fps over 4 s of real play (tools/qa/lib/tier1.js fps6x, playtests only).
- `u:shift-r-restart-box` (measured) Shift+R box never wipes a run on one Y or a mash of clicks (adapters/_common.js "ask"; not in every adapter yet).
- `u:readability-start-screen` (measured) No new text under 11 px or below AA contrast (tools/qa/readability.js runs in the Safety check, not here yet).
- `u:no-flashing` (measured) Nothing flashes more than 3 times a second (not measured yet).
- `u:math-rule` (measured) Math is not fuel: a wrong-answer run still plays, right answers make the game better (adapters/_mathrule.js where the game has it).
- `r:question-card-readable` (review) Is the question card easy to read on a Chromebook, in the Burger Blaster card style, and clear of the action?
- `r:made-by-spitz` (review) "Made by Spitz" only on the start and end screens, bottom right, never in the in-game HUD.
- `r:end-screen` (review) End screen: "you'd be #X" rank line and optional submit, no "show your teacher", fits 1366x620.
- `r:hud-not-dashboard` (review) Does the HUD look like an arcade game, not a sci-fi dashboard?
