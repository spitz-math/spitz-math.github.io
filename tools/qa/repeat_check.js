#!/usr/bin/env node
/* Repeat-bug sweep (2026-11-30): runs the checks in adapters/_common.js on games without touching their adapters.
     node tools/qa/repeat_check.js --all                      every game in apps.json
     node tools/qa/repeat_check.js star_swarm football_buds   some games
     node tools/qa/repeat_check.js --all --only ask,tab       some checks
   Writes qa-out/repeat/summary.md: one row per game, one column per check. Not part of CI: a game opts in for CI by adding
   ...require('./_common').scenarios(A) to its adapter's scenarios (see tools/qa/README.md). */
const fs = require('fs'), path = require('path');
const { Run, ROOT } = require('./lib/harness');
const { CHECKS } = require('./adapters/_common');
const CFG = JSON.parse(fs.readFileSync(path.join(__dirname, 'apps.json'), 'utf8'));
const argv = process.argv.slice(2), oi = argv.indexOf('--only'), only = oi >= 0 ? argv[oi + 1].split(',') : Object.keys(CHECKS);
const LIMIT = 150e3;   /* one stuck check (a game that never reaches its card) used to hang the whole sweep */
const ids = argv.filter((a, i) => !a.startsWith('--') && argv[i - 1] !== '--only');
const apps = argv.includes('--all') ? CFG.apps.filter(a => a.id !== 'remake_kit' || ids.includes('remake_kit')) : CFG.apps.filter(a => ids.includes(a.id));
(async () => {
  const rows = [], out = path.join(ROOT, 'qa-out', 'repeat'); fs.mkdirSync(out, { recursive: true });
  for (const [i, app] of apps.entries()) {
    const A = require(path.join(__dirname, app.adapter)), run = new Run({ ...app, id: 'repeat_' + app.id }, 'repeat', { port: (+process.env.QA_PORT || 8311) + (i % 50) });
    await run.open(); const row = { app: app.name, cells: {} };
    try { for (const k of only) { const t = await run.test(CHECKS[k].name + ' (' + app.id + ')', r => Promise.race([CHECKS[k].run(r, A), new Promise((_, no) => setTimeout(() => no(new Error('check timed out after ' + LIMIT / 1000 + ' s (the game stopped answering)')), LIMIT))]), { retry: 1 });
      const bad = t.checks.filter(c => !c.ok).map(c => c.what + (c.actual !== undefined ? ' (got ' + String(JSON.stringify(c.actual)).slice(0, 60) + ')' : ''));
      row.cells[k] = { status: t.status, bad, notes: t.log.filter(l => /^note:/.test(l)).map(l => l.slice(6)) }; } }
    finally { await run.close(); }
    run.write(); rows.push(row);
    fs.writeFileSync(path.join(out, 'results.json'), JSON.stringify(rows, null, 1)); summary(rows, out, i === apps.length - 1);
  }
})().catch(e => { console.error(e); process.exit(2); });
function summary(rows, out, last) {
  const L = ['# Repeat-bug sweep', '', 'pass / **FAIL** / flaky. Details under the table.', '', '| Game | ' + only.join(' | ') + ' |', '|---|' + only.map(() => '---|').join('')];
  rows.forEach(r => L.push('| ' + r.app + ' | ' + only.map(k => { const c = r.cells[k]; return !c ? '-' : c.status === 'fail' ? '**FAIL**' : c.status; }).join(' | ') + ' |'));
  L.push('');
  rows.forEach(r => { const d = only.filter(k => r.cells[k] && (r.cells[k].bad.length || r.cells[k].notes.length));
    if (d.length) { L.push('### ' + r.app); d.forEach(k => { const c = r.cells[k]; L.push('- **' + k + '**: ' + [...c.bad, ...c.notes].join('; ')); }); L.push(''); } });
  fs.writeFileSync(path.join(out, 'summary.md'), L.join('\n') + '\n'); if (last) console.log(L.join('\n'));
}
