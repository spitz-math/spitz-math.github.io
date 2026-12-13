# Builds the editor's copy of the animation checks: spitz-dev approve/animcheck.js from animdoc.ts (one source for
# validate_animation and the editor's Checks tab). Needs Node (npx esbuild). Usage: python3 make_animcheck.py [path to spitz-dev]
import subprocess, sys, os, hashlib
D = os.path.dirname(os.path.abspath(__file__))
src = D + '/supabase/functions/sprite-drop/animdoc.ts'
dev = sys.argv[1] if len(sys.argv) > 1 else os.path.normpath(D + '/../../../spitz-dev')
js = subprocess.run(['npx', '-y', 'esbuild@0.24.2', src, '--format=iife', '--global-name=SpitzAnimCheck', '--target=es2020', '--log-level=warning'],
                    check=True, capture_output=True, text=True).stdout
sha = hashlib.sha256(open(src, 'rb').read()).hexdigest()
head = ('// spitz.dev animation checks (window.SpitzAnimCheck): the same code as Sprite Drop\'s validate_animation.\n'
        '// GENERATED from spitz-math.github.io studio/sprite-drop/supabase/functions/sprite-drop/animdoc.ts by make_animcheck.py. Edit that, not this.\n'
        '// animdoc.ts sha256 ' + sha + '\n')
open(dev + '/approve/animcheck.js', 'w').write(head + js)
print('wrote', dev + '/approve/animcheck.js', len(js), 'bytes from animdoc.ts', sha[:12])
