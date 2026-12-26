# Gameplay checks (tools/qa)

One test runner for every Spitz Arcade game, and later the hub, Checkpoint and the spitz.dev dashboard. It plays the game the way a student does (real key presses, real mouse drags, real clicks) and checks the game's state after each step, so a failure reads like a sentence:

> **after restart, hp is reset**: expected 5, got 1

Started 2026-11-17 as the pilot from the "spitz.dev tooling evaluation". Rook & Ruin was the first game; Burger Blaster and Rocket Buds were added with an adapter each and no runner changes, then Splat Range, Hoop Buds and Snake Arena (2026-11-19). Rook & Ruin is the first testing ground, not the boundary: the same runner, report and review loop are meant for every Arcade game, the hub, Checkpoint and other spitz.dev apps.

## Run it

```
node tools/qa/run.js rook_and_ruin                 # one game, quick lane
node tools/qa/run.js rook_and_ruin burger_blaster  # several
node tools/qa/run.js --changed origin/main         # only what this branch changed (what CI does)
node tools/qa/run.js --all --lane full             # everything, plus 1920x1080 and each game's own full suite
node tools/qa/run.js rook_and_ruin --no-suite      # skip the game's own suite (fast, for writing adapters)
```

Needs Playwright (`npm install --no-save playwright@1.49.1 && npx playwright install chromium`). It serves the repo on localhost, so run it from anywhere in the repo.

Output goes to `qa-out/` (ignored by git): `qa-out/summary.md` for everything, and per game `results.json`, `summary.md` and screenshots of each step.

Exit codes: **0** nothing failed, **1** a game check failed, **2** the runner itself broke. Add `--strict` to also fail when something is untested.

## Every result has one of five labels

| Label | Means |
| --- | --- |
| pass | checked and worked |
| fail | checked and broke (the reason reads like a sentence) |
| flaky | failed, then passed on its one retry. Never shown as a plain pass |
| unsupported | the game has no such thing (Burger Blaster has no arrow-key movement). The adapter must say why in `unsupported` |
| not tested yet (unimplemented) | nothing tests it: an adapter part is missing, a tier 1 game has no scenarios, or a changed page has no adapter at all |

Missing coverage never counts as passing: the headline says "Nothing failed, but N things are not tested yet" and lists them.

## Playtest report (spitz.dev Playtest Loop, 2026-12-13)

`node tools/qa/run.js burger_blaster --report json [--expect-sha256 <hex>]` plays one app and also writes `qa-out/<app>/playtest.json`: the per-check report that spitz.dev stores (`studio_playtest_runs`). It pins the commit, the built page's sha256 (before and after the run), the runner's commit and the adapter's sha256, and lists every check as pass, fail, flaky, unsupported, not_run or errored.

- Profiles: `studio/playtest/universal.md` + `studio/playtest/<app>.md`. A `(measured)` line the runner did not produce is added as **not_run**, so the outcome is "incomplete", never "no problems found". `(review)` lines are questions for the AI reviewer, never checks.
- Outcome uses the same rule as the database: did_not_run (not completed, or nothing ran), failures, incomplete, no_failures.
- A dirty tree, an adapter build override (e.g. `BB_FILE`), a hash that differs from `--expect-sha256`, or a build that changes during the run makes the report **invalid** and the game is not trusted. A runner crash makes it **errored**.
- Exit codes in this mode: 0 no_failures, 1 failures/incomplete/did_not_run, 2 invalid or errored.
- Unit tests: `node tools/qa/lib/playtest.test.js` (no browser).

## In GitHub

`.github/workflows/qa.yml` ("Gameplay checks") runs on every push to a `claude/*` branch and on other pull requests. It only plays the games whose files changed, and it **always reports a status** (a change with nothing to play passes in about a minute and says so), so it can be a required check. `--plan` prints what would run; CI uses it to skip installing Chrome when nothing needs playing. A change to a shared file (`kit.js`, `scorecode.js`, `catalog.js`, `questions.js`, `sw.js`, or this folder) plays every game that has an adapter. Results show on the run's Summary page, with screenshots in the `qa-results` artifact (kept 7 days). It has read-only permissions and never comments, merges or deploys.

Since 2026-12-14 the run is split in three jobs so an all-games run fits the time limit: **plan** decides the apps once, four **play** shards each take about a quarter of the play time side by side (`run.js --shard k/4`, `k` from 1 to 4; apps are split longest first using the `secs` each app took in CI, kept in `apps.json`), and **result** posts one commit status. It fails closed: a shard that failed, timed out, was cancelled or left no outcome file makes the result a failure. Screenshots are in the `qa-results-1` to `qa-results-4` artifacts. Locally, `--shard 2/4` plays the same slice CI's shard 2 plays.

