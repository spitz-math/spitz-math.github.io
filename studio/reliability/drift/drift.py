#!/usr/bin/env python3
"""spitz.dev drift check and predeploy gate.

  drift.py summary  <local.tsv>                     per-kind counts + hashes of a local fingerprint
  drift.py schema   <local.tsv> <prod_schema.json>  compare local replay with a production capture
  drift.py predeploy <function> <prod_functions.json> <prod_schema.json> [--allow-rollback]

Exit codes: 0 = verified equal / safe, 1 = drift or unsafe, 3 = NOT VERIFIED (production comparison missing,
stale, unreadable or for another project). 3 is never a pass: callers must treat anything but 0 as "stop".
"""
import datetime as dt, hashlib, json, os, subprocess, sys
from collections import defaultdict

PROJECT = 'klbbcwlddgtsolvsxvwe'
MAX_AGE_MIN = int(os.environ.get('DRIFT_MAX_AGE_MIN', '60'))
ROOT = subprocess.run(['git', 'rev-parse', '--show-toplevel'], capture_output=True, text=True).stdout.strip()
FN = 'studio/sprite-drop/supabase/functions'
SOURCES = {  # deployed file name -> repo path
    'sprite-drop': {'index.ts': 'studio/sprite-drop/sprite-drop.bundle.ts'},
    'chatgpt-worker': {f: f'{FN}/chatgpt-worker/{f}' for f in ('index.ts', 'models.ts', 'pixel.ts')},
    'push-notify': {'index.ts': f'{FN}/push-notify/index.ts'},
}

def not_verified(msg):
    print(f'NOT VERIFIED: {msg}\nThis is not a pass. Capture production again (README.md) and re-run.'); sys.exit(3)

def summary(tsv):
    g = defaultdict(list)
    for line in open(tsv):
        k, n, v = line.rstrip('\n').split('\t'); g[k].append((n, v))
    return {k: {'n': len(r), 'h': hashlib.md5(','.join(f'{n}={v}' for n, v in sorted(r)).encode()).hexdigest()} for k, r in g.items()}, g

def load_prod(path, kind):
    if not path or not os.path.exists(path): not_verified(f'no production {kind} capture at {path!r}')
    try: d = json.load(open(path))
    except Exception as e: not_verified(f'production {kind} capture unreadable: {e}')
    if d.get('project') != PROJECT: not_verified(f'capture is for project {d.get("project")!r}, expected {PROJECT}')
    try: at = dt.datetime.fromisoformat(d['captured_at'].replace('Z', '+00:00'))
    except Exception: not_verified('capture has no valid captured_at')
    age = (dt.datetime.now(dt.timezone.utc) - at).total_seconds() / 60
    if age > MAX_AGE_MIN or age < -5: not_verified(f'production {kind} capture is {age:.0f} min old (max {MAX_AGE_MIN})')
    return d

def cmp_schema(local_tsv, prod_path):
    prod = load_prod(prod_path, 'schema')
    rows = prod.get('kinds')
    if not isinstance(rows, list) or not rows: not_verified('capture has no kinds (did the query run?)')
    p = {r['kind']: {'n': int(r['n']), 'h': r['h']} for r in rows}
    loc, detail = summary(local_tsv)
    bad = 0
    for k in sorted(set(p) | set(loc)):
        a, b = loc.get(k), p.get(k)
        ok = a == b
        bad += not ok
        print(f"{'ok  ' if ok else 'DIFF'} {k:18} local {a['n'] if a else '-':>4}  prod {b['n'] if b else '-':>4}")
    if 'objects' in prod:  # optional full listing: name the objects
        po = {(o['kind'], o['name']): o['val'] for o in prod['objects']}
        lo = {(k, n): v for k, r in detail.items() for n, v in r}
        for key in sorted(set(po) | set(lo)):
            if po.get(key) != lo.get(key): print(f'  DIFF {key[0]} {key[1]}: local {lo.get(key, "missing")[:8]} prod {po.get(key, "missing")[:8]}')
    print('schema: EQUAL to production' if not bad else f'schema: {bad} kind(s) DIFFER from production')
    return bad == 0

