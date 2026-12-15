#!/usr/bin/env node
/* spitz.dev QA runner: one command for every app.
     node tools/qa/run.js rook_and_ruin                 baseline + scenarios for one app (quick lane)
     node tools/qa/run.js rook_and_ruin --lane full     + the board-size viewport and the app's own full suite
     node tools/qa/run.js --changed origin/main         only the apps whose files changed since that ref
     node tools/qa/run.js --all                         every app in apps.json
     node tools/qa/run.js --changed origin/main --shard 2/4   only the 2nd of 4 time-balanced slices of those apps (CI runs 4 shards side by side)
     node tools/qa/run.js burger_blaster --report json --lane full --pin   print the pin (commit, build sha256, runner, profile, config) as
                                                         one JSON line and play nothing: Sprite Drop start_playtest_run records it first
     node tools/qa/run.js burger_blaster --report json [--expect-sha256 <hex>]
     node tools/qa/run.js burger_blaster --report json --lane full --expect-pin /tmp/pin.json   play only if EVERY pinned field matches
                                                        one app, plus qa-out/<app>/playtest.json: the pinned per-check report for
                                                        the spitz.dev Playtest Loop (lib/playtest.js, studio/playtest/*.md profiles)
   Lanes: quick (baseline at Chromebook size, scenarios, app's own quick suite) | full (+ 1920x1080, full suite).
   Output: qa-out/<app>/results.json, qa-out/<app>/summary.md, screenshots, and qa-out/summary.md for everything.
   Every result is one of: pass, fail, flaky (passed only on retry), unsupported (the app has no such thing, and the adapter says why)
   or unimplemented (nothing tests it yet). Untested is never reported as passed: the headline names the gaps.
   Exit codes: 0 nothing failed, 1 a test failed (or, with --strict, something is untested), 2 the runner itself broke. */
const fs = require('fs'), path = require('path'), { execSync, spawnSync } = require('child_process');
const { Run, ROOT, SERVED, git } = require('./lib/harness');
const { tier1 } = require('./lib/tier1');

const CFG = JSON.parse(fs.readFileSync(path.join(__dirname, 'apps.json'), 'utf8'));
const argv = process.argv.slice(2), flag = n => { const i = argv.indexOf(n); return i >= 0 ? (argv[i + 1] || true) : null; };
const lane = flag('--lane') || 'quick';
const report = flag('--report'), expectSha = flag('--expect-sha256');
if (report && report !== 'json') { console.error('--report takes json'); process.exit(2); }
if (expectSha !== null && (!report || typeof expectSha !== 'string' || !/^[0-9a-fA-F]{64}$/.test(expectSha))) {
  console.error('--expect-sha256 needs 64 hex characters and --report json'); process.exit(2); }
const shard = flag('--shard'), SH = typeof shard === 'string' && shard.match(/^([1-9][0-9]?)\/([1-9][0-9]?)$/);
if (shard !== null && (!SH || +SH[1] > +SH[2])) { console.error('--shard takes k/n with 1 <= k <= n, e.g. 2/4'); process.exit(2); }
const expectPinFile = flag('--expect-pin');
if (expectPinFile !== null && (!report || typeof expectPinFile !== 'string')) { console.error('--expect-pin takes a pin JSON file (from --pin) and --report json'); process.exit(2); }
if (argv.includes('--pin') && (!report || expectSha !== null || expectPinFile !== null)) { console.error('--pin goes with --report json (and no --expect-sha256 / --expect-pin): it prints the pin and plays nothing'); process.exit(2); }
if (report && (shard !== null || argv.includes('--plan') || argv.includes('--changed') || argv.includes('--all'))) { console.error('--report json plays one named app (no --plan, --changed or --all)'); process.exit(2); }

