# Snake Arena checks (author checks, run by hand)

Playwright scripts the rebuild's author ran before each test page and the go-live. They are not CI: CI plays `tools/qa/adapters/snake_arena.js`.
Serve the repo (`python3 -m http.server 8791` from the repo root) and build a test copy first, e.g. `python3 ../build_site.py --mult /tmp/sn.html`,
then pass the copy's URL. Screenshots go to the system temp folder.

| Script | What it checks |
| --- | --- |
| headon.js URL LH LG | staged friends head-on at host/guest lengths: equal whole lengths bounce (both live, ~0.6 s protection), unequal ends the shorter |
| crown.js URL | crown points for two humans tied for the top length in Act 2 |
| tie.js URL LH LG | final-tick ties: both #1 with the same bonus, results rows and labels |
| layout.js URL | 108 crowded friends-results layouts at 1366x620 and 1093x496 stay on screen |
| title.js URL | START and Play with friends on one row; Tab/Enter/click paths |
| flood.js URL | guest input traffic for held keys and key auto-repeat |
| mp4chk.js URL local | guest prediction: back jumps, reversals, a tap after a wall bounce, Ctrl cancels a restart |
| mptest.js URL net guests hostBot guestBots | a full 2-4 player match (net = local or fb for real Firebase) |
| solobot.js URL bot seed | a seeded solo bot run (right/wrong/guess/idle); compare scores between builds |
| prodchk.js, prodplay.js URL [solo/friends] | the site page: score code decodes, answer log fills, friends makes no code, save or log |
| savekeep.js | a saved solo run is not rewritten by opening a friends match |
