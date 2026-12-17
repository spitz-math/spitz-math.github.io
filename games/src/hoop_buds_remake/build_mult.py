#!/usr/bin/env python3
"""Hoop Buds v2 test copy: the kit's build_mult.py, then three.js and the painted players put inline,
so the copy opens from a Downloads folder with no server.

    python3 games/src/hoop_buds_remake/build_mult.py <out_mult.html> [--set mult]
"""
import base64, os, re, subprocess, sys
HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.normpath(os.path.join(HERE, '..', '..', '..'))
THREE = os.path.join(ROOT, 'arcade', 'knockout', 'games', 'libs', 'three.module.min.js')
out = sys.argv[1]
subprocess.check_call([sys.executable, os.path.join(ROOT, 'games', 'new', 'remake_kit', 'build_mult.py'), os.path.join(HERE, 'game.html'), out] + sys.argv[2:])
s = open(out, encoding='utf8').read()

def data_js(src):
    return 'data:text/javascript;base64,' + base64.b64encode(src.encode('utf8')).decode()

imap = {'three': data_js(open(THREE, encoding='utf8').read())}
im = re.search(r'<script type="importmap">.*?</script>', s, re.S)
assert im, 'importmap not found'
s = s[:im.start()] + '<script type="importmap">{ "imports": {' + ','.join('"%s":"%s"' % kv for kv in imap.items()) + '} }</script>' + s[im.end():]

# the painted players as a data URI
for name in sorted(set(re.findall(r"src:'(art/[A-Za-z0-9_]+\.webp)'", s))):
    s = s.replace("src:'%s'" % name, "src:'data:image/webp;base64,%s'" % base64.b64encode(open(os.path.join(HERE, name), 'rb').read()).decode())
assert "src:'art/" not in s, 'art not inlined'
# the music file as a data URI (fetch() reads data: URLs, so the test copy plays it from a Downloads folder)
for name in sorted(set(re.findall(r"src:'(audio/[A-Za-z0-9_]+\.ogg)'", s))):
    s = s.replace("src:'%s'" % name, "src:'data:audio/ogg;base64,%s'" % base64.b64encode(open(os.path.join(HERE, name), 'rb').read()).decode())
assert "src:'audio/" not in s, 'audio not inlined'
open(out, 'w', encoding='utf8').write(s)
print('three + art inline:', out, '%.1f MB' % (len(s.encode()) / 1e6))
