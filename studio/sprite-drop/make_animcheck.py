# Builds the editor's copies of shared Sprite Drop code (one source each):
#   approve/animcheck.js (window.SpitzAnimCheck) from animdoc.ts: validate_animation and the editor's Checks tab
#   approve/artplan.js   (window.SpitzArtPlan)   from artplan.ts: plan_animation_art and the editor's Make art tab
# Needs Node (npx esbuild). Usage: python3 make_animcheck.py [path to spitz-dev]
import subprocess, sys, os, hashlib
D = os.path.dirname(os.path.abspath(__file__))
dev = sys.argv[1] if len(sys.argv) > 1 else os.path.normpath(D + '/../../../spitz-dev')
def build(name, glob, out, what):
    src = D + '/supabase/functions/sprite-drop/' + name
    js = subprocess.run(['npx', '-y', 'esbuild@0.24.2', src, '--bundle', '--format=iife', '--global-name=' + glob, '--target=es2020', '--log-level=warning'],
                        check=True, capture_output=True, text=True).stdout
    sha = hashlib.sha256(open(src, 'rb').read()).hexdigest()
    head = ('// spitz.dev ' + what + ' (window.' + glob + '): the same code as Sprite Drop\'s tools.\n'
            '// GENERATED from spitz-math.github.io studio/sprite-drop/supabase/functions/sprite-drop/' + name + ' by make_animcheck.py. Edit that, not this.\n'
            '// ' + name + ' sha256 ' + sha + '\n')
    open(dev + '/approve/' + out, 'w').write(head + js)
    print('wrote', dev + '/approve/' + out, len(js), 'bytes from', name, sha[:12])

build('animdoc.ts', 'SpitzAnimCheck', 'animcheck.js', 'animation checks')
build('artplan.ts', 'SpitzArtPlan', 'artplan.js', 'art requests')
