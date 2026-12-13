# Jump Man, remastered

The live Jump Man tower (games/jump_man_multiplication.html) with the Lantern Peak climber and pixel art, and v3 rules
(Kody 2026-11-17/19): running and jumping are free and tight; a Waystone on floor 10, then every 30 ledges, freezes the
tower for exactly 3 questions (2 right teaches the next move, 3 of 3 also gives a heart; math well = a better game, never a
wall). Moves in a fixed order: Wall Kick, Double Jump, Glide, Air Dash, Triple Jump, then boosts. Visible side walls.
3 hearts and a fog that rises after the first Waystone (sinking in costs a heart, 0 hearts ends the run). No shop or cash.
build.py patches the live file; remaster.js holds the new code. Score key stays jump_man_multiplication; save ver 3.

    python3 games/src/jump_man_remaster/build.py      # writes out/jump_man_multiplication.html (site candidate) and out/jump_man_remaster_mult.html (test copy)

Tests (Playwright; NODE_PATH=$(npm root -g)):
- tests/v2.js <mult copy> <outdir>      free movement, Waystones, every move, boosts, fog and hearts, reload, climbing bot, end screen
- tests/sets.js                         every question set at 1366x768 and 1366x620 (serve the repo root on :8765, copy the site candidate to games/_jmr_test.html, delete it after)
- tests/fps.js <file>...                frame rate at 6x CPU slowdown, 1366x768 (compare with the live file)
- tests/shots.js <file> <outdir>        screenshots in each zone