def sha(path): return hashlib.sha256(open(os.path.join(ROOT, path), 'rb').read()).hexdigest()

def git(*a): return subprocess.run(['git', '-C', ROOT, *a], capture_output=True, text=True)

def commits_with(path, want):
    """Commits on origin/main (newest first) where path has sha256 == want."""
    out = []
    for c in git('rev-list', 'origin/main', '--', path).stdout.split():
        blob = subprocess.run(['git', '-C', ROOT, 'show', f'{c}:{path}'], capture_output=True).stdout
        if hashlib.sha256(blob).hexdigest() == want: out.append(c)
    return out

def predeploy(fn, prod_fn_path, prod_schema_path, allow_rollback=False):
    if fn not in SOURCES: print(f'unknown function {fn}; known: {", ".join(SOURCES)}'); return False
    ok = True
    git('fetch', '-q', 'origin', 'main')
    head, main = git('rev-parse', 'HEAD').stdout.strip(), git('rev-parse', 'origin/main').stdout.strip()
    if not main: not_verified('cannot read origin/main')
    if head != main: print(f'FAIL deploy only from origin/main: HEAD {head[:8]} != origin/main {main[:8]}'); ok = False
    if git('status', '--porcelain', '--', 'studio/').stdout.strip(): print('FAIL uncommitted changes under studio/'); ok = False
    if fn == 'sprite-drop':
        r = subprocess.run([sys.executable, '-I', os.path.join(ROOT, 'studio/sprite-drop/make_bundle.py')], cwd=os.path.join(ROOT, 'studio/sprite-drop'), capture_output=True, text=True)
        if r.returncode or git('diff', '--quiet', '--', SOURCES[fn]['index.ts']).returncode: print('FAIL bundle is not reproducible from sources (run make_bundle.py and commit)'); ok = False
    prod = load_prod(prod_fn_path, 'functions')
    live = prod.get('functions', {}).get(fn)
    if not live or not live.get('files'): not_verified(f'capture has no files for {fn}')
    for name, path in SOURCES[fn].items():
        want, have = live['files'].get(name), sha(path)
        if not want: not_verified(f'capture has no {name} for {fn}')
        if want == have: print(f'note {fn}/{name}: same bytes as live v{live.get("version")} (deploy would change nothing)'); continue
        known = commits_with(path, want)
        if not known: print(f'FAIL {fn}/{name}: live bytes {want[:8]} are in NO commit on main. Someone deployed out of band; recover them into git first.'); ok = False; continue
        newer = git('merge-base', '--is-ancestor', known[0], 'HEAD').returncode == 0 and known[0] != head
        if not newer and not allow_rollback: print(f'FAIL {fn}/{name}: live bytes come from {known[0][:8]}, which is not older than HEAD (rollback?)'); ok = False
        else: print(f'ok   {fn}/{name}: live = {known[0][:8]}, deploying {have[:8]} from HEAD {head[:8]}')
    r = subprocess.run([os.path.join(ROOT, 'studio/reliability/drift/replay_zero.sh')], capture_output=True, text=True)
    print(r.stdout.strip())
    if r.returncode: print('FAIL replay from zero failed:\n' + r.stderr[-2000:]); return False
    if not cmp_schema(os.path.join(ROOT, 'studio/reliability/drift/out/local.tsv'), prod_schema_path): print('FAIL database differs from the migration files'); ok = False
    print('PREDEPLOY: SAFE TO ASK KODY FOR "push it"' if ok else 'PREDEPLOY: STOP, do not deploy')
    return ok

if __name__ == '__main__':
    a = sys.argv[1:]
    if a[:1] == ['summary']: print(json.dumps(summary(a[1])[0], indent=1, sort_keys=True))
    elif a[:1] == ['schema'] and len(a) == 3: sys.exit(0 if cmp_schema(a[1], a[2]) else 1)
    elif a[:1] == ['predeploy'] and len(a) >= 4: sys.exit(0 if predeploy(a[1], a[2], a[3], '--allow-rollback' in a) else 1)
    else: print(__doc__); sys.exit(2)
