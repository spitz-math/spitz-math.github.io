#!/usr/bin/env python3
"""Burger Blaster Deluxe music, round 1: four short STYLE samples of one original tune.
Same tune, same chords (C major: C F G C / Am F G G), four bands. Tune in unison/octaves only,
every note in key, straight beats. Bars 0-7 = groove, bars 8-15 = the tune.
    python3 make_bb_r1.py   -> OUT/*.ogg + *.mp3 + compare MP3"""
import os
from audio_engine import Song, n, render_song, write_wav16, decode, SR, encode
import numpy as np

OUT = '/mnt/project-files/downloads/burger_blaster/music/round1'
KICK, SNARE, CLAP, HAT, OHAT, CRASH, RIDE, TAMB, COWBELL, WOOD, SHAKER, TOM, RIM = 36, 38, 39, 42, 46, 49, 51, 54, 56, 76, 82, 45, 37
PROG = ['C', 'F', 'G', 'C', 'Am', 'F', 'G', 'G'] * 2
ROOT = {'C': 'C', 'F': 'F', 'G': 'G', 'Am': 'A', 'Dm': 'D', 'Em': 'E'}
TRI = {'C': ['C', 'E', 'G'], 'F': ['F', 'A', 'C'], 'G': ['G', 'B', 'D'], 'Am': ['A', 'C', 'E']}
SIXTH = {'C': 'A', 'F': 'D', 'G': 'E', 'Am': 'F#'}   # boogie 6th (Am uses F# = out of key, so skipped below)
SCALE = {0, 2, 4, 5, 7, 9, 11}

MOTIF = ['C5:0.5 C5:0.5 E5:0.5 G5:0.5 r:0.5 G5:0.5 A5:1',
         'A5:0.5 G5:0.5 F5:0.5 A5:0.5 C6:1.5 r:0.5',
         'B5:0.5 r:0.5 B5:0.5 D6:0.5 B5:0.5 G5:0.5 D5:1',
         'E5:1 G5:0.5 E5:0.5 C5:2',
         'A5:0.5 A5:0.5 C6:0.5 A5:0.5 E5:1 A5:1',
         'C6:0.5 r:0.5 A5:0.5 F5:0.5 A5:1 C6:1',
         'D6:0.5 C6:0.5 B5:0.5 A5:0.5 G5:0.5 F5:0.5 D5:1',
         'G5:1.5 r:0.5 G4:0.5 A4:0.5 B4:1']


def pc(name):
    return n(name + '4') % 12


def low(name, lo):
    p = pc(name)
    return lo + (p - lo) % 12


def voicing(ch, lo):
    return sorted(low(t, lo) for t in TRI[ch])


def tune(s, parts, shift=0, vel=90, gate=0.9, bars=range(8, 16)):
    for bar in bars:
        for part, octv in parts:
            s.melody(part, bar, MOTIF[bar % 8], vel, shift=shift + 12 * octv, gate=gate)


def crashes(s):
    s.add('drums', 0, 1.0, CRASH, 84)
    s.add('drums', 8 * 4, 1.0, CRASH, 84)


# ------------------------------------------------- A: funk band (slap bass, clav, horn section)
def funk():
    s = Song(108, 4, PROG, seed=3)
    for bar, ch in enumerate(PROG):
        b0, r = bar * 4, low(ROOT[ch], n('C2'))
        for off, o, v in [(0, 0, 100), (0.75, 12, 84), (1.5, 0, 92), (2.25, 12, 80), (2.5, 7, 86), (3.0, 0, 94), (3.5, 10 if False else 12, 82)]:
            s.add('bass', b0 + off, 0.22, r + o, v)
        v3 = voicing(ch, n('E4'))
        for off in (0.25, 0.75, 1.75, 2.25, 2.75, 3.5):       # clav 16th stabs
            for p in v3:
                s.add('clav', b0 + off, 0.18, p, 72)
        if bar < 8:                                          # horn stabs answer the groove
            for p in voicing(ch, n('G4')):
                s.add('horns', b0 + 1.5, 0.3, p, 92); s.add('horns', b0 + 3.5, 0.6, p, 86)
        else:
            for p in voicing(ch, n('G4')):
                s.add('horns', b0 + 3.5, 0.35, p, 70)
        s.drums(bar, {KICK: 'x..x..x...x..x..', SNARE: '....x.......x...', HAT: 'xxxxxxxxxxxxxxxx', TAMB: '..x...x...x...x.'},
                vel={'x': 90, 'o': 60, '-': 40})
        if bar % 8 == 7:
            s.drums(bar, {TOM: '........x.x.x.xx'})
    tune(s, [('trumpet', 0), ('sax', -1)])
    crashes(s)
    gm = dict(bass=36, clav=7, horns=61, trumpet=56, sax=65)
    mix = {'trumpet': (-22.0, 0.05, 0.22, 5000), 'sax': (-25.5, -0.05, 0.20, 4500), 'horns': (-26.0, 0.2, 0.18, 4500),
           'clav': (-27.5, -0.3, 0.10, 5000), 'bass': (-26.5, 0.0, 0.0, 2600), 'drums': (-23.5, 0.0, 0.08, 8000)}
    return s, 'a_funk_band', 'Burger Blaster Deluxe - style A: funk band', gm, mix, 0.75, 0.3


