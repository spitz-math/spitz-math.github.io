#!/usr/bin/env python3
"""Hoop Buds v2 test copy: the kit's build_mult.py, then three.js, its GLTFLoader/SkeletonUtils and the player model put inline,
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

lib = lambda n: open(os.path.join(HERE, 'lib', n), encoding='utf8').read()
bgu = lib('BufferGeometryUtils.js')
gltf = lib('GLTFLoader.js').replace("from './BufferGeometryUtils.js'", "from 'hb-bgu'")
skel = lib('SkeletonUtils.js')
for name, src in (('GLTFLoader', gltf), ('SkeletonUtils', skel), ('BufferGeometryUtils', bgu)):
    assert not re.search(r"from\s+'\.", src), name + ' still has a relative import'
imap = {'three': data_js(open(THREE, encoding='utf8').read()), 'hb-bgu': data_js(bgu), 'hb-gltf': data_js(gltf), 'hb-skel': data_js(skel)}
im = re.search(r'<script type="importmap">.*?</script>', s, re.S)
assert im, 'importmap not found'
s = s[:im.start()] + '<script type="importmap">{ "imports": {' + ','.join('"%s":"%s"' % kv for kv in imap.items()) + '} }</script>' + s[im.end():]
for a, b in (('"./lib/GLTFLoader.js"', '"hb-gltf"'), ('"./lib/SkeletonUtils.js"', '"hb-skel"')):
    assert a in s, a; s = s.replace(a, b)

# the player model as a data URI
m = re.search(r"var MODELS=\{ body:'([^']+)' \}", s)
assert m, 'MODELS not found'
glb = base64.b64encode(open(os.path.join(HERE, m.group(1)), 'rb').read()).decode()
s = s[:m.start(1)] + 'data:model/gltf-binary;base64,' + glb + s[m.end(1):]
open(out, 'w', encoding='utf8').write(s)
print('three + players inline:', out, '%.1f MB' % (len(s.encode()) / 1e6))
