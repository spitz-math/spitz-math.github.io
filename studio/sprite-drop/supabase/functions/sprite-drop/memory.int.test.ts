// recall_memory over real MCP calls, with a stand-in for the database.
// Row-level security itself is checked against Postgres in studio/reliability/tests/recall_memory.pg.ts.
// npx deno test --allow-net --allow-env --allow-read memory.int.test.ts
import { assert, assertEquals } from 'jsr:@std/assert@1'
import { handlerFor } from './tools.ts'
import { hit, readQuery, stem } from './memory.ts'

type Row = Record<string, unknown>
const id = (n: number) => String(n).padStart(8, 'a') + '-0000-4000-8000-000000000000'
const T1 = id(1), T2 = id(2), T3 = id(3)
const note = (project: string, task_id: string, seq: number, category: string, summary: string, build: string | null = null, replaces: number | null = null) => ({ project, task_id, seq, category, summary, build, replaces })

function world() {
  const tables: Record<string, Row[]> = {
    studio_memory_v1: [
      note('pinball', T1, 1, 'decision', 'Scores count in hundreds under the old plan.'),
      note('pinball', T1, 4, 'decision', 'Scores count in thousands.', null, 1),
      note('pinball', T1, 9, 'decision', 'Points come only from signed-in rounds.', null, 4),
      note('pinball', T1, 5, 'test', 'The flipper passed 40 checks.', '8dd5a35'),
      note('dress-up', T2, 0, 'context', 'A brief about outfits.'),
      note('dress-up', T2, 2, 'decision', 'Velvet Crown needs three matching hats. Recolors share one shelf.'),
      note('dress-up', T2, 3, 'build', 'Shipped the closet page.', '6545daf'),
      note('studio', T3, 6, 'test', 'Reassigning the task closed the receipt immediately.', 'R6'),
    ],
    studio_tasks: [
      { id: T1, title: 'Pinball work', status: 'open', version: 12, created_at: '2026-01-01T00:00:00Z', brief: 'RAW BRIEF', user_id: 'u' },
      { id: T2, title: 'Dress up', status: 'done', version: 4, created_at: '2026-01-02T00:00:00Z', brief: 'RAW BRIEF', user_id: 'u' },
      { id: T3, title: 'Receipts for a@b.example', status: 'open', version: 7, created_at: '2026-01-03T00:00:00Z', brief: 'RAW BRIEF', user_id: 'u' },
    ],
    studio_messages: [], studio_assets: [], studio_drop_log: [],
  }
  for (const n of tables.studio_memory_v1) if (n.seq) tables.studio_messages.push({ task_id: n.task_id, seq: n.seq, created_at: `2026-02-${String(n.seq).padStart(2, '0')}T00:00:00Z`, body: 'RAW BODY' })
  const log: string[] = [], state = { fail: '', shift: 0 }
  const from = (t: string) => {
    let cols: string[] = [], counted = false, range: [number, number] | null = null
    const f: ((r: Row) => boolean)[] = [], order: string[] = []
    // deno-lint-ignore no-explicit-any
    const q: any = {
      select: (c: string, o?: { count?: string }) => (cols = c.split(',').map((x) => x.trim()), counted = !!o?.count, log.push(t + ':' + c), q),
      eq: (k: string, v: unknown) => (f.push((r) => r[k] === v), q),
      in: (k: string, v: unknown[]) => (f.push((r) => v.includes(r[k])), q),
      order: (k: string) => (order.push(k), q),
      range: (x: number, y: number) => (range = [x, y], q),
      then: (ok: (v: unknown) => unknown) => {
        if (state.fail === t) return ok({ data: null, count: null, error: { message: `relation "${t}" does not exist` } })
        let r = tables[t].filter((x) => f.every((p) => p(x)))
        r = [...r].sort((a, b) => { for (const k of order) if (a[k] !== b[k]) return (a[k] as string) < (b[k] as string) ? -1 : 1; return 0 })
        const count = counted ? r.length + (state.shift > 0 ? state.shift-- : 0) : null
        r = r.slice(range ? range[0] : 0, Math.min(range ? range[1] + 1 : 1000, (range ? range[0] : 0) + 1000))
        return ok({ data: r.map((x) => Object.fromEntries(cols.map((c) => { assert(c in x || c === '*', 'column ' + c); return [c, x[c]] }))), count, error: null })
      },
    }
    for (const w of ['insert', 'update', 'upsert', 'delete']) q[w] = () => { log.push('WRITE ' + t); return q }
    return q
  }
  const rpc = (fn: string) => { log.push('RPC ' + fn); return Promise.resolve({ data: null, error: null }) }
  return { tables, log, state, h: handlerFor({ from, rpc, storage: { from: () => ({}) } } as never, 'u') }
}
async function ask(w: ReturnType<typeof world>, args: Row) {
  const headers = { 'content-type': 'application/json', accept: 'application/json, text/event-stream', 'mcp-protocol-version': '2025-06-18' }
  const res = await w.h.fetch(new Request('http://x/', { method: 'POST', headers, body: JSON.stringify({ jsonrpc: '2.0', id: 1, method: 'tools/call', params: { name: 'recall_memory', arguments: args } }) }))
  const body = await res.text(), j = JSON.parse(body.startsWith('{') ? body : body.split('\n').find((l) => l.startsWith('data:'))!.slice(5))
  const r = j.result, text = r.content[0].text
  // deno-lint-ignore no-explicit-any
  return { err: !!r.isError, text, json: (r.isError ? null : JSON.parse(text)) as any, refs: r.isError ? [] : JSON.parse(text).notes.map((n: any) => n.project + ' ' + n.source.ref) }
}
// A note with a complete source: its post has a date and its task has moved past it.
function add(w: ReturnType<typeof world>, n: ReturnType<typeof note>) {
  w.tables.studio_memory_v1.push(n)
  w.tables.studio_messages.push({ task_id: n.task_id, seq: n.seq, created_at: '2026-03-01T00:00:00Z', body: 'RAW BODY' })
  const t = w.tables.studio_tasks.find((t) => t.id === n.task_id)!
  t.version = Math.max(t.version as number, n.seq + 1)
}
const R = (n: string, s: number) => n + ' #' + s
const P = T1.slice(0, 8), D = T2.slice(0, 8), S = T3.slice(0, 8)

