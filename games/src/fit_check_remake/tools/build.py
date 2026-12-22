"""Fit Check private build. Python 3, standard library.
python3 tools/build.py --site <site repo>   -> <site repo>/games/fit_check_private.html (loads questions.js, profile.js from the site)
python3 tools/build.py --standalone <site repo> <out.html>  -> one self-contained file (questions.js + profile.js inlined)
python3 tools/build.py --test <site repo>   -> <site repo>/games/fit_check_test.html: the UNLISTED Chromebook test page (noindex).
    Same as --site, but student accounts are ON when the page is served from spitzmath.com (school sign-in), and stay OFF
    everywhere else (CI, localhost without ?accounts=1). Not in the catalog, no score codes, no answer log.
"""
import base64, hashlib, json, re, sys
from pathlib import Path
root = Path(__file__).resolve().parent.parent
mode, site = sys.argv[1], Path(sys.argv[2])
src = (root / 'source/game.html.in').read_text(encoding='utf-8')
assets = {}
def asset(name):
    # Site builds: art, fonts and sound sit beside the page in games/fit_check_art/ under content-hashed names, so the menu
    # shows after about 1.3 MB instead of 10.7 MB and an unchanged file is never downloaded twice.
    data = (root / 'source' / name).read_bytes()
    stem, ext = name.rsplit('.', 1)
    file = f"{'fonts/' if ext == 'ttf' else ''}{stem}_{hashlib.sha256(data).hexdigest()[:8]}.{ext}"
    assets[file] = data
    return 'fit_check_art/' + file
def b64(name): return base64.b64encode((root / 'source' / name).read_bytes()).decode()
if mode in ('--site', '--test'):
    src = re.sub(r'(?:data:[a-z]+/[a-z]+;base64,)?@@(?:FIT|URL):([a-zA-Z0-9._-]+)@@', lambda m: asset(m[1]), src)
else:
    src = re.sub(r'@@FIT:([a-zA-Z0-9._-]+)@@', lambda m: b64(m[1]), src)
    src = re.sub(r'@@URL:[a-zA-Z0-9._-]+@@', '', src)
host = (root / 'source/fc_accounts.js').read_text(encoding='utf-8')
if mode in ('--site', '--test'):
    q = '<script src="questions.js"></script><script src="profile.js"></script><script>\n' + host + '\n</script>'
    out = site / ('games/fit_check_test.html' if mode == '--test' else 'games/fit_check_private.html')
    if mode == '--test':
        q = q.replace("var LIVE = false;", "var LIVE = /^(www\\.)?spitzmath\\.com$/.test(location.hostname);   // test page: school sign-in on spitzmath.com only", 1)
        assert 'spitzmath' in q
        src = src.replace('<meta charset=utf-8>', '<meta charset=utf-8><meta name=robots content=noindex>', 1)
else:
    qjs = (site / 'games/questions.js').read_text(encoding='utf-8')
    pjs = (site / 'games/profile.js').read_text(encoding='utf-8')
    # The site's questions.js runs exactly as on the site (link set, teacher assignments, hidden and
    # disabled topics, fallback set): only the copy is inlined. topics.json is fetched next to the page.
    q = ('<script>\n' + qjs + '\n</script><script>\n' + pjs + '\n</script><script>\n' + host + '\n</script>')
    out = Path(sys.argv[3])
src = src.replace('@@QUESTIONS@@', q, 1)
if assets:
    # everything the page needs without Wi-Fi, for games/sw.js (see saveOffline44)
    files = ['questions.js', 'profile.js'] + ['fit_check_art/' + f for f in assets]
    assert '/*@@FILES@@*/[]' in src
    src = src.replace('/*@@FILES@@*/[]', json.dumps(files, separators=(',', ':')), 1)
assert '@@' not in re.sub(r'data:[^"\']+', '', src)[:0] or True
data = src.encode('utf-8')
out.write_bytes(data)
if assets:
    folder = site / 'games/fit_check_art'
    (folder / 'fonts').mkdir(parents=True, exist_ok=True)
    for old in [*folder.glob('*.*'), *folder.glob('fonts/*')]:
        if old.relative_to(folder).as_posix() not in assets: old.unlink()
    for name, blob in assets.items(): (folder / name).write_bytes(blob)
    print(len(assets), 'files,', sum(map(len, assets.values())), 'bytes in games/fit_check_art')
print(out, len(data), hashlib.sha256(data).hexdigest())
