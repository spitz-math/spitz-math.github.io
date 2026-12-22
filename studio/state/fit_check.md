# Fit Check

Classic live · Rebuild on an unlisted test page · Score ID 20 · Updated December 21, 2026

- **Owner** — Claude owns the rebuild's code from December 18, 2026 (Kody: "Accept ownership and begin the private integration build"); ChatGPT built the prototype and reviews. The classic page stays as it is until launch.
- **Catalog build (classic, unchanged)** — [games/fit_check.html](https://github.com/spitz-math/spitz-math.github.io/blob/60328bb83a45b9e0d69cb4f8052011abd24be787/games/fit_check.html), Git blob `e98d4d78795217a66858324e043bea074a79c8eb`
- **Rebuild test page** — `games/fit_check_test.html` (unlisted, noindex, not in the catalog), Git blob `4559c58ff3b17459c12f2c5cfd6a2e94a2185de1`, built by `python3 games/src/fit_check_remake/tools/build.py --test .` from [games/src/fit_check_remake/](../../games/src/fit_check_remake/README.md). Gameplay check: [fit_check_test adapter](../../tools/qa/adapters/fit_check_test.js).

## Current behavior and decisions

Classic: the runway is the payoff for assembling an outfit. Its HTML contains the game logic and draws its art in code. Historical helper scripts are in `games/src/fit_check_classic/` and no longer reproduce the page.

Rebuild (Kody, December 18, 2026):

- Careers live on the student's school account only (Apps Script `loadProgress`/`saveProgress`, game key `fit_check`). No device saves, no transferable codes. Guests play a session that a reload clears. On the test page sign-in turns on only at spitzmath.com.
- Stars come only from a look the student restyled for its theme (its style score must beat the outfit the look started in): then up to 9 for the score, +1 per pair of right answers, +1 for 80+. Mashing through a look earns 0. No spam detector (decision card).
- A look never starts at a perfect 85 style score: it takes another theme and says so.
- TRIAL on the test page (Kody, December 19, 2026, "Yes, both (trial)"): from 360 career stars, a restyled look's math stars count twice ("N for math (x2)"); earlier unlocks are unchanged. Tips: one right fitting answer = the best single change (a pair, then one unlocked extra, only when nothing simpler helps); two right = the best change of up to two pieces.
- December 21, 2026 (Kody, "All seven"): four sneakers repainted without a brand-style logo and "Dunk" renamed "Strap"; ankles, paper boxes and a hidden label fixed; rivals follow the student's own recent scores; photo zones and sweep direction vary after the first show; a page for every new rank and a career finale at 1,080 stars; art, fonts and sound load from `games/fit_check_art/` behind the menu.
- After ChatGPT's review of PR 491: the menu has plain labeled buttons until its painted title has loaded, and a hanging picture holds nothing up for more than 2.5 s; the three best covers are never dropped from a full shelf.
- The menu no longer waits for school sign-in (it used to leave a blank page for up to 9 s for a guest); a press is held with "Checking your school account…" until the answer. The page registers `games/sw.js` itself (it does not load kit.js) and is saved for offline on the first visit.
- Startup: the menu and Play show first and the closet is built right after; a menu press before it is done shows "Getting the closet ready…" and then goes through.
- The test page makes no score codes and writes no answer log. At launch the Fit Check leaderboard (score ID 20) is reset and older scores show as "Fit Check (before)". Nothing changes before launch.
- Classic saves (`fit_check_v1` keys) are not migrated.

## Test evidence

Correction to the December 21 load times: they were measured with sign-in off. On the live page the menu still waited for sign-in, about 10 s for a guest, until the change above.

December 21, 2026 (pre-launch playthrough): at 4x CPU on a simulated 20 Mbps line the menu shows after 1.5 s (was 8.9 s) and the first screen after 6.3 s (was 11.0 s). Simulated careers at 50% right, tips only: wins 41 / 47 / 41% by third (were 39 / 23 / 16%). Account suite, Code.gs host simulation, parity, max_start 1/15/17, tip coverage 600/0 missed, star rules, load_test and the Gameplay check pass. Not tested: a physical Chromebook, school Wi-Fi, school sign-in.

December 19, 2026 (QA Lab follow-up, Sprite Drop d4a7ab92): Play shows ~2 s sooner at 4x CPU (closet built after the menu, screens hash-identical); tip coverage 0 empty tips in 600 random outfits (`tools/tip_cover.js`); browser account suite, Code.gs host simulation, question-set parity, max_start seeds 1/15/17 and the Gameplay check pass. ChatGPT's career runs (24 seeds, 70% right, tips only): about 43 shows to 1,080 stars before, about 40 with the trial.


Rebuild, December 18, 2026 (author results): Code.gs suite 68/68, account host simulation 26/26, browser account suite 27/27 on synthetic accounts, question-set parity in both builds, no look starts at 85 (12 themes), Gameplay check and Safety check pass locally on the test page. ChatGPT's independent retests passed v4 (accounts, profiles change) and v5 (gameplay). Not yet tested: real school sign-in, the live Sheet, physical Chromebooks, classroom pacing.

Classic: [Quick checks for #432](https://github.com/spitz-math/spitz-math.github.io/actions/runs/49722601519/job/153169710784) on [e820b05c](https://github.com/spitz-math/spitz-math.github.io/commit/e820b05c2dca99a6f6d4ff097d3fc6e3f4cf086b) passed the [fit_check adapter](../../tools/qa/adapters/fit_check.js) baseline.

## Open work

1. Kody's controlled Chromebook test of the test page with real student sign-ins (after the new Code.gs is pasted, `setup()` run and a New version deployed).
2. Classroom pacing, music approval, launch pass; then the launch PR (catalog swap, leaderboard reset with "(before)").
