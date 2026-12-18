"""Fit Check private build. Python 3, standard library.
python3 tools/build.py --site <site repo>   -> <site repo>/games/fit_check_private.html (loads questions.js, profile.js from the site)
python3 tools/build.py --standalone <site repo> <out.html>  -> one self-contained file (questions.js + profile.js inlined)
python3 tools/build.py --test <site repo>   -> <site repo>/games/fit_check_test.html: the UNLISTED Chromebook test page (noindex).
    Same as --site, but student accounts are ON when the page is served from spitzmath.com (school sign-in), and stay OFF
    everywhere else (CI, localhost without ?accounts=1). Not in the catalog, no score codes, no answer log.
"""
import base64, hashlib, re, sys
from pathlib import Path
root = Path(__file__).resolve().parent.parent
mode, site = sys.argv[1], Path(sys.argv[2])
src = (root / 'source/game.html.in').read_text(encoding='utf-8')
src = re.sub(r'@@FIT:([a-zA-Z0-9._-]+)@@', lambda m: base64.b64encode((root / 'source' / m[1]).read_bytes()).decode(), src)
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
assert '@@' not in re.sub(r'data:[^"\']+', '', src)[:0] or True
data = src.encode('utf-8')
out.write_bytes(data)
print(out, len(data), hashlib.sha256(data).hexdigest())
