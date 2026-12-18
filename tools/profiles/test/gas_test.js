// Runs Code.gs in Node with fake Apps Script services.
// node tools/profiles/test/gas_test.js tools/profiles/apps_script/Code.gs
const fs = require('fs'), crypto = require('crypto'), vm = require('vm');
const src = fs.readFileSync(process.argv[2], 'utf8');
let email = '', now = Date.now(), lockFree = true;
const OWNER = 'kody@school.org';
const props = {}, cache = {};
const rows = { progress: [['h']], profiles: [['h']], people: [['h']], grants: [['h']], names: [['h'], ['77001', 'maria lopez']], recover: [['h']] };
const b64ws = b => Buffer.from(b).toString('base64').replace(/\+/g, '-').replace(/\//g, '_');
const sheet = n => ({
  getLastRow: () => rows[n].length,
  appendRow: r => rows[n].push(r.slice()),
  getRange: (a, b, c, d) => {
    if (a === 'A:A') return { createTextFinder: t => ({ matchEntireCell: () => ({ findNext: () => { const i = rows[n].findIndex(r => String(r[0]) === t); return i < 0 ? null : { getRow: () => i + 1 }; } }) }) };
    if (typeof a === 'string') return { setNumberFormat() {} };
    const R = a - 1, C = b - 1, H = c || 1, W = d || 1;
    const block = () => Array.from({ length: H }, (_, i) => Array.from({ length: W }, (_, j) => (rows[n][R + i] || [])[C + j] ?? ''));
    return {
      getValue: () => block()[0][0], getValues: block, getDisplayValues: () => block().map(r => r.map(String)),
      setValue: v => { (rows[n][R] = rows[n][R] || [])[C] = v; },
      setValues: v => v.forEach((r, i) => r.forEach((x, j) => { (rows[n][R + i] = rows[n][R + i] || [])[C + j] = x; }))
    };
  }
});
const ctx = {
  JSON, Math, String, Number, Array, Object, Error, console: { error() {} },
  Date: class extends Date { constructor(...a) { super(...(a.length ? a : [now])); } static now() { return now; } },
  Session: { getActiveUser: () => ({ getEmail: () => email }), getEffectiveUser: () => ({ getEmail: () => OWNER }) },
  PropertiesService: { getScriptProperties: () => ({ getProperty: k => props[k] || null, setProperty: (k, v) => props[k] = v }) },
  CacheService: { getScriptCache: () => ({ get: k => cache[k] || null, put: (k, v) => cache[k] = v, remove: k => delete cache[k] }) },
  LockService: { getScriptLock: () => ({ tryLock: () => lockFree, waitLock() {}, releaseLock() {} }) },
  SpreadsheetApp: { openById: () => ({ getSheetByName: n => rows[n] ? sheet(n) : null, insertSheet: n => { rows[n] = [[]]; return sheet(n); } }), flush() {}, create: () => { throw new Error('no'); } },
  Utilities: {
    Charset: { UTF_8: 1 }, getUuid: () => crypto.randomUUID(),
    computeHmacSha256Signature: (v, k) => Array.from(crypto.createHmac('sha256', k).update(v).digest()).map(x => x > 127 ? x - 256 : x),
    base64EncodeWebSafe: v => b64ws(typeof v === 'string' ? Buffer.from(v, 'utf8') : Buffer.from(v.map(x => (x + 256) % 256))),
    base64DecodeWebSafe: s => Buffer.from(s.replace(/-/g, '+').replace(/_/g, '/'), 'base64'),
    newBlob: b => ({ getDataAsString: () => Buffer.from(b).toString('utf8') })
  },
  HtmlService: { XFrameOptionsMode: { ALLOWALL: 1 }, createHtmlOutput: h => ({ h, setTitle() { return this; }, setXFrameOptionsMode() { return this; } }) },
  Logger: { log() {} }
};
vm.createContext(ctx); vm.runInContext(src, ctx); props.SHEET_ID = 'x';

const hello = as => { email = as; const h = ctx.doGet({ parameter: { origin: 'https://spitzmath.com', nonce: 'n1' } }).h; return { m: JSON.parse(h.match(/var m=(\{.*?\}),o=/)[1]), h }; };
const pidFor = as => { email = as; const m = JSON.parse(ctx.doGet({ parameter: { nonce: 'x' } }).h.match(/var m=(\{.*?\}),o=/)[1]); return m.pid; };
const api = (as, req, expect) => { const e = expect !== undefined ? expect : (as ? pidFor(as) : 'none'); email = as; return JSON.parse(JSON.stringify(ctx.api(Object.assign({ expect: e }, req)))); };
let ok = 0, bad = 0; const t = (n, c) => { c ? ok++ : bad++; console.log((c ? 'PASS ' : 'FAIL ') + n); };
const A = 'jane.doe@school.org', B = 'sam.lee@school.org';

// identity
let a = hello(A).m; t('A signs in, no email or name in hello', a.ok && a.pid && !JSON.stringify(a).includes('@'));
t('same student -> same pid', hello(A).m.pid === a.pid);
let b = hello(B).m; t('B different pid', b.pid !== a.pid);
t('student domain accepted by default', hello('kid123@students.school.org').m.ok);
props.DOMAINS = 'school.org'; t('DOMAINS narrows: other domain -> NOTSCHOOL', hello('x@gmail.com').m.reason === 'NOTSCHOOL'); props.DOMAINS = '';
t('no sign-in -> NOSIGNIN', hello('').m.reason === 'NOSIGNIN');
t('signed-out api refused', api('', { op: 'read' }).reason === 'NOSIGNIN');
{ const js = hello(A).h.match(/<script>([\s\S]*)<\/script>/)[1]; let p = true; try { new Function(js); } catch (e) { p = false; } t('bridge script parses and calls api', p && js.includes('.api(r.req)')); }
let r = api(A, { op: 'read' }); t('read answers with its pid', r.ok && r.pid === a.pid && r.name === 'Jane D.');

// public surface: editor tools refuse students; reset is gone
for (const f of ['setup', 'recoverFromSheet', 'lookupStudent']) { let threw = false; email = B; try { ctx[f](); } catch (e) { threw = /owner/.test(e.message); } t(f + ' refuses a student caller', threw); }
t('resetMe removed', api(A, { op: 'resetMe' }).reason === 'BADOP');
t('bad game', api(A, { op: 'startMatch', game: 'zzz' }).reason === 'BADGAME');

// match credit
const start = as => api(as, { op: 'startMatch', game: 'poc' }).ticket;
const finish = (as, tk) => api(as, { op: 'finishMatch', ticket: tk });
let s1 = start(A);
t('too short', finish(A, s1).reason === 'TOOSHORT');
now += 21000;
t('B cannot use A ticket', finish(B, s1).reason === 'BADTICKET');
let f1 = finish(A, s1); t('A counted', f1.counted && f1.profile.games.poc.matches === 1);
t('resend -> ALREADY', finish(A, s1).reason === 'ALREADY');
t('forged ticket refused', finish(A, s1.slice(0, -2) + (s1.endsWith('AA') ? 'BB' : 'AA')).reason === 'BADTICKET');
let x1 = start(A), x2 = start(A); now += 21000;
let r1 = finish(A, x1), r2 = finish(A, x2); t('two tabs at once: one counts, other OVERLAP', r1.counted && !r2.counted && r2.reason === 'OVERLAP');
// back-to-back real matches, first finish delivered late
let y1 = start(A); now += 21000; let y2 = start(A); now += 21000;
let late2 = finish(A, y2), late1 = finish(A, y1); t('late finish of match 1 after match 2 still counts', late2.counted && late1.counted);
t('A has 4', api(A, { op: 'read' }).profile.games.poc.matches === 4);
t('B still empty', !api(B, { op: 'read' }).profile.games.poc);
let old = start(A); now += 4 * 3600e3; t('old ticket refused', finish(A, old).reason === 'OLDTICKET');

// sorted / edited rows never cross students (ChatGPT's repro)
api(B, { op: 'setName', name: 'Sam L' }); api(A, { op: 'read' }); api(B, { op: 'read' });
{ const ia = rows.profiles.findIndex(x => x[0] === a.pid), ib = rows.profiles.findIndex(x => x[0] === b.pid); const tmp = rows.profiles[ia]; rows.profiles[ia] = rows.profiles[ib]; rows.profiles[ib] = tmp; }
t('after a row swap A still reads A', api(A, { op: 'read' }).profile.games.poc.matches === 4 && api(B, { op: 'read' }).name === 'Sam L.');
let s2 = start(B); now += 21000; finish(B, s2);
t('after a row swap writes land on the right student', api(B, { op: 'read' }).profile.games.poc.matches === 1 && api(A, { op: 'read' }).profile.games.poc.matches === 4);
rows.profiles.splice(1, 0, ['pZZZ', '{}', '']); t('after an inserted row reads still match', api(A, { op: 'read' }).profile.games.poc.matches === 4);
{ const ia = rows.profiles.findIndex(x => x[0] === a.pid); const keep = rows.profiles[ia][1]; rows.profiles[ia][1] = '{broken';
  const rr = api(A, { op: 'read' }); t('unreadable record fails closed (no blank profile, no detail)', !rr.ok && rr.reason === 'SERVER');
  rows.profiles[ia][1] = keep; }
lockFree = false; let s3 = start(A); now += 21000; t('lock busy -> BUSY (retryable)', finish(A, s3).reason === 'BUSY'); lockFree = true;
t('the busy ticket counts on retry', finish(A, s3).counted);

// another student takes over the browser: nothing runs for either of them (ChatGPT repro)
{ const U1 = 'unnamed1@misd.org', U2 = 'unnamed2@misd.org'; api(U1, { op: 'read' }); api(U2, { op: 'read' });
  const w = api(U2, { op: 'setName', name: 'Jane D' }, pidFor(U1));
  t('mismatched student -> WRONGSTUDENT, no profile', !w.ok && w.reason === 'WRONGSTUDENT' && !w.profile);
  t('...neither student changed', api(U2, { op: 'read' }).needName && api(U1, { op: 'read' }).needName);
  t('...U2 can still choose a name', api(U2, { op: 'setName', name: 'Lee K' }).name === 'Lee K.');
  t('missing expect refused', api(U1, { op: 'read' }, '').reason === 'WRONGSTUDENT'); }

// names
const C = '88002@misd.org';
t('roster tab name by student ID', api('77001@misd.org', { op: 'read' }).name === 'Maria L.');
let rc = api(C, { op: 'read' }); t('not on roster -> needName', rc.needName && rc.name === 'your school account');
t('first name only refused', api(C, { op: 'setName', name: 'Bobby' }).reason === 'NAMEFORMAT');
t('digits refused', api(C, { op: 'setName', name: 'Bob 2' }).reason === 'NAMEFORMAT');
t('long junk refused, not trimmed', api(C, { op: 'setName', name: 'Bobby Tables; drop' }).reason === 'NAMEFORMAT');
let sn = api(C, { op: 'setName', name: '  josé   r ' }); t('José R. keeps its accent', sn.ok && sn.name === 'José R.');
t('second set refused', api(C, { op: 'setName', name: 'Evil X' }).reason === 'NAMESET');
t('typed name comes back', api(C, { op: 'read' }).name === 'José R.');
rows.names.push([C, 'María González']); delete cache['names_v2'];
t('roster overrides typed name, Unicode kept', api(C, { op: 'read' }).name === 'María G.');
t('ID with leading zero stays a string key', (rows.names.push(['00123', 'Ann Lee']), delete cache['names_v2'], api('00123@misd.org', { op: 'read' }).name === 'Ann L.'));
{ const key = 'ckkey123'; props.CHECKPOINT_STUDENT_KEY = key; const em = '99003@misd.org';
  const code = [...crypto.createHmac('sha256', key).update(em).digest().slice(0, 6)].map(x => x.toString(16).padStart(2, '0')).join('').toUpperCase();
  rows.names.push([code, 'Alexis Rivera', '3rd']); delete cache['names_v2']; t('Checkpoint code + full name -> Alexis R.', api(em, { op: 'read' }).name === 'Alexis R.'); }

// owner tools
email = OWNER; rows.recover.push([C, 'poc', 2, '']); ctx.recoverFromSheet();
t('recover adds once and marks done', api(C, { op: 'read' }).profile.games.poc.matches === 2 && String(rows.recover[1][3]).startsWith('added'));
email = OWNER; ctx.recoverFromSheet(); t('recover row not applied twice', api(C, { op: 'read' }).profile.games.poc.matches === 2);
rows.recover[1][3] = ''; email = OWNER; ctx.recoverFromSheet(); t('recover cut off before marking done still adds once', api(C, { op: 'read' }).profile.games.poc.matches === 2);

// saved careers
{ const D = 'dana.k@school.org', E = 'eli.m@school.org';
  t('progress: unknown game refused', api(D, { op: 'loadProgress', game: 'zzz' }).reason === 'BADGAME');
  let l0 = api(D, { op: 'loadProgress', game: 'fit_check' }); t('progress: new career -> rev 0, data null', l0.ok && l0.rev === 0 && l0.data === null);
  let s1 = api(D, { op: 'saveProgress', game: 'fit_check', rev: 0, id: 'op-0001-aaaa', data: { stars: 9 } }); t('progress: first save -> rev 1', s1.ok && s1.rev === 1);
  t('progress: same base again -> STALE with newer record', (r => !r.ok && r.reason === 'STALE' && r.rev === 1 && r.data.stars === 9)(api(D, { op: 'saveProgress', game: 'fit_check', rev: 0, id: 'op-0002-aaaa', data: { stars: 99 } })));
  t('progress: other student sees nothing of it', api(E, { op: 'loadProgress', game: 'fit_check' }).data === null);
  t('progress: other student cannot write it (pid mismatch)', api(E, { op: 'saveProgress', game: 'fit_check', rev: 1, id: 'op-0003-aaaa', data: { stars: 1 } }, pidFor(D)).reason === 'WRONGSTUDENT');
  t('progress: too big refused', api(D, { op: 'saveProgress', game: 'fit_check', rev: 1, id: 'op-0004-aaaa', data: { s: 'x'.repeat(46000) } }).reason === 'TOOBIG');
  t('progress: array / bad rev refused', api(D, { op: 'saveProgress', game: 'fit_check', rev: 1, id: 'op-0005-aaaa', data: [1] }).reason === 'BADDATA' && api(D, { op: 'saveProgress', game: 'fit_check', rev: 1.5, id: 'op-0006-aaaa', data: {} }).reason === 'BADDATA');
  t('progress: second save -> rev 2, load returns it', api(D, { op: 'saveProgress', game: 'fit_check', rev: 1, id: 'op-0007-aaaa', data: { stars: 18 } }).rev === 2 && api(D, { op: 'loadProgress', game: 'fit_check' }).data.stars === 18);
  lockFree = false; t('progress: busy lock -> BUSY', api(D, { op: 'saveProgress', game: 'fit_check', rev: 2, id: 'op-0008-aaaa', data: { stars: 27 } }).reason === 'BUSY'); lockFree = true;
  const ip = rows.progress.findIndex(x => String(x[0]).endsWith('|fit_check') && x[1].includes('18')); const keep = rows.progress[ip][1]; rows.progress[ip][1] = '{bad';
  t('progress: unreadable row fails closed', api(D, { op: 'loadProgress', game: 'fit_check' }).reason === 'SERVER'); rows.progress[ip][1] = keep;
  t('progress: save without an id refused', api(D, { op: 'saveProgress', game: 'fit_check', rev: 2, data: { stars: 1 } }).reason === 'BADDATA');
  t('progress: resent id after a lost reply -> dup, not applied twice', (r => r.ok && r.dup && r.rev === 2 && r.data.stars === 18)(api(D, { op: 'saveProgress', game: 'fit_check', rev: 1, id: 'op-0007-aaaa', data: { stars: 18 } })));
  t('progress: dup still recognised after another device saved', api(D, { op: 'saveProgress', game: 'fit_check', rev: 2, id: 'op-0009-aaaa', data: { stars: 30 } }).rev === 3 && (r => r.dup && r.rev === 3 && r.data.stars === 30)(api(D, { op: 'saveProgress', game: 'fit_check', rev: 1, id: 'op-0007-aaaa', data: { stars: 18 } })));
  t('progress: game key must be own (no __proto__/toString)', api(D, { op: 'loadProgress', game: '__proto__' }).reason === 'BADGAME' && api(D, { op: 'loadProgress', game: 'toString' }).reason === 'BADGAME');
  { const i2 = rows.progress.findIndex(x => String(x[0]).endsWith('|fit_check') && x[1].includes('"rev":3')); const k2 = rows.progress[i2][1]; rows.progress[i2][1] = '{"rev":1}';
    t('progress: existing row with no data fails closed on load', api(D, { op: 'loadProgress', game: 'fit_check' }).reason === 'SERVER');
    t('progress: ...and a save cannot overwrite it', api(D, { op: 'saveProgress', game: 'fit_check', rev: 1, id: 'op-0010-aaaa', data: { stars: 1 } }).reason === 'SERVER' && rows.progress[i2][1] === '{"rev":1}');
    rows.progress[i2][1] = '{"rev":2,"data":[1]}'; t('progress: array data fails closed', api(D, { op: 'loadProgress', game: 'fit_check' }).reason === 'SERVER');
    rows.progress[i2][1] = k2; }
  t('progress: no emails in progress tab', !JSON.stringify(rows.progress).includes('@')); }

t('emails only in the people tab', !JSON.stringify(rows.profiles).includes('@') && !JSON.stringify(rows.grants).includes('@') && JSON.stringify(rows.people).includes('@'));
console.log(ok + ' pass, ' + bad + ' fail');
process.exit(bad ? 1 : 0);
