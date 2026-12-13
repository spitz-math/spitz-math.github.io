#!/usr/bin/env python3
"""Brick Breaker Overdrive site build: game.html -> games/brick_breaker.html (the live page; it keeps the Brick Breaker id 11 and leaderboard).
    python3 games/src/brick_breaker_remake/build_site.py
The remake kit, the devkit (switched off on spitzmath.com) and the Spitz Digits font are built in.
kit.js, questions.js, scorecode.js and the fonts stay shared files on the site."""
import os, re
here = os.path.dirname(os.path.abspath(__file__))
root = os.path.normpath(os.path.join(here, '..', '..', '..'))
s = open(os.path.join(here, 'game.html'), encoding='utf8').read()
def rd(*p): return open(os.path.join(root, *p), encoding='utf8').read()
kit = rd('games', 'new', 'remake_kit', 'remake_kit.js'); dev = rd('games', 'new', 'remake_kit', 'devkit.js'); dig = rd('games', 'new', 'remake_kit', 'spitz_digits.css')
snd = open(os.path.join(here, 'bb_sound.js'), encoding='utf8').read()
for js in (kit, dev, snd): assert '</script>' not in js
def put(old, new):
    global s
    assert s.count(old) == 1, old
    s = s.replace(old, new)
put('<script src="../../new/remake_kit/remake_kit.js"></script>', '<script>\n' + kit + '\n</script>')
put('<script src="../../new/remake_kit/devkit.js"></script>', '<script>\n' + dev + '\n</script>')
put('<script src="bb_sound.js"></script>', '<script>\n' + snd + '\n</script>')
put('<script src="bb_music.js"></script>', '<script>/* "Vintage Menu" by iamoneabe (CC0), audio/brick_breaker/CREDITS.md */\nvar BB_MUSIC_OGG=\'audio/brick_breaker/vintage_menu_loop.ogg\';</script>')
put('<link href="../../new/remake_kit/spitz_digits.css" rel="stylesheet">', '<style>' + dig + '</style>')
s = s.replace('href="../../../fonts/', 'href="../fonts/')
s = re.sub(r'src="\.\./\.\./(kit|questions|scorecode)\.js"', r'src="\1.js"', s)
put("hub:'../../../arcade/'", "hub:'../arcade/'")
left = [x for x in re.findall(r'(?:src|href)="\.\./[^"]*"', s) if not x.startswith(('href="../fonts/',))] + re.findall(r"'\.\./\.\./[^']*'", s)
assert not left, left
open(os.path.join(root, 'games', 'brick_breaker.html'), 'w', encoding='utf8').write(s)
print('built games/brick_breaker.html', round(len(s) / 1e6, 2), 'MB')
