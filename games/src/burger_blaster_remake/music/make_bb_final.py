#!/usr/bin/env python3
"""Burger Blaster Deluxe soundtrack (Kody picked round-1 style A, funk band, 2026-11-29).
  funk_main.ogg  108 BPM, C major, 32 bars (~71 s) seamless loop: intro groove, tune A, tune B, tune A full, turnaround
  funk_king.ogg  124 BPM, D major (+2), 16 bars (~31 s) seamless loop for the King's fort: tune A then B, driving drums
Tune in unison/octaves only, every note in key, straight beats.
    python3 make_bb_final.py   -> OUT/*.ogg, preview MP3s (loop played twice)"""
import os
import numpy as np
from audio_engine import Song, n, render_song, write_wav16, decode, SR, encode
from make_bb_r1 import MOTIF, low, voicing, KICK, SNARE, HAT, OHAT, CRASH, TAMB, TOM, COWBELL, ROOT, SCALE

OUT = '/mnt/project-files/downloads/burger_blaster/music/final'
TRI_EXTRA = {'Em': ['E', 'G', 'B'], 'Dm': ['D', 'F', 'A']}
import make_bb_r1
make_bb_r1.TRI.update(TRI_EXTRA); ROOT.update({'Em': 'E', 'Dm': 'D'})

PA = ['C', 'F', 'G', 'C', 'Am', 'F', 'G', 'G']
PB = ['Am', 'Em', 'F', 'G', 'Am', 'Em', 'Dm', 'G']
MOTIF_B = ['E5:0.5 E5:0.5 A5:0.5 E5:0.5 C6:1 A5:1',
           'B5:0.5 B5:0.5 G5:0.5 E5:0.5 G5:1 B5:1',
           'A5:0.5 A5:0.5 C6:0.5 A5:0.5 F5:1 A5:1',
           'G5:0.5 B5:0.5 D6:0.5 B5:0.5 G5:2',
           'A5:0.5 C6:0.5 E6:0.5 C6:0.5 A5:1 E5:1',
           'G5:0.5 E5:0.5 B4:0.5 E5:0.5 G5:1 B5:1',
           'A5:0.5 F5:0.5 D5:0.5 F5:0.5 A5:1 D6:1',
           'B5:1 G5:0.5 D5:0.5 G5:0.5 A5:0.5 B5:1']
GROOVE = ['C', 'F', 'G', 'G']


def band(s, bar, ch, stabs, king=False):
    b0, r = bar * 4, low(ROOT[ch], n('C2'))
    for off, o, v in [(0, 0, 100), (0.75, 12, 84), (1.5, 0, 92), (2.25, 12, 80), (2.5, 7, 86), (3.0, 0, 94), (3.5, 12, 82)]:
        s.add('bass', b0 + off, 0.22, r + o, v)
    for off in (0.25, 0.75, 1.75, 2.25, 2.75, 3.5):
        for p in voicing(ch, n('E4')):
            s.add('clav', b0 + off, 0.18, p, 72)
    for p in voicing(ch, n('G4')):
        if stabs == 'big':
            s.add('horns', b0 + 1.5, 0.3, p, 94); s.add('horns', b0 + 3.5, 0.6, p, 88)
        elif stabs == 'small':
            s.add('horns', b0 + 3.5, 0.35, p, 70)
    if king:
        s.drums(bar, {KICK: 'x...x...x...x.x.', SNARE: '....x.......x...', HAT: 'xxxxxxxxxxxxxxxx', OHAT: '..x...x...x...x.', TAMB: 'x.x.x.x.x.x.x.x.'},
                vel={'x': 94, 'o': 60, '-': 40})
    else:
        s.drums(bar, {KICK: 'x..x..x...x..x..', SNARE: '....x.......x...', HAT: 'xxxxxxxxxxxxxxxx', TAMB: '..x...x...x...x.'},
                vel={'x': 90, 'o': 60, '-': 40})


def tune(s, bar, motif, parts, vel=90):
    for part, octv in parts:
        s.melody(part, bar, motif, vel, shift=12 * octv, gate=0.9)


