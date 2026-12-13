// Animation Studio tools over MCP, with an in-memory stand-in for Supabase that follows the rules of
// migrations/20261213200000_animation_projects.sql (the real rules are tested in studio/reliability/tests/anim_projects.sql).
// npx deno test --allow-net --allow-env --allow-read animations.int.test.ts
import { assert, assertEquals, assertMatch } from 'jsr:@std/assert@1'
import { decode, encode } from 'npm:fast-png@6.3.0'
import { handlerFor } from './tools.ts'
import { fromBase64 } from './image.ts'

type Row = Record<string, any> // deno-lint-ignore no-explicit-any
const hex = async (b: Uint8Array) => [...new Uint8Array(await crypto.subtle.digest('SHA-256', b as BufferSource))].map((x) => x.toString(16).padStart(2, '0')).join('')
const png = (w: number, h: number, paint: (x: number, y: number) => number[] | null) => {
  const d = new Uint8Array(w * h * 4)
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const c = paint(x, y); if (c) d.set(c, (y * w + x) * 4) }
  return encode({ width: w, height: h, data: d, channels: 4, depth: 8 })
}
// 4 frames of 32x32: a body that rises then lands; frame 4 is empty on purpose in one test
const SHEET = png(128, 32, (x, y) => { const f = Math.floor(x / 32), lx = x % 32; return f < 4 && lx >= 12 && lx < 20 && y >= 8 - f && y < 31 - f ? [232, 128, 48, 255] : null })
const BALL = png(8, 8, (x, y) => (x - 3.5) ** 2 + (y - 3.5) ** 2 < 14 ? [255, 136, 0, 255] : null)
const HOLE = png(128, 32, (x, y) => { const f = Math.floor(x / 32), lx = x % 32; return f < 3 && lx >= 12 && lx < 20 && y >= (f === 0 ? 0 : 4) ? [9, 9, 9, 255] : null })

