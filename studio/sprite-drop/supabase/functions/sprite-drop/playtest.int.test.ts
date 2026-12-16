// Playtest Loop tools over MCP, with an in-memory stand-in for Supabase that follows the rules of
// migrations/20261214000000_playtest_loop_p1.sql (the real rules are tested in studio/reliability/tests/playtest_p1.sql).
// npx -y deno@2 test --allow-net --allow-env --allow-read playtest.int.test.ts
import { assert, assertEquals, assertMatch } from 'jsr:@std/assert@1'
import { handlerFor } from './tools.ts'
import { outcomeOf } from './playtest.ts'

type Row = Record<string, any> // deno-lint-ignore no-explicit-any
const C40 = 'a'.repeat(40), B64 = 'b'.repeat(64), R40 = 'c'.repeat(40)
const PIN = { game: 'burger_blaster', commit_sha: C40, build_path: 'games/burger_blaster.html', build_sha256: B64, runner_sha: R40,
  profile_version: 'universal@1+burger_blaster@1', config: { set: 'mult', viewport: '1366x620', cpu_slowdown: 1, lane: 'full' }, name: 'Burger Blaster' }

function fakeDb() {
  const T: Record<string, Row[]> = {
    studio_tasks: [{ id: 'pt1', job_type: 'playtest', status: 'open' }, { id: 'txt', job_type: 'text', status: 'open' }, { id: 'done', job_type: 'playtest', status: 'done' }],
    studio_playtest_runs: [], studio_playtest_fix_rounds: [], decisions: [{ fingerprint: 't:end-screen', decision: 'ignore', reason: 'fine as is', commit_sha: C40, decided_at: '2026-12-14' }],
  }
  const calls: Row[] = []
  const err = (m: string) => ({ data: null, error: { message: m } })
  const ok = (d: unknown) => ({ data: d, error: null })
  const summary = (r: Row) => {
    const n = (s: string) => r.checks.filter((c: Row) => c.status === s).length
    return { run_id: r.id, outcome: outcomeOf(r.status, r.checks), run_status: r.status, detail: r.status_detail, commit_sha: r.commit_sha,
      ran: n('pass') + n('fail') + n('flaky'), passed: n('pass'), failed: n('fail'), not_run: n('not_run'), errored: n('errored') }
  }
  const claude = (as: unknown) => as === 'claude' || as === 'claude_thread'
  const rpcs: Record<string, (a: Row) => unknown> = {
    studio_playtest_start(a) {
      if (!claude(a.p_as)) return err('Only Claude runs playtests.')
      const t = T.studio_tasks.find((x) => x.id === a.p_task_id); if (!t) return err('No such task')
      if (t.job_type !== 'playtest') return err(`Task ${t.id} is not a playtest task.`)
      if (t.status !== 'open') return err('This playtest was cancelled or is finished.')
      const dup = T.studio_playtest_runs.find((r) => r.game === a.p_game && r.commit_sha === a.p_commit_sha && r.build_sha256 === a.p_build_sha256 &&
        r.profile_version === a.p_profile_version && r.kind === a.p_kind && ['running', 'completed'].includes(r.status))
      if (dup) return ok({ run_id: dup.id, duplicate: true, status: dup.status })
      const r = { id: T.studio_playtest_runs.length + 1, task_id: a.p_task_id, game: a.p_game, kind: a.p_kind, commit_sha: a.p_commit_sha, build_path: a.p_build_path,
        build_sha256: a.p_build_sha256, config: a.p_config, runner_sha: a.p_runner_sha, profile_version: a.p_profile_version, status: 'running', checks: [], evidence: [],
        created_by: a.p_as, started_at: new Date().toISOString() }
      T.studio_playtest_runs.push(r); return ok({ run_id: r.id, duplicate: false, status: 'running' })
    },
    studio_playtest_heartbeat(a) {
      const r = T.studio_playtest_runs.find((x) => x.id === a.p_run_id && x.status === 'running'); if (!r) return err(`Run ${a.p_run_id} is not running.`)
      r.heartbeat_at = 'now'; return ok(null)
    },
    studio_playtest_finish(a) {
      const r = T.studio_playtest_runs.find((x) => x.id === a.p_run_id && x.status === 'running')
      if (!r) return err(`Run ${a.p_run_id} is not running (already finished, stalled or cancelled).`)
      if (a.p_status === 'completed' && !a.p_checks.length) return err('violates check constraint')
      Object.assign(r, { status: a.p_status, checks: a.p_checks, evidence: a.p_evidence, status_detail: a.p_detail })
      return ok(summary(r))
    },
    studio_playtest_summary(a) { const r = T.studio_playtest_runs.find((x) => x.id === a.p_run_id); return r ? ok(summary(r)) : err('No such run') },
    studio_playtest_current_decisions() { return ok(T.decisions) },
    studio_playtest_save_review(a) {
      if (!claude(a.p_as)) return err('Only Claude saves a playtest review.')
      const r = T.studio_playtest_runs.find((x) => x.id === a.p_run_id); if (!r) return err('No such run')
      if (r.status !== 'completed') return err(`Run ${r.id} did not complete (${r.status}), so it has no AI review.`)
      if (r.review) return err(`Run ${r.id} already has its review.`)
      r.review = a.p_review; return ok({ run_id: r.id, findings: a.p_review.findings.length, state: a.p_review.state })
    },
    studio_playtest_record_fix_pr(a) {
      if (!claude(a.p_as)) return err('Only Claude records a fix PR.')
      const f = T.studio_playtest_fix_rounds.find((x) => x.task_id === a.p_task_id && x.round === a.p_round)
      if (!f) return err(`No fix round ${a.p_round} on this playtest.`)
      if (f.pr_url) return err(`Round ${a.p_round} already has its PR.`)
      Object.assign(f, { pr_url: a.p_pr_url, test_copy: a.p_test_copy, branch: 'claude/task-' + String(a.p_task_id).slice(0, 8) })
      return ok({ round: f.round, branch: f.branch, pr_url: f.pr_url, test_copy: f.test_copy })
    },
    studio_playtest_review_budget() { return ok({ spent_usd: 12.5, limit_usd: 15, ok: false }) },
  }
  const query = (t: string) => {
    let rows = [...(T[t] ?? [])]
    const q: Row = {
      select: () => q, eq: (k: string, v: unknown) => (rows = rows.filter((r) => r[k] === v), q),
      order: () => q, limit: (n: number) => (rows = rows.slice(0, n), q),
      maybeSingle: () => Promise.resolve({ data: rows[0] ? structuredClone(rows[0]) : null, error: null }),
      then: (res: (v: unknown) => unknown) => res({ data: structuredClone(rows), error: null }),
    }
    return q
  }
  // Fake private storage: files[bucket/path] = bytes. An upload link is only handed out; the test "uploads" by writing files directly.
  const files: Record<string, Uint8Array> = {}
  let listFail = false
  const bucket = (b: string) => ({
    createSignedUploadUrl: (path: string) => Promise.resolve(files[b + '/' + path] ? err('The resource already exists') : ok({ signedUrl: `https://sb.test/storage/v1/object/upload/sign/${b}/${path}?token=t`, path })),
    list: (folder: string, o: { limit: number; offset?: number }) => Promise.resolve(listFail ? err('storage is down') : ok(Object.keys(files).filter((k) => k.startsWith(b + '/' + folder + '/')).sort()
      .slice(o.offset ?? 0, (o.offset ?? 0) + o.limit).map((k) => ({ name: k.split('/').pop() })))),
    download: (path: string) => Promise.resolve(files[b + '/' + path] ? ok(new Blob([files[b + '/' + path] as BlobPart])) : err('Object not found')),
    createSignedUrl: (path: string, secs: number) => Promise.resolve(ok({ signedUrl: `https://sb.test/storage/v1/object/sign/${b}/${path}?token=d&s=${secs}` })),
  })
  const db = {
    from: (t: string) => query(t), storage: { from: (b: string) => bucket(b) },
    rpc: (fn: string, a: Row = {}) => { calls.push({ fn, ...a }); return Promise.resolve(rpcs[fn] ? rpcs[fn](a) : err('no rpc ' + fn)) },
  }
  return { db, T, calls, files, failList: () => { listFail = true } }
}

