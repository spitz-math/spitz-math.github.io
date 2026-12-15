/* Unit tests for lib/playtest.js (no browser).  node tools/qa/lib/playtest.test.js   Exit 0 only if all pass. */
const P = require('./playtest'), fs = require('fs'), os = require('os'), path = require('path');
let n = 0, bad = 0;
const t = (name, ok, got) => { n++; if (!ok) { bad++; console.log('FAIL ' + name + (got !== undefined ? '  got ' + JSON.stringify(got) : '')); } else console.log('PASS ' + name); };
const H40 = 'a'.repeat(40), H64 = 'c'.repeat(64);
const app = { id: 'burger_blaster', name: 'Burger Blaster' };
const pin = (o = {}) => ({ commit_sha: H40, build_path: 'games/burger_blaster.html', sha_before: H64, sha_after: H64, runner_sha: H40, adapter_sha256: H64, dirty: null, ...o });
const cfg = { set: 'mult', viewport: '1366x620', cpu_slowdown: 1, lane: 'quick', seed: null };
const test = (name, status, checks = [{ ok: true }]) => ({ name, status, checks, shots: [] });
const res = (tests, coverage = []) => ({ tests, coverage });
const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'pt-'));
const prof = (name, body) => { const f = path.join(dir, name + '.md'); fs.writeFileSync(f, body); return P.loadProfile(f); };
const uni = prof('universal', '---\nprofile_version: 3\n---\n# x\n## Checks\n- `t:baseline` (measured) base\n- `u:fps` (measured) fps\n- `r:look` (review) looks ok?\n## Other\n- `t:ignored` (measured) not in Checks\n');
const R = (o) => P.buildReport({ app, lane: 'quick', res: o.res, pin: pin(o.pin), profiles: o.profiles || [uni], config: o.config || cfg, crash: o.crash });

t('profile: version, measured and review lines from ## Checks only', uni.version === '3' && uni.measured.map(m => m.id).join() === 't:baseline,u:fps' && uni.review.length === 1, uni);
let threw = null; try { prof('bad', '# no front matter\n## Checks\n'); } catch (e) { threw = e.message; } t('profile without profile_version is refused', /profile_version/.test(threw || ''));
threw = null; try { prof('dup', '---\nprofile_version: 1\n---\n## Checks\n- `a` (measured) x\n- `a` (measured) y\n'); } catch (e) { threw = e.message; } t('profile listing an id twice is refused', /twice/.test(threw || ''));

