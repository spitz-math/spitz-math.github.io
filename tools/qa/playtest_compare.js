#!/usr/bin/env node
/* Before/after for a playtest fix (Playtest Loop A, 2026-12-15).
     node tools/qa/playtest_compare.js <before dir> <after dir> [--out <dir>] [--shots a.png,b.png]
   Each dir holds a run's playtest.json and its screenshots (the studio/review/playtest-<8>/run-<id>/ folders).
   1. Check compare, measurements only: REGRESSIONS (passed before, fails or errors now) first, then FIXED (failed
      before, passes now), LOST (ran before, not run now: never counted as fixed), NEW (only in one run), then unchanged.
   2. One side-by-side picture per screenshot both runs have (or the --shots list): before left, after right, each
      labelled with its run, commit and build, so Kody sees what the fix actually changed.
   Exit 0, or 1 when there is a regression, so a caller can't miss it. */
const fs = require('fs'), path = require('path');
const argv = process.argv.slice(2), flag = k => { const i = argv.indexOf(k); return i >= 0 ? argv[i + 1] : null; };
const [A, B] = argv.filter((a, i) => !a.startsWith('--') && !['--out', '--shots'].includes(argv[i - 1]));
if (!A || !B) { console.error('usage: playtest_compare.js <before dir> <after dir> [--out <dir>] [--shots a.png,b.png]'); process.exit(2); }
const load = d => JSON.parse(fs.readFileSync(path.join(d, 'playtest.json'), 'utf8'));
const before = load(A), after = load(B), out = flag('--out') || path.join(B, 'compare');

function compareChecks(b, a) {
  const was = new Map(b.checks.map(c => [c.id, c])), now = new Map(a.checks.map(c => [c.id, c]));
  const ok = s => s === 'pass', bad = s => s === 'fail' || s === 'errored', ran = s => s !== 'not_run' && s !== 'unsupported';
  const g = { regressions: [], fixed: [], lost: [], new: [], unchanged: [] };
  for (const [id, c] of now) { const p = was.get(id);
    if (!p) g.new.push({ id, now: c.status });
    else if (ok(p.status) && bad(c.status)) g.regressions.push({ id, was: p.status, now: c.status, detail: c.detail });
    else if (bad(p.status) && ok(c.status)) g.fixed.push({ id, was: p.status, now: c.status });
    else if (ran(p.status) && !ran(c.status)) g.lost.push({ id, was: p.status, now: c.status });
    else if (p.status !== c.status) g.unchanged.push({ id, was: p.status, now: c.status, changed: true });
    else g.unchanged.push({ id, was: p.status, now: c.status }); }
  for (const [id, p] of was) if (!now.has(id)) g.lost.push({ id, was: p.status, now: 'missing' });
  return g;
}
const g = compareChecks(before, after);
const tag = r => `${String(r.commit_sha).slice(0, 7)} ${String(r.build_sha256).slice(0, 12)}`;
const L = [`Compare: before ${tag(before)} -> after ${tag(after)} (${after.game})`];
const sec = (name, rows, f) => { L.push(`${name}: ${rows.length ? '' : 'none'}`); rows.forEach(r => L.push('- ' + f(r))); };
sec('REGRESSIONS', g.regressions, r => `${r.id}: ${r.was} -> ${r.now}${r.detail ? ' (' + r.detail.slice(0, 160) + ')' : ''}`);
sec('FIXED', g.fixed, r => `${r.id}: ${r.was} -> ${r.now}`);
sec('LOST (did not run after the fix, never counted as fixed)', g.lost, r => `${r.id}: ${r.was} -> ${r.now}`);
sec('NEW', g.new, r => `${r.id}: ${r.now}`);
const moved = g.unchanged.filter(r => r.changed);
L.push(`UNCHANGED: ${g.unchanged.length} checks${moved.length ? ' (' + moved.map(r => `${r.id} ${r.was} -> ${r.now}`).join(', ') + ')' : ''}`);

(async () => {
  const want = flag('--shots') ? flag('--shots').split(',') : fs.readdirSync(A).filter(f => /\.png$/.test(f) && fs.existsSync(path.join(B, f)));
  const made = [];
  if (want.length) {
    fs.mkdirSync(out, { recursive: true });
    const browser = await require('playwright').chromium.launch();
    try {
      for (const f of want) {
        if (!fs.existsSync(path.join(A, f)) || !fs.existsSync(path.join(B, f))) { L.push(`(no pair for ${f})`); continue; }
        const src = d => 'data:image/png;base64,' + fs.readFileSync(path.join(d, f)).toString('base64');
        const pg = await browser.newPage({ viewport: { width: 1380, height: 100 } });
        const side = (label, run, s) => `<figure style="margin:0;flex:1;position:relative"><img src="${s}" style="width:100%;display:block">` +
          `<figcaption style="position:absolute;left:0;top:0;font:bold 18px sans-serif;color:#fff;background:#000c;padding:3px 10px">${label} · ${tag(run)}</figcaption></figure>`;
        await pg.setContent(`<body style="margin:0;padding:4px;background:#111;display:flex;gap:4px">${side('BEFORE', before, src(A))}${side('AFTER', after, src(B))}</body>`);
        await pg.waitForTimeout(100);
        const o = path.join(out, 'compare_' + f);
        try { await pg.screenshot({ path: o, fullPage: true }); made.push(o); } catch (e) { L.push(`(compare picture for ${f} not saved)`); }
        await pg.close();
      }
    } finally { await browser.close(); }
  }
  if (made.length) L.push('Pictures: ' + made.map(m => path.relative(process.cwd(), m)).join(', '));
  console.log(L.join('\n'));
  process.exit(g.regressions.length ? 1 : 0);
})();