async function call(h: { fetch: (r: Request) => Promise<Response> }, name: string, args: Row) {
  const headers = { 'content-type': 'application/json', accept: 'application/json, text/event-stream', 'mcp-protocol-version': '2025-06-18' }
  const res = await h.fetch(new Request('http://x/sprite-drop', { method: 'POST', headers, body: JSON.stringify({ jsonrpc: '2.0', id: 1, method: 'tools/call', params: { name, arguments: args } }) }))
  const body = await res.text()
  const json = body.startsWith('{') ? JSON.parse(body) : JSON.parse(body.split('\n').find((l) => l.startsWith('data:'))!.slice(5))
  if (json.error) throw new Error(JSON.stringify(json.error))
  return json.result as { isError?: boolean; content: { type: string; text?: string }[] }
}
const out = (r: { isError?: boolean; content: { text?: string }[] }) => { assert(!r.isError, r.content[0].text); return JSON.parse(r.content[0].text!) }
const fails = (r: { isError?: boolean; content: { text?: string }[] }, re: RegExp) => { assert(r.isError, 'expected an error, got ' + r.content[0].text); assertMatch(r.content[0].text!, re) }

Deno.test('the playtest tools are listed; none can decide, and the read tools are read-only', async () => {
  const { db } = fakeDb(); const h = handlerFor(db as never, 'user-1')
  const headers = { 'content-type': 'application/json', accept: 'application/json, text/event-stream', 'mcp-protocol-version': '2025-06-18' }
  const res = await h.fetch(new Request('http://x/sprite-drop', { method: 'POST', headers, body: JSON.stringify({ jsonrpc: '2.0', id: 1, method: 'tools/list', params: {} }) }))
  const body = await res.text(); const json = body.startsWith('{') ? JSON.parse(body) : JSON.parse(body.split('\n').find((l) => l.startsWith('data:'))!.slice(5))
  const tools = json.result.tools as Row[], names = tools.map((t) => t.name)
  for (const n of ['start_playtest_run', 'playtest_heartbeat', 'finish_playtest_run', 'save_playtest_review', 'get_playtest_run', 'get_playtest_decisions', 'get_playtest_fix_rounds', 'record_playtest_fix_pr', 'playtest_review_budget', 'playtest_upload_links', 'playtest_files']) assert(names.includes(n), n)
  assert(!names.some((n) => /send_fixes|merge|deploy/.test(n)), 'Send fixes stays on Kody\'s page; nothing merges or deploys')
  assert(!names.some((n) => /decide|approve/.test(n) && /playtest/.test(n)), 'no playtest tool decides')
  for (const n of ['get_playtest_run', 'get_playtest_decisions', 'get_playtest_fix_rounds', 'playtest_review_budget', 'playtest_files']) assertEquals(tools.find((t) => t.name === n)!.annotations?.readOnlyHint, true)
  const ct = tools.find((t) => t.name === 'create_task')!
  assert(JSON.stringify(ct.inputSchema).includes('playtest'), 'create_task offers job_type playtest')
})

