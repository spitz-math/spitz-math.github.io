// recall_memory against a throwaway Postgres: the real supabase-js client, the real table and its real row-level security.
// Needs a scratch database holding stubs.sql, tables.sql, the migrations and the studio_memory_v1 table (never the live one):
//   PGHOST=/path/to/socket PGPORT=5999 deno run -A recall_memory.pg.ts
import pg from 'npm:pg@8.13.1'
import { createClient } from 'npm:@supabase/supabase-js@2.119.0'
import { handlerFor } from '../../sprite-drop/supabase/functions/sprite-drop/tools.ts'

const host = Deno.env.get('PGHOST') ?? ''
if (!host.startsWith('/tmp/')) throw new Error('Refusing to run: PGHOST must be a scratch socket folder under /tmp.')
const pool = new pg.Pool({ host, port: Number(Deno.env.get('PGPORT') ?? 5999), user: 'postgres', database: 'postgres' })
const A = '00000000-0000-0000-0000-00000000000a', B = '00000000-0000-0000-0000-00000000000b'
let n = 0, bad = 0
const ck = (l: string, got: unknown, want: unknown = true) => { n++; const ok = JSON.stringify(got) === JSON.stringify(want); if (!ok) bad++; console.log(ok ? 'ok  ' : 'FAIL', l, ok ? '' : JSON.stringify(got)) }

// A tiny stand-in for the REST layer: turns the URLs supabase-js really sends into SQL, run as that signed-in user.
const seen: string[] = []
function rest(who: string | null) {
  return async (input: string | URL | Request, init?: RequestInit) => {
    const u = new URL(input instanceof Request ? input.url : String(input)), method = init?.method ?? 'GET', table = u.pathname.split('/').pop()!
    seen.push(method + ' ' + decodeURIComponent(u.pathname + u.search))
    const vals: unknown[] = [], where: string[] = []
    const id = (s: string) => { if (!/^[a-z_0-9]+$/.test(s)) throw new Error('bad name ' + s); return s }
    for (const [k, v] of u.searchParams) {
      if (['select', 'order', 'offset', 'limit'].includes(k)) continue
      if (v.startsWith('eq.')) where.push(`${id(k)}::text = $${vals.push(v.slice(3))}`)
      else if (v.startsWith('in.(')) where.push(`${id(k)}::text = any($${vals.push(v.slice(4, -1).split(',').map((x) => x.replace(/^"|"$/g, '')))})`)
      else throw new Error('unhandled filter ' + k + '=' + v)
    }
    const w = where.length ? ' where ' + where.join(' and ') : ''
    const order = (u.searchParams.get('order') ?? '').split(',').filter(Boolean).map((o) => id(o.split('.')[0])).join(',')
    const cols = (u.searchParams.get('select') ?? '*').split(',').map(id).join(','), at = Number(u.searchParams.get('offset') ?? 0), lim = Math.min(Number(u.searchParams.get('limit') ?? 1000), 1000)
    const c = await pool.connect()
    try {
      await c.query('begin read only')
      await c.query(`select set_config('request.jwt.claims', $1, true)`, [who ? JSON.stringify({ sub: who, role: 'authenticated' }) : ''])
      await c.query('set local role ' + (who ? 'authenticated' : 'anon'))
      const total = (await c.query(`select count(*)::int c from (select ${cols} from ${id(table)}${w}) x`, vals)).rows[0].c
      const rows = (await c.query(`select coalesce(json_agg(x),'[]') j from (select ${cols} from ${id(table)}${w}${order ? ' order by ' + order : ''} offset ${at} limit ${lim}) x`, vals)).rows[0].j
      return new Response(JSON.stringify(rows), { status: 200, headers: { 'content-type': 'application/json', 'content-range': `${at}-${at + rows.length - 1}/${total}` } })
    } catch (e) { return new Response(JSON.stringify({ message: (e as Error).message }), { status: 403, headers: { 'content-type': 'application/json' } }) }
    finally { await c.query('rollback'); c.release() }
  }
}
export async function recall(who: string | null, args: Record<string, unknown>) {
  const db = createClient('http://scratch.invalid', 'k', { auth: { persistSession: false, autoRefreshToken: false }, global: { fetch: rest(who) as typeof fetch } })
  const res = await handlerFor(db as never, who ?? '').fetch(new Request('http://x/', { method: 'POST', headers: { 'content-type': 'application/json', accept: 'application/json, text/event-stream', 'mcp-protocol-version': '2025-06-18' },
    body: JSON.stringify({ jsonrpc: '2.0', id: 1, method: 'tools/call', params: { name: 'recall_memory', arguments: args } }) }))
  const b = await res.text(), r = JSON.parse(b.startsWith('{') ? b : b.split('\n').find((l) => l.startsWith('data:'))!.slice(5)).result
  // deno-lint-ignore no-explicit-any
  return { err: !!r.isError, text: r.content[0].text, json: (r.isError ? {} : JSON.parse(r.content[0].text)) as any }
}

