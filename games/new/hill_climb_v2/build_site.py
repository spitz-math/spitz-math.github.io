#!/usr/bin/env python3
"""Monster Hill Climb site build: game.html -> games/hill_climb.html (the live page), plus its music and hub card.
    python3 games/new/hill_climb_v2/build_site.py
The remake kit, Spitz Digits, the painted art and the sound kit are built in; the test-copy devkit (T/G keys) is left out.
kit.js, questions.js, scorecode.js and the fonts stay shared files on the site. The music is games/audio/monster_hill_climb/hc_music.ogg."""
import os, re, shutil
here = os.path.dirname(os.path.abspath(__file__))
root = os.path.normpath(os.path.join(here, '..', '..', '..'))
rd = lambda *p: open(os.path.join(*p), encoding='utf8').read()
s = rd(here, 'game.html')
kit = rd(root, 'games', 'new', 'remake_kit', 'remake_kit.js')
dig = rd(root, 'games', 'new', 'remake_kit', 'spitz_digits.css')
def inline(tag, body):
    global s
    assert '</script>' not in body and s.count(tag) == 1, tag
    s = s.replace(tag, '<script>\n' + body + '\n</script>', 1)
inline('<script src="../remake_kit/remake_kit.js"></script>', kit)
s = s.replace('<script src="../remake_kit/devkit.js"></script>\n', '', 1)
assert '<script src="../remake_kit/devkit.js">' not in s
s = s.replace('TEST COPY ONLY: devkit.js is in (T = tune, G = flag a moment). Not on the hub.', 'Live page built by games/new/hill_climb_v2/build_site.py (no devkit).')
for f in ['art/hc_art.js', 'art/hc_play.js', 'hc_sound.js']:
    inline('<script src="%s"></script>' % f, rd(here, f))
mus = rd(here, 'audio', 'hc_music.js')
credit = re.search(r"window\.HC_MUSIC_CREDIT='[^']*';", mus).group(0)
tag = '<script src="audio/hc_music.js"></script>'
assert s.count(tag) == 1
s = s.replace(tag, "<script>window.HC_MUSIC_URL='audio/monster_hill_climb/hc_music.ogg'; " + credit + '</script>', 1)
s = s.replace('<link href="../remake_kit/spitz_digits.css" rel="stylesheet">', '<style>' + dig + '</style>', 1)
s = s.replace('href="../../../fonts/', 'href="../fonts/')
s = re.sub(r'src="\.\./\.\./(kit|questions|scorecode)\.js"', r'src="\1.js"', s)
left = re.findall(r'(?:src|href)="\.\./(?!fonts/)[^"]*"', s) + re.findall(r'src="(?:art|audio)/[^"]*"', s)
assert not left, left
open(os.path.join(root, 'games', 'hill_climb.html'), 'w', encoding='utf8').write(s)
ad = os.path.join(root, 'games', 'audio', 'monster_hill_climb'); os.makedirs(ad, exist_ok=True)
shutil.copyfile(os.path.join(here, 'audio', 'hc_music.ogg'), os.path.join(ad, 'hc_music.ogg'))
open(os.path.join(ad, 'CREDITS.md'), 'w').write('# Monster Hill Climb music\n\nhc_music.ogg: "Rock Theme" by Alexandr Zhelanov, CC BY 4.0, https://opengameart.org/content/rocktheme\nChanges: seamless 48 s loop cut from 0:18, level lowered. The game shows the credit on its start and end screens.\n')
shutil.copyfile(os.path.join(here, 'art', 'hub_card.webp'), os.path.join(root, 'games', 'cards', 'hill_climb.webp'))
print('built games/hill_climb.html', round(len(s) / 1e6, 2), 'MB + audio/monster_hill_climb/hc_music.ogg + cards/hill_climb.webp')
