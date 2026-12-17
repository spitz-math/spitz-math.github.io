/* Go Fish: Midnight Trench, the live page (games/fishing.html, built by games/src/go_fish_remake/build_site.py).
   It runs the same checks as the source page (adapters/go_fish_remake.js): Tackle card and picks, tangled line, bite turns the line,
   hooking on the way up, haul lands, Reel card and the Old Midnight fight, reload, math rule. The old Go Fish was replaced by the remake
   (it keeps id 10 and the leaderboard). */
module.exports = require('./go_fish_remake').make('games/fishing.html');
