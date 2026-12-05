#!/usr/bin/env python3
"""Monster Hill Climb music: one theme, three band styles to pick from (rock, surf, chip-rock).
Original melody. Rendered with FluidR3_GM (MIT) through audio_engine.py (game-audio-workshop). Seamless OGG loops + MP3 previews."""
import os, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from audio_engine import Song, n, root_at, line
import audio_engine as E
OUT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'music')
KICK, SNARE, HAT, OHAT, CRASH, TOM_F, TOM_H, TAMB = 36, 38, 42, 46, 49, 41, 48, 54

PROG = ['E', 'E', 'D', 'A', 'E', 'E', ['C', 'D'], 'E',
        'A', 'A', 'E', 'E', 'C', 'D', 'E', 'B']
MEL = ['E5:0.5 E5:0.5 G5:0.5 E5:0.5 A5:1 G5:1', 'E5:0.5 D5:0.5 B4:1 r:2',
       'D5:0.5 D5:0.5 F#5:0.5 D5:0.5 A5:1 F#5:1', 'E5:1.5 C#5:0.5 A4:2',
       'E5:0.5 E5:0.5 G5:0.5 E5:0.5 A5:1 G5:1', 'E5:0.5 G5:0.5 B5:1 A5:1 G5:1',
       'G5:1 E5:1 F#5:1 A5:1', 'E5:3 r:1',
       'A5:1 B5:0.5 A5:0.5 E5:1 C#5:1', 'D5:0.5 C#5:0.5 B4:1 A4:2',
       'B4:0.5 E5:0.5 G#5:1 B5:1 G#5:1', 'A5:1 G#5:1 E5:2',
       'G5:0.5 E5:0.5 C5:1 E5:1 G5:1', 'F#5:0.5 D5:0.5 A4:1 D5:1 F#5:1',
       'E5:1 B4:0.5 E5:0.5 G#5:1 B5:1', 'B5:2 A5:0.5 G#5:0.5 F#5:1']

def power(s, part, c, t, dur, vel, lo=40, step=0.5, chug=True):
    r = root_at(c, lo); k = 0; x = t
    while x < t + dur - 1e-9:
        v = vel if (k % 2 == 0 or not chug) else vel - 14
        for p in (r, r + 7, r + 12): s.add(part, x, step * 0.85, p, v)
        x += step; k += 1

def bass_line(s, c, t, dur, vel, lo=28, step=0.5, octave=True):
    r = root_at(c, lo); k = 0; x = t
    while x < t + dur - 1e-9:
        s.add('bass', x, step * 0.8, r + (12 if octave and k % 4 == 3 else 0), vel - (0 if k % 2 == 0 else 10)); x += step; k += 1

def rock_drums(s, bar, last, busy=True):
    if bar % 8 == 7:
        pat = {KICK: 'x.....x.x.......', SNARE: '....x.......o.ox', HAT: 'o.o.o.o.o.o.....', TOM_F: '..........o.o...'}
    else:
        pat = {KICK: 'x.....x.x.....o.' if busy else 'x.......x.......', SNARE: '....x.......x...', HAT: 'o.-.o.-.o.-.o.-.'}
    if bar % 8 == 0: pat[CRASH] = 'x...............'
    s.drums(bar, pat)

def surf_drums(s, bar):
    pat = {KICK: 'x.x...x.x.x...x.', SNARE: '....x.......x...', TOM_H: 'o.o.o.o.o.o.o.o.' if bar % 8 == 7 else '................', HAT: '-.-.-.-.-.-.-.-.', TAMB: '..o...o...o...o.'}
    if bar % 8 == 0: pat[CRASH] = 'x...............'
    s.drums(bar, pat)

def build(style):
    bpm = {'rock': 150, 'surf': 160, 'chip': 144}[style]
    s = Song(bpm, 4, PROG, seed=11)
    for bar in range(s.bars):
        for c, t, d in s.chords(bar):
            if style == 'rock':
                power(s, 'gtr', c, t, d, 80); bass_line(s, c, t, d, 86)
            elif style == 'surf':
                r = root_at(c, 52); x = t
                while x < t + d - 1e-9: s.add('gtr', x, 0.2, r + (7 if int(x * 4) % 8 >= 6 else 0), 70); x += 0.25   # tremolo pick
                bass_line(s, c, t, d, 84, step=0.5, octave=True)
                for b in range(int(d)):
                    s.add('organ', t + b + 0.5, 0.4, root_at(c, 60), 60); s.add('organ', t + b + 0.5, 0.4, root_at(c, 60) + 7, 56)
            else:
                power(s, 'gtr', c, t, d, 70, lo=40, step=1, chug=False)
                r = root_at(c, 60); third = 3 if c.endswith('m') else 4; x = t; k = 0
                while x < t + d - 1e-9: s.add('arp', x, 0.2, r + (0, third, 7, 12)[k % 4], 62); x += 0.25; k += 1
                bass_line(s, c, t, d, 86, lo=28, step=0.5)
        rock_drums(s, bar, bar == s.bars - 1) if style != 'surf' else surf_drums(s, bar)
        s.melody('lead', bar, MEL[bar], 92, shift=(-12 if style == 'surf' else 0), gate=0.9)
    return s

STYLES = {
  'rock': ('Monster Hill Climb - Rock', {'lead': 29, 'gtr': 30, 'bass': 34, 'drums': 0},
           {'lead': (-22.0, 0.10, 0.28, 5000), 'gtr': (-24.5, -0.25, 0.10, 4000), 'bass': (-23.0, 0.0, 0.0, 2600), 'drums': (-20.5, 0.0, 0.08, 7000)}),
  'surf': ('Monster Hill Climb - Surf', {'lead': 27, 'gtr': 27, 'bass': 33, 'organ': 16, 'drums': 0},
           {'lead': (-21.5, 0.10, 0.36, 5000), 'gtr': (-26.0, -0.30, 0.16, 4500), 'bass': (-23.0, 0.0, 0.0, 2600), 'organ': (-29.0, 0.25, 0.12, 3500), 'drums': (-21.0, 0.0, 0.08, 7000)}),
  'chip': ('Monster Hill Climb - Chip Rock', {'lead': 80, 'arp': 81, 'gtr': 30, 'bass': 38, 'drums': 0},
           {'lead': (-22.0, 0.05, 0.30, 5500), 'arp': (-30.0, 0.30, 0.20, 5000), 'gtr': (-27.0, -0.25, 0.10, 4000), 'bass': (-23.5, 0.0, 0.0, 2600), 'drums': (-21.0, 0.0, 0.08, 7000)}),
}
if __name__ == '__main__':
    for st, (title, gm, mix) in STYLES.items():
        E.render_song(build(st), 'hc_' + st + '_loop', title, gm, mix, OUT, vib={'lead': 20}, echo_beats=0.75, feedback=0.3)