async function fakeDb(opts: { human?: boolean } = {}) {
  const T: Record<string, Row[]> = { studio_assets: [], studio_drop_log: [], studio_anim_projects: [], studio_anim_revisions: [], studio_anim_approvals: [] }
  const files = new Map<string, Uint8Array>()
  const add = async (id: string, bytes: Uint8Array, extra: Row) => {
    files.set('u/' + id, bytes); const sha = await hex(bytes)
    T.studio_assets.push({ id, sha256: sha, path: 'u/' + id, mime_type: 'image/png', size_bytes: bytes.length, file_name: id + '.png', status: 'approved', ...extra })
  }
  await add('sheet', SHEET, { width: 128, height: 32, anim: { frame_w: 32, frame_h: 32, frame_ms: 100 } })
  await add('ball', BALL, { width: 8, height: 8 })
  await add('holey', HOLE, { width: 128, height: 32, anim: { frame_w: 32, frame_h: 32, frame_ms: 100 } })
  await add('nope', BALL, { width: 8, height: 8, status: 'rejected' })
  const docSha = (d: unknown) => hex(new TextEncoder().encode(JSON.stringify(d)))
  const query = (t: string) => {
    let rows = [...(T[t] ?? [])]; let single = false
    const q: Row = {
      select: () => q, eq: (k: string, v: unknown) => (rows = rows.filter((r) => r[k] === v), q), in: (k: string, v: unknown[]) => (rows = rows.filter((r) => v.includes(r[k])), q),
      order: (k: string, o: { ascending: boolean }) => (rows.sort((a, b) => (a[k] > b[k] ? 1 : -1) * (o?.ascending === false ? -1 : 1)), q),
      limit: (n: number) => (rows = rows.slice(0, n), q), maybeSingle: () => (single = true, q),
      insert: (r: Row) => (T[t].push(r), q),
      then: (ok: (v: unknown) => unknown) => ok({ data: structuredClone(single ? rows[0] ?? null : rows), error: null }),
    }
    return q
  }
  const proj = (id: string) => T.studio_anim_projects.find((p) => p.id === id)
  const err = (m: string) => ({ data: null, error: { message: m } })
  let agentCalls: string[] = []
  async function writeRev(p: Row, doc: Row, summary: string | null, from: number | null, who: string) {
    p.head_rev += 1
    T.studio_anim_revisions.push({ project_id: p.id, rev: p.head_rev, doc: structuredClone(doc), doc_sha256: await docSha(doc), summary, restored_from: from, by_agent: who, at: new Date().toISOString() })
    Object.assign(p, { draft: null, draft_version: p.draft_version + 1, status: 'draft', review_rev: null, review_note: null })
    return T.studio_anim_revisions.at(-1)!
  }
  const RPC: Record<string, (a: Row) => Promise<{ data: unknown; error: unknown }>> = {
    async studio_anim_create(a) {
      const s = T.studio_assets.find((x) => x.id === a.p_asset_id); if (!s) return err('No picture')
      if (!/^[a-z][a-z0-9_]{0,39}$/.test(a.p_character) || !/^[a-z][a-z0-9_]{0,39}$/.test(a.p_name)) return err('Character and name use lowercase letters')
      if (a.p_doc.sha256 !== s.sha256) return err('different sheet')
      const p = { id: 'p' + (T.studio_anim_projects.length + 1), asset_id: s.id, source_sha256: s.sha256, character: a.p_character, name: a.p_name, status: 'draft', head_rev: 0, approved_rev: null, draft: null, draft_version: 0, updated_at: new Date().toISOString(), created_by: a.p_as ?? 'chatgpt_chat' }
      T.studio_anim_projects.push(p)
      const r = await writeRev(p, a.p_doc, a.p_summary ?? 'First version', null, a.p_as ?? 'chatgpt_chat')
      return { data: { project_id: p.id, rev: r.rev, doc_sha256: r.doc_sha256, draft_version: p.draft_version }, error: null }
    },
    async studio_anim_autosave(a) {
      const p = proj(a.p_project_id)!; if (a.p_draft_version !== p.draft_version) return { data: { conflict: true, draft_version: p.draft_version, draft_by: p.draft_by }, error: null }
      Object.assign(p, { draft: structuredClone(a.p_doc), draft_version: p.draft_version + 1, draft_by: a.p_as ?? 'chatgpt_chat' }); return { data: { draft_version: p.draft_version, head_rev: p.head_rev }, error: null }
    },
    async studio_anim_commit(a) {
      const p = proj(a.p_project_id)!; if (a.p_base_rev !== p.head_rev) return { data: { conflict: true, head_rev: p.head_rev }, error: null }
      const head = T.studio_anim_revisions.find((r) => r.project_id === p.id && r.rev === p.head_rev)!
      if (head.doc_sha256 === await docSha(a.p_doc)) { p.draft = null; return { data: { unchanged: true, rev: p.head_rev }, error: null } }
      const r = await writeRev(p, a.p_doc, a.p_summary, null, a.p_as ?? 'chatgpt_chat'); return { data: { rev: r.rev, doc_sha256: r.doc_sha256, draft_version: p.draft_version }, error: null }
    },
    async studio_anim_restore(a) {
      const p = proj(a.p_project_id)!; if (a.p_base_rev !== p.head_rev) return { data: { conflict: true, head_rev: p.head_rev }, error: null }
      const old = T.studio_anim_revisions.find((r) => r.project_id === p.id && r.rev === a.p_rev); if (!old) return err('No revision')
      const r = await writeRev(p, old.doc, 'Restored revision ' + a.p_rev, a.p_rev, a.p_as ?? 'chatgpt_chat'); return { data: { rev: r.rev, restored_from: a.p_rev }, error: null }
    },
    async studio_anim_request_review(a) {
      const p = proj(a.p_project_id)!; if (a.p_rev !== p.head_rev) return err('Only the newest revision')
      Object.assign(p, { status: 'in_review', review_rev: a.p_rev, review_note: a.p_note }); return { data: { status: 'in_review', rev: a.p_rev }, error: null }
    },
    async studio_create_task(a) {
      (T.tasks ??= []).push(a); return { data: { duplicate: false, task: { id: 't' + T.tasks.length, turn: a.p_turn, title: a.p_title } }, error: null }
    },
    studio_anim_decide: async () => opts.human ? { data: {}, error: null } : err('Only Kody, signed in to spitz.dev, can decide.'),
  }
  const db = {
    from: query,
    storage: { from: () => ({ download: (p: string) => Promise.resolve(files.has(p) ? { data: new Blob([files.get(p)! as BlobPart]), error: null } : { data: null, error: { message: 'missing' } }) }) },
    rpc: (fn: string, a: Row = {}) => { agentCalls.push(fn); return RPC[fn] ? RPC[fn](structuredClone(a)) : Promise.resolve(err('no rpc ' + fn)) },
  }
  return { db, T, calls: () => { const c = agentCalls; agentCalls = []; return c } }
}