const T = (i: number) => `1000000${i}-0000-4000-8000-000000000000`
await pool.query(`set session_replication_role=replica; delete from studio_memory_v1; delete from studio_messages; delete from studio_tasks; insert into auth.users(id) values('${A}'),('${B}') on conflict do nothing;
insert into studio_tasks(id,user_id,project,title,brief,turn,created_by,created_by_app,request_key,version,created_at,updated_at) select ('1000000'||i||'-0000-4000-8000-000000000000')::uuid,case when i=9 then '${B}'::uuid else '${A}'::uuid end,case when i in(1,2,9) then 'arcade' else 'locker' end,'Task '||i,'PRIVATE BRIEF','claude_thread','chatgpt_chat','chatgpt.com','request-'||i,6,'2026-01-01','2026-01-05' from generate_series(1,9) i;
insert into studio_messages(task_id,user_id,seq,author,author_app,kind,body,set_turn,request_key,created_at) select t.id,t.user_id,s,'chatgpt_chat','chatgpt.com','review','PRIVATE BODY',null,'msg-'||t.id||s,'2026-01-01'::timestamptz+s*interval '1 day' from studio_tasks t,generate_series(1,5) s; set session_replication_role=default;`)
const add = (by: string, p: string, t: number, seq: number, c: string, s: string, b: string | null = null, r: number | null = null) =>
  pool.query('insert into studio_memory_v1(project,task_id,seq,category,summary,build,replaces,reviewed_by) values($1,$2,$3,$4,$5,$6,$7,$8)', [p, T(t), seq, c, s, b, r, by])
await add(A, 'arcade', 1, 1, 'decision', 'The paddle is blue'); await add(A, 'arcade', 1, 3, 'decision', 'The paddle is red', 'v3', 1)
await add(A, 'arcade', 2, 0, 'context', 'Original brief about paddles'); await add(A, 'locker', 4, 2, 'test', 'Reassigning closes the receipt', 'R6')
await add(B, 'arcade', 9, 2, 'decision', 'B keeps a green paddle'); await add(B, 'arcade', 1, 2, 'test', 'B wrote about a task of A'); await add(A, 'arcade', 9, 3, 'test', 'A wrote about a task of B')
await add(A, 'arcade', 3, 2, 'test', 'Filed under the wrong project')

