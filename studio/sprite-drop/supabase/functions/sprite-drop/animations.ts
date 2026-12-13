// Animation Studio tools (P3): ChatGPT and Claude can create, read, change, check, preview and send animations for review.
// The database does the enforcing (migrations/20261213200000_animation_projects.sql): projects belong to the signed-in
// owner, revisions are permanent, autosaves and versions are guarded against overwriting each other, and only Kody's
// own spitz.dev sign-in can approve. No tool here can approve, and nothing here changes or copies the artwork.
import { z } from 'npm:zod@^4.3.6'
import { decode as decodePngLib, encode as encodePngLib } from 'npm:fast-png@6.3.0'
import { decodePng, type Img } from './proof.ts'
import { BUCKET, toBase64 } from './image.ts'
import { check, type Doc, newDoc, normalize, previewStrip, type Sheet } from './animdoc.ts'
import { artRequest, briefFor, COST_WORDS, PROVIDERS, routeFor, taskTitle } from './artplan.ts'

// deno-lint-ignore no-explicit-any
export type AnimDb = { from: (t: string) => any; storage: { from: (b: string) => any }; rpc: (fn: string, args?: Record<string, unknown>) => any }

const aText = (v: unknown) => ({ content: [{ type: 'text' as const, text: typeof v === 'string' ? v : JSON.stringify(v, null, 2) }] })
const aFail = (e: unknown) => ({ isError: true, content: [{ type: 'text' as const, text: e instanceof Error ? e.message : String(e) }] })
const aErr = (e: { message?: string } | null | undefined) => new Error(e?.message || 'Animation database error')
const aSha = async (b: Uint8Array) => [...new Uint8Array(await crypto.subtle.digest('SHA-256', b as BufferSource))].map((x) => x.toString(16).padStart(2, '0')).join('')

export const ANIM_RULE = 'Only Kody approves animations, on spitz.dev in his own sign-in. ChatGPT and Claude can create, change, check and send for review; ' +
  'nobody else can approve, and approving an animation never approves the artwork. Revisions are permanent: a mistake is fixed by a new version or a restore.'
const EDITOR = (assetId: string, projectId: string) => `https://dev.spitzmath.com/approve/?id=${assetId}&studio=1&project=${projectId}`
const PROJECT_COLS = 'id, asset_id, source_sha256, character, name, status, head_rev, approved_rev, review_rev, review_note, review_by, review_at, draft_version, draft_by, draft_at, created_by, created_at, updated_at'
const AsAnim = z.enum(['claude', 'claude_thread']).optional().describe(
  'Claude only: "claude" for the automated Claude worker, "claude_thread" for a Claude project thread. ChatGPT leaves it out.')
const Json = (schema: z.ZodTypeAny) => z.preprocess((v) => { if (typeof v !== 'string') return v; try { return JSON.parse(v) } catch { return v } }, schema)
const DocArg = Json(z.record(z.string(), z.any())).describe(
  'The whole Animation Studio document (version 2), as get_animation returns it. Change what you need and send all of it back. ' +
  'The editor\'s exported JSON (releaseFrame etc. as positions) is accepted too. Coordinates: points are raw cell pixels; aligned = point + cell offset.')

const STATUS_WORDS: Record<string, string> = { draft: 'draft', in_review: 'waiting for Kody', approved: 'approved by Kody', changes: 'Kody asked for changes', rejected: 'rejected by Kody' }

