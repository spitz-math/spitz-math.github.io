// Unit tests for the P4 animation checks (no network): deno test animdoc.test.ts
import { assert, assertEquals } from 'jsr:@std/assert@1'
import { check, newDoc, normalize, warnKey, type Doc, type Sheet } from './animdoc.ts'
import type { Img } from './proof.ts'

const FW = 40, FH = 40
// a sheet of `n` frames in one row; draw(i, rect) paints solid rectangles into frame i
function sheetOf(n: number, draw: (i: number, rect: (x: number, y: number, w: number, h: number, a?: number) => void) => void): { img: Img; sheet: Sheet; doc: Doc } {
  const img: Img = { w: FW * n, h: FH, px: new Uint32Array(FW * n * FH) }
  for (let i = 0; i < n; i++) draw(i, (x, y, w, h, a = 255) => {
    for (let yy = y; yy < y + h; yy++) for (let xx = x; xx < x + w; xx++) if (xx >= 0 && yy >= 0 && xx < FW && yy < FH) img.px[yy * img.w + i * FW + xx] = ((0x33669900 | a) >>> 0)
  })
  const sheet: Sheet = { id: 'sheet-1', sha256: 'a'.repeat(64), width: FW * n, height: FH }
  const doc = newDoc(sheet, { cols: n, rows: 1, ms: 100 })
  doc.pivot = { x: 20, y: 36 }; doc.groundY = 36
  return { img, sheet, doc }
}
// a plain standing body (12x26) with a small arm that swings a little each frame
const body = (i: number, rect: (x: number, y: number, w: number, h: number, a?: number) => void, dx = 0) => {
  rect(14 + dx, 10, 12, 26); rect(10 + dx, 14 + (i % 4), 4, 8)
}
const codes = (r: { failures: { code: string }[]; warnings: { code: string }[] }) => ({ f: r.failures.map((x) => x.code), w: r.warnings.map((x) => x.code) })
const named = (d: Doc, name: string) => { d.sequences[0].name = name; return d }

Deno.test('a clean standing loop has no failures and none of the new warnings', () => {
  const { img, sheet, doc } = sheetOf(4, (i, r) => body(i, r))
  const r = check(named(doc, 'idle'), sheet, img)
  assertEquals(r.failures, [])
  const bad = ['no_transparency', 'soft_halo', 'stray_pixels', 'scale_change', 'body_jump', 'foot_slide', 'loop_seam', 'duplicate_frame', 'missing_event']
  assertEquals(r.warnings.filter((x) => bad.includes(x.code)), [], JSON.stringify(r.warnings))
})

Deno.test('a frame with no transparent pixels is a failure (background not removed)', () => {
  const { img, sheet, doc } = sheetOf(3, (i, r) => i === 1 ? r(0, 0, FW, FH) : body(i, r))
  const r = check(named(doc, 'idle'), sheet, img)
  assert(codes(r).f.includes('no_transparency'), JSON.stringify(r.failures))
  assert(r.failures.find((x) => x.code === 'no_transparency')!.where.includes('frame 2'))
})

Deno.test('haze and stray specks are warnings', () => {
  const { img, sheet, doc } = sheetOf(3, (i, r) => {
    body(i, r)
    if (i === 0) r(0, 0, FW, 8, 20)                                       // faint haze band
    if (i === 2) { r(2, 2, 1, 1); r(36, 3, 1, 1); r(3, 30, 1, 1); r(37, 33, 1, 1) } // 4 specks
  })
  const r = check(named(doc, 'idle'), sheet, img)
  assert(r.warnings.some((x) => x.code === 'soft_halo' && x.where.includes('frame 1')), JSON.stringify(r.warnings))
  assert(r.warnings.some((x) => x.code === 'stray_pixels' && x.where.includes('frame 3')), JSON.stringify(r.warnings))
})

Deno.test('one frame drawn much bigger is a scale_change warning; another sequence drawn smaller is scale_between_sequences', () => {
  const { img, sheet, doc } = sheetOf(6, (i, r) => {
    if (i === 2) r(8, 2, 24, 34)            // the big one
    else if (i >= 3) r(16, 20, 8, 16)       // a second sequence drawn small
    else body(i, r)
  })
  doc.sequences[0].frames = doc.sequences[0].frames.slice(0, 3)
  doc.sequences.push({ id: 'b', name: 'idle_small', mode: 'loop', release: null, loopStart: null, loopEnd: null, requiredEvents: [],
    frames: [3, 4, 5].map((c) => ({ id: 'f' + c, cell: c, ms: 100, excluded: false, events: [] })) })
  named(doc, 'idle')
  const r = check(doc, sheet, img)
  assert(r.warnings.some((x) => x.code === 'scale_change' && x.where.includes('frame 3')), JSON.stringify(r.warnings))
  assert(r.warnings.some((x) => x.code === 'scale_between_sequences'), JSON.stringify(r.warnings))
})

Deno.test('the body jumping sideways between frames is a body_jump warning', () => {
  const { img, sheet, doc } = sheetOf(4, (i, r) => body(i, r, i === 2 ? 12 : 0))
  const r = check(named(doc, 'idle'), sheet, img)
  assert(r.warnings.some((x) => x.code === 'body_jump' && x.where.includes('frames 2-3')), JSON.stringify(r.warnings))
})