// deno-lint-ignore no-explicit-any
const refs = (r: any) => (r.json.notes ?? []).map((x: any) => x.source.ref)
let r = await recall(A, {}); if (r.err) console.log(r.text); ck('owner sees only their own notes on tasks they can open', refs(r).sort(), ['10000001 #3', '10000002 brief', '10000004 #2']); ck('owner total', r.json.searched.notes, 4)
r = await recall(B, {}); ck('second account sees only its own', refs(r), ['10000009 #2'])
r = await recall(null, {}); ck('signed out is refused, not told "none"', [r.err, /could not be read/.test(r.text)], [true, true])
r = await recall('00000000-0000-0000-0000-0000000000ff', {}); ck('an unknown account sees nothing', [r.err, refs(r)], [false, []])
r = await recall(A, { query: 'blue' }); ck('old decision leads to the current one', [refs(r), r.json.notes[0].status, r.json.notes[0].replaces[0].post, r.json.notes[0].date.slice(0, 10)], [['10000001 #3'], 'current', 1, '2026-01-04'])
r = await recall(A, { query: 'receipt reassignment' }); ck('other word ending', refs(r), ['10000004 #2'])
r = await recall(A, { query: 'receipt', project: 'arcade' }); ck('project filter', refs(r), [])
for (const x of ["x' or 1=1 --", 'a,b)&select=*', '%', '*', '"', 'paddle),or(1.eq.1', '\\']) { r = await recall(A, { query: x }); ck('odd query is only words: ' + x, /green|wrong project|syntax/.test(r.text), false) }
r = await recall(A, { project: "arcade' or true --" }); ck('odd project finds nothing', [r.err, refs(r)], [false, []])
r = await recall(A, { project: 'arcade&reviewed_by=eq.x' }); ck('project cannot add a filter', [r.err, refs(r)], [false, []])
const all = JSON.stringify(await recall(A, { query: 'paddle' })); ck('no body, brief text or account id in an answer', /PRIVATE|reviewed_by|user_id|0000000000a"/.test(all), false)
ck('only GET, only the three tables, no private column asked for', [...new Set(seen.map((s) => s.split('?')[0]))].sort(), ['GET /rest/v1/studio_memory_v1', 'GET /rest/v1/studio_messages', 'GET /rest/v1/studio_tasks'])
ck('no body, brief or account column requested', seen.some((s) => /select=[^&]*(body|brief|user_id|reviewed_by|\*)/.test(s)), false)
await pool.query('alter table studio_memory_v1 rename to gone'); r = await recall(A, { query: 'paddle' }); ck('missing table is an error', r.err); await pool.query('alter table gone rename to studio_memory_v1')

// size: 3,000 notes in one account
await pool.query(`set session_replication_role=replica; insert into studio_tasks(id,user_id,project,title,brief,turn,created_by,created_by_app,request_key,version,created_at,updated_at) select ('2'||lpad(i::text,7,'0')||'-0000-4000-8000-000000000000')::uuid,'${A}','arcade','T','b',null,'chatgpt_chat','chatgpt.com','big-'||i,7,'2025-01-01','2025-01-01' from generate_series(1,600) i;
insert into studio_messages(task_id,user_id,seq,author,author_app,kind,body,set_turn,request_key,created_at) select t.id,t.user_id,s,'chatgpt_chat','chatgpt.com','review','b',null,'bm-'||t.id||s,'2025-01-02' from studio_tasks t,generate_series(1,5) s where t.id::text like '2%';
insert into studio_memory_v1(project,task_id,seq,category,summary,reviewed_by) select 'arcade',task_id,seq,'test','Bulk note about gears '||seq||' '||task_id,'${A}' from studio_messages where task_id::text like '2%'; set session_replication_role=default; analyze;`)
let t0 = performance.now(); r = await recall(A, { query: 'blue paddle' }); ck('found among 3,000', refs(r), ['10000001 #3']); console.log('INFO', Math.round(performance.now() - t0), 'ms, narrow search over', r.json.searched.notes)
t0 = performance.now(); r = await recall(A, { query: 'gears', limit: 20 }); ck('wide search', [r.json.found, refs(r).length], [3000, 20]); console.log('INFO', Math.round(performance.now() - t0), 'ms, every note matched;', r.text.length, 'characters returned')
console.log('--- ' + n + ' checks, ' + bad + ' failing')
if (import.meta.main) { await pool.end(); Deno.exit(bad ? 1 : 0) }
