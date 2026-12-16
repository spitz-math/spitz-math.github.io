// Playtest Loop tools (P3, P5 fix rounds): Claude records a playtest run against Kody's playtest task; anyone can read the result and
// Kody's decisions. The database does the enforcing (migrations/20261214000000_playtest_loop_p1.sql): only Claude
// starts or finishes a run, a run is pinned to an exact commit + built file, a run that did not finish can never read
// as passed (studio_playtest_summary), and only Kody's own spitz.dev sign-in writes a decision. No tool here decides.
// How a run is played and reported: studio/playbook.md "Playtest tasks" (spitz-arcade repo).
import { z } from 'npm:zod@^4.3.6'

// deno-lint-ignore no-explicit-any
export type PtDb = { from: (t: string) => any; rpc: (fn: string, args?: Record<string, unknown>) => any; storage?: { from: (b: string) => any } }

// ---------- Evidence files off git (2026-12-15): screenshots + playtest.json go to a private bucket, not to a git push ----------
// migrations/20261215120000_playtest_evidence_bucket.sql. Folder = <owner id>/run-<run id>/<file name>; the run must be one the caller can read.
export const PT_BUCKET = 'studio-playtest'
export const EVIDENCE_MIME: Record<string, string> = { png: 'image/png', jpg: 'image/jpeg', json: 'application/json' }
export const EVIDENCE_NAME = /^[a-z0-9][a-z0-9_-]{0,79}\.(png|jpg|json)$/
export const MAX_EVIDENCE_FILES = 12
export const evidencePath = (userId: string, runId: number, name: string) => `${userId}/run-${runId}/${name}`
export function evidenceName(name: string): { name: string; mime: string } {
  const n = name.trim()
  const m = EVIDENCE_NAME.exec(n)
  if (!m) throw new Error(`"${name}" is not an evidence file name: lowercase letters, digits, _ and -, ending .png, .jpg or .json (e.g. fishing_chromebook_0_title.png).`)
  return { name: n, mime: EVIDENCE_MIME[m[1]] }
}
const shQuote = (s: string) => "'" + s.replace(/'/g, "'\\''") + "'"
const hex = async (b: Uint8Array) => [...new Uint8Array(await crypto.subtle.digest('SHA-256', b as BufferSource))].map((x) => x.toString(16).padStart(2, '0')).join('')

const pText = (v: unknown) => ({ content: [{ type: 'text' as const, text: typeof v === 'string' ? v : JSON.stringify(v, null, 2) }] })
const pFail = (e: unknown) => ({ isError: true, content: [{ type: 'text' as const, text: e instanceof Error ? e.message : String(e) }] })
const pErr = (e: { message?: string } | null | undefined) => new Error(e?.message || 'Playtest database error')
const PJson = (schema: z.ZodTypeAny) => z.preprocess((v) => { if (typeof v !== 'string') return v; try { return JSON.parse(v) } catch { return v } }, schema)

export const PT_RULE = 'A playtest that did not finish is never shown as passed: only a completed run where at least one check ran and none ' +
  'failed or errored reads "no_failures". Measurements and AI opinions stay apart. Only Kody decides Fix / Ignore / Discuss, in his own sign-in.'
export const CHECK_STATUSES = ['pass', 'fail', 'flaky', 'unsupported', 'not_run', 'errored'] as const
const OUTCOME_WORDS: Record<string, string> = {
  did_not_run: 'Playtest did not run', failures: 'Some checks failed', incomplete: 'Nothing failed, but some checks did not run', no_failures: 'No failures',
}

const AsClaude = z.enum(['claude', 'claude_thread']).describe('"claude" for the automated Claude worker, "claude_thread" for a Claude project thread.')
const RunId = z.number().int().positive().describe('The run id start_playtest_run returned')
const Check = z.object({
  id: z.string().min(1).max(200),
  status: z.enum(CHECK_STATUSES),
  detail: z.string().max(2000).nullish(),
})
const Evidence = z.object({
  kind: z.enum(['screenshot', 'clip', 'results']).describe('What the asset is'),
  asset_id: z.string().min(1).describe('Sprite Drop asset id (drop_asset it on the playtest task first)'),
  label: z.string().max(200).optional().describe('Which test or moment, e.g. the screenshot file name'),
})

/* Same rule as studio_playtest_summary() and tools/qa/lib/playtest.js outcome(). Used to check a report before it is sent. */
export function outcomeOf(status: string, checks: { status: string }[]) {
  const n = (s: string) => checks.filter((c) => c.status === s).length
  if (status !== 'completed' || n('pass') + n('fail') + n('flaky') === 0) return 'did_not_run'
  if (n('fail') > 0 || n('errored') > 0) return 'failures'
  if (n('not_run') > 0) return 'incomplete'
  return 'no_failures'
}

const withWords = (s: Record<string, unknown>): Record<string, unknown> & { headline: string } => ({ ...s, headline: OUTCOME_WORDS[String(s.outcome)] ?? String(s.outcome) })

// deno-lint-ignore no-explicit-any
export function registerPlaytestTools(server: any, db: PtDb, userId?: string) {
  server.registerTool('start_playtest_run', {
    title: 'Start a playtest run (Claude)',
    description: 'Claude only. Record that a playtest run is starting on a playtest task, pinned to the exact build. Take every field from ' +
      '`node tools/qa/run.js <game> --report json --lane full --pin` on the checked-out commit, BEFORE playing. If the same build was already run (or is running) ' +
      'the existing run comes back with duplicate=true: use it, do not play again. Then send playtest_heartbeat at least every 2 minutes while ' +
      'the games play (no heartbeat for 5 minutes = stalled, never passed), and finish_playtest_run at the end. ' + PT_RULE,
    inputSchema: z.object({
      task_id: z.string().min(1).describe('The playtest task (job_type playtest)'),
      kind: z.enum(['baseline', 'retest']).describe('baseline = the build Kody asked about; retest = a fix PR head'),
      pin: PJson(z.object({
        game: z.string().regex(/^[a-z0-9_]{2,40}$/),
        commit_sha: z.string().regex(/^[0-9a-f]{40}$/),
        build_path: z.string().regex(/^[A-Za-z0-9_./-]+$/).refine((p) => !p.includes('..'), 'no ..'),
        build_sha256: z.string().regex(/^[0-9a-f]{64}$/),
        runner_sha: z.string().regex(/^[0-9a-f]{40}$/),
        profile_version: z.string().min(1).max(80),
        config: z.record(z.string(), z.any()).refine((c) => 'set' in c && 'viewport' in c && 'cpu_slowdown' in c, 'config needs set, viewport and cpu_slowdown'),
      }).passthrough()).describe('The JSON playtest_pin.js printed (extra fields are ignored)'),
      as: AsClaude,
    }),
  }, async (a: { task_id: string; kind: string; pin: Record<string, unknown> & { config: Record<string, unknown> }; as: string }) => {
    try {
      const p = a.pin
      const { data, error } = await db.rpc('studio_playtest_start', { p_task_id: a.task_id, p_game: p.game, p_kind: a.kind, p_commit_sha: p.commit_sha,
        p_build_path: p.build_path, p_build_sha256: p.build_sha256, p_config: p.config, p_runner_sha: p.runner_sha, p_profile_version: p.profile_version, p_as: a.as })
      if (error) throw pErr(error)
      return pText({ ...data, next: data?.duplicate
        ? `This build already has run ${data.run_id} (${data.status}). Do not play it again: get_playtest_run reads it.`
        : `Run ${data?.run_id} started. Play with: node tools/qa/run.js ${p.game} --lane full --report json --expect-pin <the pin file from --pin> (in the background; it refuses to play anything but this pin), ` +
          'playtest_heartbeat every 2 minutes, then finish_playtest_run with qa-out/<game>/playtest.json.' })
    } catch (e) { return pFail(e) }
  })

  server.registerTool('playtest_heartbeat', {
    title: 'Playtest heartbeat (Claude)',
    description: 'Claude only. Say the run is still going. Send it at least every 2 minutes while the games play; after 5 minutes without one the run is marked stalled.',
    inputSchema: z.object({ run_id: RunId, as: AsClaude }),
  }, async (a: { run_id: number; as: string }) => {
    try {
      const { error } = await db.rpc('studio_playtest_heartbeat', { p_run_id: a.run_id, p_as: a.as })
      if (error) throw pErr(error)
      return pText({ ok: true, run_id: a.run_id })
    } catch (e) { return pFail(e) }
  })

  server.registerTool('finish_playtest_run', {
    title: 'Finish a playtest run (Claude)',
    description: 'Claude only. Record how the run ended, with every check row from qa-out/<game>/playtest.json (its status and checks as they are: ' +
      'never change a status, never drop a not_run row) and the Sprite Drop asset ids of the evidence. status = the report\'s status: completed, ' +
      'errored, invalid (build changed, hash mismatch...) or cancelled. Returns the summary the card will show. ' + PT_RULE,
    inputSchema: z.object({
      run_id: RunId,
      status: z.enum(['completed', 'errored', 'invalid', 'cancelled']),
      checks: PJson(z.array(Check).max(500)).describe('The report\'s checks list: [{id, status, detail}]'),
      evidence: PJson(z.array(Evidence).max(60)).optional().describe('Screenshots, the clip and results.json as Sprite Drop assets'),
      detail: z.string().max(2000).optional().describe('Why it did not complete (the report\'s detail), or a one-line note'),
      as: AsClaude,
    }),
  }, async (a: { run_id: number; status: string; checks: z.infer<typeof Check>[]; evidence?: z.infer<typeof Evidence>[]; detail?: string; as: string }) => {
    try {
      const ids = a.checks.map((c) => c.id)
      if (new Set(ids).size !== ids.length) throw new Error('Two checks share an id. Send the report\'s checks as they are.')
      if (a.status === 'completed' && !a.checks.length) throw new Error('A completed run needs its checks. If nothing ran, finish it as errored with the reason.')
      if (a.status !== 'completed' && !a.detail) throw new Error(`Say why the run is ${a.status} (detail), so the card can show the reason.`)
      const checks = a.checks.map((c) => ({ id: c.id, status: c.status, ...(c.detail ? { detail: c.detail } : {}) }))
      const { data, error } = await db.rpc('studio_playtest_finish', { p_run_id: a.run_id, p_status: a.status, p_checks: checks,
        p_evidence: a.evidence ?? [], p_detail: a.detail ?? null, p_as: a.as })
      if (error) throw pErr(error)
      const s = withWords(data ?? {})
      return pText({ summary: s, next: s.outcome === 'did_not_run'
        ? 'Do NOT request the AI review: the run did not complete. Post a note on the task with the reason and set_turn spitz.'
        : 'Request the review: node tools/qa/playtest_review.js brief ... then create_task (text, openai_worker) as the playbook says.' })
    } catch (e) { return pFail(e) }
  })

  server.registerTool('save_playtest_review', {
    title: 'Save the checked AI review of a playtest run (Claude)',
    description: 'Claude only, once per completed run. After `node tools/qa/playtest_review.js check` passes (exit 0), save its output here so spitz.dev ' +
      'shows each AI opinion with Fix / Discuss / Ignore, apart from the measurements. If the reviewer failed the format twice, save ' +
      'unusable_reason instead (no findings). Never save findings that did not pass check. ' + PT_RULE,
    inputSchema: z.object({
      run_id: RunId,
      check: PJson(z.object({ ok: z.literal(true), findings: z.array(z.object({
        fingerprint: z.string(), question: z.string().nullable(), verdict: z.enum(['ok', 'concern', 'cannot_tell']),
        severity: z.enum(['none', 'low', 'medium', 'high']), confidence: z.enum(['low', 'medium', 'high']),
        evidence: z.string().nullable(), note: z.string(),
      })).max(30) })).optional().describe('The JSON printed by playtest_review.js check (ok must be true)'),
      unusable_reason: z.string().min(3).max(500).optional().describe('Only when the review was unusable after one retry'),
      subtask_id: z.string().regex(/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/).optional().describe('The review subtask id'),
      as: AsClaude,
    }).refine((v) => !!v.check !== !!v.unusable_reason, 'Give check (a passing check result) or unusable_reason, not both'),
  }, async (a: { run_id: number; check?: { ok: true; findings: Record<string, unknown>[] }; unusable_reason?: string; subtask_id?: string; as: string }) => {
    try {
      const review = { format: 'spitz-playtest-review/1', state: a.check ? 'ok' : 'unusable', findings: a.check ? a.check.findings : [],
        ...(a.unusable_reason ? { reason: a.unusable_reason } : {}), ...(a.subtask_id ? { subtask_id: a.subtask_id } : {}) }
      const { data, error } = await db.rpc('studio_playtest_save_review', { p_run_id: a.run_id, p_review: review, p_as: a.as })
      if (error) throw pErr(error)
      return pText({ ...data, next: 'Now post the report on the playtest task (playbook step 9) and set_turn spitz.' })
    } catch (e) { return pFail(e) }
  })

  server.registerTool('get_playtest_run', {
    title: 'Read a playtest run',
    annotations: { readOnlyHint: true },
    description: 'The summary of a playtest run (outcome, counts, pinned build) plus its check rows and evidence. Give run_id, or task_id for every run of a playtest task, newest first.',
    inputSchema: z.object({ run_id: RunId.optional(), task_id: z.string().optional() }).refine((v) => v.run_id || v.task_id, 'Give run_id or task_id'),
  }, async (a: { run_id?: number; task_id?: string }) => {
    try {
      let q = db.from('studio_playtest_runs').select('id, task_id, game, kind, status, status_detail, commit_sha, build_path, build_sha256, profile_version, checks, evidence, review, created_by, started_at, heartbeat_at, finished_at')
      q = a.run_id ? q.eq('id', a.run_id) : q.eq('task_id', a.task_id).order('started_at', { ascending: false }).limit(10)
      const { data, error } = await q
      if (error) throw pErr(error)
      const rows = (data ?? []) as Record<string, unknown>[]
      if (!rows.length) throw new Error(a.run_id ? `No playtest run ${a.run_id}.` : `No playtest runs on task ${a.task_id} yet.`)
      const runs = []
      for (const r of rows) {
        const { data: s, error: e2 } = await db.rpc('studio_playtest_summary', { p_run_id: r.id })
        if (e2) throw pErr(e2)
        runs.push({ summary: withWords(s ?? {}), checks: r.checks, evidence: r.evidence, review: r.review ?? null, task_id: r.task_id, kind: r.kind, created_by: r.created_by,
          started_at: r.started_at, heartbeat_at: r.heartbeat_at, finished_at: r.finished_at })
      }
      return pText({ runs, rule: PT_RULE })
    } catch (e) { return pFail(e) }
  })

  server.registerTool('get_playtest_decisions', {
    title: 'Read Kody\'s playtest decisions',
    annotations: { readOnlyHint: true },
    description: 'Kody\'s current decision per finding for a game (fixed / ignored / discuss, newest wins), so a playtest hides what he ignored and ' +
      'shows a fixed finding that came back first. Read only: decisions are made by Kody on spitz.dev.',
    inputSchema: z.object({ game: z.string().regex(/^[a-z0-9_]{2,40}$/) }),
  }, async (a: { game: string }) => {
    try {
      const { data, error } = await db.rpc('studio_playtest_current_decisions', { p_game: a.game })
      if (error) throw pErr(error)
      return pText({ game: a.game, decisions: data ?? [] })
    } catch (e) { return pFail(e) }
  })
  // ---------- P5: fix rounds (migrations/20261214170000_playtest_p5_fix_retest.sql) ----------
  server.registerTool('get_playtest_fix_rounds', {
    title: 'Read the fix rounds of a playtest',
    annotations: { readOnlyHint: true },
    description: 'The rounds Kody sent with "Send fixes" on a playtest task (at most 2): round, the run and commit the fixes start from, the ' +
      'fingerprints to fix, and the branch, draft PR and test copy once Claude recorded them. Only these fingerprints are fixed; nothing else.',
    inputSchema: z.object({ task_id: z.string().uuid() }),
  }, async (a: { task_id: string }) => {
    try {
      const { data, error } = await db.from('studio_playtest_fix_rounds').select('round, run_id, commit_sha, fingerprints, branch, pr_url, test_copy, sent_at, pr_at')
        .eq('task_id', a.task_id).order('round', { ascending: true })
      if (error) throw pErr(error)
      const rounds = (data ?? []) as Record<string, unknown>[]
      return pText({ task_id: a.task_id, rounds, branch: 'claude/task-' + a.task_id.slice(0, 8), rounds_left: Math.max(0, 2 - rounds.length),
        rule: 'One branch and one draft PR per playtest, reused in round 2. Never merge or deploy. Then retest on the PR head (kind retest).' })
    } catch (e) { return pFail(e) }
  })

  server.registerTool('record_playtest_fix_pr', {
    title: 'Record the draft PR of a fix round (Claude)',
    description: 'Claude only, once per round, after the draft PR is open on branch claude/task-<first 8 of task id>. Round 2 must give the same ' +
      'PR as round 1. spitz.dev then shows the PR, the test copy and "Say push it to deploy". Recording a PR never merges anything.',
    inputSchema: z.object({
      task_id: z.string().uuid(),
      round: z.number().int().min(1).max(2),
      pr_url: z.string().regex(/^https:\/\/github\.com\/spitz-math\/spitz-math\.github\.io\/pull\/[0-9]{1,6}$/).describe('The draft PR link'),
      test_copy: z.string().min(3).max(300).optional().describe('Where the _mult test copy is (project files path or repo path)'),
      as: AsClaude,
    }),
  }, async (a: { task_id: string; round: number; pr_url: string; test_copy?: string; as: string }) => {
    try {
      const { data, error } = await db.rpc('studio_playtest_record_fix_pr', { p_task_id: a.task_id, p_round: a.round, p_pr_url: a.pr_url, p_test_copy: a.test_copy ?? null, p_as: a.as })
      if (error) throw pErr(error)
      return pText({ ...data, next: 'Now retest on the PR head: start_playtest_run kind "retest" pinned to the PR head commit (playbook step 11).' })
    } catch (e) { return pFail(e) }
  })

  server.registerTool('playtest_review_budget', {
    title: 'May this playtest ask for an AI review?',
    annotations: { readOnlyHint: true },
    description: 'The month\'s estimated OpenAI spend against the cap. ok false (80% or more of the cap) = skip the review: save_playtest_review ' +
      'with unusable_reason "Review skipped: OpenAI spend is over 80% of the monthly cap" and report the measurements alone.',
    inputSchema: z.object({}),
  }, async () => {
    try {
      const { data, error } = await db.rpc('studio_playtest_review_budget')
      if (error) throw pErr(error)
      return pText(data ?? {})
    } catch (e) { return pFail(e) }
  })

  // ---------- Evidence files (no git push needed) ----------
  async function readableRun(runId: number) {
    const { data, error } = await db.from('studio_playtest_runs').select('id, task_id, status').eq('id', runId).maybeSingle()
    if (error) throw pErr(error)
    if (!data) throw new Error(`No playtest run ${runId}.`)
    if (!userId || !db.storage) throw new Error('Evidence storage is not available on this server.')
    return data as { id: number; task_id: string; status: string }
  }

  server.registerTool('playtest_upload_links', {
    title: 'Get upload links for playtest evidence (Claude)',
    description: 'Claude only. One-use upload links (2 hours) that store a run\'s screenshots and playtest.json in spitz.dev\'s private playtest storage, so ' +
      'evidence never needs a git push. Run each returned command as ONE plain shell command from the folder that holds the files. Then playtest_files lists ' +
      'what arrived, with checksums and short-lived download links for drop_asset. A file already stored for this run cannot be replaced. ' +
      'Never paste a link into a task message, a commit or a PR: links are temporary keys.',
    inputSchema: z.object({
      run_id: RunId,
      files: z.array(z.string().min(5).max(100)).min(1).max(MAX_EVIDENCE_FILES).describe('File names only, e.g. ["fishing_chromebook_0_title.png", "playtest.json"]'),
      as: AsClaude,
    }),
  }, async (a: { run_id: number; files: string[]; as: string }) => {
    try {
      const run = await readableRun(a.run_id)
      if (!['running', 'completed'].includes(run.status)) throw new Error(`Run ${a.run_id} is ${run.status}: evidence is only stored for a running or completed run.`)
      const names = a.files.map(evidenceName)
      if (new Set(names.map((n) => n.name)).size !== names.length) throw new Error('A file name is listed twice.')
      const out = []
      for (const f of names) {
        const { data, error } = await db.storage!.from(PT_BUCKET).createSignedUploadUrl(evidencePath(userId!, a.run_id, f.name))
        if (error) out.push({ name: f.name, ok: false, error: error.message?.includes('exists') ? 'already stored for this run (kept as is)' : error.message })
        else out.push({ name: f.name, ok: true, command: `curl -sS --fail -X PUT -H ${shQuote('Content-Type: ' + f.mime)} --data-binary @${shQuote(f.name)} ${shQuote(data.signedUrl)}` })
      }
      return pText({ run_id: a.run_id, files: out, next: 'Run each command once (plain, one per shell call), then call playtest_files(run_id) to check what arrived.' })
    } catch (e) { return pFail(e) }
  })

  server.registerTool('playtest_files', {
    title: 'List a playtest run\'s stored evidence',
    annotations: { readOnlyHint: true },
    description: 'The evidence files stored for a run (playtest_upload_links): name, size, sha256 of the stored bytes, and a download link valid 15 minutes. ' +
      'Give a screenshot\'s link to drop_asset (url) on the review subtask; fetch playtest.json with `curl -sS --fail -o playtest.json \'<link>\'`. ' +
      'Never paste a link into a task message, a commit or a PR.',
    inputSchema: z.object({ run_id: RunId }),
  }, async (a: { run_id: number }) => {
    try {
      await readableRun(a.run_id)
      const folder = `${userId}/run-${a.run_id}`
      // every page, so nothing is silently left out; a list error is an error, never "no evidence"
      const all: { name: string }[] = []
      let complete = true
      for (let offset = 0; ; offset += 100) {
        const { data: page, error } = await db.storage!.from(PT_BUCKET).list(folder, { limit: 100, offset, sortBy: { column: 'name', order: 'asc' } })
        if (error) throw pErr(error)
        all.push(...((page ?? []) as { name: string }[]))
        if (!page || page.length < 100) break
        if (offset >= 1000) { complete = false; break }
      }
      const files = []
      for (const o of all) {
        if (!o.name || !EVIDENCE_NAME.test(o.name)) continue
        if (files.length >= 50) { files.push({ name: '(more files)', ok: false, error: 'over 50 evidence files on this run; only the first 50 are listed' }); break }
        const path = `${folder}/${o.name}`
        const dl = await db.storage!.from(PT_BUCKET).download(path)
        if (dl.error || !dl.data) { files.push({ name: o.name, ok: false, error: dl.error?.message || 'could not be read' }); continue }
        const bytes = new Uint8Array(await dl.data.arrayBuffer())
        const signed = await db.storage!.from(PT_BUCKET).createSignedUrl(path, 900)
        files.push({ name: o.name, ok: true, size_bytes: bytes.length, sha256: await hex(bytes), url: signed.error ? null : signed.data?.signedUrl ?? null })
      }
      if (!complete) files.push({ name: '(listing incomplete)', ok: false, error: 'the run folder holds over 1,100 objects; this list may miss evidence' })
      return pText({ run_id: a.run_id, files, note: files.length ? 'Links expire in 15 minutes; call again for fresh ones.' : 'No evidence stored for this run yet.' })
    } catch (e) { return pFail(e) }
  })
}