Deno.test('a planted foot sliding in a standing move is foot_slide; an even run cycle is not', () => {
  const { img, sheet, doc } = sheetOf(4, (i, r) => body(i, r))
  doc.cells.forEach((c: Doc, i: number) => { c.points.left_foot = { x: 16 + (i === 2 ? 8 : 0), y: 36 } })
  let r = check(named(doc, 'idle'), sheet, img)
  assert(r.warnings.some((x) => x.code === 'foot_slide'), JSON.stringify(r.warnings))
  // run in place: the planted foot moves back 4 px every frame = even, no warning
  doc.cells.forEach((c: Doc, i: number) => { c.points.left_foot = { x: 30 - 4 * i, y: 36 } })
  doc.sequences[0].frames[0].events = ['foot_contact']
  r = check(named(doc, 'run'), sheet, img)
  assertEquals(r.warnings.filter((x) => x.code === 'foot_slide'), [])
  // one uneven step skates
  doc.cells[3].points.left_foot = { x: 4, y: 36 }
  r = check(named(doc, 'run'), sheet, img)
  assert(r.warnings.some((x) => x.code === 'foot_slide' && x.where.includes('frames 3-4')), JSON.stringify(r.warnings))
})

Deno.test('a sequence name implies events (warning); requiredEvents makes them a failure', () => {
  const { img, sheet, doc } = sheetOf(4, (i, r) => body(i, r))
  let r = check(named(doc, 'jump'), sheet, img)
  assertEquals(r.warnings.filter((x) => x.code === 'missing_event').length, 2)
  doc.sequences[0].requiredEvents = ['jump_start', 'land']
  doc.sequences[0].frames[0].events = ['jump_start']
  r = check(doc, sheet, img)
  assertEquals(r.failures.map((x) => x.code), ['missing_required_event'])
  assert(r.failures[0].message.includes('"land"'))
  doc.sequences[0].frames[3].events = ['land']
  assertEquals(check(doc, sheet, img).failures, [])
  doc.sequences[0].requiredEvents = ['Not A Slug']
  assert(codes(check(doc, sheet, img)).f.includes('bad_events'))
})

Deno.test('two different cells with the same pixels back to back are a duplicate_frame warning', () => {
  const { img, sheet, doc } = sheetOf(4, (i, r) => body(i === 2 ? 1 : i, r))
  const r = check(named(doc, 'idle'), sheet, img)
  assert(r.warnings.some((x) => x.code === 'duplicate_frame' && x.where.includes('frames 2-3')), JSON.stringify(r.warnings))
})

Deno.test('a loop whose last frame does not lead back to the first is a loop_seam warning; once mode is not checked', () => {
  // a smooth arm raise 0..3 then the loop snaps back down: the last pose is far from the first
  const { img, sheet, doc } = sheetOf(5, (i, r) => { r(14, 10, 12, 26); r(26, 28 - i * 2, 12, 8) })
  let r = check(named(doc, 'wave'), sheet, img)
  assert(r.warnings.some((x) => x.code === 'loop_seam' && x.where.includes('5→1')), JSON.stringify(r.warnings))
  doc.sequences[0].mode = 'once'
  r = check(doc, sheet, img)
  assertEquals(r.warnings.filter((x) => x.code === 'loop_seam'), [])
  doc.sequences[0].mode = 'pingpong'
  assertEquals(check(doc, sheet, img).warnings.filter((x) => x.code === 'loop_seam'), [])
})

Deno.test('a warning marked as intended moves to acknowledged and the summary says so', () => {
  const { img, sheet, doc } = sheetOf(4, (i, r) => body(i, r, i === 2 ? 12 : 0))
  named(doc, 'idle')
  const first = check(doc, sheet, img), jumps = first.warnings.filter((x) => x.code === 'body_jump')
  assertEquals(jumps.length, 2) // into the dodge and back out
  doc.ackWarnings = jumps.map(warnKey)
  const r = check(doc, sheet, img)
  assert(!r.warnings.some((x) => x.code === 'body_jump'))
  assertEquals(r.acknowledged.map((x) => x.code), ['body_jump', 'body_jump'])
  assert(r.summary.includes('2 marked as intended'))
  doc.ackWarnings = 'everything'
  assert(codes(check(doc, sheet, img)).f.includes('bad_ack'))
})

Deno.test('normalize keeps requiredEvents and ackWarnings', () => {
  const { sheet, doc } = sheetOf(2, () => {})
  doc.sequences[0].requiredEvents = ['land']; doc.ackWarnings = ['no_pivot|pivot']
  const n = normalize(doc, sheet)
  assertEquals(n.sequences[0].requiredEvents, ['land'])
  assertEquals(n.ackWarnings, ['no_pivot|pivot'])
  delete doc.sequences[0].requiredEvents
  assertEquals(normalize(doc, sheet).sequences[0].requiredEvents, [])
})

Deno.test('never_released only when no sequence has a release frame (idle and run beside a shot are fine)', () => {
  const { img, sheet, doc } = sheetOf(4, (i, r) => body(i, r))
  named(doc, 'idle')
  doc.attachments = [{ id: 'b1', name: 'ball', sha256: 'b'.repeat(64), assetId: 'ball', width: 8, height: 8, point: 'right_hand', anchor: { x: 4, y: 4 },
    scale: 1, behind: false, visible: true, leaveOnRelease: true, launch: { vx: 60, vy: -120, g: 300 } }]
  const nr = (d: Doc) => check(d, sheet, img).warnings.filter((x) => x.code === 'never_released')
  assertEquals(nr(doc).length, 1)
  assertEquals(nr(doc)[0].where, 'attachments (ball)')
  const shot = structuredClone(doc.sequences[0]); shot.id = 's2'; shot.name = 'pass'; shot.mode = 'once'; shot.release = shot.frames[2].id
  shot.frames[2].events = ['ball_release']
  doc.sequences.push(shot)
  assertEquals(nr(doc), [])
})