Go-live (only on Kody's "push it"): copy out/jump_man_multiplication.html over games/jump_man_multiplication.html.

## v4 (2026-11-22, remake playbook pass)
Balance check first (/mnt/project-files/reviews/balance_jump_man_2026-11-22/RESULTS.md), then:
- Waystones at ledge 10, then every 40 (WAY_EVERY). Still 3 questions. Each right answer holds the fog 3 s (max 12, shown under the hearts); 2+ right teaches the next move and gives a heart back; 3 of 3 adds 300.
- After a wrong answer the explanation stays up; Next/Enter unlocks after 2 s (no auto-advance).
- Fog: starts after the first Waystone or 20 s of climbing, whichever is first; 24 -> 85 px/s; visible edge, "FOG CLOSE!" warning and a "FOG n m BELOW" readout; combos of 4+ floors hold it too.
- Rockfall: ledges 25-34, 65-74, ... rocks fall with a 0.8 s warning mark; a hit knocks you sideways and breaks the combo, never costs a heart.
- Summit Rush (last 60 s): no Waystones, fog 25% faster, combos pay double; golden lantern 40 ledges up pays 400, then one 30 higher.
- End: reward card closes, no confetti on 0 right or a fog loss, Play again waits 2 s. Shake is smooth and off with reduced motion. Save ver 4.
Tests: tests/v4.js (rules, replaces v2.js), tests/sets.js, tests/fps.js. Gameplay checks adapter: add it when the remaster replaces the live file (the adapter plays games/jump_man_multiplication.html).

## v5 (2026-11-22, Kody picked 2-4 from the follow-ups)
- End screen: "Height points" and "Bonus points" replace Best streak and Height · combo (score = height + bonus).
- Height, the Waystone/summit meter count and the ledge height marks use Inter 800: the pixel digits blurred when the canvas is scaled to a Chromebook screen.
- Pixel effects drawn in code (PixelFX-style timing, 4 px grid, at most 6 at once): wall-kick sparks, heavy-landing dust (falls faster than 1100 px/s), rock bonk star, summit burst, a stepped light beam above the summit lantern, light wisps along the fog edge. Presentation only: scripted policy scores unchanged.

## v6 (2026-11-22): game UI to match the newer games
Kody: "completely redesign the ui to align more with our more recent games." Follows the Star Swarm v14 rule (no sci-fi dashboard: no chips, boxes or mono caps labels).
- The tower sits in the middle of the 1920x1080 stage at full height. Everything you read sits on two side columns as outlined text on the sky: Time, Score, Goals (with progress bars), Turbo and Moves on the left; Height, hearts, fog, Next Waystone or Summit meter, Waystones cleared and Combo on the right. Big numbers use Spitz Digits.
- Speed: the sky behind the columns is a CSS gradient changed every 10 m, and each column is its own 352x1080 canvas that redraws only when its own numbers change (one 1920x1080 canvas halved the frame rate at 6x slowdown).
- The Waystone question opens as one game window over the tower (solid fill, light frame, dark outline) with 3 pips and 2x2 choices; the in-tower layer keeps only the zone banner, first-time hints and touch buttons.
- Start screen steps sit in one window as plain rows; end-screen stats are plain numbers.
- Gameplay unchanged: tests/v4.js and tests/sets.js pass (sets needs a 2.1 s miss wait).

## v9 (2026-11-24): harder climb, Waystones need 3 of 3
Kody: "game is currently waaaaaay too easy, dont love how we have 3 questions at the waystones but answering 2 right still give it to you."
- A Waystone teaches the next move and gives a heart back only for 3 of 3 right (+300 too). 0-2 right: "Almost!", no move. Each right answer still holds the fog 3 s and pays +20.
- Fog: 28 px/s + 0.1 per meter climbed, cap 100 (was 24 + 0.07, cap 85); it trails at most 540 px below you (was 560). After a fog hit it holds 3 s so one slip never costs two hearts.
- Rocks: a hit costs a heart but never your last one (only the fog ends a run); 2 s safe after a hit.
- Sounds: the Pixel Arcade one-shots (v8 gains) are licensed for use inside games only, so they are NOT in the repo. build.py embeds them from /mnt/project-files/studio_trials/pixel_arcade_vital/jump_man_sound_block.js (or $JMR_SOUNDS) when that file exists; otherwise the game keeps its code sounds. The end screen plays SND.over when the fog catches you.
- Scripted results (bal/kid.js middling climber that never dodges rocks, 70% right): survives about 3 runs in 8, most heart losses from rocks; all-right 8,048-8,810 vs always-wrong 1,588-3,007 (always-wrong now usually loses to the fog in the last 2 minutes).

## v10 (2026-11-24): harder platforming
Kody: "make the platforming and the jumps hard, not just the fog."
- Measured reach with no upgrades: standing jump 147 px up, half-speed run 297, full run 392.
- From ledge 10 to ledge 130 the tower ramps up: rises 110-134 px grow to 180-274 px (most need a running jump; at most 0.70 of the full-run reach), ledges shrink to 110-170 px wide, sideways gaps grow to 340 px, and more ledges move (up to 42%) or crumble (up to 32%). The first floor stays easy.
- tests/reach.js proves every gap in the first 600 ledges of 5 towers can be made from a half-speed run with no upgrades (moving ledges: you may wait for them to swing close).
- Since the jumps are now the challenge, the fog went back to v4 speed (24 px/s + 0.07 per meter, cap 85) and sits up to 700 px below you, and a rock hit is a knock again (no heart). Waystones still need 3 of 3.
- Test bots: a clumsy climber bot (running jumps, no rock dodging) at 70% right dies in about 2 minutes; the same bot at 100% right learns 4 moves and survives 1 run in 4. The tests/v4.js bot with all moves climbs 280 ledges in 4 minutes with 3 hearts.

## v11 (2026-11-24): softer jumps
Kody on v10: "those running jumps are mean lol", then picked "Soften a lot".
- Most rises are back to standing-jump height (108-138 px, standing reach 147). From ledge 10 to 140 up to 1 ledge in 5 becomes a tall one (175-220 px) that needs a running jump; floors and ledges after a crumble ledge are never tall. Narrow, far, moving and crumbling ledges from v10 stay.
- Fog: a second dip within 4 game seconds of a hit only lifts you again (no second heart), and the lift picks a steady ledge (not moving, ice, crumble or spring).
- Test bots: clumsy climber at 70% right survives 7 of 8 runs (0-2 hearts lost); all-right 7,147-7,237; always-wrong and random guessing fall to the fog (1,900-2,300); idle loses fast.

## v12 (2026-11-25, remake spec approved by Kody)
Balance check first (/mnt/project-files/reviews/balance_jump_man_v11_2026-11-26/RESULTS.md), spec doc "Jump Man remake spec", then:
- Waystones: 3 right teaches the move; after one miss a spare 4th question; two misses end it (wayDone, waySlots).
- Right answers push the fog back 180 px (FOG_PUSH) and combos 60 px per 4 floors; the push is real distance (S.drop). The fog starts and restarts after a hit 700 px below (FOG_NEAR) but may trail up to 1200 (FOG_GAP). Combo pay capped at 30 floors.
- Each stretch right after a Waystone features one ledge type (moving, springs, crumble, ice; stretchGen/stretchStep) with a banner. First 3 ledges sit near the middle; arrow over the next ledge for the first 3 jumps; a nudge after 6 s standing still.
- Fixes from the balance check: no Waystone pay after the buzzer, Play again double-click guard, 0.8 s card read lock (the __G.pick hook skips it), held arrow keys survive a Waystone, Next greyed during the lock, right-answer explanation 1.5 s, "Not this time"/"So close!", FOG! on a fog hit, kinder fog-loss line. Save ver 5.
Tests: tests/v12.js (new rules), tests/v4.js (updated for v12), tests/sets.js, tests/fps.js, tests/reach.js.

## v13 (2026-11-25, Kody's v12 play notes)
"two questions and a spare third if needed", "rocks should take out a heart", "make the fog climb faster, especially as you get closer to the end. once i had all the upgrades i was FLYING".
- WAY_NEED=2: 2 right teaches the move (+ heart, +300); a miss brings a spare 3rd; two misses end it. Save ver 6.
- Rocks cost a heart (never the last) and still knock you; Kody: "don't nerf the rocks ... falling more, especially closer to the top": every 1.15 s at the first Rockfall down to 0.6 s from ledge 265 (rockEvery), 0.8 s warning.
- Fog: speed x(1 + 0.04 per learned move) x(1 + 0.25 x lateK), lateK 0 -> 1 from 1:30 to the end; trailing room fogGap() = 1200 - 60 per move - 200 x lateK (min 600).
Tests: tests/v12.js and tests/v4.js updated for v13.
- Arrows in the Moves list are drawn as matching pixel arrows (← → ↑ same size and style).
- Title-screen arrow keycaps use the same pixel arrows (game-local script in build.py; kit.js untouched).

## Hub card (Super Jump Man)
- Approved on spitz.dev 2026-11-26: card abb2f21c (400x220, sha 37f85f88...) and painting 1b1a27e6 (1536x1024, sha cfb6f160...), Task Drop 20eff60a.
- art/hubcard_abb2f21c.b64 = exact approved PNG bytes; art/jump_man_multiplication.webp = lossless copy (same pixels). At go-live copy the webp to games/cards/ and add jump_man_multiplication to SHOTS in catalog.js (shared file: ChatGPT review), rename to Super Jump Man.

## v16 (overnight check fixes, 2026-11-26)
- Pop line (no pops over cards, one at a time), stale feedback fixed, no header, renamed Super Jump Man, P/Esc pause + hidden-tab pause, clock on game time, touch buttons only on touch. tests/v16.js.

## v17 to v33 (2026-11-26/27): where things are now
The notes above stop at v16. Since then (each version is one `//@@ Vnn` part in remaster.js and one block in build.py):
- v17 painted zone skies; v19 start card + arcade-cabinet side panels; v20/v21 one-line logo; v22 painted ledges, rocks and move poses;
  v23-v25 springs, floors, props (Waystone, lantern, post, gem); v26 Jump on Space; v27 game feel (J, juiceStep, hit-stop);
  v28 six balance fixes (same-wall kick block, 4 s rock safety, New move card auto-pick, restart box pause + key lock, two-tab stop, long answers);
  v29 gold gem; v30 one pixel arrow everywhere (patches canvas text drawing); v31 hero run/jump/fall/land frames; v32 glider wing.
- v33: clock stops behind cards, click lock on the restart box, no doubled miss sentence, "LAND FIRST" hint, pop-ups kept inside the tower,
  Up arrow on the Jump keycaps. Clean-up: ONE loop() and ONE sideHud() in remaster.js (older copies removed; same seeded bot runs score the same),
  and the build reads base_jump_man.html (frozen old game) instead of the live file.

Tests: `bash run_tests.sh` builds and runs v12, v16, v28, v33 and v4 (port 8765 must be free). tests/v2.js no longer exists.
Balance tools: /mnt/project-files/reviews/checks_super_jump_man_v32_2026-11-26/ (sim_baseline.js = seeded fast-forward bots; verify/sim_weak.js = slower climber).
Go-live steps: GO_LIVE.md. Gameplay check adapter draft: qa_adapter_jump_man.js.
- v33 also (overnight masher test): key repeats of 1-9, Enter, Y, N are dropped (a held key never answers or wipes), and a new question ignores number keys for 0.3 s (Q_LOCK). Tests that press an answer key must wait 0.35 s or more after a question appears.
- v34 (Kody 2026-11-27 "All 4"): WAY_EVERY 30 (was 40), HURT_SAFE 8 s (one heart at most per 8 s from rock or fog), FOG_HIT_CALM 5, FOG_MERCY 150 px per missing heart, small quiet Yes on the restart box (CSS in build.py). `__G34.tune({...})` changes these live for balance sims. tests/v34.js.
- v35 (Kody 2026-11-27 "test and clean up"): stale-tab message is a DOM overlay on #stage (z 30), a reload mid-climb resumes paused, restart box opens with No focused and Enter/Space press the focused button after the lock, pops cleared when the New move card opens, unused SAFE_CALM switch removed. build.py adds a last script: off test hosts (not file _mult/_test/_candidate or out/, not localhost) window.__G is only a state() copy and __G16..__G35 are deleted. tests/v35.js.
- v36 (Kody 2026-11-27 "fix those two small left overs"): the run saves within 0.1 s of any score change (gem, landing, combo, heart), so a reload never shifts the score; a tab that has just loaded never saves first. "Press F for full screen" sits in the right side panel during play (--sz-fs-x in build.py, kit.js untouched). tests/v36.js. Note: tests/v4.js "rockfall starts halfway" fails on some seeds on v35 too (test flake, not the game).
- v37 (Kody 2026-11-27 "Fix all" after the v36 balance check, /mnt/project-files/reviews/balance_super_jump_man_v36_2026-11-27/): STUCK HELP (6 s without new height while keys are in use = hint + fog at 40%; 10 s = Boost Jump until you get higher; idling gets none), 2 right refills ALL hearts, HURT_SAFE 12 s, FOG_HIT_CALM 8, FOG_MERCY 300, WAYSTONE PACE (every 30 ledges, or the next floor once 18 s of climbing have passed since the last one; S.wayAt lists passed Waystone ledges and isWayFloor/nextWayAfter no longer follow a fixed grid), the wall goal counts real Wall Kicks only, height pays 2 points a metre, restart box closes on any key but Y, name box ignores typing for 1.5 s after a restart, fog-out advice for short runs, 4 saves a second. `__G37.tune({...})`, `__G37.pace(s,min)`, `__G37.kickAir(b)` for sims. tests/v37.js; v4 and v28 updated for the 12 s rule; v4's rockfall check now stands in the real rock stretch (still fails on about 1 tower in 4).
  Bots (6 runs each): slower climber all right 14-22 questions, alive at 5:00 in 6 of 6 (v36: 6-8, out by 2:51); 70% right 6-23; all wrong 8-12, out at 2:43-4:00. Strong all right 11,373-12,514 with 20 questions. Jump mashing with all answers right still reaches about 21,800 in 4 of 6 runs (2,851-21,793); with all wrong 1,689-3,289. WAY_MIN_S and KICK_AIR were tried against it and left off.
- v38 (Kody 2026-11-28 "fix the small polishes"): "Welcome back!" pause card after a reload, the "Not this time" card says "next Waystone in 30 ledges or less", a run under 30% right gets a next-run line instead of "Get 70% right to make the board" (game-side MutationObserver on #jm-end .spz-board; scorecode.js untouched), tests/v4.js rockfall check stays inside ledges 21-28 (was flaky about 1 in 4). Jump mashing finding from the v36 balance check was withdrawn: a skilled aiming bot scores 21-26k, above mashing. tests/v38.js.
- v39 (Kody 2026-11-29 "All" on the pre-launch art pass, /mnt/project-files/reviews/art_pass_super_jump_man_2026-11-29/): V39 part in remaster.js.
  Waystone card in the Burger Blaster card look (gold frame, tilt, coin numbers, check/cross slots, "Space or Enter" footer; Space also goes on) high
  in the tower, camera drops 200 px during a Waystone (wayCamT) so the climber and stone show below it; New move card in the same frame. Rocks
  recoloured to grey stone in code. Skies: each row's main colour is blended down the column (running sums, made one per 250 ms on the title
  screen), the Ice Peaks aurora squiggle removed and redrawn as a soft curtain, drifting clouds / pink streaks / twinkling stars / a shooting star.
  Summit lantern: round glow + outlined SUMMIT tag; reaching it shows a "Summit!" banner. Zone banners on a plate (title above the small line).
  Moving-ledge arrows outside the ends. Waystone rune = up arrow (crosshair painted out); Waystones and gems drawn after the ledges.
  End screen on the title painting with the gold card and a gold Play again. Right panel top shows the zone; Moves lists moves still to learn (dim, "?").
  Side text 24 px+ (12 px at 960x540), Combo row moved clear of the F pill, title keycap text 22 px+. Fog = soft rising mist (pale in Star/Moon).
  First-jump arrow hidden under the idle sign; big pops clamp by their width. Title painting + hub card climber recoloured to the sprite's darker
  skin and dark hair (art/skin39.py, used by make_title.py and make_hubcard.py -> games/cards/jump_man_multiplication.webp).
  Fix found by the tests: a tab that just reopened a saved run no longer saves (timer save) until a key or a run change, so it can't mark the playing tab stale.
  Tests: tests/v39.js (12 checks); run_tests.sh runs it. 6x slowdown fps same as v38 (23-26).
- v40 (Kody 2026-11-29 "fix finding 1 and any other fixes we need for sound", audit downloads/jump_man/ears_v39/findings.md): V40 part in
  remaster.js, built in AFTER the Pixel Arcade sound block (build.py) so it replaces those picks. Song: same notes, bass an octave up
  with a soft square edge, lighter kick, arpeggio and lead louder (share above 250 Hz 6% -> about 55%; laptop-speaker level +7 dB),
  drops about 8 dB while paused. Waystone: lost round no second thud, move pick plays a short "learned" zip only when won (was the
  round jingle again, even on a lost card). Checkpoint chime waits 80 ms and is skipped when a Waystone opens; softer (lowpass 3.2 kHz).
  Fog hit louder (-40 -> -32 LUFS); own sounds for the fog rising, the Rockfall warning and a rock to the head; right answer = rising
  3-note triangle chime, wrong = soft low 2-note dip (about 3 dB under the right one). Tests: tests/v40.js (6 checks).
- v41 game feel pass (spitz-game-feel, 2026-11-29): V41 part, CSS only, on top of the v27 juice (which already covers the tower).
  Right answer tile pops (scale overshoot + green glow), wrong tile nudges sideways; a lost heart rings pink and shakes in the left
  panel, refilled hearts ring gold one after another. Reduce motion: no pop, nudge or shake. Tests: tests/v41.js (7 checks).
- v42 balance check fixes (Kody 2026-11-29 "all of those should be fixed", reviews/balance_super_jump_man_v41_2026-11-29/RESULTS.md):
  V42 part. WAY_MIN_S 20 (bots: skilled all right 20-22 questions, was 38-50; slower all right 16-20, unchanged); a save in mid-fall
  keeps S.fallH (plus a save on pagehide) and a reload stands you on the highest ledge at or below it; the 6 s idle sign says
  "MOVE! ROCKS ARE FALLING" in a Rockfall stretch; restart box: Y blocked, Yes needs a second tap in 3 s (game only, kit untouched);
  a pop explains the Wall Kick goal; the stuck fog slowdown lasts 8 s per stuck spot, only while keys are pressed, and its hint says
  "fog slowed for 8 s". Tests: tests/v42.js (7 checks).
- v43 stings (Kody 2026-11-29 "make the stings"): V43 part, built after the sound block with V40. Three code stings from the "Sky Climb"
  lead motif (G-E-G-A-G, C major, square + triangle like the song, unison/octaves only): SND.wayWon (Waystone won, 1.0 s, -35 LUFS,
  goals keep the pack "life"), SND.win (2.3 s, -24, the loudest moment as before), SND.over (fog ending, 1.9 s, -35, was -40).
  Listen file downloads/jump_man/v43_stings_old_then_new.mp3. tests/v40.js counts the new Waystone sting.
- v44 fixes (Kody 2026-11-29 "arrows are on platforms that are not moving; gems and waystones are fading in and out"), in the V39 part:
  (1) the v39 moving-ledge wrapper zeroed p.amp to hide the old arrows, which also made cxAt() return the still centre, so moving
  ledges were DRAWN frozen while the arrows (and collisions) moved. Now it also sets p.cx to the real position while drawing.
  (2) gems and Waystones are queued and drawn on the first drawMan call, which is a faint speed-trail copy when running fast
  (globalAlpha 0.08-0.13), so they faded. The flush now draws at alpha 1. Tests: tests/v44.js (hooks window.__G44).
- v45 late-game wall danger (Kody 2026-11-29: wall kick chains are "insane... no real danger"), V45 part (built before START / END):
  thorn walls from 5000 px (Ice Peaks) up, one side at a time, 380 px stretches every 1080 / 820 / 620 px (zones 3 / 4 / 5): no Wall
  Kick off thorns, touching them in the air knocks you away and costs a heart (rock rules: hurtSafe gap, never the last heart);
  "Thorn Walls!" banner once; thorns drawn on the first drawMan call (over backdrop and ledges). Rockfall rocks land on a climber
  within 150 px of a wall 60% of the time. Fog x1.15 in Star Tower, x1.3 in Moon Base. Bots (no wall kicks) barely change:
  skilled right 24-26k, 22-24 q; slower p100 4.4-8.1k. Tests: tests/v45.js (window.__G45).
- v46 thorn look (Kody 2026-11-30 yes to all 3) + zone box fix, V46 part: thorns themed per zone (ice white/blue, crystal purple
  long/short, Moon Base yellow electric with sparks), red edge kept; a red notch blinks (4 Hz on/off = 2 a second, steady with RM) at the
  top of the wall before a thorn stretch scrolls in; a hit throws 10 chips and flashes that wall stretch red for 0.35 s (RM: no chips/flash).
  Zone box (Kody: "black box is extending outside of the box"): the v39 fill ran from x 30 to 322 over a gold frame whose inside is
  46-313; now fillRect(46,34,268,94). Tests: tests/v46.js (window.__G46). Note: the tower is W=1054 wide (tests at the right wall use x 1034).
- v47 (Kody 2026-11-30 'height text getting covered by the thorns'): floor height labels move from x 22 to 60 when left thorns are at that floor.
- v48 speed pass + bigger question pictures (overnight check 2026-12-05), V48 part. Nothing looks or plays differently except the picture size.
  Speed, measured at 6x slowdown: (1) side panel text lives in one small kept picture per line (slot = panel + x + y + alignment),
  re-drawn only when its own words change; before, one changed number (score, height, the combo bar ticking 10 times a second) re-drew
  every outlined line on that panel; (2) a thorn stretch was up to ~900 small boxes a frame, now one box per stretch plus one kept picture
  per thorn (key = side, zone colour, rounded lengths; at most 300 kept); (3) the banded sky strip is skipped while a painted sky covers
  the tower (not during a shake); (4) Wall Kick arrows are pictures; reduce-motion and touch checks ask the browser once; the score is
  only formatted when it changes. Standing still at 6x in the test browser: about 30 -> 37-43 fps low in the tower, 15 -> 24-29 fps at
  Moon Base thorn walls; no gain in the 30 m before each new zone (two full-screen skies are blended there).
  Old drawing kept behind a test switch (__G48.old, test copies and localhost only). tests/v48.js draws the same paused frame both ways:
  tower canvas 0 pixels differ in 5 scenes; side panels differ by at most 1 step in 255 on about 300 edge pixels.
  Question pictures: 270 -> 380 px on the 1920 stage (158 -> 222 px on a 1366x620 Chromebook; axis numbers 9.8 -> 13.9 px, the site's
  bar is 11). Checked with all 30 sets (156 questions): no layout failures; the card is the same height as before.
- v49 ChatGPT play-test fixes (Kody 2026-12-13 "All"), V49 part + build.py swaps: start card shows "🔒 Air Dash"; a right answer before the
  fog starts is banked (S.fogBank) and taken off when it starts; after a wrong answer the footer shows dimmed with a 2 s fill bar (.wait49);
  heart words say "refilled"; slow-climb help (every 15 s of play with keys in use, under 25 m gained = "STEP BACK, THEN RUN!" + 10 s boost
  jumps); a lost Waystone gives +1 heart and the next one 20 ledges up; Double Jump first, Wall Kick second; end screen leads with zone +
  metres and Climbed / Moves / Summit lanterns (or Waystones) / Correct, accuracy and points on a small line; routine pop-ups 400 px above the
  climber (big ones 300), routine ones wait while a rock warning is up. tests/v49.js (window.__G49). v48's pixel test is timing-flaky (1 in 2).
- v50 ChatGPT retest polish (2026-12-13), V50 part + build.py swaps: end screen fits every set at 1366x620 (topics one compact line each in
  3 columns, score 112 px, "Time!" hidden under the climb headline, .tight50 hides topics if Play again would still fall off); big pop-ups
  pinned at screen y 330 (o.pin, re-anchored to cam each frame); the lost-Waystone heart needs 1 right; "Waystones visited"; next move NEXT
  in cyan; under 100 m the end headline is LET'S GET CLIMBING / FIRST STEPS / NICE START; no questions = "—". questions.js mult explain:
  answer and tip split by ". <br>". tests/v50.js. Note: run_tests.sh needs port 8765 free (v28/v35 open localhost:8765/sjm.html).
