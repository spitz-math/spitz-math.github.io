#!/usr/bin/env python3
"""spitz.dev drift check and predeploy gate.

  drift.py summary  <local.tsv>                     per-kind counts + hashes of a local fingerprint
  drift.py schema   <local.tsv> <prod_schema.json>  compare local replay with a production capture
  drift.py predeploy <function> <prod_functions.json> <prod_schema.json>

Exit codes: 0 = verified equal / safe, 1 = drift or unsafe, 3 = NOT VERIFIED (production comparison missing,
stale, unreadable or for another project). 3 is never a pass: callers must treat anything but 0 as "stop".

Trust model: captures are JSON files written by a person or a Claude thread from read-only production queries.
The gate catches mistakes (stale captures, stale checkouts, rollbacks, out-of-band deploys); it is not a defence
against someone forging a capture. A deliberate rollback is done outside this gate, with Kody's explicit OK.
"""
import datetime as dt, hashlib, json, os, re, subprocess, sys, tempfile
from collections import defaultdict

PROJECT = 'klbbcwlddgtsolvsxvwe'
# Captures older than this are refused. The environment may only make it stricter, never longer than 60.
MAX_AGE_MIN = min(60, int(os.environ.get('DRIFT_MAX_AGE_MIN', '60')))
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
    if not isinstance(d, dict): not_verified(f'production {kind} capture is not a JSON object')
    if d.get('project') != PROJECT: not_verified(f'capture is for project {d.get("project")!r}, expected {PROJECT}')
    fresh(d, kind)
    return d

def fresh(d, kind):
    try:
        at = dt.datetime.fromisoformat(str(d['captured_at']).replace('Z', '+00:00'))
        if at.tzinfo is None: raise ValueError('no time zone')
    except Exception as e: not_verified(f'capture has no valid UTC captured_at ({e})')
    age = (dt.datetime.now(dt.timezone.utc) - at).total_seconds() / 60
    if age > MAX_AGE_MIN or age < -5: not_verified(f'production {kind} capture is {age:.0f} min old (max {MAX_AGE_MIN})')

def cmp_schema(local_tsv, prod_path):
    prod = load_prod(prod_path, 'schema')
    rows = prod.get('kinds')
    if not isinstance(rows, list) or not rows: not_verified('capture has no kinds (did the query run?)')
    p = {}
    for r in rows:
        try:
            k, n, h = r['kind'], int(r['n']), str(r['h'])
            if not re.fullmatch(r'[0-9a-f]{32}', h) or n < 0: raise ValueError(f'bad row {r!r}')
        except Exception as e: not_verified(f'capture row unreadable: {e}')
        if k in p: not_verified(f'capture lists kind {k!r} twice')
        p[k] = {'n': n, 'h': h}
    if not os.path.exists(local_tsv) or os.path.getsize(local_tsv) == 0: not_verified(f'local fingerprint {local_tsv} missing or empty')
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

def blob_sha(commit, path):
    r = subprocess.run(['git', '-C', ROOT, 'show', f'{commit}:{path}'], capture_output=True)
    return hashlib.sha256(r.stdout).hexdigest() if r.returncode == 0 else None