async function call(h: { fetch: (r: Request) => Promise<Response> }, name: string, args: Row) {
  const headers = { 'content-type': 'application/json', accept: 'application/json, text/event-stream', 'mcp-protocol-version': '2025-06-18' }
  const res = await h.fetch(new Request('http://x/sprite-drop', { method: 'POST', headers, body: JSON.stringify({ jsonrpc: '2.0', id: 1, method: 'tools/call', params: { name, arguments: args } }) }))
  const body = await res.text()
  const json = body.startsWith('{') ? JSON.parse(body) : JSON.parse(body.split('\n').find((l) => l.startsWith('data:'))!.slice(5))
  if (json.error) throw new Error(JSON.stringify(json.error))
  return json.result as { isError?: boolean; content: { type: string; text?: string; data?: string; mimeType?: string }[] }
}
const out = (r: { isError?: boolean; content: { text?: string }[] }) => { assert(!r.isError, r.content[0].text); return JSON.parse(r.content[0].text!) }

Deno.test('the animation tools are listed, and none of them can approve', async () => {
  const { db } = await fakeDb()
  const h = handlerFor(db as never, 'user-1')
  const res = await h.fetch(new Request('http://x/sprite-drop', { method: 'POST', headers: { 'content-type': 'application/json', accept: 'application/json, text/event-stream', 'mcp-protocol-version': '2025-06-18' },
    body: JSON.stringify({ jsonrpc: '2.0', id: 1, method: 'tools/list', params: {} }) }))
  const body = await res.text()
  const json = body.startsWith('{') ? JSON.parse(body) : JSON.parse(body.split('\n').find((l) => l.startsWith('data:'))!.slice(5))
  const names = json.result.tools.map((t: Row) => t.name)
  for (const n of ['list_animations', 'create_animation', 'get_animation', 'update_animation', 'validate_animation', 'get_animation_preview', 'request_animation_review', 'list_art_providers', 'plan_animation_art'])
    assert(names.includes(n), n)
  assert(!names.some((n: string) => /approve|decide/.test(n)), 'no approval tool')
})