Deno.test('finds a note by key words, a question, part of a word and other word endings', async () => {
  const w = world(), want = ['dress-up ' + R(D, 2)]
  for (const query of ['Velvet Crown', 'velvet', 'velv crow', 'What qualifies for Velvet Crown?', 'recoloring', 'VELVET  crown!!', '\u201cvelvet\u201d'])
    assertEquals((await ask(w, { query })).refs, want, query)
  for (const query of ['reassign', 'reassigning receipt', 'receipt reassignment', 'receipts reassigned', 'What happens to a receipt on reassignment?'])
    assertEquals((await ask(w, { query })).refs, ['studio ' + R(S, 6)], query)
})

Deno.test('project, type, build, task and post filters are exact and combine', async () => {
  const w = world()
  assertEquals((await ask(w, { query: 'velvet', project: 'studio' })).refs, [])
  assertEquals((await ask(w, { query: 'velvet', project: 'dress-up' })).refs.length, 1)
  assertEquals((await ask(w, { type: 'build' })).refs, ['dress-up ' + R(D, 3)])
  assertEquals((await ask(w, { build: '8dd5' })).refs, ['pinball ' + R(P, 5)])
  assertEquals((await ask(w, { build: 'dd5a' })).refs, [], 'a build matches from its start')
  assertEquals((await ask(w, { task: P, post: 5 })).refs, ['pinball ' + R(P, 5)])
  assertEquals((await ask(w, { query: T1 + ' #5' })).refs, ['pinball ' + R(P, 5)])
  assertEquals((await ask(w, { task: D, post: 0 })).json.notes[0].source.ref, D + ' brief')
  assertEquals((await ask(w, { task: D, post: 0 })).json.notes[0].date, '2026-01-02T00:00:00Z')
  assertEquals((await ask(w, { task: 'zz', post: 5 })).err, true)
})

