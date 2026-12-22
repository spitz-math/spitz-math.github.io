# Fit Check rebuild (source)

The rebuilt Fit Check (sketchbook stylist game: three looks, judges, rivals, photoshoots, magazine covers, a career saved on the student's school account). ChatGPT built the prototype; Claude owns the code from 2026-12-18 and ChatGPT reviews.

- `source/game.html.in`: the game, with `@@FIT:<asset>@@` placeholders for the 38 art, font and audio files beside it and `@@QUESTIONS@@` for the scripts.
- `source/fc_accounts.js`: the account host (`window.fitCheckAccounts`) on the shared `games/profile.js`. Careers live only on the account (Apps Script `loadProgress`/`saveProgress`, game key `fit_check`); nothing is saved on the device. Saves are revision-checked, carry a save id (a lost reply is never counted twice) and merge with another device's newer career.
- `tools/build.py`:
  - `python3 games/src/fit_check_remake/tools/build.py --test .` writes `games/fit_check_test.html`, the UNLISTED Chromebook test page (noindex, not in the catalog, no score codes, no answer log). Student sign-in turns on only when it is served from spitzmath.com. Art, fonts and sound go to `games/fit_check_art/` under content-hashed names (generated: never edit by hand), so the menu shows first and the rest loads behind it.
  - `--site .` writes a local-only `games/fit_check_private.html` (accounts only on localhost with `?accounts=1`); `--standalone . <out.html>` inlines questions.js and profile.js into one file. Neither is committed.
- The classic game (`games/fit_check.html`, score ID 20, its own adapter) is untouched until launch.

## Tests (serve the repo on :8765 first: `python3 -m http.server 8765`)

Build `--site .` first, then from `games/src/fit_check_remake/tools/`:

- `node merge_sim.js ../../../../tools/profiles/apps_script/Code.gs`: host + real Code.gs in Node (lost replies, second device, save-id history rollover, 60 + 60 favourites, identity loss after a halted save).
- `node acct_test.js ../../../..`: browser account suite on synthetic school accounts (guest, save + reload, dropped save, lost reply, background retry, second device, B takes over, two devices, invalid STALE then B, bad record fails closed).
- `node sets_parity.js <site url> <standalone url> <standalone file>`: question-set rules match the site in both builds.
- `node max_start.js`: no look ever starts at a perfect 85 style score (all 12 themes).
- `node balance.js <right|p70|wrong|random|one|mash|spam|idle> <skilled|random|none|mash> <runs>` (env `TIP=1`, `STYLE=n`, `START=n` career stars): star economy trials.
- `node tip_cover.js [n]`: the fitting tip is never empty while one unlocked change would raise the score, and every tip is a legal outfit.
- `SEED=n node max_start.js`: repeat one theme order (15 and 17 needed a two-piece tip).
- `node load_test.js`: a picture that fails and recovers, one that never loads (message + Enter to retry), the one-file copy, photo-zone fairness, sound files.
- `node menu_test.js`: the main menu when its painted title is normal, missing, 404, corrupt, hanging or late (plain labels until the picture decodes; pointer and keyboard).
- `node finale_test.js`: the career finale at cover 121 (oldest best kept, ties, favourites, careers that lost covers under the old rule).
- `node offline_test.js ../../../..`: one visit saves the page for offline (direct and via the Arcade page), it opens and plays with the site gone or no Wi-Fi, and the menu shows while school sign-in is still checking (held press, right career, guest, failed sign-in). Brings its own https server.
- `node load_time.js <page> ...`: menu and first-screen time on a 20 Mbps line at 4x CPU.
- `node career_sim.js`: whole careers on the game's own scoring (shows, points and win rate by third).
- `clean_art.py`: the December 21, 2026 art cleanup (sneaker logos removed, paper color matched); already applied to `source/`.
- Gameplay check: `node tools/qa/run.js fit_check_test`.

## Rules settled with Kody (2026-12-18)

- Stars only for a look the student restyled for its theme (its style score must beat the outfit the look started in); then up to 9 for the score, +1 per pair of right answers, +1 for 80+. Mashing through earns 0. No spam detector (card, 2026-12-18).
- TRIAL (Kody, 2026-12-19): from 360 career stars a restyled look's math stars count twice (`MATH2X42`). Tips: one right answer = best single change (pair, then one extra, only if nothing simpler helps); two right = best change of up to two pieces.
- December 21, 2026 (Kody, "All seven"): rivals step up only as far as the student's last nine covers (`rivalLevel44`); photo zones and sweep direction vary after the first show; each new rank gets a page and 1,080 stars closes the career with the three best covers.
- Past 120 covers the oldest goes, but never a favourite, one of the newest nine or one of the three best (`shelve` in fc_accounts.js, used by the page and by every merge). `topKept` is false for careers that lost covers before December 22, 2026; the finale then says "on your shelf".
- At launch the Fit Check leaderboard (score ID 20) is reset and older scores show as "Fit Check (before)". Nothing changes before launch.
