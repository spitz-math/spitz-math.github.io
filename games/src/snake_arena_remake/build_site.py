#!/usr/bin/env python3
"""Snake Arena (rebuild, 2026-12): build the site page and test copies from this folder.

  python3 build_site.py                 -> games/snake_arena.html (the live game: questions.js + scorecode.js, score code on the solo end screen)
  python3 build_site.py --mult OUT      -> a self-contained test copy (inlines games/questions.js, opens on multiplication, save keys snake_arena_v1_r<set+topics>)
  python3 build_site.py --test OUT      -> an unlisted test page (noindex, own save keys snake_arena_test_v1<set+topics>, no score code)

Pieces: base_v6.html = the solo game (Astra v1 + Claude fixes through v6), patch.py = everything since (multiplayer mp1-mp8, end-screen code box),
snake_mp.js = the shared-arena room layer (own Firebase rooms, 2-4 players; mpkit.js untouched), firebase_config.js = the Arcade's public web config
(already in every multiplayer page), test_shim.html = the test copy's set default. Checks the author ran are in checks/ (README there)."""
import os, subprocess, sys, tempfile
HERE = os.path.dirname(os.path.abspath(__file__)); GAMES = os.path.normpath(os.path.join(HERE, '..', '..'))
def rd(p): return open(p, encoding='utf8').read()
def patched():
    with tempfile.TemporaryDirectory() as t:
        out = os.path.join(t, 'mp.html')
        subprocess.run([sys.executable, '-I', os.path.join(HERE, 'patch.py'), os.path.join(HERE, 'base_v6.html'), os.path.join(HERE, 'snake_mp.js'),
                        os.path.join(HERE, 'firebase_config.js'), out], check=True, stdout=subprocess.DEVNULL)
        return logo(rd(out))
def logo(s):
    """Title logo (12-18): Kody's approved painted logo (Sprite Drop asset 052ace82, sha256 283fcc1e...), cut out of its flat
    background and shrunk to art/logo.webp, inlined as a data URI. The code wordmark below it stays as the fallback until it decodes."""
    import base64
    uri = 'data:image/webp;base64,' + base64.b64encode(open(os.path.join(HERE, 'art', 'logo.webp'), 'rb').read()).decode()
    a = '  // wordmark: lime SNAKE + pink ARENA in Lilita, with the original snake icon\n'; assert s.count(a) == 1
    s = s.replace(a, '  if (SN_LOGO.complete && SN_LOGO.naturalWidth) { // painted logo, bottom kept above the name box\n'
                     '    let lw = 330, lh = Math.round(lw * SN_LOGO.naturalHeight / SN_LOGO.naturalWidth); c.drawImage(SN_LOGO, 480 - lw / 2, 252 - lh, lw, lh); return;\n  }\n' + a)
    b = 'function menu(end) {\n'; assert s.count(b) == 1
    return s.replace(b, "const SN_LOGO = new Image(); SN_LOGO.decoding = 'async'; SN_LOGO.src = '" + uri + "';\n" + b)
TITLE = '<title>Spitz Arcade - Snake Arena</title>'
def site(s):
    assert s.count(TITLE) == 1
    s = s.replace(TITLE, TITLE + '\n<script src="questions.js"></script>\n<script src="scorecode.js"></script>')
    shim = '''<script>/* Arcade-wide name (scorecode.js keeps it under spitz_name for inputs named *-nameinput; this game's box is #name) */
(function(){ var i=document.getElementById('name'); if(!i) return; try{ var n=localStorage.getItem('spitz_name'); if(n&&!i.value.trim()) i.value=n; }catch(e){}
  function put(){ var v=i.value.trim().slice(0,24); if(v) try{ localStorage.setItem('spitz_name',v); }catch(e){} } i.addEventListener('change',put); i.addEventListener('blur',put); })();</script>'''
    assert s.rstrip().endswith('</html>')
    # offline: this page loads no kit.js, which registers games/sw.js for the other games. Same registration as there: https only,
    # and the first visit saves this game too (?sw=1 turns it on for a test on another address)
    sw = r'''<script>/* offline cache (games/sw.js), as in kit.js */
if('serviceWorker' in navigator && (location.protocol==='https:' || /[?&]sw=1\b/.test(location.search))) addEventListener('load',function(){ try{ var own=new URL('sw.js',location.href).href, ctl=navigator.serviceWorker.controller, first=!(ctl&&ctl.scriptURL===own); navigator.serviceWorker.register('sw.js',{scope:'./'}).then(function(reg){ if(!first) return; var send=function(w){ w.postMessage({warm:[location.href].concat(performance.getEntriesByType('resource').map(function(x){ return x.name; }))}); }; if(reg.active) return send(reg.active); var w=reg.installing||reg.waiting; if(w) w.addEventListener('statechange',function(){ if(w.state==='activated') send(w); }); }).catch(function(){}); }catch(e){} });
</script>'''
    return s.rstrip()[:-len('</html>')] + shim + '\n' + sw + '\n</html>\n'
def mult(s, label):
    s = s.replace(TITLE, '<title>Spitz Arcade - Snake Arena (' + label + ')</title>')
    q = rd(os.path.join(GAMES, 'questions.js'))
    anchor = '<script>/* Arcade Firebase'; assert s.count(anchor) == 1
    return s.replace(anchor, rd(os.path.join(HERE, 'test_shim.html')).rstrip() + '\n<script>\n' + q + '\n</script>\n' + anchor)
def test_page(s):
    s = mult(s, 'test: play with friends')
    def R(a, b):
        nonlocal s; assert s.count(a) == 1, a[:60]; s = s.replace(a, b)
    R('<meta charset="utf-8">\n', '<meta charset="utf-8">\n<meta name="robots" content="noindex">\n')
    R('<script>/* test copy: opens on', '<script>/* unlisted test page (not on the hub, no leaderboard): opens on')
    R("  key = 'snake_arena_v1_r' + assign,", "  key = 'snake_arena_test_v1' + assign, // test page: its own saves, never the live game's")
    return s
if __name__ == '__main__':
    a = sys.argv[1:]; s = patched()
    if a[:1] == ['--mult']: out, s = a[1], mult(s, 'test copy')
    elif a[:1] == ['--test']: out, s = a[1], test_page(s)
    else: out, s = os.path.join(GAMES, 'snake_arena.html'), site(s)
    open(out, 'w', encoding='utf8').write(s); print(out, len(s))