/* Which apps a change touches: an app's own paths, or every app when a shared file changed. */
function changedApps(ref) {
  let files = [];
  try { files = execSync(`git diff --name-only ${ref}...HEAD`, { cwd: ROOT }).toString().split('\n').filter(Boolean); }
  catch (e) { console.log(`Could not diff against ${ref}; running every app.`); return { apps: CFG.apps, why: 'diff failed' }; }
  const hit = (f, prefixes) => prefixes.some(p => f === p || f.startsWith(p));
  const shared = files.filter(f => hit(f, CFG.shared));
  if (shared.length) return { apps: CFG.apps, why: 'shared files changed: ' + shared.slice(0, 5).join(', '), files };
  const apps = CFG.apps.filter(a => files.some(f => hit(f, a.paths)));
  return { apps, why: apps.length ? 'app files changed' : 'no app with tests was touched', files };
}

/* list files, folding a folder with more than 3 changed pages into one line */
function group(fs_) { const by = {}; fs_.forEach(f => { const d = f.includes('/') ? f.slice(0, f.lastIndexOf('/') + 1) : ''; (by[d] = by[d] || []).push(f); });
  return Object.entries(by).flatMap(([d, l]) => d && l.length > 3 ? ['- `' + d + '` (' + l.length + ' pages)'] : l.map(f => '- `' + f + '`')); }