Deno.test('a full run: start pinned, heartbeat, finish with every check as it is, summary counts only checks that ran', async () => {
  const { db, T, calls } = fakeDb(); const h = handlerFor(db as never, 'user-1')
  const s = out(await call(h, 'start_playtest_run', { task_id: 'pt1', kind: 'baseline', pin: JSON.stringify(PIN), as: 'claude' }))
  assertEquals(s.duplicate, false); assertMatch(s.next, /--expect-pin/)
  const st = calls.find((c) => c.fn === 'studio_playtest_start')!
  assertEquals([st.p_commit_sha, st.p_build_sha256, st.p_runner_sha, st.p_profile_version], [C40, B64, R40, PIN.profile_version])
  out(await call(h, 'playtest_heartbeat', { run_id: s.run_id, as: 'claude' }))
  const checks = [{ id: 't:baseline', status: 'pass' }, { id: 'u:fps-6x-cpu', status: 'not_run', detail: 'not wired yet' }, { id: 't:end', status: 'flaky' }]
  const f = out(await call(h, 'finish_playtest_run', { run_id: s.run_id, status: 'completed', checks, evidence: [{ kind: 'screenshot', asset_id: 'a1', label: 'start' }], as: 'claude' }))
  assertEquals(f.summary.outcome, 'incomplete'); assertEquals(f.summary.ran, 2); assertMatch(f.summary.headline, /did not run/)
  assertEquals(T.studio_playtest_runs[0].checks.map((c: Row) => c.status), ['pass', 'not_run', 'flaky'])
  assertMatch(f.next, /create_task/)
  const g = out(await call(h, 'get_playtest_run', { task_id: 'pt1' }))
  assertEquals(g.runs[0].summary.outcome, 'incomplete'); assertEquals(g.runs[0].evidence[0].asset_id, 'a1')
})