# ------------------------------------------------- B: 50s burger-diner rock and roll
def diner():
    s = Song(156, 4, PROG, seed=5)
    for bar, ch in enumerate(PROG):
        b0, r = bar * 4, low(ROOT[ch], n('E2'))
        steps = [0, 4 if ch != 'Am' else 3, 7, 9 if ch != 'Am' else 8]    # root, 3rd, 5th, 6th walk (Am: in-key notes)
        if ch == 'Am':
            steps = [0, 3, 7, 8]
        for k in range(8):                                   # walking bass in eighths
            s.add('bass', b0 + k * 0.5, 0.42, r + steps[(k // 1) % 4 if k < 4 else (7 - k) % 4], 92 if k % 2 == 0 else 78)
        for p in voicing(ch, n('E4')):                       # piano: straight eighth chords, accent the backbeat
            for k in range(8):
                s.add('piano', b0 + k * 0.5, 0.3, p, 78 if k in (2, 6) else 62)
        if bar < 8 and bar % 2 == 1:                         # guitar twang fill
            for off, nm in [(2.0, 'G4'), (2.5, 'A4'), (3.0, 'C5')] if ch in ('F', 'C') else [(2.0, 'B4'), (2.5, 'C5'), (3.0, 'D5')]:
                s.add('gtr', b0 + off, 0.45, n(nm), 92)
        s.drums(bar, {KICK: 'x.......x.......', SNARE: '....x.......x...', RIDE: 'x.x.x.x.x.x.x.x.'})
        if bar % 8 == 7:
            s.drums(bar, {SNARE: '........x.x.xxxx'})
    tune(s, [('gtr', -1), ('sax', -2)])
    tune(s, [('organ', 0)], vel=64)
    crashes(s)
    gm = dict(bass=32, piano=3, gtr=27, sax=66, organ=17)
    mix = {'gtr': (-22.0, 0.1, 0.30, 5000), 'sax': (-24.5, -0.1, 0.22, 4000), 'organ': (-30.0, 0.0, 0.2, 4000),
           'piano': (-26.0, -0.25, 0.15, 5000), 'bass': (-26.5, 0.0, 0.0, 2400), 'drums': (-23.5, 0.0, 0.12, 8000)}
    return s, 'b_diner_rock', 'Burger Blaster Deluxe - style B: 50s diner rock and roll', gm, mix, 0.5, 0.3


# ------------------------------------------------- C: cartoon bounce (tuba, xylophone, clarinet)
def cartoon():
    s = Song(132, 4, PROG, seed=7)
    for bar, ch in enumerate(PROG):
        b0, r = bar * 4, low(ROOT[ch], n('C2'))
        s.add('tuba', b0, 0.8, r, 96); s.add('tuba', b0 + 2, 0.8, r + 7 if r + 7 < n('C3') + 7 else r - 5, 90)
        for k in (1, 3):                                     # "pah" chords on 2 and 4
            for p in voicing(ch, n('E4')):
                s.add('pizz', b0 + k, 0.4, p, 76)
        s.drums(bar, {KICK: 'x.......x.......', SNARE: '....x.......x...', WOOD: '..x...x...x...x.', HAT: 'x.x.x.x.x.x.x.x.'},
                vel={'x': 84, 'o': 60, '-': 40})
        if bar < 8:                                          # marimba bubbles in the groove bars
            v3 = voicing(ch, n('C5'))
            for k in range(8):
                s.add('marimba', b0 + k * 0.5, 0.3, v3[[0, 1, 2, 1][k % 4]], 70)
        if bar % 8 == 7:
            s.drums(bar, {WOOD: '........xxxxxxxx'})
    tune(s, [('xylo', 0), ('clar', -1)])
    crashes(s)
    gm = dict(tuba=58, pizz=45, marimba=12, xylo=13, clar=71)
    mix = {'xylo': (-22.0, 0.1, 0.25, 6000), 'clar': (-24.5, -0.1, 0.22, 4500), 'pizz': (-26.0, 0.25, 0.18, 5000),
           'marimba': (-27.0, -0.2, 0.25, 5000), 'tuba': (-25.5, 0.0, 0.0, 2000), 'drums': (-24.0, 0.0, 0.10, 8000)}
    return s, 'c_cartoon_bounce', 'Burger Blaster Deluxe - style C: cartoon bounce', gm, mix, 0.5, 0.28


# ------------------------------------------------- D: chiptune funk
def chipfunk():
    s = Song(120, 4, PROG, seed=11)
    for bar, ch in enumerate(PROG):
        b0, r = bar * 4, low(ROOT[ch], n('C2'))
        for off, o, v in [(0, 0, 96), (0.5, 12, 80), (0.75, 0, 84), (1.5, 12, 82), (2.0, 0, 92), (2.5, 7, 80), (3.0, 12, 84), (3.5, 0, 80)]:
            s.add('bass', b0 + off, 0.22, r + o, v)
        arp = voicing(ch, n('C5'))
        for k in range(16):                                  # 16th chip arpeggio
            s.add('arp', b0 + k * 0.25, 0.2, arp[k % 3] + (12 if (k // 3) % 2 else 0), 54)
        s.drums(bar, {KICK: 'x...x..x..x.x...', SNARE: '....x.......x...', HAT: 'x.x.x.x.x.x.x.x.', OHAT: '......x.......x.'})
        if bar % 8 == 7:
            s.drums(bar, {SNARE: '........x.x.xxxx'})
    tune(s, [('lead', 0), ('lead2', -1)])
    crashes(s)
    gm = dict(bass=38, arp=80, lead=80, lead2=81)
    mix = {'lead': (-22.0, 0.0, 0.28, 5000), 'lead2': (-27.5, 0.0, 0.25, 4000), 'arp': (-29.0, 0.25, 0.30, 5000),
           'bass': (-26.5, 0.0, 0.0, 2200), 'drums': (-23.5, 0.0, 0.08, 7000)}
    return s, 'd_chip_funk', 'Burger Blaster Deluxe - style D: chiptune funk', gm, mix, 0.75, 0.3


def out_of_key(s):
    return sum(1 for part, notes in s.P.items() if part != 'drums' for _t, _d, p, _v in notes if p % 12 not in SCALE)


if __name__ == '__main__':
    os.makedirs(OUT, exist_ok=True)
    comment = 'Burger Blaster Deluxe (Spitz Arcade). Original audio. Instruments: FluidR3_GM SoundFont (c) Frank Wen, MIT license.'
    pieces = []
    for make in (funk, diner, cartoon, chipfunk):
        s, name, title, gm, mix, eb, fb = make()
        print(name, 'out-of-key notes:', out_of_key(s))
        render_song(s, name, title, gm, mix, OUT, echo_beats=eb, feedback=fb, target_lufs=-16.0)
        x = decode(os.path.join(OUT, name + '.wav'))
        tail = x[:int(1.2 * SR)] * np.linspace(1, 0, int(1.2 * SR))[:, None]
        y = np.concatenate([x, tail])
        write_wav16(os.path.join(OUT, '_tmp.wav'), y)
        encode(os.path.join(OUT, '_tmp.wav'), os.path.join(OUT, name + '.mp3'), title, codec='libmp3lame', q='2', comment=comment)
        pieces.append((name, y))
    gap = np.zeros((int(1.5 * SR), 2))
    allx, t, stamps = [], 0.0, []
    for name, y in pieces:
        stamps.append(f'{int(t // 60)}:{int(t % 60):02d}  {name}')
        allx += [y, gap]; t += (len(y) + len(gap)) / SR
    write_wav16(os.path.join(OUT, '_tmp.wav'), np.concatenate(allx))
    encode(os.path.join(OUT, '_tmp.wav'), os.path.join(OUT, 'burger_blaster_styles_r1.mp3'), 'Burger Blaster Deluxe - 4 styles', codec='libmp3lame', q='2', comment=comment)
    os.remove(os.path.join(OUT, '_tmp.wav'))
    print('\n'.join(stamps))
