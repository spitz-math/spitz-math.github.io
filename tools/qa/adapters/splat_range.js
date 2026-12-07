/* Splat Carnival, the live page (games/splat_range.html, built by games/src/splat_range_remake/build_site.py).
   It runs the same checks as the source page (adapters/splat_range_remake.js): stage 1 shooting, cards and picks, Answer Alley,
   tickets, the Giant Canvas, reload, math rule. The old Splat Range was replaced by the remake (it keeps id, save and leaderboard). */
module.exports = require('./splat_range_remake').make('games/splat_range.html');