Deno.test('a second start on the same build returns the existing run instead of playing twice', async () => {
  const { db, T } = fakeDb(); const h = handlerFor(db as never, 'user-1')
  const a = out(await call(h, 'start_playtest_run', { task_id: 'pt1', kind: 'baseline', pin: PIN, as: 'claude' }))
  const b = out(await call(h, 'start_playtest_run', { task_id: 'pt1', kind: 'baseline', pin: PIN, as: 'claude_thread' }))
  assertEquals(b.duplicate, true); assertEquals(b.run_id, a.run_id); assertMatch(b.next, /Do not play it again/)
  assertEquals(T.studio_playtest_runs.length, 1)
})

Deno.test('a run that did not complete is never a pass and says not to request the review', async () => {
  const { db } = fakeDb(); const h = handlerFor(db as never, 'user-1')
  const s = out(await call(h, 'start_playtest_run', { task_id: 'pt1', kind: 'baseline', pin: PIN, as: 'claude' }))
  fails(await call(h, 'finish_playtest_run', { run_id: s.run_id, status: 'invalid', checks: [], as: 'claude' }), /Say why/)
  const f = out(await call(h, 'finish_playtest_run', { run_id: s.run_id, status: 'invalid', checks: [{ id: 't:x', status: 'pass' }], detail: 'build changed during the run', as: 'claude' }))
  assertEquals(f.summary.outcome, 'did_not_run'); assertMatch(f.next, /Do NOT request the AI review/)
  fails(await call(h, 'finish_playtest_run', { run_id: s.run_id, status: 'completed', checks: [{ id: 't:x', status: 'pass' }], as: 'claude' }), /not running/)
})

Deno.test('bad input is refused before the database: no checks, repeated ids, unknown status, bad pin, wrong task', async () => {
  const { db, calls } = fakeDb(); const h = handlerFor(db as never, 'user-1')
  const s = out(await call(h, 'start_playtest_run', { task_id: 'pt1', kind: 'baseline', pin: PIN, as: 'claude' }))
  fails(await call(h, 'finish_playtest_run', { run_id: s.run_id, status: 'completed', checks: [], as: 'claude' }), /needs its checks/)
  fails(await call(h, 'finish_playtest_run', { run_id: s.run_id, status: 'completed', checks: [{ id: 'a', status: 'pass' }, { id: 'a', status: 'fail' }], as: 'claude' }), /share an id/)
  const bad = await call(h, 'finish_playtest_run', { run_id: s.run_id, status: 'completed', checks: [{ id: 'a', status: 'passed' }], as: 'claude' })
  assert(bad.isError)
  assert((await call(h, 'start_playtest_run', { task_id: 'pt1', kind: 'baseline', pin: { ...PIN, commit_sha: 'main' }, as: 'claude' })).isError)
  assert((await call(h, 'start_playtest_run', { task_id: 'pt1', kind: 'baseline', pin: { ...PIN, build_path: '../x.html' }, as: 'claude' })).isError)
  assert((await call(h, 'start_playtest_run', { task_id: 'pt1', kind: 'baseline', pin: { ...PIN, config: { set: 'mult' } }, as: 'claude' })).isError)
  assert((await call(h, 'start_playtest_run', { task_id: 'pt1', kind: 'baseline', pin: PIN })).isError, 'as is required')
  fails(await call(h, 'start_playtest_run', { task_id: 'txt', kind: 'baseline', pin: PIN, as: 'claude' }), /not a playtest task/)
  fails(await call(h, 'start_playtest_run', { task_id: 'done', kind: 'baseline', pin: PIN, as: 'claude' }), /cancelled or is finished/)
  assertEquals(calls.filter((c) => c.fn === 'studio_playtest_finish').length, 0)
})

Deno.test('decisions are readable, not writable', async () => {
  const { db, calls } = fakeDb(); const h = handlerFor(db as never, 'user-1')
  const d = out(await call(h, 'get_playtest_decisions', { game: 'burger_blaster' }))
  assertEquals(d.decisions[0].decision, 'ignore')
  assert(!calls.some((c) => c.fn === 'studio_playtest_decide'))
})

Deno.test('outcomeOf matches the database rule', () => {
  assertEquals(outcomeOf('errored', [{ status: 'pass' }]), 'did_not_run')
  assertEquals(outcomeOf('completed', [{ status: 'not_run' }, { status: 'unsupported' }]), 'did_not_run')
  assertEquals(outcomeOf('completed', [{ status: 'pass' }, { status: 'errored' }]), 'failures')
  assertEquals(outcomeOf('completed', [{ status: 'pass' }, { status: 'not_run' }]), 'incomplete')
  assertEquals(outcomeOf('completed', [{ status: 'pass' }, { status: 'unsupported' }]), 'no_failures')
})