def predeploy(fn, prod_fn_path, prod_schema_path):
    if fn not in SOURCES: print(f'unknown function {fn}; known: {", ".join(SOURCES)}'); return False
    if not ROOT: not_verified('not inside the git repository')
    ok = True
    remote = git('ls-remote', 'origin', 'refs/heads/main')
    main = remote.stdout.split()[0] if remote.returncode == 0 and remote.stdout.strip() else ''
    if not main: not_verified('cannot read main from GitHub right now (ls-remote failed)')
    if git('fetch', '-q', 'origin', 'main').returncode or git('cat-file', '-e', main + '^{commit}').returncode: not_verified(f'cannot fetch main {main[:8]}')
    head = git('rev-parse', 'HEAD').stdout.strip()
    if head != main: print(f'FAIL deploy only from the current main on GitHub: HEAD {head[:8]} != main {main[:8]}'); ok = False
    st = git('status', '--porcelain', '--', 'studio/')
    if st.returncode: not_verified('git status failed')
    if st.stdout.strip(): print('FAIL uncommitted changes under studio/'); ok = False
    if fn == 'sprite-drop':
        r = subprocess.run([sys.executable, '-I', os.path.join(ROOT, 'studio/sprite-drop/make_bundle.py')], cwd=os.path.join(ROOT, 'studio/sprite-drop'), capture_output=True, text=True)
        if r.returncode or git('diff', '--quiet', '--', SOURCES[fn]['index.ts']).returncode: print('FAIL bundle is not reproducible from sources (run make_bundle.py and commit)'); ok = False
    prod = load_prod(prod_fn_path, 'functions')
    fns = prod.get('functions')
    live = fns.get(fn) if isinstance(fns, dict) else None
    if not isinstance(live, dict) or not isinstance(live.get('files'), dict) or not live['files']: not_verified(f'capture has no files for {fn}')
    files = live['files']
    missing = sorted(set(SOURCES[fn]) - set(files))
    if missing: not_verified(f'capture has no {", ".join(missing)} for {fn}')
    for name, want in files.items():
        if not isinstance(want, str) or not re.fullmatch(r'[0-9a-f]{64}', want): not_verified(f'capture sha256 for {fn}/{name} is not a sha256')
    extra = sorted(set(files) - set(SOURCES[fn]))
    if extra: print(f'FAIL {fn}: live has files git does not map: {", ".join(extra)}. Recover them into git first.'); ok = False
    # The live release = the newest commit on main that holds every live file at once.
    paths = list(SOURCES[fn].values())
    release = next((c for c in git('rev-list', main, '--', *paths).stdout.split()
                    if all(blob_sha(c, SOURCES[fn][n]) == files[n] for n in SOURCES[fn])), None)
    if not release:
        print(f'FAIL {fn}: the live files (v{live.get("version")}) match no single commit on main. Someone deployed out of band; recover them into git first.'); ok = False
    else:
        cand = {n: sha(p) for n, p in SOURCES[fn].items()}
        if all(cand[n] == files[n] for n in SOURCES[fn]): print(f'note {fn}: HEAD has the same bytes as live v{live.get("version")} (deploy would change nothing)')
        else:
            if git('merge-base', '--is-ancestor', release, head).returncode: print(f'FAIL {fn}: live release {release[:8]} is not in the history of HEAD'); ok = False
            # Refuse any changed file whose bytes existed BEFORE the live release (an old version coming back).
            older = git('rev-list', release + '~1', '--', *paths).stdout.split() if git('rev-parse', '-q', '--verify', release + '~1').returncode == 0 else []
            for n, p in SOURCES[fn].items():
                if cand[n] != files[n] and any(blob_sha(c, p) == cand[n] for c in older):
                    print(f'FAIL {fn}/{n}: HEAD brings back bytes from before the live release {release[:8]} (rollback)'); ok = False
            if ok: print(f'ok   {fn}: live = {release[:8]}, deploying HEAD {head[:8]}')
    out = os.path.join(tempfile.mkdtemp(prefix='drift-'), 'local.tsv')
    r = subprocess.run([os.path.join(ROOT, 'studio/reliability/drift/replay_zero.sh'), out], capture_output=True, text=True)
    print(r.stdout.strip())
    if r.returncode or not os.path.exists(out): print('FAIL replay from zero failed:\n' + (r.stdout + r.stderr)[-2000:]); return False
    if not cmp_schema(out, prod_schema_path): print('FAIL database differs from the migration files'); ok = False
    fresh(prod, 'functions')  # both captures must still be fresh at the moment of the verdict
    fresh(load_prod(prod_schema_path, 'schema'), 'schema')
    print('PREDEPLOY: SAFE TO ASK KODY FOR "push it"' if ok else 'PREDEPLOY: STOP, do not deploy')
    return ok

if __name__ == '__main__':
    a = sys.argv[1:]
    if a[:1] == ['summary']: print(json.dumps(summary(a[1])[0], indent=1, sort_keys=True))
    elif a[:1] == ['schema'] and len(a) == 3: sys.exit(0 if cmp_schema(a[1], a[2]) else 1)
    elif a[:1] == ['predeploy'] and len(a) == 4: sys.exit(0 if predeploy(a[1], a[2], a[3]) else 1)
    else: print(__doc__); sys.exit(2)