Deno.test('a replaced decision always leads to the current one, even past the limit', async () => {
  const w = world()
  for (const query of ['hundreds', 'thousands', 'signed-in rounds']) {
    const r = await ask(w, { query, limit: 1 })
    assertEquals(r.refs, ['pinball ' + R(P, 9)], query)
    assertEquals(r.json.notes[0].status, 'current')
    assertEquals(r.json.notes[0].replaces.map((x: Row) => x.post), [4, 1])
  }
  assertEquals((await ask(w, { query: 'hundreds' })).json.notes[0].matched_older_version, [R(P, 1)])
  const both = await ask(w, { query: 'scores count' })
  assertEquals(both.refs, ['pinball ' + R(P, 9)], 'two old versions, one answer')
  assertEquals(both.json.notes[0].matched_older_version.length, 2)
  const old = (await ask(w, { task: P, post: 1 })).json.notes[0]
  assertEquals([old.source.post, old.status, old.replaced_by.post], [1, 'REPLACED, do not follow', 9])
})

Deno.test('a named source is never swapped for another task, however well the other one fits', async () => {
  const w = world()
  add(w, note('dress-up', T2, 1, 'decision', 'Bronze gala outfits.'))
  for (const query of [`${P} #1 bronze gala outfits`, `${P}#1 bronze gala outfits`, `bronze gala outfits #1 in ${P}`, `${T1} #1 bronze gala outfits`, `${P} bronze gala outfits`])
    assertEquals((await ask(w, { query, limit: 1 })).refs, [], query)
  assertEquals((await ask(w, { query: P + ' bronze gala outfits', post: 1 })).refs, [])
  assertEquals((await ask(w, { query: P + ' #1', task: D })).refs, [], 'words and filter name different tasks')
  assertEquals((await ask(w, { query: D + ' #1 bronze gala outfits' })).refs, ['dress-up ' + R(D, 1)])
  const old = (await ask(w, { query: P + ' #1 hundreds' })).json.notes[0]
  assertEquals([old.source.post, old.status, old.replaced_by.post], [1, 'REPLACED, do not follow', 9])
  assertEquals((await ask(w, { query: `${P} #5 ${D} #3` })).refs.sort(), ['dress-up ' + R(D, 3), 'pinball ' + R(P, 5)])
  assertEquals((await ask(w, { query: `#5 in ${P} and #3 in ${D}` })).refs.sort(), ['dress-up ' + R(D, 3), 'pinball ' + R(P, 5)])
  assertEquals((await ask(w, { query: `#3 in ${D}` })).refs, ['dress-up ' + R(D, 3)])
  assertEquals((await ask(w, { query: `#5 (${P}), #4 (${P})` })).refs.sort(), ['pinball ' + R(P, 4), 'pinball ' + R(P, 5)])
  const doubt = await ask(w, { query: `${P} and ${D} #3` })
  assert(doubt.err && doubt.text.includes('which post belongs'))
  assertEquals((await ask(w, { query: P + ' flipper' })).refs, ['pinball ' + R(P, 5)])
  assertEquals((await ask(w, { query: 'closet 0000abc1' })).refs, [], 'an unknown commit is never a partial match')
  assertEquals((await ask(w, { query: '6545daf0123456789012345678901234567890ab' })).refs, ['dress-up ' + R(D, 3)], 'a full commit finds its short form')
})

Deno.test('a source that did not come back whole hides its chain and says so, and never revives an older decision', async () => {
  const breaks: Record<string, (w: ReturnType<typeof world>) => unknown> = {
    'newest date missing': (w) => w.tables.studio_messages = w.tables.studio_messages.filter((m) => !(m.task_id === T1 && m.seq === 9)),
    'oldest date missing': (w) => w.tables.studio_messages = w.tables.studio_messages.filter((m) => !(m.task_id === T1 && m.seq === 1)),
    'date is not a date': (w) => w.tables.studio_messages.find((m) => m.task_id === T1 && m.seq === 9)!.created_at = 'soon',
    'no tasks': (w) => w.tables.studio_tasks = [],
    'task older than its post': (w) => w.tables.studio_tasks[0].version = 9,
    'task version missing': (w) => w.tables.studio_tasks[0].version = null,
    'replaced note missing': (w) => w.tables.studio_memory_v1 = w.tables.studio_memory_v1.filter((n) => !(n.task_id === T1 && n.seq === 1)),
  }
  for (const [name, broken] of Object.entries(breaks)) {
    const w = world()
    broken(w)
    for (const args of [{ query: 'signed-in rounds' }, { query: 'thousands' }, { task: P, post: 4 }]) {
      const r = await ask(w, args)
      assert(r.err && r.text.includes('not a "no notes" answer'), name)
      assert(!/thousands|hundreds|signed-in/.test(r.text), name)
    }
  }
  const w = world()
  breaks['newest date missing'](w)
  const r = await ask(w, {})
  assertEquals(r.refs.length, 5, 'the other notes still come back, the flipper test from the same task included')
  assert(r.json.source_incomplete.startsWith(`1 more matching note(s) (${R(P, 9)})`))
  assert(!/thousands|hundreds|signed-in/.test(r.text))
})