Deno.test('the checked AI review is saved once, only from a passing check, only on a completed run', async () => {
  const { db, T, calls } = fakeDb(); const h = handlerFor(db as never, 'user-1')
  const s = out(await call(h, 'start_playtest_run', { task_id: 'pt1', kind: 'baseline', pin: PIN, as: 'claude' }))
  const finding = { fingerprint: 'r:king-fight-fair', question: 'r:king-fight-fair', verdict: 'concern', severity: 'medium', confidence: 'high', evidence: 'a1', note: 'The King bar covers the score.' }
  fails(await call(h, 'save_playtest_review', { run_id: s.run_id, check: { ok: true, findings: [finding] }, as: 'claude' }), /did not complete/)
  out(await call(h, 'finish_playtest_run', { run_id: s.run_id, status: 'completed', checks: [{ id: 't:baseline', status: 'pass' }], as: 'claude' }))
  assert((await call(h, 'save_playtest_review', { run_id: s.run_id, check: { ok: false, problems: ['x'], findings: [] }, as: 'claude' })).isError, 'a failed check is refused')
  assert((await call(h, 'save_playtest_review', { run_id: s.run_id, as: 'claude' })).isError, 'check or unusable_reason is required')
  assert((await call(h, 'save_playtest_review', { run_id: s.run_id, check: { ok: true, findings: [finding] }, unusable_reason: 'bad twice', as: 'claude' })).isError, 'not both')
  assertEquals(calls.filter((c) => c.fn === 'studio_playtest_save_review').length, 1)
  const r = out(await call(h, 'save_playtest_review', { run_id: s.run_id, check: JSON.stringify({ ok: true, problems: [], findings: [finding] }), subtask_id: '11111111-2222-3333-4444-555555555555', as: 'claude' }))
  assertEquals(r.findings, 1); assertMatch(r.next, /step 9/)
  assertEquals(T.studio_playtest_runs[0].review.format, 'spitz-playtest-review/1'); assertEquals(T.studio_playtest_runs[0].review.state, 'ok')
  fails(await call(h, 'save_playtest_review', { run_id: s.run_id, unusable_reason: 'second try', as: 'claude' }), /already has/)
  const g = out(await call(h, 'get_playtest_run', { run_id: s.run_id }))
  assertEquals(g.runs[0].review.findings[0].fingerprint, 'r:king-fight-fair')
})

Deno.test('P5: Claude reads the fix rounds, records the draft PR once, and sees the review budget', async () => {
  const { db, T, calls } = fakeDb(); const h = handlerFor(db as never, 'user-1')
  const TK = '1e2d3c4b-0000-4000-8000-000000000001'
  T.studio_playtest_fix_rounds.push({ task_id: TK, round: 1, run_id: 1, commit_sha: 'a'.repeat(40), fingerprints: ['t:king'], branch: null, pr_url: null, test_copy: null })
  const g = out(await call(h, 'get_playtest_fix_rounds', { task_id: TK }))
  assertEquals(g.rounds[0].fingerprints, ['t:king']); assertEquals(g.branch, 'claude/task-1e2d3c4b'); assertEquals(g.rounds_left, 1)
  assert((await call(h, 'record_playtest_fix_pr', { task_id: TK, round: 1, pr_url: 'https://github.com/someone/else/pull/1', as: 'claude' })).isError, 'only a spitz-arcade PR link')
  assertEquals(calls.filter((c) => c.fn === 'studio_playtest_record_fix_pr').length, 0)
  const r = out(await call(h, 'record_playtest_fix_pr', { task_id: TK, round: 1, pr_url: 'https://github.com/spitz-math/spitz-math.github.io/pull/500', test_copy: 'downloads/bb/bb_v43_mult.html', as: 'claude' }))
  assertEquals(r.branch, 'claude/task-1e2d3c4b'); assertMatch(r.next, /retest/)
  fails(await call(h, 'record_playtest_fix_pr', { task_id: TK, round: 1, pr_url: 'https://github.com/spitz-math/spitz-math.github.io/pull/500', as: 'claude' }), /already has/)
  const b = out(await call(h, 'playtest_review_budget', {}))
  assertEquals(b.ok, false)
})

