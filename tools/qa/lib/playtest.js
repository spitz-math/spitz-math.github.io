/* Playtest report (spitz.dev Playtest Loop P2): turns one app's results.json into the pinned, per-check report that
   studio_playtest_finish() stores (migration 20261214000000_playtest_loop_p1).
     node tools/qa/run.js burger_blaster --report json [--expect-sha256 <hex>]
   writes qa-out/<app>/playtest.json next to results.json. Nothing here plays a game or talks to a server.
   Rules (the never-ran rule):
   - every check is pass, fail, flaky, unsupported, not_run or errored. Untested parts of the run become not_run.
   - every check a profile (studio/playtest/universal.md + <app>.md) marks "measured" must appear; one the runner did
     not produce is added as not_run, so a profile line with no test behind it can never read as passed.
   - the report pins the commit, the built file's sha256 before AND after the run, the runner's commit and the adapter's
     sha256. A dirty tree, a changed build or a missing pin makes the run "invalid", never "completed".
   - outcome is computed exactly like studio_playtest_summary(): did_not_run / failures / incomplete / no_failures. */
const fs = require('fs'), path = require('path'), crypto = require('crypto');

const STATUSES = ['pass', 'fail', 'flaky', 'unsupported', 'not_run', 'errored'];
const RUN_STATUSES = ['completed', 'errored', 'invalid', 'cancelled'];

const slug = s => String(s).toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 90) || 'x';
const sha256File = f => crypto.createHash('sha256').update(fs.readFileSync(f)).digest('hex');
const short = v => { const s = typeof v === 'string' ? v : JSON.stringify(v); return s && s.length > 200 ? s.slice(0, 197) + '...' : s; };

/* results.json -> check rows. One row per test (t:<name>) and one per coverage gap (cap:<test>:<capability>). */
function checksFromResults(res) {
  const rows = [], seen = new Set(), dupes = [];
  // ids must be stable: two tests whose names give the same id are reported as a collision (the report becomes invalid),
  // never renamed by the order they ran in, so one test's pass can't stand in for another's
  const add = (id, status, detail) => { if (seen.has(id)) { dupes.push(id); return; } seen.add(id); rows.push({ id, status, detail: detail || '' }); };
  for (const t of (res && res.tests) || []) {
    const bad = (t.checks || []).filter(c => !c.ok);
    const status = t.status === 'fail' ? 'fail' : t.status === 'flaky' ? 'flaky' : t.status === 'pass' ? 'pass' : 'errored';
    // a test with zero checks proved nothing: it did not run, whatever its label says
    const st = (t.checks || []).length === 0 && status === 'pass' ? 'not_run' : status;
    add(t.id && /^u:[a-z0-9][a-z0-9-]{0,79}$/.test(t.id) ? t.id : 't:' + slug(t.name), st, bad.length ? bad.map(c => `${c.what}: expected ${short(c.expected)}, got ${short(c.actual)}`).join('; ')
      : st === 'not_run' ? 'test recorded no checks' : t.id ? (t.checks || []).map(c => c.what).join('; ').slice(0, 300) : (t.checks || []).length + ' checks');
  }
  for (const c of (res && res.coverage) || []) {
    if (c.status === 'unsupported') add('cap:' + slug(c.test) + ':' + slug(c.cap), 'unsupported', c.why);
    else if (c.status === 'unimplemented') add('cap:' + slug(c.test) + ':' + slug(c.cap), 'not_run', 'not tested yet: ' + (c.why || ''));
  }
  rows.dupes = [...new Set(dupes)];
  return rows;
}

/* A profile is markdown. Front matter gives profile_version; each line "- `id` (measured) text" under "## Checks" is a
   check the report must contain. "(review)" lines are questions for the AI reviewer and are not runner checks. */
