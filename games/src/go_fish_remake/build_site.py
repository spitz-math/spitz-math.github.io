#!/usr/bin/env python3
"""Go Fish: Midnight Trench site build: game.html -> games/fishing.html (the live page; it keeps the Go Fish id 10 and leaderboard).
    python3 games/src/go_fish_remake/build_site.py
The remake kit, the devkit (switched off on spitzmath.com), the painted art (art.js), the sound kit and the Spitz Digits font are built in.
The music stays as three .ogg files in games/audio/go_fish/ (fetched when a run starts), so the page loads lighter.
kit.js, questions.js, scorecode.js and the fonts stay shared files on the site."""
import os, re, shutil
here = os.path.dirname(os.path.abspath(__file__))
root = os.path.normpath(os.path.join(here, '..', '..', '..'))
s = open(os.path.join(here, 'game.html'), encoding='utf8').read()
def rd(*p): return open(os.path.join(root, *p), encoding='utf8').read()
def mine(n): return open(os.path.join(here, n), encoding='utf8').read()
kit = rd('games', 'new', 'remake_kit', 'remake_kit.js'); dev = rd('games', 'new', 'remake_kit', 'devkit.js'); dig = rd('games', 'new', 'remake_kit', 'spitz_digits.css')
art = mine('art.js'); snd = mine('gf_sound.js')
for js in (kit, dev, art, snd): assert '</script>' not in js
def put(old, new):
    global s
    assert s.count(old) == 1, old
    s = s.replace(old, new)
put('<script src="../../new/remake_kit/remake_kit.js"></script>', '<script>\n' + kit + '\n</script>')
put('<script src="../../new/remake_kit/devkit.js"></script>', '<script>\n' + dev + '\n</script>')
put('<script src="art.js"></script>', '<script>\n' + art + '\n</script>')
put('<script src="gf_sound.js"></script>', '<script>\n' + snd + '\n</script>')
put('<script src="gf_music.js"></script>', "<script>/* music composed as code for this game (games/src/go_fish_remake/audio/src/gf_music.py), audio/go_fish/CREDITS.md */\n"
    "var GF_MUSIC={ lake:'audio/go_fish/lake_loop.ogg', deep:'audio/go_fish/deep_loop.ogg', sting:'audio/go_fish/midnight_sting.ogg' };</script>")
put('<link href="../../new/remake_kit/spitz_digits.css" rel="stylesheet">', '<style>' + dig + '</style>')
s = s.replace('href="../../../fonts/', 'href="../fonts/')
s = re.sub(r'src="\.\./\.\./(kit|questions|scorecode)\.js"', r'src="\1.js"', s)
put("hub:'../../../arcade/'", "hub:'../arcade/'")
left = [x for x in re.findall(r'(?:src|href)="\.\./[^"]*"', s) if not x.startswith(('href="../fonts/',))] + re.findall(r"'\.\./\.\./[^']*'", s)
assert not left, left
open(os.path.join(root, 'games', 'fishing.html'), 'w', encoding='utf8').write(s)
out = os.path.join(root, 'games', 'audio', 'go_fish'); os.makedirs(out, exist_ok=True)
for f in ('lake_loop.ogg', 'deep_loop.ogg', 'midnight_sting.ogg'): shutil.copyfile(os.path.join(here, 'audio', f), os.path.join(out, f))
shutil.copyfile(os.path.join(here, 'art', 'hub_card.webp'), os.path.join(root, 'games', 'cards', 'fishing.webp'))
print('built games/fishing.html', round(len(s) / 1e6, 2), 'MB + games/audio/go_fish/ + games/cards/fishing.webp')