## The baseline every game gets (tier 1)

`lib/tier1.js` runs the same play-through for every game:

1. Open the game with multiplication questions and start a run.
2. A question opens; the right answer is chosen **with the number key** and accepted.
3. Arrow keys move the player (games that have movement).
4. The main action works with real input (Space to swing, a mouse drag to fire, ...).
5. The run is made "dirty" (score, coins) so the next checks prove something.
6. Game over happens and the end screen shows.
7. Play again: every value in the adapter's `resetKeys` is back to what the first start had, and the run is playable.

Screenshots: start, question, end screen, after restart.

**Self-tests (2026-12-06).** Before steps 3 and 4 trust "it moved" or "it worked", the runner does the same thing with a key no game uses (F9) from the same moment. That must *not* count as moving or acting. If it does, the check can't tell real input from drift (coasting, auto-shifting, a bump), so it proves nothing and fails with "self-test: ...". The idea comes from Mixel's playtest skill ("run a known-broken control and require the check to turn red"). The first run caught Shift Racer (the car also shifts by itself) and Rocket Buds (a Rival's ram also throws the car up). Adapter options for it: `actScene(pg)` sets up the same moment before both the self-test and the real action, `actWithinMs` gives a short window when the action can also happen by itself, and `selfTestMs` shortens the self-test for games with very short timed plays (BLITZ).

## Adding a game: write one adapter

Copy `adapters/burger_blaster.js` (a tier 1 game that only has `__G.state()`) and add the game to `apps.json` with the paths that belong to it. An adapter provides:

| Part | What it does |
| --- | --- |
| `open(pg)`, `start(pg)` | Load the page with `?set=mult`, clear saved runs, type a name, press Start, skip any intro |
| `snapshot(pg)` | A small plain object read from `__G.state()`: score, lives, mode, room, coins... |
| `playable(s)` | Is the run in normal play right now? |
| `openQuestion(pg)` | Make a question appear (or find the open one); return `{open, right, before}` |
| `answeredRight(before, after)`, `continueQuestion(pg)` | Did the right answer count; how to move on (optional) |
| `answer(pg, q)` | Optional: answer the open question your own way (a click, a different key). Default: the real number key for the right choice |
| `intents` + `moved(a, b)` | Keys for left/right/up/down/action and how to tell the player moved (omit for games without movement) |
| `act(pg)`, `actName`, `acted(a, b)` | Real input for the main action when it isn't a key (a drag, a click) and how to tell it happened |
| `actScene(pg)`, `actWithinMs`, `selfTestMs` | Optional, for the dead-key self-test (see above) |
| `dirty(pg)`, `forceEnd(pg)`, `endShown(pg)`, `restart(pg)` | Set up a scene, end the run, wait for the end screen, press Play again the way a student does |
| `resetKeys` | Which `snapshot` values must be back to their first-start value after Play again |
| `unsupported` | `{ movement: 'why' }` for things the game doesn't have. Anything else missing is reported as not tested yet |
| `scenarios` | Tier 2 only: extra tests for things only this game has (Rook & Ruin's shop) |

Rule of thumb: **hooks set the scene, real input does the action.** Use `__G` to put the player in the shop with 100 coins; press the real E key to buy.

## Repeat-bug checks (every game, 2026-11-30)

`adapters/_common.js` holds eight checks for the bugs that kept coming back in the Nov 29 launch passes (`cover` was added on 2026-12-24). Each plays the game the way the bug was found:

| Check | Fails when |
| --- | --- |
| `ask` | one Y, or ten clicks on Yes 0.3 s apart, in the Shift+R box wipes the run (or a deliberate Y, pause, Y does not) |
| `reload` | a reload right after a wrong answer gives the miss back or loses the run |
| `tab` | a second tab of the game doesn't take over, or the old tab's save lands on the run |
| `cover` | the old tab under "This game is open in another tab" still takes answer keys, or something shows through the cover |
| `settings` | a setting saved as KEY_vol or KEY_settings is wiped by the 20-minute cleanup |
| `card` | an element (banner, pop, HUD, or a canvas layer with something drawn at that spot) sits on top of the answer buttons |
| `loop` | the canvas is never redrawn in play (under 5% of frames; redrawing only on change is fine), or Play again adds frame callbacks (a second loop) |
| `blits` | big pictures are drawn at fractional pixels every frame (the slow-Chromebook cost) |

Turn them on for a game in CI by adding one line to its adapter: `scenarios: [ ...require('./_common').scenarios(A) ]` (or a list: `scenarios(A, ['ask', 'reload'])`), and set the game's tier to 2 in apps.json. To sweep every game without touching adapters: `node tools/qa/repeat_check.js --all` (about 40 minutes; `--only ask,tab` for some) writes `qa-out/repeat/summary.md`.

## When the browser restarts its graphics (2026-12-24)

The browser's graphics process can restart (a crash, a hang, too little memory). Every picture a game drew once and kept is empty after that, so the game stays half black until the page is reloaded. `games/scorecode.js` listens for it and reloads the page once; the saved run brings the student back to the same round. It waits while the tab is hidden or covered, while a closing screen is up and while friends mode is connected. It asks the site first and waits when there is no answer (no Wi-Fi), and it reloads at most twice in ten minutes.

- The rules: `node tools/qa/graphics_guard_test.js` (pretend events on an empty page, about a minute and a half, exit code 1 when a rule is broken).
- For real, in any game: open it in Chromium, play, send `Browser.crashGpuProcess` through `await browser.newBrowserCDPSession()`, wait 8 seconds. The page must have loaded exactly once more, with the same round and nothing missing in the picture.
- A game whose closing screen has another id than `end`, `<something>-end` or `spitzRes` (the shared one) must say when it is up: `window.SZ_NO_GFX_RELOAD = () => closingScreenIsUp`. Without that the final score is gone after a restart.

## Tiers

| Tier | The game provides | Tested |
| --- | --- | --- |
| 0 | nothing | the Safety check (`.github/smoke/smoke.js`): loads, types a name, presses Start, checks `__G.state().started`, plays about 6 s with real keys, no errors |
| 1 | `__G.state()` (18 games already) | the baseline above |
| 2 | `__G.step(dt)` and scene helpers | scenario tests (shop, boss, revive) without waiting on real time |
| 3 | `__G.seed(n)` | exact-value checks and stable screenshot comparison (no game yet) |

## A game's own suite

`apps.json` can name a game's existing suite (`suite.quick`, `suite.full`). Its `PASS`/`FAIL` lines become one test in the same report. Rook & Ruin's 18 tests run this way (`run_tests.sh`).

## The same question again (2026-12-25)

After a change to `games/questions.js` run `node tools/qa/question_repeats_test.js` (no browser, about 25 seconds). It draws from every set and every topic with a third of the answers wrong. It fails when the same words, picture and right answer come again before three other questions, or when a missed question no longer comes back.

## Readability (text size and contrast)

`tools/qa/readability.js` runs inside the Safety check. It opens the site pages, the Checkpoint player and every game's start screen, hides all text, photographs the page, and compares each text colour with what was really behind it. It fails on text smaller than **11px** or below **4.5:1** contrast (**3:1** for large text, 24px+ or 18.7px+ bold). Text covered by something else (the HUD under a start screen) and text drawn on a game canvas are not checked.

Each text is measured twice: before the photo and again right after it. Only text that sat still in between is judged, and when something moved the page is measured again (up to 4 tries). Text that moved on the last try as well is named in the report and is not judged for contrast; its size is still checked. Before this (December 2026) the kit's "Press F" chip, which is put in place on a 1-second timer, could move between the two steps on Rocket Buds, and its black F was then compared with the dark page: a false "1.07:1" alarm in about 1 run in 20.

Problems that already existed are listed in `readability-baseline.json` and only reported; a new one turns the check red. After fixing a known one, run `node tools/qa/readability.js --update-baseline` and commit the shorter list. Never add a new problem to the list to get green without Kody's OK.

## Reading a result (since 2026-12-09)

Both checks run on **pushes** (never on `pull_request`). On any branch but `main` the run itself always ends green, so Kody is not emailed every time a thread's push fails (threads push as Kody, and GitHub emails whoever pushed). The real result is the **commit status** on the pushed commit: `Safety check result` and `Gameplay checks result` (red X / green tick on the PR, and a PASSED/FAILED line at the top of the run's Summary). Read them with `gh api repos/spitz-math/spitz-math.github.io/commits/<sha>/statuses`, not the run's conclusion. On `main` a Safety check failure still fails the run, so Kody hears when the live site breaks.