def main_song():
    prog = GROOVE + PA + PB + PA + GROOVE
    s = Song(108, 4, prog, seed=3)
    for bar, ch in enumerate(prog):
        if bar < 4:
            band(s, bar, ch, 'big')
        elif bar < 12:
            band(s, bar, ch, 'small'); tune(s, bar, MOTIF[bar - 4], [('trumpet', 0), ('sax', -1)])
        elif bar < 20:
            band(s, bar, ch, 'big' if bar % 2 else 'small'); tune(s, bar, MOTIF_B[bar - 12], [('sax', -1), ('organ', 0)], vel=86)
        elif bar < 28:
            band(s, bar, ch, 'small'); tune(s, bar, MOTIF[bar - 20], [('trumpet', 0), ('sax', -1), ('horns', -1)])
        else:
            band(s, bar, ch, 'big')
        if bar in (11, 19, 31):
            s.drums(bar, {TOM: '........x.x.x.xx'})
    for b in (0, 4, 12, 20):
        s.add('drums', b * 4, 1.0, CRASH, 84)
    return s


def king_song():
    prog = PA + PB
    s = Song(124, 4, prog, seed=9)
    for bar, ch in enumerate(prog):
        band(s, bar, ch, 'big' if bar % 2 else 'small', king=True)
        tune(s, bar, (MOTIF if bar < 8 else MOTIF_B)[bar % 8], [('trumpet', 0), ('sax', -1), ('horns', -1)], vel=96)
        if bar in (7, 15):
            s.drums(bar, {SNARE: '........x.x.xxxx'})
    for b in (0, 4, 8, 12):
        s.add('drums', b * 4, 1.0, CRASH, 90)
    for part, notes in s.P.items():                     # up a whole step: D major, same tune, more push
        if part != 'drums':
            s.P[part] = [(t, d, p + 2, v) for t, d, p, v in notes]
    return s


GM = dict(bass=36, clav=7, horns=61, trumpet=56, sax=65, organ=17)
MIX = {'trumpet': (-22.0, 0.05, 0.22, 5000), 'sax': (-25.0, -0.05, 0.20, 4500), 'organ': (-27.0, 0.15, 0.20, 4000),
       'horns': (-26.0, 0.2, 0.18, 4500), 'clav': (-27.5, -0.3, 0.10, 5000), 'bass': (-26.5, 0.0, 0.0, 2600),
       'drums': (-23.5, 0.0, 0.08, 8000)}


def out_of_key(s, scale):
    return sum(1 for part, notes in s.P.items() if part != 'drums' for _t, _d, p, _v in notes if p % 12 not in scale)


if __name__ == '__main__':
    os.makedirs(OUT, exist_ok=True)
    comment = 'Burger Blaster Deluxe (Spitz Arcade). Original audio. Instruments: FluidR3_GM SoundFont (c) Frank Wen, MIT license.'
    D_MAJ = {(x + 2) % 12 for x in SCALE}
    for s, name, title, scale in ((main_song(), 'funk_main', 'Burger Blaster Deluxe - Food Fight Funk', SCALE),
                                  (king_song(), 'funk_king', 'Burger Blaster Deluxe - King of the Grill', D_MAJ)):
        print(name, 'out-of-key notes:', out_of_key(s, scale))
        render_song(s, name, title, GM, MIX, OUT, echo_beats=0.75, feedback=0.3, target_lufs=-16.0)
        x = decode(os.path.join(OUT, name + '.wav'))
        y = np.concatenate([x, x])                       # preview: the loop twice, so the seam can be heard
        write_wav16(os.path.join(OUT, '_tmp.wav'), y)
        encode(os.path.join(OUT, '_tmp.wav'), os.path.join(OUT, name + '_preview.mp3'), title, codec='libmp3lame', q='2', comment=comment)
        os.remove(os.path.join(OUT, '_tmp.wav')); os.remove(os.path.join(OUT, name + '.wav'))
