/* Brick Breaker Overdrive, the live page (games/brick_breaker.html, built by games/src/brick_breaker_remake/build_site.py).
   It runs the same checks as the source page (adapters/brick_breaker_remake.js): launch, Smash, wall push and crush,
   level-up cards and squad picks, reload, math rule. The old Brick Breaker was replaced by the remake (it keeps id 11 and the leaderboard). */
module.exports = require('./brick_breaker_remake').make('games/brick_breaker.html');