let r = R({ res: res([test('Baseline', 'pass')]) });
t('a profile check the runner never produced is not_run, and the run is incomplete, not no_failures', r.checks.find(c => c.id === 'u:fps').status === 'not_run' && r.outcome === 'incomplete', r.outcome);
r = R({ res: res([test('Baseline', 'pass')]), profiles: [prof('p2', '---\nprofile_version: 1\n---\n## Checks\n- `t:baseline` (measured) b\n')] });
t('every measured check ran and passed = no_failures', r.status === 'completed' && r.outcome === 'no_failures', r);
r = R({ res: res([]), profiles: [prof('p3', '---\nprofile_version: 1\n---\n## Checks\n')] });
t('completed with zero checks = invalid, did_not_run', r.status === 'invalid' && r.outcome === 'did_not_run', [r.status, r.outcome]);
r = R({ res: res([test('Baseline', 'pass', [])]) });
t('a "pass" test with no checks becomes not_run (it proved nothing)', r.checks.find(c => c.id === 't:baseline').status === 'not_run' && r.outcome === 'did_not_run', r.outcome);
r = R({ res: res([test('Baseline', 'fail', [{ ok: false, what: 'hp reset', expected: 5, actual: 1 }])]) });
t('a failing test = failures, and the detail reads like a sentence', r.outcome === 'failures' && /hp reset: expected 5, got 1/.test(r.checks[0].detail), r.checks[0]);
r = R({ res: res([test('Baseline', 'flaky')]) });
t('flaky stays flaky, never pass', r.checks[0].status === 'flaky');
r = R({ res: res([test('Baseline', 'pass')], [{ test: 'Baseline', cap: 'movement', status: 'unsupported', why: 'no movement' }, { test: 'Baseline', cap: 'question', status: 'unimplemented', why: 'none' }]) });
t('coverage gaps: unsupported stays unsupported, unimplemented becomes not_run', r.checks.find(c => c.id === 'cap:baseline:movement').status === 'unsupported' && r.checks.find(c => c.id === 'cap:baseline:question').status === 'not_run');
r = R({ res: res([test('Same name', 'pass'), test('Same name', 'fail', [{ ok: false }])]) });
t('two tests whose names give the same id = invalid (never renamed by run order)', r.status === 'invalid' && /share an id: t:same-name/.test(r.detail) && r.outcome === 'did_not_run', r.detail);
r = R({ res: res([test('A+B', 'pass'), test('A B', 'pass')]) });
t('lossy slugs that collide (A+B vs A B) = invalid', r.status === 'invalid', r.status);
threw = null; try { prof('swallow', '---\nprofile_version: 1\n---\n## Checks\n- `a` (measured)\n- `b` (measured) real\n'); } catch (e) { threw = e.message; }
t('a check line with no text is refused (it can not swallow the next line)', /malformed check line/.test(threw || ''), threw);
threw = null; try { prof('typo', '---\nprofile_version: 1\n---\n## Checks\n- `a` (measurd) typo\n'); } catch (e) { threw = e.message; }
t('a malformed check line is refused, not skipped', /malformed/.test(threw || ''));
threw = null; try { prof('clash', '---\nprofile_version: 1\n---\n## Checks\n- `r:king` (measured) looks like an AI fingerprint\n'); } catch (e) { threw = e.message; }
t('a measured id that looks like an AI fingerprint (r: / ai:) is refused', /cannot start with r: or ai:/.test(threw || ''), threw);
r = R({ res: res([test('Baseline', 'pass')]), pin: { played: true, sha_after: null } });
t('played but no hash after the run = invalid', r.status === 'invalid' && /after the run is missing/.test(r.detail));
r = R({ res: res([test('Baseline', 'pass')]), pin: { played: true, served: ['d'.repeat(64)] } });
t('the browser got different bytes than the pinned build = invalid', r.status === 'invalid' && /different bytes/.test(r.detail));
r = R({ res: res([test('Baseline', 'pass')]), pin: { played: true, served: [] } });
t('the pinned build was never served = invalid', r.status === 'invalid' && /never served/.test(r.detail));
r = R({ res: res([test('Baseline', 'pass')]), pin: { played: true, served: [H64], other_pages: ['games/_bb_v40.html'] } });
t('another game page was served = invalid', r.status === 'invalid' && /other game pages/.test(r.detail));
r = R({ res: res([test('Baseline', 'pass')]), pin: { played: true, served: [H64], other_pages: [] } });
t('played, served bytes match the pin = completed', r.status === 'completed', r.detail);
r = R({ res: { tests: {} } });
t('results.json with the wrong shape = errored, no throw', r.status === 'errored' && /wrong shape/.test(r.detail), r.detail);
r = R({ res: null, crash: 'Error: browser failed to start' });
t('runner crash = errored, did_not_run, reason kept', r.status === 'errored' && r.outcome === 'did_not_run' && /browser failed/.test(r.detail), r);
r = R({ res: res([test('Baseline', 'pass')]), pin: { dirty: 'uncommitted changes in games/burger_blaster.html' } });
t('a dirty tree = invalid, did_not_run, even with passes', r.status === 'invalid' && r.outcome === 'did_not_run' && /uncommitted/.test(r.detail));
r = R({ res: res([test('Baseline', 'pass')]), pin: { expected_sha: 'd'.repeat(64) } });
t('a build that is not the pinned one = invalid "build changed"', r.status === 'invalid' && /build changed/.test(r.detail));
r = R({ res: res([test('Baseline', 'pass')]), pin: { sha_after: 'e'.repeat(64) } });
t('the build changing during the run = invalid', r.status === 'invalid' && /during the run/.test(r.detail));
r = R({ res: res([test('Baseline', 'pass')]), pin: { runner_sha: 'unknown' } });
t('a missing pin (runner sha) = invalid, never completed', r.status === 'invalid' && /runner_sha/.test(r.detail), r.detail);
r = R({ res: res([test('Baseline', 'pass')]), config: { set: 'mult', viewport: '1366x620' } });
t('config without cpu_slowdown = invalid', r.status === 'invalid' && /cpu_slowdown/.test(r.detail));
r = R({ res: res([test('Baseline', 'pass')]) });
t('report pins commit, build path and hash, runner, adapter and both profile versions', r.commit_sha === H40 && r.build_sha256 === H64 && r.adapter_sha256 === H64 && r.profile_version === 'universal@3');
t('review questions are carried for the reviewer, never as checks', r.review_questions.length === 1 && !r.checks.some(c => c.id === 'r:look'));
t('outcome matches the database rule', P.outcome('completed', [{ status: 'errored' }, { status: 'pass' }]) === 'failures' && P.outcome('completed', [{ status: 'unsupported' }]) === 'did_not_run'
  && P.outcome('cancelled', [{ status: 'pass' }]) === 'did_not_run' && P.outcome('completed', [{ status: 'flaky' }]) === 'no_failures');