Deno.test('create -> read -> change the draft -> save a version -> conflict -> restore -> review (no approval)', async () => {
  const { db, T, calls } = await fakeDb()
  const h = handlerFor(db as never, 'user-1')
  const c = out(await call(h, 'create_animation', { asset_id: 'sheet', character: 'hoop_bud', name: 'jump_shot' }))
  assertEquals([c.saved, c.rev, c.frames], [true, 1, '4x1 grid of 32x32 frames'])
  assert(c.editor_url.endsWith(`?id=sheet&studio=1&project=${c.project_id}`))
  const doc0 = T.studio_anim_revisions[0].doc
  assertEquals(doc0.sequences[0].frames.map((f: Row) => [f.cell, f.ms]), [[0, 100], [1, 100], [2, 100], [3, 100]], 'set up from the stored frame size and speed')
  assertEquals(doc0.pointTypes.map((p: Row) => p.id), ['left_hand', 'right_hand', 'head', 'left_foot', 'right_foot', 'body_pivot', 'held_object'])

  // same name again is refused by the database
  const dup = await call(h, 'create_animation', { asset_id: 'sheet', character: 'Hoop Bud', name: 'jump_shot' })
  assert(dup.isError)

  let g = out(await call(h, 'get_animation', { character: 'hoop_bud', name: 'jump_shot' }))
  assertEquals([g.animation.draft_version, g.animation.head_rev, g.document_from], [1, 1, 'revision 1 (newest)'])
  assertMatch(g.rule, /Only Kody approves/)

  // ChatGPT adds the ball, points and the release frame; the export form (releaseFrame by position) is accepted
  const ballSha = T.studio_assets.find((a) => a.id === 'ball')!.sha256
  const d = structuredClone(g.doc)
  d.cells.forEach((cell: Row, i: number) => { cell.points.right_hand = { x: 20, y: 12 - i } })
  d.groundY = 30; d.pivot = { x: 16, y: 30 }
  d.sequences[0].mode = 'once'; delete d.sequences[0].release; d.sequences[0].releaseFrame = 2; d.sequences[0].frames[2].events = ['ball_release']
  d.attachments = [{ name: 'ball', sha256: ballSha, assetId: 'ball', width: 8, height: 8, point: 'right_hand', anchor: { x: 4, y: 4 }, scale: 1, leaveOnRelease: true, launch: { vx: 60, vy: -120, g: 300 } }]
  const stale = out(await call(h, 'update_animation', { project_id: c.project_id, save: 'draft', doc: d, draft_version: 0 }))
  assertEquals([stale.saved, stale.conflict], [false, true], 'an old draft_version never overwrites')
  const sd = out(await call(h, 'update_animation', { project_id: c.project_id, save: 'draft', doc: d, draft_version: 1 }))
  assertEquals([sd.saved, sd.draft_version], [true, 2])
  assertEquals(T.studio_anim_projects[0].draft.sequences[0].release, T.studio_anim_projects[0].draft.sequences[0].frames[2].id, 'release stored by frame id')
  assertEquals(T.studio_anim_projects[0].head_rev, 1, 'a draft is not a revision')

  g = out(await call(h, 'get_animation', { project_id: c.project_id }))
  assertMatch(g.document_from, /^draft/)

  // a broken document is refused before the database sees it
  const bad = structuredClone(d); bad.sequences[0].frames[0].cell = 9
  calls()
  const b = out(await call(h, 'update_animation', { project_id: c.project_id, save: 'draft', doc: bad, draft_version: 2 }))
  assertEquals(b.saved, false); assertEquals(b.report.failures[0].code, 'bad_cell'); assertEquals(calls(), [])

  const v = out(await call(h, 'update_animation', { project_id: c.project_id, save: 'version', doc: d, base_rev: 1, summary: 'ball + release', as: 'claude_thread' }))
  assertEquals([v.saved, v.rev], [true, 2])
  assertEquals(T.studio_anim_revisions[1].by_agent, 'claude_thread')
  const behind = out(await call(h, 'update_animation', { project_id: c.project_id, save: 'version', doc: d, base_rev: 1 }))
  assertEquals([behind.saved, behind.conflict], [false, true])

  const rs = out(await call(h, 'update_animation', { project_id: c.project_id, save: 'version', restore_rev: 1, base_rev: 2 }))
  assertEquals([rs.rev, rs.restored_from], [3, 1])
  assertEquals(T.studio_anim_revisions.length, 3, 'nothing deleted')
  out(await call(h, 'update_animation', { project_id: c.project_id, save: 'version', restore_rev: 2, base_rev: 3 }))

  // review: unsaved draft is refused unless saved first
  out(await call(h, 'update_animation', { project_id: c.project_id, save: 'draft', doc: { ...d, groundY: 29 }, draft_version: T.studio_anim_projects[0].draft_version }))
  const r0 = await call(h, 'request_animation_review', { project_id: c.project_id })
  assert(r0.isError); assertMatch(r0.content[0].text!, /save_draft_first/)
  const r = out(await call(h, 'request_animation_review', { project_id: c.project_id, note: 'ball leaves on frame 3', save_draft_first: true }))
  assertEquals([r.status, r.rev], ['in_review', 5])
  assert(r.review_url.includes('studio=1')); assertMatch(r.next, /cannot approve/)
  assertEquals(T.studio_anim_approvals.length, 0)
  assertEquals(T.studio_assets.find((a) => a.id === 'sheet')!.status, 'approved', 'artwork untouched')

  const list = out(await call(h, 'list_animations', { status: 'in_review' }))
  assertEquals(list.animations.map((x: Row) => `${x.character}/${x.name}`), ['hoop_bud/jump_shot'])
})