Deno.test('a build or test note is never called current, and says when the task moved on', async () => {
  const n = (await ask(world(), { query: 'flipper' })).json.notes[0]
  assertEquals([n.status, n.type, n.source.posts_since, n.date, n.source.task_status], [undefined, 'test', 6, '2026-02-05T00:00:00Z', 'open'])
  assertEquals(n.source.link, 'https://dev.spitzmath.com/#task=' + T1)
})

Deno.test('reads only: no write, no rpc, no message body, brief or account column', async () => {
  const w = world()
  const out = [await ask(w, {}), await ask(w, { query: 'velvet' }), await ask(w, { query: 'nothinglikethis' })].map((r) => r.text).join('')
  assert(!w.log.some((l) => /WRITE|RPC|\bbody\b|\bbrief\b|user_id|reviewed_by|\*/.test(l)), w.log.join('\n'))
  assert(!/RAW|user_id|reviewed_by/.test(out))
  assert(!out.includes('a@b.example'), 'an unsafe task title is left out')
})

Deno.test('a note that slipped past the table check is held back and counted, and its older version is not revived', async () => {
  const w = world()
  w.tables.studio_memory_v1.find((n) => n.task_id === T1 && n.seq === 9)!.summary = 'Points: write to x@y.example'
  const r = await ask(w, { query: 'thousands' })
  assertEquals([r.refs, r.json.withheld], [[], 1])
  assert(!r.text.includes('x@y.example'))
  const old = await ask(w, { task: P, post: 4 })
  assertEquals(old.json.notes[0].status, 'REPLACED, do not follow')
  assert(!old.text.includes('x@y.example'))
})

Deno.test('nothing found, wrong project, partial match and a broken read all say different things', async () => {
  const w = world()
  assert((await ask(w, { query: 'zebra' })).json.next.includes('does not mean it never happened'))
  assert((await ask(w, { project: 'pinbal' })).json.next.includes('Projects with notes: dress-up, pinball, studio'))
  const loose = await ask(w, { query: 'velvet zebra' })
  assertEquals([loose.refs.length, loose.json.notes[0].words_not_found], [1, ['zebra']])
  assert(loose.json.next.includes('match only some'))
  assertEquals((await ask(w, { query: 'velvet zebra yak' })).refs.length, 0)
  assertEquals((await ask(w, { query: '???' })).err, true)
  for (const t of ['studio_memory_v1', 'studio_tasks', 'studio_messages']) {
    w.state.fail = t
    const r = await ask(w, { query: 'velvet' })
    assert(r.err && r.text.includes('could not be read'), t)
  }
})

Deno.test('more than one page is read in full, and a list that moves mid-read is read again', async () => {
  const w = world()
  for (let i = 0; i < 2300; i++) { const t = 'b' + String(i).padStart(7, '0') + '-0000-4000-8000-000000000000'; w.tables.studio_memory_v1.push(note('zz-big', t, 1, 'context', 'Filler number ' + i)); w.tables.studio_tasks.push({ id: t, title: 't', status: 'done', version: 2, created_at: '2025-01-01T00:00:00Z' }); w.tables.studio_messages.push({ task_id: t, seq: 1, created_at: '2025-01-01T00:00:00Z' }) }
  const r = await ask(w, { query: 'filler', limit: 20 })
  assertEquals([r.json.found, r.refs.length, r.json.searched.notes], [2300, 20, 2308])
  assert(r.json.next.startsWith('Showing 20 of 2300'))
  assertEquals((await ask(w, { query: 'number 2299' })).refs, ['zz-big b0002299 #1'])
  w.state.shift = 1
  assertEquals((await ask(w, { query: 'velvet' })).refs.length, 1)
  w.state.shift = 99
  assert((await ask(w, { query: 'velvet' })).text.includes('kept changing'))
})

