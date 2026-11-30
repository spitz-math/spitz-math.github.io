#!/usr/bin/env python3
"""Shift Racer Turbo site build: src/game.html -> games/shift_racer.html (the live page).
    python3 build_site.py
The remake kit and the Spitz Digits font are built in; kit.js, questions.js, scorecode.js and the fonts stay shared files on the site."""
import os, re
here = os.path.dirname(os.path.abspath(__file__))
root = os.path.normpath(os.path.join(here, '..', '..', '..', '..'))
s = open(os.path.join(here, 'game.html'), encoding='utf8').read()
kit = open(os.path.join(root, 'games', 'new', 'remake_kit', 'remake_kit.js'), encoding='utf8').read()
dig = open(os.path.join(root, 'games', 'new', 'remake_kit', 'spitz_digits.css'), encoding='utf8').read()
assert '</script>' not in kit
n0 = len(s)
s = s.replace('<script src="../../remake_kit/remake_kit.js"></script>', '<script>\n' + kit + '\n</script>', 1)
s = s.replace('<link href="../../remake_kit/spitz_digits.css" rel="stylesheet">', '<style>' + dig + '</style>', 1)
s = s.replace('href="../../../../fonts/', 'href="../fonts/')
s = re.sub(r'src="\.\./\.\./\.\./(kit|questions|scorecode)\.js"', r'src="\1.js"', s)
left = re.findall(r'(?:src|href)="\.\./\.\./[^"]*"', s)
assert not left, left
open(os.path.join(root, 'games', 'shift_racer.html'), 'w', encoding='utf8').write(s)
print('built games/shift_racer.html', round(len(s) / 1e6, 1), 'MB')
