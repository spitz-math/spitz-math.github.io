#!/usr/bin/env python3
"""Splat Carnival site build: game.html -> games/splat_range.html (the live page; it keeps the Splat Range id, save and leaderboard).
    python3 games/src/splat_range_remake/build_site.py
The remake kit, the devkit (switched off on spitzmath.com), the Spitz Digits font and the sound kit are built in.
The music stays its own file (games/audio/splat_carnival/circus_loop.ogg), fetched when the music first plays.
kit.js, questions.js, scorecode.js and the fonts stay shared files on the site."""
import os, re
here = os.path.dirname(os.path.abspath(__file__))
root = os.path.normpath(os.path.join(here, '..', '..', '..'))
s = open(os.path.join(here, 'game.html'), encoding='utf8').read()
def rd(*p): return open(os.path.join(root, *p), encoding='utf8').read()
kit = rd('games', 'new', 'remake_kit', 'remake_kit.js'); dev = rd('games', 'new', 'remake_kit', 'devkit.js')
snd = rd('games', 'src', 'splat_range_remake', 'sc_sound.js'); dig = rd('games', 'new', 'remake_kit', 'spitz_digits.css')
for js in (kit, dev, snd): assert '</script>' not in js
def put(old, new):
    global s
    assert s.count(old) == 1, old
    s = s.replace(old, new)
put('<script src="../../new/remake_kit/remake_kit.js"></script>', '<script>\n' + kit + '\n</script>')
put('<script src="../../new/remake_kit/devkit.js"></script>', '<script>\n' + dev + '\n</script>')
put('<script src="sc_sound.js"></script>', '<script>\n' + snd + '\n</script>')
put('<script src="sc_music.js"></script>', '<script>/* "Taking You to the Circus" by pro-sensory (CC0), audio/splat_carnival/CREDITS.md */\nvar SC_MUSIC_OGG=\'audio/splat_carnival/circus_loop.ogg\';</script>')
put('<link href="../../new/remake_kit/spitz_digits.css" rel="stylesheet">', '<style>' + dig + '</style>')
s = s.replace('href="../../../fonts/', 'href="../fonts/')
s = re.sub(r'src="\.\./\.\./(kit|questions|scorecode)\.js"', r'src="\1.js"', s)
put("hub:'../../../arcade/'", "hub:'../arcade/'")
left = [x for x in re.findall(r'(?:src|href)="\.\./[^"]*"', s) if not x.endswith('="../fonts/lilitaone-rubikspraypaint-inter-51b8ad.css"')] + re.findall(r"'\.\./\.\./[^']*'", s)
assert not left, left
assert os.path.exists(os.path.join(root, 'games', 'audio', 'splat_carnival', 'circus_loop.ogg'))
open(os.path.join(root, 'games', 'splat_range.html'), 'w', encoding='utf8').write(s)
print('built games/splat_range.html', round(len(s) / 1e6, 2), 'MB')
