# Spitz Knockout (Saturday School, Dec 5 2026)

A whole-class battle royale show. Not on the hub and not on the leaderboard: students go to **spitzmath.com/party**, Mr. Spitz runs **spitzmath.com/party/board.html** on the touch board.

## How a show runs

1. The board shows a 4-letter code. Students type it and their first name + last initial.
2. Mr. Spitz picks the rounds (3D show or 2D show) and the questions (Domain & range, Systems, Find b, or Everything mixed) and taps **Start the show**. Up to 10 students per show; more students means more shows running side by side.
3. Four rounds, each with a math card first (2 questions, plus a spare if one is missed). Right answers = a boost for that round. The board's ROUNDS switch picks the set (3D is the default; 2D is the backup if Chromebooks lag):
   - **Blob Feast (the default, Friday's main game):** 5 rounds of Blob Feast (eat dots and smaller blobs, 2.5 min each; arrows/WASD or the mouse, Space splits). Nobody is knocked out: everyone plays every round, gets eaten and is back in 2.5 s. Points by place each round (10, 7, 5, 4, 3, 2, then 1 for everyone else), ranked by the biggest size you reached; totals add up on the board, and the most points wins the crown (+5). Up to 20 students in one show; a few bots stay in as snacks. Boost: a bigger start, faster wobble, and a shield (get eaten and come back with half your size).
   - **3D show:** Red Light (race, top ~80%; boost: a shield, one zap doesn't send you back, plus faster legs), Obby Tower (race up the tower, top ~80%; boost: faster legs, higher jump, a shield that puts you back on the ledge), Spinning Sweeper and Shrinking Rings (about 3 in 4 go on; anyone still standing at the buzzer goes through), Sumo Bumpers (top 3 go on; boost: faster roll, harder dash), then the Final. All six share Knockout Show's candy look.
   - **2D show:** Flap Race (qualifier; boost: a shield), Musical Chairs (about half; boost: faster dash), Quick Draw (top 3, first to 3 points; boost: a free false start), then the Final.
   - **The Final: Tile Drop** (last one standing gets the crown). Boost: faster legs, higher jump.
4. Knocked out = **the Crowd**: crowd questions never stop; every right answer is one throw: ⚡ boost or 🍅 splat (ketchup, fog or a wobble on that player's screen, at most one splat per player every 7 s).
5. Points for the day's standings: +2 per round survived, +10 for the crown, +1 per crowd answer (up to 8 a show).

The board's **Skip ahead** button ends the current phase of a show. **End session** deletes everything from Firebase.

## Files

- `index.html` student page, `board.html` the board, `common.js` shared (Firebase paths, rounds, skills, the question card), `style.css`.
- `mpfb.js` gives the minigames the Multiplayer Agent room API on the Arcade's Firebase (project spitz-arcade-live, the one Hoop Buds 1v1 used).
- `games/` the minigames: blob_feast, flap_race, musical_chairs, quick_draw, red_light, obby_tower, sumo_bumpers, knockout_show (one arena per page: `?arena=sweeper|rings|tiles`). Built by `src/patch_games.py` from the untouched Multiplayer Agent starters in `src/starters/` (MIT, see `src/starters/LICENSE_multiplayeragent.txt`). Edit the patch script, not the built files.
- `questions_party.js` is built by `src/build_questions.py` from `games/questions.js` plus `src/dr_add.js`, `src/sys_add.js`, `src/fb_add.js`. These new topics live only here for now; moving them into the shared questions.js later needs the ChatGPT review.

Rebuild: `python3 party/src/patch_games.py && python3 party/src/build_questions.py`
