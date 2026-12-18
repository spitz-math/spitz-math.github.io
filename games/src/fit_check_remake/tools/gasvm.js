// Runs the real profiles Code.gs in Node with fake Apps Script services (same fakes as tools/profiles/test/gas_test.js).
const fs = require('fs'), crypto = require('crypto'), vm = require('vm');
module.exports = function (codePath) {
  const src = fs.readFileSync(codePath, 'utf8');
  let email = '';
  const props = {}, cache = {};
  const rows = { progress: [['h']], profiles: [['h']], people: [['h']], grants: [['h']], names: [['h']], recover: [['h']] };
  const b64ws = b => Buffer.from(b).toString('base64').replace(/\+/g, '-').replace(/\//g, '_');
  const sheet = n => ({
    getLastRow: () => rows[n].length, appendRow: r => rows[n].push(r.slice()),
    getRange: (a, b, c, d) => {
      if (a === 'A:A') return { createTextFinder: t => ({ matchEntireCell: () => ({ findNext: () => { const i = rows[n].findIndex(r => String(r[0]) === t); return i < 0 ? null : { getRow: () => i + 1 }; } }) }) };
      if (typeof a === 'string') return { setNumberFormat() {} };
      const R = a - 1, C = b - 1, H = c || 1, W = d || 1;
      const block = () => Array.from({ length: H }, (_, i) => Array.from({ length: W }, (_, j) => (rows[n][R + i] || [])[C + j] ?? ''));
      return { getValue: () => block()[0][0], getValues: block, getDisplayValues: () => block().map(r => r.map(String)),
        setValue: v => { (rows[n][R] = rows[n][R] || [])[C] = v; },
        setValues: v => v.forEach((r, i) => r.forEach((x, j) => { (rows[n][R + i] = rows[n][R + i] || [])[C + j] = x; })) };
    }
  });
  const ctx = {
    JSON, Math, String, Number, Array, Object, Error, Date, console: { error() {} },
    Session: { getActiveUser: () => ({ getEmail: () => email }), getEffectiveUser: () => ({ getEmail: () => 'owner@school.org' }) },
    PropertiesService: { getScriptProperties: () => ({ getProperty: k => props[k] || null, setProperty: (k, v) => props[k] = v }) },
    CacheService: { getScriptCache: () => ({ get: k => cache[k] || null, put: (k, v) => cache[k] = v, remove: k => delete cache[k] }) },
    LockService: { getScriptLock: () => ({ tryLock: () => true, waitLock() {}, releaseLock() {} }) },
    SpreadsheetApp: { openById: () => ({ getSheetByName: n => rows[n] ? sheet(n) : null }), flush() {} },
    Utilities: { Charset: { UTF_8: 1 }, getUuid: () => crypto.randomUUID(),
      computeHmacSha256Signature: (v, k) => Array.from(crypto.createHmac('sha256', k).update(v).digest()).map(x => x > 127 ? x - 256 : x),
      base64EncodeWebSafe: v => b64ws(typeof v === 'string' ? Buffer.from(v, 'utf8') : Buffer.from(v.map(x => (x + 256) % 256))),
      base64DecodeWebSafe: s => Buffer.from(s.replace(/-/g, '+').replace(/_/g, '/'), 'base64'), newBlob: b => ({ getDataAsString: () => Buffer.from(b).toString('utf8') }) },
    HtmlService: { XFrameOptionsMode: { ALLOWALL: 1 }, createHtmlOutput: h => ({ h, setTitle() { return this; }, setXFrameOptionsMode() { return this; } }) },
    Logger: { log() {} }
  };
  vm.createContext(ctx); vm.runInContext(src, ctx); props.SHEET_ID = 'x';
  const pidFor = as => { email = as; const m = JSON.parse(ctx.doGet({ parameter: { nonce: 'x' } }).h.match(/var m=(\{.*?\}),o=/)[1]); return m.pid; };
  return {
    rows, pidFor,
    // mock.js state for one simulated device; who() names the school account signed in on it ('' = none)
    device(who) {
      const st = {
        hello: n => { const as = who(); if (!as) return { type: 'spitz-profile-hello', nonce: n, ok: false, reason: 'NOSIGNIN' }; return { type: 'spitz-profile-hello', nonce: n, ok: true, pid: pidFor(as) }; },
        api: async q => { const as = who(); email = as; const d = st.drop && st.drop(q); if (d === 'after') { ctx.api(q); return 'ABORT'; } if (d) return 'ABORT'; return JSON.parse(JSON.stringify(ctx.api(q))); }
      };
      return st;
    },
    progress(as) { email = as; return JSON.parse(JSON.stringify(ctx.api({ expect: pidFor(as), op: 'loadProgress', game: 'fit_check' }))); }
  };
};
