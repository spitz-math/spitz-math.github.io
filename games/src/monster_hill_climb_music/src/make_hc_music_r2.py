#!/usr/bin/env python3
"""Monster Hill Climb music, round 2 (Kody 12-04: "AC/DC heavy metal / hair metal"). Original riffs, no copied songs.
A = riff rock (crunchy open-chord stabs, pumping 8th bass), B = hair metal (palm-muted chug, twin harmony leads, shred runs),
C = boogie shuffle rock (swung riff, boogie bass). Rendered with FluidR3_GM (MIT) via audio_engine.py."""
import os, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from audio_engine import Song, n, root_at
import audio_engine as E
OUT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'music')
KICK, SNARE, HAT, OHAT, CRASH, RIDE, TOM_F, TOM_M, TOM_H = 36, 38, 42, 46, 49, 51, 41, 45, 48

def toks(text):
    t = 0.0
    for tok in text.split():
        name, d = tok.split(':'); d = float(d); yield t, d, name; t += d
    assert abs(t - 4) < 1e-9, text

def pchord(s, part, c, t, d, v, lo=40, five=True):
    r = root_at(c, lo)
    for p in ((r, r + 7, r + 12) if five else (r, r + 12)): s.add(part, t, d, p, v)

def riff(s, bar, text, vel=84, lo=40, chug=0.0, parts=('gtr', 'gtr2'), swing=False):
    """Chord stabs; chug>0 repeats a long chord as 8ths (palm-muted feel)."""
    for off, d, c in toks(text):
        if c == 'r': continue
        t0 = bar * 4 + off
        if chug and d > chug:
            k = 0; x = 0.0
            while x < d - 1e-9:
                st = x if not swing else (int(x) + (0.667 if x % 1 >= 0.5 else 0))
                for pt in parts: pchord(s, pt, c, t0 + st, chug * 0.7, vel - (0 if k % 2 == 0 else 16), lo, five=(k % 2 == 0))
                x += chug; k += 1
        else:
            for pt in parts: pchord(s, pt, c, t0, d * 0.92, vel, lo)

def bass(s, bar, text, vel=88, lo=28, swing=False, boogie=False):
    for off, d, c in toks(text):
        if c == 'r': continue
        r = root_at(c, lo); x = 0.0; k = 0
        while x < d - 1e-9:
            st = x if not swing else (int(x) + (0.667 if x % 1 >= 0.5 else 0))
            p = r + ((0, 4, 7, 9, 10, 9, 7, 4)[k % 8] if boogie else 0)
            s.add('bass', bar * 4 + off + st, 0.4, p, vel - (0 if k % 2 == 0 else 8)); x += 0.5; k += 1

def lead(s, bar, text, vel=96, part='lead', shift=0):
    s.melody(part, bar, text, vel, shift=shift, gate=0.92)