Deno.test('validate and preview: failures vs warnings, pixel checks, the ball drawn and flying', async () => {
  const { db, T } = await fakeDb()
  const h = handlerFor(db as never, 'user-1')
  const c = out(await call(h, 'create_animation', { asset_id: 'holey', character: 'test', name: 'holes' }))
  const v = out(await call(h, 'validate_animation', { project_id: c.project_id }))
  assertEquals(v.report.ok, false)
  assertEquals(v.report.failures.map((f: Row) => f.code), ['empty_frame'], 'frame 4 is see-through')
  assert(v.report.warnings.some((w: Row) => w.code === 'cropped'), 'art touching the top edge')
  assert(v.report.warnings.some((w: Row) => w.code === 'no_pivot'))
  const rv = await call(h, 'request_animation_review', { project_id: c.project_id })
  assert(rv.isError, 'a revision with failures cannot go to review')

  // an intended hop is a warning, never a failure
  const p = T.studio_anim_projects[0], d = structuredClone(T.studio_anim_revisions[0].doc)
  d.sequences[0].frames[3].excluded = true; d.cells[1].offset = { x: 0, y: -12 }
  const v2 = out(await call(h, 'validate_animation', { project_id: p.id, doc: d }))
  assertEquals(v2.report.ok, true); assert(v2.report.warnings.some((w: Row) => w.code === 'pivot_jump'))

  // preview of the jump shot with the ball
  const s = out(await call(h, 'create_animation', { asset_id: 'sheet', character: 'hoop_bud', name: 'shot' }))
  const sd = structuredClone(T.studio_anim_revisions.at(-1)!.doc)
  sd.cells.forEach((cell: Row) => { cell.points.right_hand = { x: 22, y: 6 } })
  sd.sequences[0].release = sd.sequences[0].frames[1].id; sd.sequences[0].frames[1].events = ['ball_release']; sd.groundY = 31
  sd.attachments = [{ id: 'b1', name: 'ball', sha256: T.studio_assets[1].sha256, assetId: 'ball', width: 8, height: 8, point: 'right_hand', anchor: { x: 4, y: 4 }, scale: 1, behind: false, visible: true, leaveOnRelease: true, launch: { vx: 0, vy: -50, g: 0 } }]
  out(await call(h, 'update_animation', { project_id: s.project_id, save: 'version', doc: sd, base_rev: 1 }))
  const pv = await call(h, 'get_animation_preview', { project_id: s.project_id })
  assert(!pv.isError, pv.content[0].text)
  const info = JSON.parse(pv.content[0].text!)
  assertEquals([info.frames, info.release_frame, info.attachments_not_drawn], [[1, 2, 3, 4], 2, undefined])
  assertEquals(pv.content[1].type, 'image')
  if (Deno.env.get('PREVIEW_OUT')) Deno.writeFileSync(Deno.env.get('PREVIEW_OUT')!, fromBase64(pv.content[1].data!))
  const img = decode(fromBase64(pv.content[1].data!))
  assertEquals([img.width, img.height], [4 + 4 * (32 * info.scale + 4), 4 + 32 * info.scale + 4])
  const at = (x: number, y: number) => [...img.data.slice((y * img.width + x) * 4, (y * img.width + x) * 4 + 3)]
  const sc = info.scale, tile = 32 * sc + 4
  assertEquals(at(4 + Math.floor(22.5 * sc), 4 + Math.floor(6.5 * sc) - 2 * sc), [255, 136, 0], 'frame 1: ball in the hand')
  // frame 3 (one frame after release, 100 ms at vy -50): the ball is 5 px higher than the hand
  assertEquals(at(4 + 2 * tile + Math.floor(22.5 * sc), 4 + Math.floor((6.5 - 5) * sc)), [255, 136, 0], 'frame 3: ball flying up')
  assertEquals(at(4 + tile - 1, 4), [255, 137, 46], 'release frame has the orange border')
})

