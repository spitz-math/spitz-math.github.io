# Snake Arena

Rebuild (solo + Play with friends) · Score ID 16 · Reviewed December 22, 2026

- **Owner** — Claude for the rebuild.
- **Catalog build** — `games/snake_arena.html`, built by [games/src/snake_arena_remake/build_site.py](../../games/src/snake_arena_remake/build_site.py)
- **Git blob** — `794ea7a833c63507ecce024b481547fec77898a8` (December 22 fix PR)

## Current behavior and decisions

The rebuild replaces the classic game in the catalog (Kody, December 17: drop the classic shop, cash, eggs, challenges, Energy and All-Pro). One match of about 4.5 minutes in three acts: eat, grow, make Rivals hit your body, lead in length for crown points, double points in the last act. A molt card comes about every 28 s: two right = growth spurt and a pick of 3 mutations kept for the match, a miss = plain molt and a little length lost. Keyboard steering only (mouse steering was declined). One save per assignment: `snake_arena_v1_r` + the question set and topics (version 4; a restore checks the save's assignment; the classic keys `snake_arena_v1_<set>_...` are never read).

Play with friends sits beside START: 2-4 players in one arena with bots filling to 7 snakes, host-authoritative, guests predict their own snake, molts freeze the arena (25 s cap). Equal-length head-on hits bounce both snakes with 0.6 s protection; tied humans share crown points and #1. Friends matches make no score code, save or Class Stats rows. The room layer is the game's own (snake_mp.js); mpkit.js is untouched.

Score ID 16 is kept (every 5-bit code id is taken). Classic codes always carried 5 in the code's len field (run minutes) and the rebuild's carry 0, so teacher.html (`SPLIT`) puts len-5 codes on a separate "Snake Arena (before)" board, launch day included. The posted board in data/leaderboard.json was renamed to match, so the end screen's "You'd be #N" compares rebuild runs only.

Art (December 18): Kody approved a painted hub card and logo on spitz.dev (Sprite Drop task 049c9e12, assets 9ee0c14d hub and 052ace82 logo, both by ChatGPT). The card is shrunk to games/cards/snake_arena.webp plus hd/ 800 and 1200 (snake_arena joined SHOTS in catalog.js and CARD_HD in arcade/index.html). The logo is cut out of its flat background into games/src/snake_arena_remake/art/logo.webp (640 px); build_site.py inlines it and the title draws it, with the code wordmark kept as the fallback until it decodes.

December 22 fix: the page registers games/sw.js itself, as kit.js does for the other games, so it opens with no Wi-Fi after one visit. Before, it was never saved.

## Test evidence

The adapter now also opens the game and starts a match with the network off after one visit.

Author checks (not independent; scripts in games/src/snake_arena_remake/checks/): staged head-on 100 vs 100 and 100.05 vs 100.95 both survive with 22 ticks of protection, 101 vs 100 still ends the shorter snake; tied crown host +84 / guest +70; title layout at 1366×620 and 1093×496; guest input 10-11 sends per 2 s held, 10-15 on auto-repeat; ties incl. 4-way and 108 results layouts on screen; seeded solo bots equal mp7; one full four-player Firebase match finished with no page errors; the site page's score code reads back as Snake Arena with the run's numbers, the answer log fills, friends matches make none; a saved solo run is untouched by a friends match; classic saves open to the title with no errors.

The Gameplay check adapter (tools/qa/adapters/snake_arena.js, tier 2, 16 tests) plays: title layout and paths, molt right/wrong outcomes (exact +12 / -4 at the card), Shift+R twice, the solo score code, reload, two assignments in two tabs, a two-player match in two isolated browsers through the normal lobby (both screens usable, no code, zero solo-save or answer-log writes, an existing solo save byte-identical), the math rule (six bots) and the shared repeat-bug checks. Since this PR the QA harness blocks the Class Stats endpoint for every game.

Independent evidence: ChatGPT's review of PR 474 (December 18) found the shared save across assignments, the launch-day date split and three QA gaps; all fixed here and sent back for re-review. ChatGPT's mp7 retest (December 17, 8.7/10, multiplayer 9.0, recommended for release) found the equal-length head-on host advantage that mp8 fixes. The mp8 changes themselves have not been retested independently.

## Open work

Separate school Chromebooks on school Wi-Fi (fast taps, close crossings, both kinds of disconnect, the shared question timeout). Later design ideas from the retests, not started: solo points and accuracy beside the length title, crown income on results, a last-mistake review for early finishers, one longer algebra problem per break, showing what quiet powers earned.
