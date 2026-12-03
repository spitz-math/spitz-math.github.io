# Spitz Knockout (Saturday School, Dec 5 2026)

A whole-class battle royale show. Not on the hub and not on the leaderboard: students go to **spitzmath.com/party**, Mr. Spitz runs **spitzmath.com/party/board.html** on the touch board.

## How a show runs

1. The board shows a 4-letter code. Students type it and their first name + last initial.
2. Mr. Spitz picks the questions (Domain & range, Systems, Find b, or Everything mixed) and taps **Start the show**. Up to 10 students per show; more students means more shows running side by side.
3. Four rounds, each with a math card first (2 questions, plus a spare if one is missed). Right answers = a boost for that round:
   - **Flap Race** (qualifier, top ~70% go on). Boost: a shield (a crash doesn't send you back).
   - **Musical Chairs** (about half go on). Boost: a faster dash.
   - **Quick Draw** (top 3 go on, first to 3 points). Boost: a free false start.
   - **The Final: Tile Drop** (last one standing gets the crown). Boost: faster legs, higher jump.
4. Knocked out = **the Crowd**: crowd questions never stop; every right answer is one throw: ⚡ boost or 🍅 splat (ketchup, fog or a wobble on that player's screen, at most one splat per player every 7 s).
5. Points for the day's standings: +2 per round survived, +10 for the crown, +1 per crowd answer (up to 8 a show).

The board's **Skip ahead** button ends the current phase of a show. **End session** deletes everything from Firebase.

## Files

- `index.html` student page, `board.html` the board, `common.js` shared (Firebase paths, rounds, skills, the question card), `style.css`.
- `mpfb.js` gives the minigames the Multiplayer Agent room API on the Arcade's Firebase (project spitz-arcade-live, the one Hoop Buds 1v1 used).
- `games/` the four minigames. Built by `src/patch_games.py` from the untouched Multiplayer Agent starters in `src/starters/` (MIT, see `src/starters/LICENSE_multiplayeragent.txt`). Edit the patch script, not the built files.
- `questions_party.js` is built by `src/build_questions.py` from `games/questions.js` plus `src/dr_add.js`, `src/sys_add.js`, `src/fb_add.js`. These new topics live only here for now; moving them into the shared questions.js later needs the ChatGPT review.

Rebuild: `python3 party/src/patch_games.py && python3 party/src/build_questions.py`