Deno.test('bad input: rejected sheet, wrong sheet, held attachment rules stay with get_asset', async () => {
  const { db } = await fakeDb()
  const h = handlerFor(db as never, 'user-1')
  const r = await call(h, 'create_animation', { asset_id: 'nope', character: 'x', name: 'y' })
  assert(r.isError); assertMatch(r.content[0].text!, /rejected/)
  const w = await call(h, 'create_animation', { asset_id: 'sheet', character: 'x', name: 'y', doc: { sha256: 'a'.repeat(64) } })
  assert(w.isError); assertMatch(w.content[0].text!, /different sheet/)
  const g = await call(h, 'create_animation', { asset_id: 'sheet', character: 'x', name: 'y', grid: { cols: 3, rows: 1 } })
  assert(g.isError); assertMatch(g.content[0].text!, /does not divide/)
  const v = out(await call(h, 'validate_animation', { asset_id: 'sheet', doc: { cols: 4, rows: 1, cells: [], sequences: [] } }))
  assertEquals(v.report.failures.map((f: Row) => f.code), ['bad_cells'])
})

Deno.test('P6: art makers are listed with costs; paid ones wait on Kody, off ones are refused, nothing calls an image service', async () => {
  const { db, T, calls } = await fakeDb()
  const h = handlerFor(db as never, 'user-1')
  const L = out(await call(h, 'list_art_providers', {}))
  const by = Object.fromEntries(L.providers.map((p: Row) => [p.id, p]))
  assertEquals([by.chatgpt_chat.route.turn, by.claude_code.route.turn, by.openai_worker.route.turn], ['chatgpt_chat', 'claude', 'spitz'])
  assertEquals([by.fal.on, by.fal.route.ok, by.pixellab.route.ok], [false, false, false])

  const c = out(await call(h, 'create_animation', { asset_id: 'sheet', character: 'hoop_bud', name: 'jump_shot' }))
  calls()
  // a plan without create_task writes nothing
  const plan = out(await call(h, 'plan_animation_art', { project_id: c.project_id, what: 'redraw', provider: 'chatgpt_chat', character: 'king', hands: '3 fingers and a thumb' }))
  assertEquals(plan.request.format, 'spitz.artrequest')
  assertEquals([plan.request.layout.cols, plan.request.layout.rows, plan.request.cells.length], [4, 1, 4])
  assertMatch(plan.brief, /new character, king/); assertMatch(plan.brief, /3 fingers and a thumb/)
  assertEquals(calls(), [])
  // free maker: the task goes straight to it, with the sheet as a reference
  const t1 = out(await call(h, 'plan_animation_art', { project_id: c.project_id, what: 'poses', provider: 'chatgpt_chat', poses: [{ name: 'Crossover' }, { name: 'spin move' }],
    create_task: true, project: 'hoop-buds', request_key: 'p6-test-poses-1' }))
  assertEquals([t1.task.turn, T.tasks[0].p_refs, T.tasks[0].p_title], ['chatgpt_chat', [{ type: 'asset', id: 'sheet' }], 'New poses for hoop_bud: crossover, spin_move'])
  assertMatch(T.tasks[0].p_brief, /spitz\.artrequest v1/)
  // paid maker: waits on Kody's turn
  const t2 = out(await call(h, 'plan_animation_art', { project_id: c.project_id, what: 'gear', provider: 'openai_worker', gear: { name: 'football', point: 'held_object' },
    create_task: true, project: 'hoop-buds', request_key: 'p6-test-gear-1' }))
  assertEquals(t2.task.turn, 'spitz'); assertMatch(T.tasks[1].p_brief, /^Kody: this is for OpenAI API worker, which costs money/)
  // off maker: refused, no task
  const t3 = await call(h, 'plan_animation_art', { project_id: c.project_id, what: 'gear', provider: 'pixellab', gear: { name: 'cape', point: 'body_pivot' }, create_task: true, project: 'x', request_key: 'p6-test-off-1' })
  assert(t3.isError); assertMatch(t3.content[0].text!, /PixelLab is off/)
  assertEquals(T.tasks.length, 2)
  // gear must follow a real point
  const bad = await call(h, 'plan_animation_art', { project_id: c.project_id, what: 'gear', provider: 'claude_code', gear: { name: 'hat', point: 'tail' } })
  assert(bad.isError); assertMatch(bad.content[0].text!, /gear.point must be one of/)
})