// deno-lint-ignore no-explicit-any
export function registerAnimationTools(server: any, db: AnimDb) {
  async function sheetOf(assetId: string): Promise<Sheet & { status: string; path: string; mime_type: string; size_bytes: number; name: string }> {
    const { data, error } = await db.from('studio_assets').select('id, sha256, width, height, anim, status, path, mime_type, size_bytes, file_name, original_name').eq('id', assetId).maybeSingle()
    if (error) throw aErr(error)
    if (!data) throw new Error(`No picture with id ${assetId}. Use list_assets.`)
    if (!data.width || !data.height) throw new Error('That file has no pixel size on record, so it cannot be cut into frames.')
    return { id: data.id, sha256: data.sha256, width: data.width, height: data.height, anim: data.anim ?? null, status: data.status, path: data.path,
      mime_type: data.mime_type, size_bytes: data.size_bytes, name: data.original_name || data.file_name }
  }
  // the stored bytes, decoded, after checking them against the stored checksum
  async function pixelsOf(a: { path: string; sha256: string; mime_type: string }): Promise<Img | string> {
    if (a.mime_type !== 'image/png') return 'pixel checks only read PNG files'
    const dl = await db.storage.from(BUCKET).download(a.path)
    if (dl.error || !dl.data) return 'the stored file could not be opened'
    const bytes = new Uint8Array(await dl.data.arrayBuffer())
    if (await aSha(bytes) !== a.sha256) return 'the stored file does not match its checksum'
    return decodePng(bytes, decodePngLib)
  }
  async function project(id: string) {
    const { data, error } = await db.from('studio_anim_projects').select(PROJECT_COLS + ', draft').eq('id', id).maybeSingle()
    if (error) throw aErr(error)
    if (!data) throw new Error(`No animation with id ${id}. Use list_animations.`)
    return data
  }
  async function revision(projectId: string, rev: number) {
    const { data, error } = await db.from('studio_anim_revisions').select('rev, doc, doc_sha256, summary, by_agent, at, restored_from').eq('project_id', projectId).eq('rev', rev).maybeSingle()
    if (error) throw aErr(error)
    if (!data) throw new Error(`Revision ${rev} does not exist.`)
    return data
  }
  // the document a tool works on: a stored revision, or the shared draft (else the newest revision)
  async function docFor(p: Doc, rev?: number) {
    if (rev !== undefined) { const r = await revision(p.id, rev); return { doc: r.doc, from: `revision ${rev}`, rev } }
    if (p.draft) return { doc: p.draft, from: `draft (unsaved changes after revision ${p.head_rev})`, rev: null }
    const r = await revision(p.id, p.head_rev); return { doc: r.doc, from: `revision ${p.head_rev} (newest)`, rev: p.head_rev }
  }
  const brief = (p: Doc) => ({ ...p, draft: undefined, has_draft: !!p.draft, status_words: STATUS_WORDS[p.status] ?? p.status, editor_url: EDITOR(p.asset_id, p.id) })

  server.registerTool('list_animations', {
    title: 'List animations',
    annotations: { readOnlyHint: true },
    description: 'Animation Studio projects (one per character animation, e.g. hoop_bud / jump_shot), newest change first. Filter by sprite sheet, character or status.',
    inputSchema: z.object({
      asset_id: z.string().optional().describe('Only animations of this Sprite Drop sheet'),
      character: z.string().optional(),
      status: z.enum(['draft', 'in_review', 'approved', 'changes', 'rejected']).optional(),
      limit: z.number().int().min(1).max(50).optional(),
    }),
  }, async (a: Doc) => {
    try {
      let q = db.from('studio_anim_projects').select(PROJECT_COLS).order('updated_at', { ascending: false }).limit(a.limit ?? 20)
      if (a.asset_id) q = q.eq('asset_id', a.asset_id)
      if (a.character) q = q.eq('character', a.character)
      if (a.status) q = q.eq('status', a.status)
      const { data, error } = await q
      if (error) throw aErr(error)
      const list = (data ?? []).map((p: Doc) => ({ id: p.id, character: p.character, name: p.name, asset_id: p.asset_id, status: p.status,
        status_words: STATUS_WORDS[p.status], head_rev: p.head_rev, approved_rev: p.approved_rev, updated_at: p.updated_at, editor_url: EDITOR(p.asset_id, p.id) }))
      return aText({ animations: list, next: list.length ? 'get_animation reads one (its document, history and decisions).' : 'None yet. create_animation starts one for an approved sprite sheet.' })
    } catch (e) { return aFail(e) }
  })

  server.registerTool('create_animation', {
    title: 'Start an animation for a sprite sheet',
    description:
      'Start an Animation Studio project for one stored sprite sheet (Sprite Drop asset). Without doc, it is set up from the sheet: the stored frame size ' +
      '(or grid), every frame in one looping sequence "main", the standard points (left_hand, right_hand, head, left_foot, right_foot, body_pivot, held_object). ' +
      'Saved as revision 1. The artwork is never copied or changed. ' + ANIM_RULE,
    inputSchema: z.object({
      asset_id: z.string().describe('The sprite sheet\'s Sprite Drop id'),
      character: z.string().describe('Lowercase id like hoop_bud'),
      name: z.string().describe('Lowercase id like jump_shot'),
      grid: Json(z.object({ cols: z.number().int().min(1), rows: z.number().int().min(1), ms: z.number().int().min(10).max(60000).optional() })).optional()
        .describe('How to cut the sheet when it was not dropped with a frame size'),
      doc: DocArg.optional(),
      summary: z.string().max(500).optional(),
      as: AsAnim,
    }),
  }, async (a: Doc) => {
    try {
      const sheet = await sheetOf(a.asset_id)
      if (sheet.status === 'rejected' || sheet.status === 'failed') throw new Error(`That picture is ${sheet.status}; animate an approved sheet.`)
      const doc = a.doc ? normalize(a.doc, sheet) : newDoc(sheet, a.grid)
      const report = check(doc, sheet)
      if (!report.ok) return aText({ saved: false, report, next: 'Nothing was saved. Fix the failures and call create_animation again.' })
      const { data, error } = await db.rpc('studio_anim_create', { p_asset_id: sheet.id, p_character: a.character, p_name: a.name, p_doc: doc,
        p_summary: a.summary ?? null, p_as: a.as ?? null })
      if (error) throw aErr(error)
      return aText({ saved: true, ...data, frames: `${doc.cols}x${doc.rows} grid of ${doc.frameWidth}x${doc.frameHeight} frames`,
        sheet_status: sheet.status, warnings: report.warnings, editor_url: EDITOR(sheet.id, data.project_id),
        next: (sheet.status === 'held' ? 'The sheet itself is still waiting for Kody: he must approve the art before he can approve any animation of it. ' : '') +
          'Use get_animation to read the document, update_animation to change it, get_animation_preview to see it.' })
    } catch (e) { return aFail(e) }
  })

  server.registerTool('get_animation', {
    title: 'Read an animation',
    annotations: { readOnlyHint: true },
    description: 'One animation: its document (the shared draft if there are unsaved changes, else the newest revision, or the revision you ask for), ' +
      'the numbers you need to save changes (draft_version, head_rev), its revision history and Kody\'s decisions.',
    inputSchema: z.object({
      project_id: z.string().optional(),
      character: z.string().optional(), name: z.string().optional(),
      rev: z.number().int().min(1).optional().describe('A stored revision instead of the current work'),
      include_doc: z.boolean().optional().describe('Default true'),
    }),
  }, async (a: Doc) => {
    try {
      let id = a.project_id
      if (!id) {
        if (!a.character || !a.name) throw new Error('Pass project_id, or character and name.')
        const r = await db.from('studio_anim_projects').select('id').eq('character', a.character).eq('name', a.name).maybeSingle()
        if (r.error) throw aErr(r.error)
        if (!r.data) throw new Error(`No animation ${a.character}/${a.name}. Use list_animations.`)
        id = r.data.id
      }
      const p = await project(id)
      const cur = await docFor(p, a.rev)
      const [revs, aps] = await Promise.all([
        db.from('studio_anim_revisions').select('rev, doc_sha256, summary, by_agent, at, restored_from').eq('project_id', p.id).order('rev', { ascending: false }).limit(20),
        db.from('studio_anim_approvals').select('rev, verdict, note, at').eq('project_id', p.id).order('id', { ascending: false }).limit(20)])
      if (revs.error) throw aErr(revs.error)
      return aText({ rule: ANIM_RULE, animation: brief(p), document_from: cur.from, doc: a.include_doc === false ? undefined : cur.doc,
        revisions: revs.data ?? [], decisions: aps.data ?? [],
        next: `To change it: update_animation with the whole doc and save "draft" (draft_version ${p.draft_version}) or "version" (base_rev ${p.head_rev}).` })
    } catch (e) { return aFail(e) }
  })

  server.registerTool('update_animation', {
    title: 'Change an animation',
    description:
      'Save a changed document. save "draft" updates the shared working draft (what the editor opens; pass draft_version from get_animation). ' +
      'save "version" makes a new permanent revision (pass base_rev = the newest revision you read). If someone saved first, nothing is written ' +
      'and you get conflict: read it again with get_animation, merge, and retry. The document is checked first; failures are not saved. ' +
      'restore_rev makes an old revision the newest again (a new revision; nothing is deleted).',
    inputSchema: z.object({
      project_id: z.string(),
      save: z.enum(['draft', 'version']),
      doc: DocArg.optional(),
      draft_version: z.number().int().optional().describe('With save "draft"'),
      base_rev: z.number().int().optional().describe('With save "version" or restore_rev'),
      restore_rev: z.number().int().min(1).optional().describe('With save "version" and no doc: bring this revision back as the newest'),
      summary: z.string().max(500).optional().describe('What changed, for the history'),
      as: AsAnim,
    }),
  }, async (a: Doc) => {
    try {
      const p = await project(a.project_id)
      if (a.restore_rev !== undefined) {
        if (a.save !== 'version' || a.doc) throw new Error('restore_rev goes with save "version" and no doc.')
        if (a.base_rev === undefined) throw new Error(`Pass base_rev (the newest revision is ${p.head_rev}).`)
        const { data, error } = await db.rpc('studio_anim_restore', { p_project_id: p.id, p_rev: a.restore_rev, p_base_rev: a.base_rev, p_as: a.as ?? null })
        if (error) throw aErr(error)
        if (data.conflict) return aText({ saved: false, ...data, next: `Someone saved revision ${data.head_rev} after the one you read. Read it again, then retry with base_rev ${data.head_rev}.` })
        return aText({ saved: true, ...data, next: `Revision ${a.restore_rev} is now revision ${data.rev}.` })
      }
      if (!a.doc) throw new Error('Pass doc (the whole document).')
      const sheet = await sheetOf(p.asset_id)
      if (sheet.sha256 !== p.source_sha256) throw new Error('The sheet\'s stored checksum changed; this animation cannot be saved.')
      const doc = normalize(a.doc, sheet)
      const report = check(doc, sheet)
      if (!report.ok) return aText({ saved: false, report, next: 'Nothing was saved. Fix the failures and try again.' })
      if (a.save === 'draft') {
        if (a.draft_version === undefined) throw new Error(`Pass draft_version (it is ${p.draft_version} now; read get_animation first so you do not overwrite newer work).`)
        const { data, error } = await db.rpc('studio_anim_autosave', { p_project_id: p.id, p_doc: doc, p_draft_version: a.draft_version, p_as: a.as ?? null })
        if (error) throw aErr(error)
        if (data.conflict) return aText({ saved: false, ...data, next: `${data.draft_by ?? 'Someone'} saved the draft after you read it. get_animation, merge your change into the newest doc, and retry with draft_version ${data.draft_version}.` })
        return aText({ saved: true, ...data, warnings: report.warnings, next: 'Saved to the shared draft (the editor shows it). save "version" makes it a permanent revision.' })
      }
      if (a.base_rev === undefined) throw new Error(`Pass base_rev (the newest revision is ${p.head_rev}).`)
      const { data, error } = await db.rpc('studio_anim_commit', { p_project_id: p.id, p_doc: doc, p_base_rev: a.base_rev, p_summary: a.summary ?? null, p_as: a.as ?? null })
      if (error) throw aErr(error)
      if (data.conflict) return aText({ saved: false, ...data, next: `Someone saved revision ${data.head_rev} after the one you read. get_animation, merge, and retry with base_rev ${data.head_rev}.` })
      return aText({ saved: true, ...data, warnings: report.warnings,
        next: data.unchanged ? `Same as revision ${data.rev}; no new revision.` : `Saved as revision ${data.rev}. request_animation_review sends it to Kody.` })
    } catch (e) { return aFail(e) }
  })

  server.registerTool('validate_animation', {
    title: 'Check an animation',
    annotations: { readOnlyHint: true },
    description:
      'Run the automated checks on an animation (the current draft, a revision, or a document you pass). failures = wrong for certain and block ' +
      'review (bad grid or frame size, frames or markers that do not exist, points outside the frame, empty frames, a frame with no transparent ' +
      'pixels, an event listed in a sequence\'s requiredEvents that no frame has). warnings = worth a look but can be intended: art cut off at the ' +
      'frame edge, halo or stray specks, the character drawn bigger or smaller (scale_change, scale_between_sequences), alignment or body jumps ' +
      '(pivot_jump, body_jump), a planted foot sliding (foot_slide, needs groundY + foot points), attachment gaps or jumps, a hitch where a loop ' +
      'wraps (loop_seam), duplicate frames, events a sequence name implies (jump -> jump_start + land, shot -> ball_release, run -> foot_contact). ' +
      'A warning someone marked as intended (doc.ackWarnings: "code|where") is listed under acknowledged. Changes nothing.',
    inputSchema: z.object({
      project_id: z.string().optional(),
      rev: z.number().int().min(1).optional(),
      asset_id: z.string().optional().describe('With doc and no project_id: the sheet the document is for'),
      doc: DocArg.optional(),
    }),
  }, async (a: Doc) => {
    try {
      let doc: Doc, sheetId: string, from: string
      if (a.project_id) {
        const p = await project(a.project_id); sheetId = p.asset_id
        if (a.doc) { doc = a.doc; from = 'the document you passed' } else { const c = await docFor(p, a.rev); doc = c.doc; from = c.from }
      } else {
        if (!a.doc || !a.asset_id) throw new Error('Pass project_id, or doc with asset_id.')
        doc = a.doc; sheetId = a.asset_id; from = 'the document you passed'
      }
      const sheet = await sheetOf(sheetId)
      let d: Doc
      try { d = normalize(doc, sheet) } catch (e) { return aText({ checked: from, report: { ok: false, failures: [{ code: 'unreadable', where: 'doc', message: (e as Error).message }], warnings: [], acknowledged: [] } }) }
      const px = await pixelsOf(sheet)
      const report = check(d, sheet, typeof px === 'string' ? null : px)
      return aText({ checked: from, report, pixel_checks: typeof px === 'string' ? `skipped: ${px}` : 'done (empty, opaque and cut-off frames, haze, specks, size changes, loop seam shape)' })
    } catch (e) { return aFail(e) }
  })

  server.registerTool('get_animation_preview', {
    title: 'See an animation',
    annotations: { readOnlyHint: true },
    description:
      'A picture of one sequence: every playing frame side by side, aligned, with the ground line, pivot, placed points and attachments where the game ' +
      'would draw them (a released ball keeps flying). The release frame has an orange border. Show it to Kody; the editor link plays it for real.',
    inputSchema: z.object({
      project_id: z.string(),
      rev: z.number().int().min(1).optional(),
      sequence: z.string().optional().describe('Sequence name (default: the first)'),
    }),
  }, async (a: Doc) => {
    try {
      const p = await project(a.project_id)
      const cur = await docFor(p, a.rev)
      const sheet = await sheetOf(p.asset_id)
      const doc = normalize(cur.doc, sheet)
      const px = await pixelsOf(sheet)
      if (typeof px === 'string') throw new Error(`No preview: ${px}.`)
      const atts: Record<string, Img> = {}, skipped: string[] = []
      for (const t of doc.attachments) {
        if (!t.visible || atts[t.sha256]) continue
        if (!t.assetId) { skipped.push(`${t.name} (not a Sprite Drop file)`); continue }
        const ar = await db.from('studio_assets').select('id, sha256, path, mime_type, status').eq('id', t.assetId).maybeSingle()
        if (!ar.data || ar.data.sha256 !== t.sha256) { skipped.push(`${t.name} (file not found or different checksum)`); continue }
        if (ar.data.status === 'rejected' || ar.data.status === 'failed') { skipped.push(`${t.name} (${ar.data.status})`); continue }
        const img = await pixelsOf(ar.data)
        if (typeof img === 'string') { skipped.push(`${t.name} (${img})`); continue }
        atts[t.sha256] = img
      }
      const strip = previewStrip(doc, a.sequence, px, atts)
      const png = encodePngLib({ width: strip.width, height: strip.height, data: strip.rgba, channels: 4, depth: 8 })
      const info = { animation: `${p.character} / ${p.name}`, shows: cur.from, sequence: strip.sequence, frames: strip.frames, release_frame: strip.release,
        scale: strip.scale, size: `${strip.width}x${strip.height}`, attachments_not_drawn: skipped.length ? skipped : undefined,
        status: STATUS_WORDS[p.status] ?? p.status, editor_url: EDITOR(p.asset_id, p.id) }
      return { content: [{ type: 'text' as const, text: JSON.stringify(info, null, 2) }, { type: 'image' as const, data: toBase64(png), mimeType: 'image/png' }] }
    } catch (e) { return aFail(e) }
  })

  server.registerTool('request_animation_review', {
    title: 'Send an animation to Kody',
    description:
      'Ask Kody to review the newest revision (it appears at the top of his Art page and his phone gets a notice). If the shared draft has unsaved changes, ' +
      'pass save_draft_first true to save them as a version first, or the request is refused so Kody never reviews something other than what is stored. ' +
      ANIM_RULE,
    inputSchema: z.object({
      project_id: z.string(),
      note: z.string().max(1000).optional().describe('What Kody should look at'),
      save_draft_first: z.boolean().optional(),
      as: AsAnim,
    }),
  }, async (a: Doc) => {
    try {
      const p = await project(a.project_id)
      let rev = p.head_rev
      if (p.draft) {
        if (!a.save_draft_first) throw new Error(`The shared draft has changes after revision ${p.head_rev}. Save it as a version (update_animation save "version") or pass save_draft_first true.`)
        const { data, error } = await db.rpc('studio_anim_commit', { p_project_id: p.id, p_doc: p.draft, p_base_rev: p.head_rev, p_summary: 'Sent for review', p_as: a.as ?? null })
        if (error) throw aErr(error)
        if (data.conflict) throw new Error('Someone saved a newer revision while this ran. Read it again with get_animation.')
        rev = data.rev
      }
      const r = await revision(p.id, rev)
      const sheet = await sheetOf(p.asset_id)
      const px = await pixelsOf(sheet)
      const report = check(normalize(r.doc, sheet), sheet, typeof px === 'string' ? null : px)
      if (!report.ok) throw new Error(`Revision ${rev} has ${report.failures.length} failure(s): ${report.failures.slice(0, 3).map((f) => f.message).join(' ')} Fix them before review.`)
      const { data, error } = await db.rpc('studio_anim_request_review', { p_project_id: p.id, p_rev: rev, p_note: a.note ?? null, p_as: a.as ?? null })
      if (error) throw aErr(error)
      return aText({ ...data, rev, doc_sha256: r.doc_sha256, warnings: report.warnings, review_url: EDITOR(p.asset_id, p.id),
        next: data.already ? `Kody already approved revision ${rev}.` : `Sent. Give Kody the review_url. You cannot approve it; wait for his decision (get_animation shows it).` +
          (sheet.status === 'held' ? ' Note: the sprite sheet itself is not approved yet, so he must approve the art first.' : '') })
    } catch (e) { return aFail(e) }
  })

  // the brief always fits Sprite Drop's 8000 characters: the machine-readable request is left out when it would not fit
  const fit8k = (text: string, extra: string) => { if (text.length > 8000) throw new Error('The brief is too long for one task; ask for fewer poses.'); return text.length + extra.length <= 8000 ? text + extra : text }

  // ---------- P6: art makers (provider-neutral; nothing here calls an image service or spends money) ----------
  server.registerTool('list_art_providers', {
    title: 'List art makers for animations',
    annotations: { readOnlyHint: true },
    description: 'Who can draw art for an animation (a redrawn sheet, new poses, gear to attach): what each costs, whether it is on, and who works the task. ' +
      'Paid makers only ever get work from Kody himself; makers that are off (fal.ai, PixelLab) need his OK and an account first.',
    inputSchema: z.object({}),
  }, async () => aText({ providers: PROVIDERS.map((p) => ({ ...p, cost_words: COST_WORDS[p.cost], route: routeFor(p.id) })),
    next: 'plan_animation_art writes a brief for one of them from an animation; with create_task it also opens the Sprite Drop task.' }))

  server.registerTool('plan_animation_art', {
    title: 'Plan art for an animation',
    description:
      'Turn an animation into an art request any maker can work from: "redraw" = the same poses, sizes and positions with new art (a new outfit or a new character), ' +
      '"poses" = new poses for this character in the same cell size, "gear" = one image to attach to a point (ball, helmet, cape...). Returns the request ' +
      '(spitz.artrequest v1) and the brief. With create_task true it opens a Sprite Drop task with the sheet as a reference: free makers get the turn, ' +
      'a paid maker\'s task waits on Kody\'s turn, and makers that are off are refused. Nothing here generates images or spends money.',
    inputSchema: z.object({
      project_id: z.string(),
      what: z.enum(['redraw', 'poses', 'gear']),
      provider: z.string().describe('An id from list_art_providers, e.g. chatgpt_chat'),
      character: z.string().max(40).optional().describe('redraw: a new character name, if it is a different character in the same poses'),
      poses: Json(z.array(z.object({ name: z.string().max(40), note: z.string().max(300).optional() })).max(64)).optional().describe('poses: the new poses, in order'),
      gear: Json(z.object({ name: z.string().max(40), point: z.string(), size: z.number().int().optional(), note: z.string().max(300).optional() })).optional()
        .describe('gear: what to draw and the point it follows; size = shown width in frame pixels'),
      camera: z.string().max(300).optional().describe('The view, spelled out, e.g. "side view facing right, camera slightly above"'),
      look: z.string().max(300).optional(), hands: z.string().max(200).optional().describe('e.g. "cartoon hands: 3 fingers and a thumb"'),
      notes: z.string().max(1000).optional(),
      create_task: z.boolean().optional(),
      project: z.string().max(60).optional().describe('Sprite Drop project slug for the task, e.g. hoop-buds'),
      request_key: z.string().min(8).max(100).optional().describe('Required with create_task'),
      as: AsAnim,
    }),
  }, async (a: Doc) => {
    try {
      const p = await project(a.project_id)
      const sheet = await sheetOf(p.asset_id)
      const { doc } = await docFor(p)
      const req = artRequest(normalize(doc, sheet), sheet, a as never, { character: p.character, animation: p.name })
      const brief = briefFor(req)
      const route = routeFor(a.provider)
      if (!a.create_task) return aText({ request: req, brief, route, next: route.ok ? 'Pass create_task true (with project and request_key) to open the task.' : route.why })
      if (!route.ok) throw new Error(route.why)
      if (!a.request_key || !a.project) throw new Error('create_task needs project and request_key.')
      const top = route.turn === 'spitz' ? `Kody: this is for ${PROVIDERS.find((x) => x.id === a.provider)!.label}, which costs money. Hand it over (set the turn) only if you want to spend.\n\n` : ''
      const { data, error } = await db.rpc('studio_create_task', { p_request_key: a.request_key, p_project: a.project.trim(), p_title: taskTitle(req),
        p_brief: fit8k(top + brief + `\n\nAnimation: ${EDITOR(p.asset_id, p.id)}`, `\nRequest (spitz.artrequest v1):\n` + JSON.stringify(req)),
        p_turn: route.turn, p_refs: [{ type: 'asset', id: sheet.id }], p_as: a.as ?? null, p_job_type: 'new', p_spec: null, p_required_refs: [] })
      if (error) throw aErr(error)
      return aText({ created: !data.duplicate, task: data.task ? { id: data.task.id, turn: data.task.turn, title: data.task.title } : undefined, route, request: req,
        next: route.turn === 'spitz' ? 'The task waits on Kody (paid maker). Tell him it is there.' : `It is ${route.turn}'s turn. When the art is approved, create_animation on the new sheet with this animation's document.` })
    } catch (e) { return aFail(e) }
  })
}