function loadProfile(file) {
  const txt = fs.readFileSync(file, 'utf8');
  const fm = txt.match(/^---\n([\s\S]*?)\n---/), ver = fm && (fm[1].match(/^profile_version:\s*(\S+)/m) || [])[1];
  if (!ver) throw new Error(`${file}: no profile_version in front matter`);
  const sec = txt.split(/^## /m).find(s => /^Checks\b/.test(s)) || '';
  const items = [];
  for (const line of sec.split('\n').slice(1)) {   // one line at a time: a line can never swallow the next one
    if (!/^\s*[-*] /.test(line)) continue;
    const m = line.match(/^- `([^`\s]+)` \((measured|review)\)[ \t]+(\S.*)$/);
    if (!m) throw new Error(`${file}: malformed check line (want "- \`id\` (measured|review) text"): ${line.trim().slice(0, 120)}`);
    items.push({ id: m[1], kind: m[2], text: m[3].trim() });
  }
  // r:<question> and ai:<slug> are the AI reviewer's fingerprints; Kody's decisions are keyed by fingerprint, so a measured id never uses them
  const clash = items.filter(i => i.kind === 'measured' && /^(r|ai):/.test(i.id)).map(i => i.id);
  if (clash.length) throw new Error(`${file}: measured check ids cannot start with r: or ai: (AI fingerprints): ${clash.join(', ')}`);
  const dup = items.map(i => i.id).filter((id, i, a) => a.indexOf(id) !== i);
  if (dup.length) throw new Error(`${file}: check id listed twice: ${dup.join(', ')}`);
  return { file, version: ver, measured: items.filter(i => i.kind === 'measured'), review: items.filter(i => i.kind === 'review') };
}

/* Merge runner rows with the profiles: profile ids the runner did not produce become not_run. */
function mergeProfiles(rows, profiles) {
  const out = rows.slice(), have = new Set(rows.map(r => r.id));
  for (const p of profiles) for (const m of p.measured) if (!have.has(m.id)) { have.add(m.id); out.push({ id: m.id, status: 'not_run', detail: `in ${path.basename(p.file)}, no runner check produced it: ${m.text}` }); }
  return out;
}

/* "universal@1+burger_blaster@1": runs only compare within one profile version. */
function profileVersion(profiles) { return profiles.map(p => path.basename(p.file, '.md') + '@' + p.version).join('+'); }
/* --expect-pin: the run must match EVERY field the pin recorded (not just the build bytes): a quick-lane run or another
   runner/adapter/profile under a full-lane pin is a different playtest. Returns null when equal, else what differs. */
const PIN_KEYS = ['game', 'commit_sha', 'build_path', 'build_sha256', 'runner_sha', 'adapter_sha256', 'profile_version', 'config'];
function pinMismatch(expected, actual) {
  if (!expected || typeof expected !== 'object') return 'the expected pin is not a JSON object';
  // key order inside objects does not matter, array order does; a missing key never equals anything (not even null)
  const canon = v => Array.isArray(v) ? v.map(canon) : v && typeof v === 'object' ? Object.fromEntries(Object.keys(v).sort().map(k => [k, canon(v[k])])) : v;
  const diff = PIN_KEYS.filter(k => expected[k] === undefined || actual[k] === undefined || JSON.stringify(canon(expected[k])) !== JSON.stringify(canon(actual[k])));
  return diff.length ? 'this run does not match the pin (' + diff.join(', ') + ')' : null;
}

/* Same rule as studio_playtest_summary(). */
function outcome(status, checks) {
  const n = s => checks.filter(c => c.status === s).length;
  const ran = n('pass') + n('fail') + n('flaky');
  if (status !== 'completed' || ran === 0) return 'did_not_run';
  if (n('fail') > 0 || n('errored') > 0) return 'failures';
  if (n('not_run') > 0) return 'incomplete';
  return 'no_failures';
}

/* Problems that studio_playtest_runs would refuse, checked before anything is posted. */
function validate(rep) {
  const p = [], hex = (v, n) => typeof v === 'string' && new RegExp(`^[0-9a-f]{${n}}$`).test(v);
  if (!/^[a-z0-9_]{2,40}$/.test(rep.game || '')) p.push('game id');
  if (!hex(rep.commit_sha, 40)) p.push('commit_sha must be 40 hex');
  if (!hex(rep.build_sha256, 64)) p.push('build_sha256 must be 64 hex');
  if (!rep.build_path || !/^[A-Za-z0-9_./-]+$/.test(rep.build_path) || /\.\./.test(rep.build_path)) p.push('build_path');
  if (!hex(rep.runner_sha, 40)) p.push('runner_sha must be 40 hex');
  if (!rep.profile_version) p.push('profile_version');
  for (const k of ['set', 'viewport', 'cpu_slowdown']) if (!rep.config || !(k in rep.config)) p.push('config.' + k);
  if (!RUN_STATUSES.includes(rep.status)) p.push('status');
  if (!Array.isArray(rep.checks)) p.push('checks must be a list');
  else {
    if (rep.status === 'completed' && !rep.checks.length) p.push('completed with no checks');
    const ids = rep.checks.map(c => c && c.id);
    if (ids.some(i => !i)) p.push('a check has no id');
    if (new Set(ids).size !== ids.length) p.push('check ids repeat');
    if (rep.checks.some(c => !STATUSES.includes(c && c.status))) p.push('unknown check status');
  }
  return p;
}

/* Build the report. pin = {commit_sha, dirty (why the tree can't be pinned, or null), build_path, sha_before, played, sha_after,
   served (hashes of the bytes the browser got for build_path), other_pages, expected_sha, mismatch (pinMismatch text or null), runner_sha, adapter_sha256}.
   crash = an error from the runner itself (results.json missing or unreadable). */
function buildReport({ app, lane, res, pin, profiles, config, crash }) {
  let status = 'completed', detail = null;
  const why = [];
  if (pin.dirty) why.push(pin.dirty);
  if (pin.mismatch) why.push(pin.mismatch);
  if (pin.expected_sha && pin.expected_sha !== pin.sha_before) why.push(`build changed: expected ${pin.expected_sha.slice(0, 12)}, found ${String(pin.sha_before).slice(0, 12)}`);
  if (pin.played && !pin.sha_after) why.push('build hash after the run is missing');
  if (pin.sha_after && pin.sha_after !== pin.sha_before) why.push('build changed during the run');
  if (pin.played && pin.served !== undefined) {   // the page the browser actually got must be the pinned bytes, and nothing else
    const got = pin.served || [];
    if (!got.length) why.push(`${pin.build_path} was never served to the browser`);
    else if (got.some(h => h !== pin.sha_before)) why.push(`the browser got different bytes for ${pin.build_path}`);
    if (pin.other_pages && pin.other_pages.length) why.push('other game pages were served: ' + pin.other_pages.slice(0, 5).join(', '));
  }
  if (res && (!Array.isArray(res.tests) || (res.coverage !== undefined && !Array.isArray(res.coverage)))) { crash = crash || 'results.json has the wrong shape'; res = null; }
  if (why.length) { status = 'invalid'; detail = why.join('; '); }
  else if (crash || !res) { status = 'errored'; detail = 'the test runner broke: ' + String(crash || 'no results.json').split('\n')[0].slice(0, 300); }
  const rows = res ? checksFromResults(res) : [];
  if (rows.dupes && rows.dupes.length) { status = 'invalid'; detail = [detail, 'two runner tests share an id: ' + rows.dupes.join(', ')].filter(Boolean).join('; '); }
  const checks = mergeProfiles(rows, profiles);
  const rep = {
    schema: 'spitz-playtest/1', game: app.id, name: app.name, lane, status, detail,
    commit_sha: pin.commit_sha, build_path: pin.build_path, build_sha256: pin.sha_before,
    runner_sha: pin.runner_sha, adapter_sha256: pin.adapter_sha256,
    profile_version: profileVersion(profiles),
    config, checks, review_questions: profiles.flatMap(p => p.review.map(r => ({ id: r.id, text: r.text }))),
    evidence: res ? res.tests.flatMap(t => Array.isArray(t && t.shots) ? t.shots : []).map(f => ({ kind: 'screenshot', file: `qa-out/${app.id}/${f}` })) : [],
    generated_at: new Date().toISOString()
  };
  const problems = validate(rep);
  if (problems.length && rep.status === 'completed') { rep.status = 'invalid'; rep.detail = 'report incomplete: ' + problems.join(', '); }
  rep.outcome = outcome(rep.status, rep.checks);
  return rep;
}

module.exports = { STATUSES, slug, sha256File, checksFromResults, loadProfile, mergeProfiles, profileVersion, PIN_KEYS, pinMismatch, outcome, validate, buildReport };
