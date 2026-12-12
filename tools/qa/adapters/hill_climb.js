/* Monster Hill Climb, the live page (games/hill_climb.html, built by games/new/hill_climb_v2/build_site.py).
   It runs the same checks as the source page (adapters/hill_climb_remake.js): flag card, turbo, crash, out of gas, reload.
   The old Hill Climb (gas station questions, Oct 2026) was replaced when Monster Hill Climb went live. */
module.exports = require('./hill_climb_remake').make('games/hill_climb.html');