Deno.test('evidence off git: upload links only for a readable running/completed run, safe names, one quoted command each', async () => {
  const { db, T, files } = fakeDb(); const h = handlerFor(db as never, 'user-1')
  fails(await call(h, 'playtest_upload_links', { run_id: 9, files: ['a_title.png'], as: 'claude' }), /No playtest run 9/)
  const s = out(await call(h, 'start_playtest_run', { task_id: 'pt1', kind: 'baseline', pin: PIN, as: 'claude' }))
  for (const bad of ['../x.png', 'a/../../b.png', 'Title.png', 'x.html', 'shot.png;rm -rf', "it's.png"])
    fails(await call(h, 'playtest_upload_links', { run_id: s.run_id, files: [bad], as: 'claude' }), /not an evidence file name/)
  fails(await call(h, 'playtest_upload_links', { run_id: s.run_id, files: ['a_title.png', 'a_title.png'], as: 'claude' }), /twice/)
  assert((await call(h, 'playtest_upload_links', { run_id: s.run_id, files: ['a_title.png'] })).isError, 'as is required')
  const u = out(await call(h, 'playtest_upload_links', { run_id: s.run_id, files: ['fishing_chromebook_0_title.png', 'playtest.json'], as: 'claude' }))
  assertEquals(u.files.map((f: Row) => f.ok), [true, true])
  assertEquals(u.files[0].command, "curl -sS --fail -X PUT -H 'Content-Type: image/png' --data-binary @'fishing_chromebook_0_title.png' 'https://sb.test/storage/v1/object/upload/sign/studio-playtest/user-1/run-1/fishing_chromebook_0_title.png?token=t'")
  assertMatch(u.files[1].command, /Content-Type: application\/json/)
  // a stored file is kept, never replaced
  files['studio-playtest/user-1/run-1/playtest.json'] = new TextEncoder().encode('{"ok":1}')
  const again = out(await call(h, 'playtest_upload_links', { run_id: s.run_id, files: ['playtest.json'], as: 'claude' }))
  assertEquals(again.files[0].ok, false); assertMatch(again.files[0].error, /already stored/)
  T.studio_playtest_runs[0].status = 'cancelled'
  fails(await call(h, 'playtest_upload_links', { run_id: s.run_id, files: ['b.png'], as: 'claude' }), /cancelled/)
})

Deno.test('evidence off git: playtest_files lists what arrived with the sha256 of the stored bytes and a 15-minute link', async () => {
  const { db, files } = fakeDb(); const h = handlerFor(db as never, 'user-1')
  const s = out(await call(h, 'start_playtest_run', { task_id: 'pt1', kind: 'baseline', pin: PIN, as: 'claude' }))
  assertEquals(out(await call(h, 'playtest_files', { run_id: s.run_id })).files, [])
  files['studio-playtest/user-1/run-1/playtest.json'] = new TextEncoder().encode('abc')
  files['studio-playtest/user-1/run-1/odd name.png'] = new Uint8Array([1])
  files['studio-playtest/user-2/run-1/other.png'] = new Uint8Array([2])
  const f = out(await call(h, 'playtest_files', { run_id: s.run_id }))
  assertEquals(f.files.length, 1, 'only this owner\'s run folder, only valid names')
  assertEquals(f.files[0].name, 'playtest.json'); assertEquals(f.files[0].size_bytes, 3)
  assertEquals(f.files[0].sha256, 'ba7816bf8f01cfea414140de5dae2223b00361a396177a9cb410ff61f20015ad')
  assertMatch(f.files[0].url, /s=900$/)
})

Deno.test('evidence off git: playtest_files pages through every file and a storage error is an error, not "no evidence"', async () => {
  const { db, files, failList } = fakeDb(); const h = handlerFor(db as never, 'user-1')
  const s = out(await call(h, 'start_playtest_run', { task_id: 'pt1', kind: 'baseline', pin: PIN, as: 'claude' }))
  for (let i = 0; i < 130; i++) files[`studio-playtest/user-1/run-1/a${String(i).padStart(3, '0')}.png`] = new Uint8Array([i])
  files['studio-playtest/user-1/run-1/playtest.json'] = new Uint8Array([1])
  const f = out(await call(h, 'playtest_files', { run_id: s.run_id }))
  assertEquals(f.files.length, 51); assertMatch(f.files[50].error, /over 50/)
  for (let i = 0; i < 1200; i++) files[`studio-playtest/user-1/run-1/Junk ${i}.png`] = new Uint8Array([0])
  const g = out(await call(h, 'playtest_files', { run_id: s.run_id }))
  assertMatch(g.files[g.files.length - 1].error, /over 1,100 objects/)
  failList()
  fails(await call(h, 'playtest_files', { run_id: s.run_id }), /storage is down/)
})
