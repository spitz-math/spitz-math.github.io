// Unit tests for P6 art requests (no network): deno test artplan.test.ts
import { assert, assertEquals, assertMatch, assertThrows } from 'jsr:@std/assert@1'
import { newDoc, type Sheet } from './animdoc.ts'
import { artRequest, briefFor, PROVIDERS, routeFor } from './artplan.ts'

const sheet: Sheet = { id: 'sheet-1', sha256: 'a'.repeat(64), width: 1440, height: 1200 }
const shot = () => {
  const d = newDoc(sheet, { cols: 4, rows: 3, ms: 100 })
  d.groundY = 386; d.pivot = { x: 180, y: 386 }
  const s = d.sequences[0]; s.name = 'jump_shot'; s.mode = 'once'; s.frames = s.frames.slice(2, 6)
  s.frames[2].events = ['ball_release']; s.release = s.frames[2].id
  d.cells[4].points.held_object = { x: 244, y: 59 }
  return d
}

Deno.test('every provider that costs money or is off can never be started by an AI', () => {
  for (const p of PROVIDERS) {
    const r = routeFor(p.id)
    if (!p.on) assertEquals(r.ok, false, p.id)
    else if (p.cost === 'paid') assertEquals(r.turn, 'spitz', p.id)
    else assertEquals(r.turn, p.turn, p.id)
  }
  assertEquals(routeFor('openai_worker', true).turn, 'openai_worker', 'Kody himself can send it')
  assertEquals(routeFor('fal', true).ok, false, 'off stays off even for Kody until it is turned on in code')
  assertEquals(routeFor('midjourney').ok, false)
})

Deno.test('redraw keeps the layout and names each cell from the sequences', () => {
  const r = artRequest(shot(), sheet, { what: 'redraw', provider: 'chatgpt_chat' }, { character: 'hoop_bud', animation: 'jump_shot' })
  assertEquals([r.layout.width, r.layout.height, r.cells.length], [1440, 1200, 12])
  assertEquals(r.cells[4].name, 'jump_shot 3'); assertMatch(r.cells[4].used_in[0], /ball_release · release/)
  assertEquals(r.cells[0].name, 'cell 1')
  const b = briefFor(r)
  assertMatch(b, /4 columns x 3 rows of 360 x 400 px cells/); assertMatch(b, /feet rest on the line 386 px/)
  assertMatch(b, /leave the hand open/); assertMatch(b, /same number of fingers/)
  assert(!/costs money/.test(b))
})

Deno.test('poses get their own small grid; gear gets one square canvas; bad asks throw', () => {
  const p = artRequest(shot(), sheet, { what: 'poses', provider: 'chatgpt_chat', poses: [{ name: 'Crossover!' }, { name: 'spin' }, { name: 'fade' }, { name: 'dunk' }, { name: 'block' }] })
  assertEquals([p.layout.cols, p.layout.rows, p.cells.map((c) => c.name)], [4, 2, ['crossover', 'spin', 'fade', 'dunk', 'block']])
  const g = artRequest(shot(), sheet, { what: 'gear', provider: 'openai_worker', gear: { name: 'Football', point: 'held_object' } })
  assertEquals([g.gear!.name, g.gear!.size, g.layout.width], ['football', 86, 344])
  assertMatch(briefFor(g), /must not include any hand/); assertMatch(briefFor(g), /costs money/)
  assertThrows(() => artRequest(shot(), sheet, { what: 'poses', provider: 'chatgpt_chat', poses: [] }))
  assertThrows(() => artRequest(shot(), sheet, { what: 'gear', provider: 'chatgpt_chat', gear: { name: 'x', point: 'tail' } }))
  assertThrows(() => artRequest(shot(), sheet, { what: 'video' as never, provider: 'chatgpt_chat' }))
})
