#!/usr/bin/env python3
"""Hoop Buds v2 test copy: the kit's build_mult.py, then three.js put inline (the page imports it as a module from the Knockout libs folder).

    python3 games/src/hoop_buds_remake/build_mult.py <out_mult.html> [--set mult]
"""
import os, re, subprocess, sys
HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.normpath(os.path.join(HERE, '..', '..', '..'))
THREE = os.path.join(ROOT, 'arcade', 'knockout', 'games', 'libs', 'three.module.min.js')
out = sys.argv[1]
subprocess.check_call([sys.executable, os.path.join(ROOT, 'games', 'new', 'remake_kit', 'build_mult.py'), os.path.join(HERE, 'game.html'), out] + sys.argv[2:])
s = open(out, encoding='utf8').read()
js = open(THREE, encoding='utf8').read()
m = re.search(r'export\{([^}]*)\};?\s*$', js)
assert m, 'three.module.min.js does not end with export{...}'
names = []
for part in m.group(1).split(','):
    a = part.strip().split(' as ')
    names.append('%s:%s' % ((a[1] if len(a) > 1 else a[0]).strip(), a[0].strip()))
body = js[:m.start()] + 'window.THREE={' + ','.join(names) + '};'
assert '</script>' not in body
imp = re.search(r'<script type="module">/\* three\.js.*?</script>', s, re.S)
assert imp, 'module import not found'
s = s[:imp.start()] + '<script type="module">/* three.js r170 (MIT) inline */\n' + body + '\nwindow.dispatchEvent(new Event(\'hb-three\'));\n</script>' + s[imp.end():]
open(out, 'w', encoding='utf8').write(s)
print('three inline:', out, '%.1f MB' % (len(s.encode()) / 1e6))