EMIN = [4, 6, 7, 9, 11, 0, 2]
def harm(s, bar, text, vel, steps, octave=0):
    """Twin-guitar harmony: the same line moved `steps` notes along E minor (diatonic thirds), never off-key."""
    from audio_engine import line
    for off, d, p in line(text, 4):
        pc = p % 12
        i = EMIN.index(pc) if pc in EMIN else min(range(7), key=lambda k: abs(EMIN[k] - pc))
        j = i + steps; q = p - pc + EMIN[j % 7] + 12 * (j // 7) + 12 * octave
        if q - p > 12: q -= 12
        if p - q > 12: q += 12
        s.add('lead2', bar * 4 + off, d * 0.92, q, vel)

def drums(s, bar, kind, fill=False, crash=False):
    if kind == 'rock':
        pat = {KICK: 'x.......x.x.....', SNARE: '....x.......x...', OHAT: 'o.-.o.-.o.-.o.-.'}
        if fill: pat = {KICK: 'x.......x.......', SNARE: '....x...o.o.oxox', TOM_F: '..............x.', OHAT: 'o.-.o.-.........'}
    elif kind == 'metal':
        pat = {KICK: 'x.x.x.x.x.x.x.x.', SNARE: '....x.......x...', HAT: 'o.o.o.o.o.o.o.o.'}
        if fill: pat = {KICK: 'xxxxxxxx........', SNARE: '....x...xoxo....', TOM_H: '........o.o.....', TOM_M: '..........o.o...', TOM_F: '............x.x.'}
    else:  # shuffle: 12/8 feel on a 16 grid is approximated with swung 8ths below
        pat = {KICK: 'x.......x.......', SNARE: '....x.......x...'}
        for b in range(4):
            s.add('drums', bar * 4 + b, 0.2, RIDE, 70); s.add('drums', bar * 4 + b + 0.667, 0.2, RIDE, 52)
        if fill: pat = {KICK: 'x.......x.......', SNARE: '....x...x.x.xxxx', TOM_F: '..............x.'}
    if crash: pat[CRASH] = 'x...............'
    s.drums(bar, pat)

# ---------------------------------------------------------------- A: riff rock, 128 BPM, A
def song_a():
    R1 = 'A:0.75 r:0.25 D:0.5 A:0.5 r:0.5 G:0.25 D:0.25 A:1'
    R2 = 'E:0.75 r:0.25 G:0.5 E:0.5 r:0.5 D:0.25 E:0.25 A:1'
    CH = ['D:2 A:2', 'E:2 A:2', 'D:2 A:2', 'E:2 G:1 A:1']
    s = Song(128, 4, ['A'] * 16, seed=21)
    verse = [R1, R1, R2, R1, R1, R1, R2, 'E:4']
    LK = {3: 'r:2 A5:0.25 C6:0.25 A5:0.25 G5:0.25 E5:1', 6: 'r:2.5 E5:0.25 G5:0.25 A5:0.5 B5:0.125 C6:0.375',
          7: 'D6:0.125 E6:0.875 D6:0.5 C6:0.5 A5:1 G5:0.5 E5:0.5'}
    CHL = ['A5:1 A5:0.5 G5:0.5 E5:1 D5:1', 'E5:1.5 G5:0.5 A5:2', 'A5:1 A5:0.5 C6:0.5 D6:1 C6:0.5 A5:0.5',
           'B5:0.125 C6:0.375 A5:0.5 G5:0.5 E5:0.5 G5:1 A5:1']
    for bar in range(16):
        if bar < 8:
            riff(s, bar, verse[bar], 86); bass(s, bar, verse[bar].replace('r:0.25', 'A:0.25').replace('r:0.5', 'A:0.5'), 84)
            if bar in LK: lead(s, bar, LK[bar], 98)
        else:
            c = CH[(bar - 8) % 4]; riff(s, bar, c, 84, chug=0.5); bass(s, bar, c, 88)
            lead(s, bar, CHL[(bar - 8) % 4], 100)
        drums(s, bar, 'rock', fill=bar in (7, 15), crash=bar % 4 == 0)
    return s

# ---------------------------------------------------------------- B: hair metal, 150 BPM, E
def song_b():
    V = ['E:4', 'E:2 G:1 A:1', 'E:4', 'C:2 D:2', 'E:4', 'E:2 G:1 A:1', 'C:2 D:2', 'B:4']
    C = ['A:2 E:2', 'D:2 A:2', 'A:2 E:2', 'C:2 D:2', 'A:2 E:2', 'D:2 A:2', 'C:2 D:2', 'E:4']
    MEL = ['E5:1 G5:1 A5:1.5 B5:0.5', 'A5:1 G5:0.5 E5:0.5 D5:1 E5:1', 'E5:1 G5:1 A5:1 B5:0.5 D6:0.5', 'C6:1 B5:1 A5:1 F#5:1',
           'E6:1.5 D6:0.5 B5:1 A5:1', 'A5:1 B5:0.5 A5:0.5 F#5:1 D5:1', 'E5:0.5 G5:0.5 C6:1 D6:0.5 C6:0.5 A5:1', 'B5:4']
    RUN = 'E5:0.25 G5:0.25 A5:0.25 B5:0.25 D6:0.25 B5:0.25 A5:0.25 G5:0.25 E6:0.25 D6:0.25 B5:0.25 A5:0.25 B5:1'
    s = Song(150, 4, ['E'] * 16, seed=31)
    for bar in range(16):
        prog = V[bar] if bar < 8 else C[bar - 8]
        riff(s, bar, prog, 82, chug=0.5); bass(s, bar, prog, 86)
        if bar < 8:
            lead(s, bar, MEL[bar] if bar != 7 else RUN, 96)
            harm(s, bar, MEL[bar] if bar != 7 else RUN, 82, 2)
        else:
            m = MEL[(bar - 8)] if bar != 15 else RUN
            lead(s, bar, m, 98, shift=12 if bar in (12, 13) else 0)
            harm(s, bar, m, 84, -2, octave=1 if bar in (12, 13) else 0)
        drums(s, bar, 'metal', fill=bar in (7, 15), crash=bar % 4 == 0)
    return s

# ---------------------------------------------------------------- C: boogie shuffle rock, 120 BPM, A
def song_c():
    P = ['A:4', 'A:4', 'D:4', 'A:4', 'E:2 D:2', 'A:4', 'E:2 D:2', 'A:2 E:2'] * 2
    LK = {1: 'r:2 C6:0.333 A5:0.333 G5:0.334 A5:1', 3: 'r:1 E5:0.333 G5:0.333 A5:0.334 C6:1 A5:1',
          5: 'A5:0.5 C6:0.5 D6:0.5 C6:0.5 A5:2', 7: 'E6:1 D6:0.5 C6:0.5 A5:0.5 G5:0.5 E5:1',
          9: 'A5:1 C6:1 D6:1.5 C6:0.5', 10: 'D6:1 E6:1 D6:0.5 C6:0.5 A5:1', 11: 'C6:1 A5:1 G5:1 A5:1',
          12: 'B5:0.125 C6:0.875 A5:1 E5:1 G5:1', 13: 'A5:2 r:2', 14: 'E6:0.5 D6:0.5 C6:0.5 A5:0.5 C6:0.5 A5:0.5 G5:1',
          15: 'A5:1 C6:0.5 E6:2.5'}
    s = Song(120, 4, ['A'] * 16, seed=41)
    for bar in range(16):
        riff(s, bar, P[bar], 80, chug=0.5, swing=True); bass(s, bar, P[bar], 86, swing=True, boogie=True)
        if bar in LK: lead(s, bar, LK[bar], 98)
        drums(s, bar, 'shuffle', fill=bar in (7, 15), crash=bar % 8 == 0)
    return s

GTR = {'gtr': 30, 'gtr2': 29, 'bass': 34, 'lead': 30, 'lead2': 30, 'drums': 0}
MIX = {'gtr': (-24.0, -0.45, 0.06, 3800), 'gtr2': (-25.5, 0.45, 0.06, 3800), 'bass': (-22.5, 0.0, 0.0, 2400),
       'lead': (-21.5, 0.08, 0.30, 4800), 'lead2': (-25.0, -0.15, 0.30, 4800), 'drums': (-19.5, 0.0, 0.07, 7500)}
if __name__ == '__main__':
    for name, fn, title in (('hc2_riffrock', song_a, 'Monster Hill Climb - Riff Rock'), ('hc2_hairmetal', song_b, 'Monster Hill Climb - Hair Metal'),
                            ('hc2_boogie', song_c, 'Monster Hill Climb - Boogie Rock')):
        s = fn(); mix = {k: v for k, v in MIX.items() if s.P.get(k)}
        E.render_song(s, name + '_loop', title, GTR, mix, OUT, vib={'lead': 26, 'lead2': 26}, echo_beats=0.75, feedback=0.25)