t('validate catches an unknown status', P.validate({ ...R({ res: res([test('B', 'pass')]) }), checks: [{ id: 'x', status: 'ok' }] }).includes('unknown check status'));
fs.rmSync(dir, { recursive: true, force: true });
// --expect-pin (ChatGPT review round 1, PR 403): every pinned field must match, not just the build bytes
const PIN = { game: 'g', commit_sha: 'a'.repeat(40), build_path: 'games/g.html', build_sha256: 'b'.repeat(64), runner_sha: 'c'.repeat(40), adapter_sha256: 'd'.repeat(64), profile_version: 'universal@1', config: { lane: 'full', viewport: '1366x620+1920x1080' } };
t('pinMismatch: the same pin matches', P.pinMismatch(PIN, { ...PIN, name: 'extra fields are fine' }) === null);
t('pinMismatch: a quick-lane run under a full-lane pin does not', /config/.test(P.pinMismatch(PIN, { ...PIN, config: { lane: 'quick', viewport: '1366x620' } }) || ''));
t('pinMismatch: another runner or profile does not', /runner_sha, adapter_sha256, profile_version/.test(P.pinMismatch(PIN, { ...PIN, runner_sha: 'x', adapter_sha256: 'y', profile_version: 'z' }) || ''));
t('pinMismatch: no pin file is a mismatch', !!P.pinMismatch(null, PIN));
r = R({ res: res([test('Baseline', 'pass')]), pin: { mismatch: 'this run does not match the pin (config)' } });
t('a pin mismatch makes the run invalid, never a pass', r.status === 'invalid' && r.outcome === 'did_not_run' && /config/.test(r.detail), r);

t('pinMismatch: config key order does not matter', P.pinMismatch(PIN, { ...PIN, config: { viewport: '1366x620+1920x1080', lane: 'full' } }) === null);
t('pinMismatch: a missing field never matches', /runner_sha/.test(P.pinMismatch({ ...PIN, runner_sha: undefined }, { ...PIN, runner_sha: undefined }) || ''));

{ // a test can answer a profile id (u:...) directly; anything else falls back to t:<name>, so a test can't claim an r:/ai: id
  const rows = P.checksFromResults({ tests: [
    { name: 'frame rate at 6x CPU slowdown', id: 'u:fps-6x-cpu', status: 'fail', checks: [{ what: 'frame rate: 12 fps', ok: false, expected: 'at least 20 fps', actual: 12 }] },
    { name: 'sneaky', id: 'r:end-screen', status: 'pass', checks: [{ what: 'x', ok: true }] },
    { name: 'speed ok', id: 'u:fps2', status: 'pass', checks: [{ what: 'frame rate: 44 fps', ok: true }] }] });
  t('a test with id u:... is reported under that id', rows[0].id === 'u:fps-6x-cpu' && rows[0].status === 'fail', rows);
  t('a test cannot claim an AI fingerprint id', rows[1].id === 't:sneaky', rows);
  t('an id test that passed shows what it measured', rows[2].detail === 'frame rate: 44 fps', rows);
}
console.log(`--- ${bad} failing of ${n}`); process.exit(bad ? 1 : 0);