Deno.test('a rare word outranks a common one when no note has them all', async () => {
  const w = world()
  for (let i = 10; i < 30; i++) add(w, note('pinball', T1, i, 'test', 'Fit and check ' + i))
  add(w, note('pinball', T1, 40, 'test', 'Check that offline play works'))
  assertEquals((await ask(w, { query: 'fit offline zebra yak' })).refs.length, 0)
  assertEquals((await ask(w, { query: 'fit check offline', limit: 1 })).refs, ['pinball ' + R(P, 40)])
})

Deno.test('query reading', () => {
  assertEquals(readQuery('What qualifies for Velvet Crown?').words, ['qualifies', 'velvet', 'crown'])
  assertEquals(readQuery("Spitz's R13 #30").words, ['r13'])
  assertEquals(readQuery('#30').refs, [{ task: null, post: 30 }])
  for (const q of ['aaaaaaa1 #4', 'aaaaaaa1#4', '(aaaaaaa1, #4)', '#4 on aaaaaaa1', 'aaaaaaa1 post 4', 'AAAAAAA1: #4'])
    assertEquals(readQuery(q).refs, [{ task: 'aaaaaaa1', post: 4 }], q)
  assertEquals(readQuery('aaaaaaa1 #4 and aaaaaaa2 #2, #3').refs, [{ task: 'aaaaaaa1', post: 4 }, { task: 'aaaaaaa2', post: 2 }, { task: 'aaaaaaa2', post: 3 }])
  assertEquals(readQuery('0d4ac148 release'), { words: ['0d4ac148', 'release'], refs: [], unclear: false }, 'on its own it may be a commit')
  assertEquals(readQuery('post 3 scores').refs, [])
  const two = [{ task: 'aaaaaaa1', post: 5 }, { task: 'aaaaaaa2', post: 3 }]
  for (const q of ['#5 in aaaaaaa1 and #3 in aaaaaaa2', 'aaaaaaa1 #5, aaaaaaa2 #3', 'post 5 in aaaaaaa1 and post 3 of task aaaaaaa2', '#5 (in aaaaaaa1), #3 from aaaaaaa2', '#5  in\naaaaaaa1 & #3 in aaaaaaa2'])
    assertEquals([readQuery(q).refs, readQuery(q).words, readQuery(q).unclear], [two, [], false], q)
  assertEquals(readQuery('#3 in aaaaaaa2'), { words: [], refs: [{ task: 'aaaaaaa2', post: 3 }], unclear: false })
  assertEquals(readQuery('#3 and #5 in aaaaaaa2').refs.map((r) => r.task + '#' + r.post).sort(), ['aaaaaaa2#3', 'aaaaaaa2#5'])
  for (const q of ['#5 (aaaaaaa1), #4 (aaaaaaa1)', '#5 in aaaaaaa1 and #4 in aaaaaaa1', 'aaaaaaa1 #5 aaaaaaa1 #4', '#5 aaaaaaa1 #4 aaaaaaa1', 'aaaaaaa1 aaaaaaa1 #5 #4', '#5 [aaaaaaa1] #4 [aaaaaaa1]'])
    assertEquals([readQuery(q).refs, readQuery(q).words, readQuery(q).unclear], [[{ task: 'aaaaaaa1', post: 5 }, { task: 'aaaaaaa1', post: 4 }], [], false], q)
  assertEquals(readQuery('#5 (aaaaaaa1), #3 (aaaaaaa2)').refs, two)
  for (const q of ['aaaaaaa1 and aaaaaaa2 #3', '#5 aaaaaaa1 #3 aaaaaaa2', '#5, #3 in aaaaaaa1 aaaaaaa2', 'aaaaaaa1 #1, #3 and #5 in aaaaaaa2', '#4 aaaaaaa1, #3 in aaaaaaa2'])
    assertEquals(readQuery(q).unclear, true, q)
  assertEquals(readQuery('what is it').words, ['what', 'is', 'it'], 'all filler is kept rather than searching everything')
  assertEquals([stem('reassignment'), stem('reassigning'), stem('receipts'), stem('0d4ac148'), stem('bus')], ['reassign', 'reassign', 'receipt', '0d4ac148', 'bus'])
  assertEquals(readQuery('What did Kody decide about the shop?').words, ['shop'])
  assertEquals([hit('gear', 'gear', ['gear']), hit('gear', 'gears', ['gears']), hit('gearing', 'gears', ['gears'])], [1, 0.8, 0.6])
  assertEquals(hit('receipt', 'receive the parcel', ['receive', 'the', 'parcel']), 0)
})
