# Spitz Knockout (Saturday School, Dec 5 2026)

A whole-class battle royale show. Not on the hub and not on the leaderboard: students go to **spitzmath.com/arcade/knockout**, Mr. Spitz runs **spitzmath.com/arcade/knockout/board.html** on the touch board.

## How a show runs

1. The board shows a 4-letter code. Students type it and their first name + last initial.
2. Mr. Spitz taps a game card and picks the questions from one menu (Saturday's sets first, then every Arcade set), then taps **Start the show**. Everyone-plays games take up to 20 students in one show; Knockout 3D/2D take up to 10 per show, and more students means more shows side by side.
3. Rounds, each with a math card first (2 questions, plus a spare if one is missed). Right answers = a boost for that round. The board's ROUNDS switch picks the set (3D is the default; 2D is the backup if Chromebooks lag):
   - **Everyone-plays games (Friday's main event; Blob Feast is the default):** Blob Feast (eat and grow), Outbreak (zombie tag: one bite and you hunt), Taxi Town (drive fares for cash, 3D), Food Chain (mouse up to dragon), Paint Claim (loop to claim land), Snake Arena (grow, make others crash), Last Circle (paint battle royale in a shrinking circle). A show is 5 rounds; nobody is knocked out. Points by place each round (10, 7, 5, 4, 3, 2, then 1 for everyone else; ties share the better place; a zero score gets 1), totals add up on the board, the most points wins the crown (+5). Up to 20 students in one show; a few bots stay in. **Tap another game or question set on the board any time: the next round uses it** (game switching works between the everyone-plays games; Knockout 3D/2D start their own show). Round score: Blob Feast = biggest size, Outbreak = the game's points (seconds survived, bites, surviving), Taxi Town = cash, Food Chain = points, Paint Claim = most land.
   - **3D show:** Red Light (race, top ~80%; boost: a shield, one zap doesn't send you back, plus faster legs), Obby Tower (race up the tower, top ~80%; boost: faster legs, higher jump, a shield that puts you back on the ledge), Spinning Sweeper and Shrinking Rings (about 3 in 4 go on; anyone still standing at the buzzer goes through), Sumo Bumpers (top 3 go on; boost: faster roll, harder dash), then the Final. All six share Knockout Show's candy look.
   - **2D show:** Flap Race (qualifier; boost: a shield), Musical Chairs (about half; boost: faster dash), Quick Draw (top 3, first to 3 points; boost: a free false start), then the Final.
   - **The Final: Tile Drop** (last one standing gets the crown). Boost: faster legs, higher jump.
4. Knocked out = **the Crowd**: crowd questions never stop; every right answer is one throw: ⚡ boost or 🍅 splat (ketchup, fog or a wobble on that player's screen, at most one splat per player every 7 s).
5. Points for the day's standings: +2 per round survived, +10 for the crown, +1 per crowd answer (up to 8 a show).

The board's **Skip ahead** button ends the current phase of a show. **End session** deletes everything from Firebase.

Dropouts and late arrivals: a reload puts a student straight back in. Typing the same name again (new tab, another Chromebook) picks their old seat back up with their points; a name that is playing right now is refused. A student who leaves stops holding up the math card after 25 seconds. In an everyone-plays show, late joiners jump in at the next round.

Controls are keys only (mouse is off in Outbreak, Food Chain, Paint Claim, Snake Arena and Last Circle). The board and join screen use the Arcade hub look and the Knockout logo (img/logo.webp, approved on spitz.dev 2026-12-04); img/*.webp are the board's game card thumbnails.

## Files

- `index.html` student page, `board.html` the board, `common.js` shared (Firebase paths, rounds, skills, the question card), `style.css`.
- `mpfb.js` gives the minigames the Multiplayer Agent room API on the Arcade's Firebase (project spitz-arcade-live, the one Hoop Buds 1v1 used).
- `games/` the minigames: blob_feast, outbreak, taxi_town, food_chain, paint_claim, snake_arena, last_circle, flap_race, musical_chairs, quick_draw, red_light, obby_tower, sumo_bumpers, knockout_show (one arena per page: `?arena=sweeper|rings|tiles`). Built by `src/patch_games.py` from the untouched Multiplayer Agent starters in `src/starters/` (MIT, see `src/starters/LICENSE_multiplayeragent.txt`). Edit the patch script, not the built files.
- `questions_party.js` is built by `src/build_questions.py` from `games/questions.js` plus `src/dr_add.js`, `src/sys_add.js`, `src/fb_add.js`. These new topics live only here for now; moving them into the shared questions.js later needs the ChatGPT review.

Rebuild: `python3 arcade/knockout/src/patch_games.py && python3 arcade/knockout/src/build_questions.py`
