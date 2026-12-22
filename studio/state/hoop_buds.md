# Hoop Buds

Classic catalog game · STREET test · Score ID 22 · Reviewed December 17, 2026

- **Owner** — Claude for STREET. Ask Kody before editing Classic.
- **Catalog build** — [games/hoop_buds.html](https://github.com/spitz-math/spitz-math.github.io/blob/dc361efc28d450724a93ee1ed01650f805048cc3/games/hoop_buds.html)
- **Git blob** — `c917fc53c93676be8e5120aaa348365ac27bddf4`

## Current behavior and decisions

The catalog game plays to 21. Score ID 22 records points. Preserve the separate historical scoring format for ID 6.

**STREET** is a separate timed 2v2 game with a fourth-quarter opponent change when earned. Originally [#448](https://github.com/spitz-math/spitz-math.github.io/pull/448). Updated in [#459](https://github.com/spitz-math/spitz-math.github.io/pull/459) (Git blob `405178a857920fb7a532d4581661e73e551dccaa`, independently reviewed). Updated by the balance pass ([#467](https://github.com/spitz-math/spitz-math.github.io/pull/467), Git blob `c2c5190bc9508fce5184938a3c82bfedaf77c5d4`). Updated by the fix pass ([#468](https://github.com/spitz-math/spitz-math.github.io/pull/468), Git blob `a686ee36e228afc076bd96497f198f1801aefdb6`). Updated by the testing-save follow-up ([#470](https://github.com/spitz-math/spitz-math.github.io/pull/470), Git blob `19a9ea97bc84d9f73101bd9e21c8222678ff1741`). Updated again by the loading PR on December 18: `games/hoop_buds_street.html` has Git blob `d0ca3ea8f427d6d2363f85cd833657f0e30a5d72`; the art folder now has 37 files (a smaller engine sheet and the engine sounds as one `.wav`). Updated by the Hot Hand change (Git blob `ae6394383c1d57e348f987d243439e19dc5213d2`, art unchanged). Updated by the first-time teaching pass (Git blob `6d937bd72efc84728e9b9b9dfaef98b972293d8b`, art unchanged). Updated by the reliability + school sign-in PR (Git blob `c5a4ae47e35f2217d04d59050ae7a25f50663593`; art folder: new engine sheet `sheet_a_33939470`, five portraits in their own files, old `sheet_a_1609713c` and `sheet_b_5d6220ec` removed). Updated by the play-picker fit fix and the Lockdown steal-timer fix (Git blob `d148acc0fc826750caab1051a49097d5d4925d6d`, art unchanged).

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

### STREET fix pass · December 18

Corrections from the second balance retest by the other AI. Cold Hands chance and length did not change. The other balance switches stay off.

- **Secret players resume.** A saved game with Venus or Waddles, as player or Bud, now comes back after a reload. Before, it went back to the title and the save was lost. A save with a player that profile has not unlocked, or with King or Queen, is still refused.
- **Slipped dunk message stays up.** "COLD HANDS: DUNK SLIPPED" holds for one second. Court messages that arrive during that second wait their turn or drop if they would be stale.
- **Missed-answer prompt names the number keys.** The continue line reads "Space, Enter or 1-4". The shared remake kit did not change.
- **Comeback rule ready for testing.** Still off for students (`&dev=1&math=comeback` only). When it applies, the reward line and a court message say the Rivals don't get harder.
- **Follow-up after the PR 468 retest (9.0/10, gameplay direction approved, STREET stays unlisted).** Each testing preset (`&math=...`) keeps its own saved game, so a comeback game no longer reopens on the plain testing address with easier Rivals. Simpler comeback wording. Gameplay tuning unchanged.

### STREET Hot Hand check and loading pass · December 18

- **Hot Hand check (author report).** In 360 simulated matches across four release-precision levels, three shot styles and every play, hunting threes with Hot Hand was the best choice at every level, by 17 to 46 points of margin over the next play. Hot Hand doubles a three's green window (a two gains half), so a precise release makes nearly every covered three. Drivers and dunkers do best with Lockdown. A testing-only switch (`&dev=1&math=hot1`) gives threes +1 instead of +2; Kody chose +1 on December 18: Hot Hand now adds +1 to a three's green window and still +2 to every other shot. `&dev=1&math=hot2` (or `&math=off`) brings back the old +2 for comparison.
- **Faster loading, same game.** The engine sounds moved out of the page into one `.wav` file loaded after the court (same samples), the smaller engine sheet dropped the pictures the game can no longer draw (same drawn pixels), both sheets load after the title picture, and an early Start shows "Loading the court...". Measured locally at 4 Mbps and 6x CPU slowdown: title text 2.1 s instead of 7.2 s, Start ready at 16 s instead of 22 s. Frame rate (about 53 fps at 6x slowdown) and memory (about 14 MB, flat over four matches) were already fine.
- **Gameplay checks cover STREET.** A QA adapter now plays the unlisted page in CI with the seven repeat-bug checks.

### STREET first-time teaching pass · December 18

Kody approved these fixes from a first-time player review. Wording and display only; no tuning.

- **Coach lines in a player's first match.** Short banners teach the keys when they first matter: hold J and let go at the top to shoot, tap J by the rim to dunk, L to juke past, and on defense J jump, K switch, L steal. They show only until a player finishes a first match (testing pages: `&dev=1&coach=1`).
- **First huddle explains heat and plays.** "Heat = your next baskets are worth +1. A play lasts until the next huddle." The play picker title says the play lasts until the next huddle.
- **H for How to play** on the title keys row and as a pause-menu button.
- **Banners name whose ability fired** (YOU:, BUD:, RIVAL:). The offensive rebound message is now "OFFENSIVE BOARD" instead of "SECOND CHANCE".
- **Shot clock** has a "SHOT" label and a "SHOT CLOCK!" message naming who gets the ball.
- **Ability descriptions** for the 16 regular characters are rewritten in plain second-person words.
- Held for later: a free-throw spot and an end-screen points breakdown.

### STREET reliability and school sign-in · December 18

Sprite Drop 28d950ec (brief by the other AI; independently reviewed, PASS on December 18 for loading recovery and both sign-in timing findings). Profiles wiring approved by Kody in the profiles thread; uses the shared `games/profile.js` (#481, stale-read fix #482).

- **Court loading can't hang.** The engine sheet gets two automatic retries, then a panel: Keep waiting, Try again (R) or Back to Arcade (Esc); a slow-load panel appears at 20 s; the game loop starts once. A saved match reloaded while the sheet is stuck shows the same note and panel, then comes back unchanged.
- **Faster picker.** The five classic portraits are their own small files, so the picker opens about 3 s after Start instead of 17 s (simulated 4 Mbps, 6x CPU). Play waits for the court if needed.
- **Roster from the school account.** Signed-in students start with Ace, Lucky, Tank and Peaches and unlock one pair per counted match (six), on any Chromebook. Guests and testing pages get the four starters; `&dev=1` keeps all 16 and never signs in. The old browser-only unlock key is no longer used.
- **Counting.** A ticket is asked for at tipoff and kept in the run save; only the final buzzer of a timed match sends it, and only by the student who got it. Quits, restarts and practice send nothing. The school server keeps a 200 s minimum.
- **Reloads and sign-in timing.** A saved match holding a school ticket comes back while sign-in is checking or has fallen back to guest (nothing counts as a guest). When a school account answers later, the pair on screen must be earned by that student, or the match is dropped and the picker opens.
- **Tests no longer reach the class answer log.** `games/scorecode.js` sends answer rows from any copy of a game; STREET tests now answer those requests locally.
- **Play picker fits (December 18, Kody's report on the live page).** After a huddle the picker title "Pick your play (it lasts until the next huddle)" ran past the right edge of its window at every screen size (the kit title never wraps). The title is now "Pick your play"; the tip line under it ends "It lasts until the next huddle." and wraps. Kit file unchanged.
- **Lockdown steal timer (December 18, Kody's report on the live page: a blue bar stretched across the screen).** Lockdown's faster re-swipe set the steal retry to 24.6 ticks; the engine counts timers down by whole ticks only while they are not 0, so the timer went 0.6, -0.4, -1.4 and never stopped. The C key stayed dead for that player until the quarter ended, and the blue retry bar under the player grew across the court. The retry is now whole ticks (25) and the bar can't grow past its 26 px. This restores Lockdown as designed, so it is stronger than before: average bot 1 to 4 steals a game; a bot that reaches at every chance 0.7 to 33. Tuning waits for student play.
- **Bug hunt fixes (December 21, Kody picked "Fix the 5 bugs" from the bug-hunt list).** (1) After a quarter break, timeout or overtime start the Rivals' "who guards the ball" note pointed at last quarter's player objects, so nobody picked up the ball; the note is cleared. (2) The Wall's 1.15x contest now lasts through a jump that starts from his plant, until he lands (it ended the moment he jumped); the card says "shots near you miss more". (3) Lucky's Second Chance is used by jump shots only, not by dunks. (4) A direction key held through a card, the pause box or a quarter restart moves the player when play resumes; shoot, pass and steal still need a fresh press. (5) Tank's card says what charges him: a straight run at the rim. Lockdown is unchanged and waits for student play.
- **End screen fits (December 22, found by the January 11 Chromebook test).** With a score code and the "You'd be #2" line, the end screen was taller than the stage and cut off the bottom of Play again (8 px at 1366x620, more with the topics row). The logo now gives up the missing height, and the box shrinks only if that is not enough. The unlisted page hides the code, so its end screen looks the same as before.
- **Number keys with Shift held (December 22, first found in the Rocket Buds remake).** Shift is the run key. With it held, 1-4 did nothing on the question cards and the play picker, because the browser reports "@" for Shift + 2. STREET now passes the plain number on to the card. The shared kit file is unchanged.

## Test evidence

[Quick checks for #432](https://github.com/spitz-math/spitz-math.github.io/actions/runs/49722601519/job/153169710695) on [e820b05c](https://github.com/spitz-math/spitz-math.github.io/commit/e820b05c2dca99a6f6d4ff097d3fc6e3f4cf086b) passed the [hoop_buds adapter](../../tools/qa/adapters/hoop_buds.js) baseline at Chromebook size. This run shows baseline coverage only.

- **STREET CI** — [The plan](https://github.com/spitz-math/spitz-math.github.io/actions/runs/50107354902/job/154494817519) at [6c8a5b37](https://github.com/spitz-math/spitz-math.github.io/commit/6c8a5b377fbfcb0f0a1bc666ce33ed824c1d0b87) selected no games. Classic coverage does not extend to STREET.
- **Earlier reconstruction (#448)** — The page and all 36 art files matched the repository. The local browser suite passed 19 of 21 checks initially. Two network assertions passed on targeted reruns with answer logging mocked. The four-quarter opponent swap worked. A separate HTTPS test verified offline title recovery with the site worker. Full offline play remains unverified.

- **#459 recovery** — The rebuilt page and 36 art files matched. Independent checks passed for site behavior (21/21), isolation (15/15), fixes (14/14) and simulated host (7/7). Student and developer test paths generated no score code. The release preview generated one. No scores were submitted. Offline play remains unverified.

- **Balance pass (author report, not yet independently reviewed)** — The rebuilt page matched a second build from the same source commit. Local suite on the final build: math switches 27/27, missed-answer keys 5/5, fixes 14/14, quarter curve 25/25, passives 278/278, picker and unlocks 50/50, reload 23/23 on both paths, site behavior 21/21 on both pages, simulated host 7/7, isolation 15/15, one real-time match, 18 soak matches with no bad state. About 690 simulated matches compared three skill levels and four answer levels on the same seeds. With the switches off the game matched the #459 build tick for tick. Student and developer test paths generated no score code. No scores were submitted. No student has played it. Offline play, sound and school devices remain unverified.

- **Fix pass (author report, not yet independently reviewed)** — The rebuilt page matched a second build from the same source commit. New fix checks 42/42, including both secret players as player and as Bud through a reload. Local suite on the final build: math switches 27/27, missed-answer keys 5/5, earlier fixes 14/14, quarter curve 25/25, passives 278/278, picker and unlocks 50/50, reload 23/23 on both paths, site behavior 21/21 on both pages, simulated host 7/7, isolation 15/15, one real-time match, 18 soak matches with no bad state. Simulated matches with each secret player in each seat finished without errors. With the math switches off the game matched the #459 build tick for tick. No scores were submitted. No student has played it. Offline play, sound and school devices remain unverified.

- **Follow-up (author report, not yet independently reviewed)** — New crossover checks 3/3 (fix checks 45/45). The full local suite passed again, and every simulated match, including both secret players in both seats, matched the #468 build tick for tick. Site behavior 21/21, isolation 15/15, simulated host 7/7. No scores were submitted.

- **Loading pass (author report, not yet independently reviewed)** — Every simulated match, both secret players in both seats included, matched the #470 build tick for tick. Fix checks 45/45, local suite unchanged and passing, site behavior 22/22 on both pages (new row: sounds arrive as one file), isolation 15/15, simulated host 7/7, the new gameplay-check adapter 8/8. All 17 sound buffers matched the inline sounds sample for sample. Not tested: school Chromebooks, real Wi-Fi, audible sound.

- **Hot Hand +1 on threes (author report, not yet independently reviewed)** — With `&math=hot2` or the earlier rollbacks, every simulated match matched the loading-pass build tick for tick; three-hunting matches on the new default matched the earlier testing-only +1 runs exactly (average shooter's margin about +25 down to +10). Fix checks 45/45, local suite passing, site behavior 22/22, isolation 15/15, simulated host 7/7, 18 soak matches with no bad state. No scores were submitted.

- **First-time teaching pass (author report, not yet independently reviewed)** — New teaching checks 17/17. Every simulated match, both secret players in both seats included, matched the Hot Hand +1 build tick for tick (16 of 16). Fix checks 45/45, local suite passing, site behavior 22/22, isolation 15/15, simulated host 7/7, 18 soak matches with no bad state. No scores were submitted. No student has played it.

- **Reliability + school sign-in (author report; independent review PASS on the private build, Sprite Drop 28d950ec seq 11)** — Every simulated match matched the Hot Hand +1 engine tick for tick (16 of 16), 18 soak matches unchanged. Sign-in checks 23/23 and sign-in timing checks 16/16 against a stand-in school server (the earlier build failed 4, reproducing both review findings). Fix checks 47/47, picker 50/50, teaching 17/17, site behavior 22/22, isolation 15/15, simulated host 7/7, stuck-sheet reload 4 scenarios, gameplay-check adapter 11/11, one real-time match as a signed-in student counted once through the 200 s minimum. Not tested: a real school account or server, Chromebooks, school Wi-Fi.

- **Play picker fit (author report)** — Fix checks 48/48 (new row: every line of the pick screen stays inside its window), teaching 17/17, site behavior 22/22, simulated host 7/7, isolation 15/15, sign-in 23/23, sign-in timing 16/16, stuck-sheet reload 4 scenarios unchanged, full site match 15/15. Lockdown fix: new checks 6/6 (3 fail on the live build), every other suite passing (picks and unlocks 50/50, passives 278/278, quarter curve 25/25, math 27/27, fixes 14/14, full round 11/11, reloads 23/23 twice). Bot matches: only games with Lockdown change.

## Open work

Independent review of the balance and fix passes. Verify school sign-in on a real Chromebook with two accounts. Add dedicated STREET coverage and check sound and performance on school devices. Test with students before tuning further: how beginners do against the quarter curve, and whether skilled players engage with the math.