/* Changed pages that no adapter covers: a game page, the hub, Checkpoint... They get the Safety check only, and the report says so. */
function uncovered(files) {
  const covered = f => CFG.apps.some(a => a.paths.some(p => f === p || f.startsWith(p)));
  return [...new Set((files || []).filter(f => /\.html$/.test(f) && !covered(f) && !/^(tools|\.github)\//.test(f)))];
}

/* The app's own suite (e.g. Rook & Ruin's run_tests.sh): each PASS/FAIL line becomes a test in the same report. */
async function ownSuite(run, app) {
  const cmd = app.suite && app.suite[lane]; if (!cmd || argv.includes('--no-suite')) return;
  await run.test(`${app.name} own suite (${lane})`, async (r) => {
    r.cap('own suite');
    const t0 = Date.now(); const p = spawnSync('bash', ['-c', cmd], { cwd: ROOT, encoding: 'utf8', timeout: 25 * 60 * 1000 });
    const out = (p.stdout || '') + (p.stderr || '');
    const lines = out.split('\n'), pass = lines.filter(l => /^PASS /.test(l)).map(l => l.slice(5)), fail = lines.filter(l => /^FAIL /.test(l)).map(l => l.slice(5));
    r.note(`${pass.length} passed: ${pass.join(', ')}`);
    lines.filter(l => /^BOT /.test(l)).forEach(l => r.note(l));
    // a failed own test gets one rerun on its own (app.suite.one); passing then makes the whole test "flaky", never a plain pass
    for (const f of fail) {
      const i = lines.indexOf('FAIL ' + f), tail = lines.slice(i + 1, i + 6), errs = tail.find(l => /errors \[/.test(l));
      const first = (errs ? errs.slice(errs.indexOf('errors [')) : tail.join(' ')).slice(0, 300) || 'failed';
      let again = null;
      if (app.suite.one) { const q = spawnSync('bash', ['-c', app.suite.one.replace('{test}', f)], { cwd: ROOT, encoding: 'utf8', timeout: 10 * 60 * 1000 });
        again = (((q.stdout || '') + (q.stderr || '')).match(/errors \[.*\]/g) || ['no result']).pop(); }
      if (again === 'errors []') r.flaky(`own test ${f} failed once (${first}), passed on its rerun`);
      else r.check(`own test ${f}`, 'errors []', again ? first + '; rerun: ' + again : first);
    }
    r.check('own suite finished', 0, p.status === null ? 'timed out' : fail.length ? 0 : p.status);   // failed tests are reported one by one above
    r.check('own suite ran tests', true, pass.length + fail.length > 0);
    r.note('took ' + Math.round((Date.now() - t0) / 1000) + ' s');
  }, { retry: 0 });
}

async function runApp(app, i) {
  const A = require(path.join(__dirname, app.adapter));
  const run = new Run(app, lane, { port: 8211 + i });
  await run.open();
  try {
    if (app.tier >= 1) { await tier1(run, A, 'chromebook'); if (lane === 'full') await tier1(run, A, 'board'); }
    if (app.tier >= 2 && (A.scenarios || []).length) for (const s of A.scenarios) { await run.test(s.name, r => { r.cap('scenario: ' + s.name); return s.run(r); }); }
    else run.cover('game-specific scenarios', 'unimplemented', app.tier >= 2 ? 'tier 2 but no scenarios written' : 'tier ' + app.tier + ': only the shared baseline so far');
  } finally { await run.close(); }
  await ownSuite(run, app);
  return run.write();
}

/* --report json: pin the build, play one app, write qa-out/<app>/playtest.json. Exit 0 report written and nothing failed,
   1 report written with failures, not-run checks or did_not_run, 2 the report is invalid or errored (never a pass). */
async function playtestRun(app) {
  const P = require('./lib/playtest');
  const build = app.build || app.paths.find(p => /^games\/[^/]+\.html$/.test(p));
  if (!build) { console.error(`${app.id}: no built page in apps.json paths; add "build"`); return 2; }
  const buildFile = path.join(ROOT, build), adapterFile = path.join(__dirname, app.adapter);
  const where = `-- ${build} tools/qa studio/playtest`, dirtyFiles = [git('diff --name-only HEAD ' + where), git('ls-files --others --exclude-standard ' + where)].filter(Boolean).join('\n');
  // an adapter that reads process.env.X (e.g. BB_FILE) can be pointed at another build: if X is set, the pin would lie
  const overridden = [...new Set([...fs.readFileSync(adapterFile, 'utf8').matchAll(/process\.env\.([A-Z0-9_]+)/g)].map(m => m[1]))].filter(k => process.env[k]);
  const pin = { commit_sha: git('rev-parse HEAD'), build_path: build,   // the checkout that is played, not the CI event's sha
    dirty: [dirtyFiles && 'uncommitted changes in ' + dirtyFiles.split('\n').join(', '), overridden.length && 'build overridden by ' + overridden.join(', ')].filter(Boolean).join('; ') || null,
    sha_before: fs.existsSync(buildFile) ? P.sha256File(buildFile) : null, expected_sha: expectSha ? expectSha.toLowerCase() : null,
    runner_sha: git('log -1 --format=%H -- tools/qa'), adapter_sha256: P.sha256File(adapterFile) };
  const profiles = [];
  for (const f of ['universal', app.id].map(n => path.join(ROOT, 'studio', 'playtest', n + '.md')))
    if (fs.existsSync(f)) profiles.push(P.loadProfile(f)); else if (/universal/.test(f)) { console.error('missing ' + f); return 2; }
  const config = { set: 'mult', viewport: lane === 'full' ? '1366x620+1920x1080' : '1366x620', cpu_slowdown: 1, lane, seed: null };
  const p = { game: app.id, name: app.name, commit_sha: pin.commit_sha, build_path: build, build_sha256: pin.sha_before, runner_sha: pin.runner_sha,
    adapter_sha256: pin.adapter_sha256, profile_version: P.profileVersion(profiles), config };
  if (expectPinFile !== null) {   // the run must be the pinned playtest in every field, not just the same build bytes
    let want = null; try { want = JSON.parse(fs.readFileSync(expectPinFile, 'utf8')); } catch (e) { want = null; }
    pin.mismatch = want ? P.pinMismatch(want, p) : `cannot read the pin file ${expectPinFile}`;
  }
  if (argv.includes('--pin')) {   // what Sprite Drop start_playtest_run records BEFORE playing; plays nothing
    const bad = P.validate({ ...p, status: 'completed', checks: [{ id: 'pin', status: 'not_run' }] });
    if (pin.dirty) bad.unshift(pin.dirty);
    if (bad.length) { console.error('Cannot pin this build: ' + bad.join('; ')); return 2; }
    console.log(JSON.stringify(p)); return 0;
  }
  let res = null, crash = null;
  fs.mkdirSync(path.join(ROOT, 'qa-out'), { recursive: true });
  const blocked = pin.dirty || pin.mismatch || (pin.expected_sha && pin.expected_sha !== pin.sha_before);
  if (!blocked) {   // a build that is not the pinned one is never played: its results would name the wrong build
    const rf = path.join(ROOT, 'qa-out', app.id, 'results.json'); fs.rmSync(rf, { force: true });   // never read an older run's results
    SERVED.clear(); pin.played = true; process.env.QA_PLAYTEST = '1';   // tier1 adds a motion strip and the 6x frame-rate test
    try { await runApp(app, 0); res = JSON.parse(fs.readFileSync(rf, 'utf8')); }
    catch (e) { crash = e.stack || e; console.error(e); }
    pin.sha_after = fs.existsSync(buildFile) ? P.sha256File(buildFile) : null;
    pin.served = SERVED.get(build) || [];
    pin.other_pages = [...SERVED.keys()].filter(k => k !== build && /^games\/[^/]+\.html$/.test(k));
  }
  const rep = P.buildReport({ app, lane, res, pin, profiles, config, crash });
  const out = path.join(ROOT, 'qa-out', app.id, 'playtest.json'); fs.mkdirSync(path.dirname(out), { recursive: true });
  fs.writeFileSync(out, JSON.stringify(rep, null, 1));
  const n = s => rep.checks.filter(c => c.status === s).length;
  console.log(`\nPlaytest ${rep.status} -> ${rep.outcome} on ${String(rep.commit_sha).slice(0, 7)} ${build} ${String(rep.build_sha256).slice(0, 12)}: ` +
    `${n('pass')} pass, ${n('fail')} fail, ${n('flaky')} flaky, ${n('not_run')} not run, ${n('unsupported')} unsupported, ${n('errored')} errored` +
    (rep.detail ? ` (${rep.detail})` : '') + `\nWrote ${path.relative(ROOT, out)}`);
  return rep.status !== 'completed' ? 2 : rep.outcome === 'no_failures' ? 0 : 1;
}

(async () => {
  let apps, why = 'asked for by name', files = [];
  if (flag('--changed')) ({ apps, why, files } = changedApps(flag('--changed')));
  else if (argv.includes('--all')) { apps = CFG.apps; why = 'all apps'; }
  else { const VAL = ['--lane', '--changed', '--report', '--expect-sha256', '--expect-pin', '--shard'], ids = argv.filter((a, i) => !a.startsWith('--') && !VAL.includes(argv[i - 1])); apps = CFG.apps.filter(a => ids.includes(a.id));
    const unknown = ids.filter(id => !CFG.apps.some(a => a.id === id)); if (unknown.length) { console.error('Unknown app: ' + unknown.join(', ') + '. Known: ' + CFG.apps.map(a => a.id).join(', ')); process.exit(2); } }
  // --shard k/n: longest first, each app goes to the shard with the least time so far (apps.json secs, 60 when
  // missing; ties go to the lower shard). Same input, same split, so n jobs together play every app exactly once.
  if (SH) { const k = +SH[1], n = +SH[2], load = Array(n).fill(0), pick = new Set();
    apps.map((a, i) => ({ a, i, s: Number.isFinite(a.secs) && a.secs > 0 ? a.secs : 60 })).sort((x, y) => y.s - x.s || x.i - y.i)
      .forEach(({ a, s }) => { const b = load.indexOf(Math.min(...load)); load[b] += s; if (b === k - 1) pick.add(a); });
    apps = apps.filter(a => pick.has(a)); why += ` (shard ${k} of ${n})`; }
  const firstShard = !SH || SH[1] === '1';   // change-wide notes (review needed, untested pages) are written once, by shard 1
  /* --plan: only say what would run (CI uses it to skip installing Chrome when nothing needs playing) */
  if (argv.includes('--plan')) { const ids = apps.map(a => a.id).join(' ');
    console.log(`Would play: ${ids || 'nothing'} (${why})`); if (process.env.GITHUB_OUTPUT) fs.appendFileSync(process.env.GITHUB_OUTPUT, `apps=${ids}\n`); process.exit(0); }
  fs.mkdirSync(path.join(ROOT, 'qa-out'), { recursive: true });
  if (!argv.includes('--pin')) console.log(`QA ${lane} lane: ${apps.map(a => a.id).join(', ') || 'nothing to run'} (${why})`);
  let code = 0, gaps = 0, flaky = 0; const parts = [`## Gameplay checks (${lane} lane)`, `Apps run: ${apps.map(a => a.name).join(', ') || 'none'} (${why}).`, ''];
  if (report) { if (apps.length !== 1) { console.error('--report json plays exactly one app'); process.exit(2); }
    const pinned = await playtestRun(apps[0]); process.exit(pinned); }
  for (const [i, app] of apps.entries()) {
    try { code = Math.max(code, await runApp(app, i));
      const res = JSON.parse(fs.readFileSync(path.join(ROOT, 'qa-out', app.id, 'results.json'), 'utf8')); gaps += res.unimplemented || 0; flaky += res.flaky || 0;
      parts.push(fs.readFileSync(path.join(ROOT, 'qa-out', app.id, 'summary.md'), 'utf8')); }
    catch (e) { code = 2; parts.push(`### ${app.name}: the test runner broke`, '```', String(e.stack || e).slice(0, 1500), '```'); console.error(e); }
  }
  // shared files that need an independent ChatGPT review before "push it" (tools/review/review.json)
  if (firstShard) try { const { hit } = require('../review/brief'); const rv = (files || []).filter(hit);
    if (rv.length) parts.push('### ChatGPT review needed', 'This change touches shared files, so it gets an independent ChatGPT review before Kody says "push it" (`node tools/review/brief.js`):', ...rv.slice(0, 12).map(f => '- `' + f + '`'), ''); } catch (e) {}
  const bare = firstShard ? uncovered(files) : [];
  if (bare.length) { gaps += bare.length; parts.push('### Changed pages with no gameplay tests yet', 'These get the Safety check only (loads, starts, no errors). Untested, not passed:', ...group(bare), ''); }
  if (!apps.length && !bare.length && firstShard) parts.push('No page with gameplay tests was changed, so there was nothing to play. The Safety check still applies.');
  if (argv.includes('--strict') && gaps && code === 0) code = 1;
  if (flaky) parts.splice(1, 0, `**${flaky} test(s) only passed on a second try (flaky).** They count as warnings, not passes: see the rows marked flaky.`);
  parts.splice(1, 0, code === 2 ? '**The test runner itself broke.**' : code === 1 && !gaps ? '**A gameplay check failed.**'
    : code === 1 ? `**A gameplay check failed** (or --strict and ${gaps} untested).` : gaps ? `**Nothing failed, but ${gaps} thing(s) are not tested yet** (listed below as "not tested yet").` : '**Everything that ran passed, and nothing is untested.**');
  const md = parts.join('\n');
  fs.writeFileSync(path.join(ROOT, 'qa-out', 'summary.md'), md);
  if (process.env.GITHUB_STEP_SUMMARY) fs.appendFileSync(process.env.GITHUB_STEP_SUMMARY, md + '\n');
  console.log(!apps.length && code === 0 && !gaps ? '\nNothing to play for this change.' : code === 0 && gaps ? `\nNothing failed. ${gaps} thing(s) not tested yet (see qa-out/summary.md).` : code === 0 ? '\nAll gameplay checks passed.' : code === 1 ? '\nA gameplay check failed. See qa-out/summary.md.' : '\nThe test runner itself broke. See qa-out/summary.md.');
  process.exit(code);
})().catch(e => { console.error(e); process.exit(2); });
