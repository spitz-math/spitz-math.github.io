#!/usr/bin/env python3
"""Shift Racer Turbo music, round 1: four short dance-pop STYLE samples of one original motif.
Same tune, same chords (G major: C G D Em C G D D), four bands. Lead in unison/octaves only,
every note in key, straight beats. Bars 0-7 = groove + riff, bars 8-15 = the tune.
    python3 make_shift_r1.py   -> ../music/round1/*.ogg + *.mp3 + compare MP3"""
import os, subprocess
from audio_engine import Song, n, line, render_song, write_wav16, decode, SR, encode
import numpy as np

OUT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..', '..', 'music', 'round1')
KICK, SNARE, CLAP, HAT, OHAT, CRASH, RIDE, TAMB, SHAKER, TOM = 36, 38, 39, 42, 46, 49, 51, 54, 82, 45
PROG = ['C', 'G', 'D', 'Em', 'C', 'G', 'D', 'D'] * 2
ROOT = {'Em': 'E', 'C': 'C', 'D': 'D', 'G': 'G', 'Am': 'A'}
CH7 = {'Em': ['E', 'G', 'B', 'D'], 'C': ['C', 'E', 'G', 'B'], 'D': ['D', 'F#', 'A', 'C'], 'G': ['G', 'B', 'D', 'F#'], 'Am': ['A', 'C', 'E', 'G']}
SCALE = {7, 9, 11, 0, 2, 4, 6}          # G major

MOTIF = ['G5:0.5 r:0.5 G5:0.5 E5:0.5 G5:1 A5:1',
         'B5:1.5 A5:0.5 G5:1 D5:1',
         'F#5:0.5 r:0.5 F#5:0.5 A5:0.5 D6:1 A5:1',
         'B5:1.5 A5:0.5 G5:1 E5:1',
         'G5:0.5 r:0.5 G5:0.5 E5:0.5 G5:1 C6:1',
         'B5:1 D6:1 B5:1 G5:1',
         'A5:0.5 B5:0.5 A5:0.5 F#5:0.5 D5:1 A5:1',
         'A5:2 r:2']


def pc(name):
    return n(name + '4') % 12


def low(name, lo):
    """Lowest MIDI >= lo with this pitch class."""
    p = pc(name)
    return lo + (p - lo) % 12


def voicing(ch, lo, seventh=False):
    tones = CH7[ch] if seventh else CH7[ch][:3]
    return sorted(low(t, lo) for t in tones)


def tune(s, parts, shift=0, vel=88, gate=0.92):
    for bar in range(8, 16):
        for part, octv in parts:
            s.melody(part, bar, MOTIF[bar % 8], vel, shift=shift + 12 * octv, gate=gate)


def end_crash(s):
    s.add('drums', 0, 1.0, CRASH, 84)
    s.add('drums', 8 * 4, 1.0, CRASH, 84)




def pump_chords(s, bar, ch, part, lo, vel, seventh=False):
    """Off-beat chord stabs: the 'pumping' dance feel without a compressor."""
    for k in range(4):
        for p in voicing(ch, lo, seventh):
            s.add(part, bar * 4 + k + 0.5, 0.38, p, vel)


# ------------------------------------------------- A: 80s synth-pop with a sax hook
def synthpop():
    s = Song(150, 4, PROG, seed=3)
    for bar, ch in enumerate(PROG):
        b0, r = bar * 4, low(ROOT[ch], n('E2'))
        for k in range(8):                       # driving eighth-note octave bass
            s.add('bass', b0 + k * 0.5, 0.4, r + (12 if k % 2 else 0), 94 if k % 2 == 0 else 80)
        for p in voicing(ch, n('G4')):           # bright synth chords, hit on 1 and the "and" of 2
            s.add('keys', b0, 1.3, p, 70)
            s.add('keys', b0 + 1.5, 2.3, p, 64)
        arp = voicing(ch, n('G5'))
        for k in range(8):
            s.add('arp', b0 + k * 0.5, 0.3, arp[k % 3], 56)
        s.drums(bar, {KICK: 'x.......x.x.....', SNARE: '....x.......x...', CLAP: '....x.......x...',
                      HAT: 'x.x.x.x.x.x.x.x.', TAMB: '..x...x...x...x.'})
        if bar % 8 == 7:
            s.drums(bar, {TOM: '........o.o.o.o.'})
        if bar < 8 and bar % 2 == 1:             # sax answer in the groove bars
            for off, nm in ([(2.0, 'D5'), (2.5, 'E5'), (3.0, 'G5')] if ch != 'D' else [(2.0, 'F#5'), (2.5, 'A5'), (3.0, 'D6')]):
                s.add('sax', b0 + off, 0.45, n(nm) - 12, 90)
    tune(s, [('sax', -1), ('lead', 0)], shift=0)
    end_crash(s)
    gm = dict(bass=38, keys=90, arp=80, sax=65, lead=81)
    mix = {'sax': (-21.5, 0.0, 0.26, 6000), 'lead': (-27.0, 0.1, 0.30, 5000), 'keys': (-26.5, -0.2, 0.25, 5000),
           'arp': (-30.0, 0.3, 0.35, 5500), 'bass': (-22.0, 0.0, 0.0, 2800), 'drums': (-21.5, 0.0, 0.14, 8000)}
    return s, 'a_synthpop_sax', 'Shift Racer Turbo - style A: 80s synth-pop with sax hook', gm, mix, 0.75, 0.32


# ------------------------------------------------------------ B: dance-pop house
def house():
    s = Song(124, 4, PROG, seed=5)
    for bar, ch in enumerate(PROG):
        b0, r = bar * 4, low(ROOT[ch], n('E2'))
        for k in range(4):                       # off-beat house bass
            s.add('bass', b0 + k + 0.5, 0.4, r, 92)
        pump_chords(s, bar, ch, 'piano', n('E4'), 78, seventh=True)
        for p in voicing(ch, n('E3')):
            s.add('pad', b0, 3.9, p + 12, 52)
        s.drums(bar, {KICK: 'x...x...x...x...', CLAP: '....x.......x...', HAT: 'xxxxxxxxxxxxxxxx',
                      OHAT: '..x...x...x...x.', SHAKER: '.o.o.o.o.o.o.o.o'}, vel={'x': 92, 'o': 64, '-': 44})
    tune(s, [('lead', 0), ('lead2', -1)], shift=0)
    end_crash(s)
    gm = dict(bass=38, piano=0, pad=89, lead=80, lead2=81)
    mix = {'lead': (-22.5, 0.0, 0.32, 4500), 'lead2': (-27.0, 0.0, 0.28, 3500), 'piano': (-24.0, -0.15, 0.20, 6000),
           'pad': (-30.0, 0.15, 0.30, 4000), 'bass': (-22.0, 0.0, 0.0, 2200), 'drums': (-21.5, 0.0, 0.08, 8000)}
    return s, 'b_dance_house', 'Shift Racer Turbo - style B: dance-pop house', gm, mix, 0.75, 0.3


# ------------------------------------------------------------ C: EDM build and drop
def edm():
    s = Song(128, 4, PROG, seed=7)
    for bar, ch in enumerate(PROG):
        b0, r = bar * 4, low(ROOT[ch], n('E2'))
        if bar < 8:                              # the build: pluck chords, snare roll speeds up
            arp = voicing(ch, n('G4'))
            for k in range(8):
                s.add('pluck', b0 + k * 0.5, 0.25, arp[k % 3] + (12 if k >= 4 else 0), 66)
            s.add('bass', b0, 3.8, r, 80)
            pat = ('x...x...x...x...', 'x.x.x.x.x.x.x.x.', 'xxxxxxxxxxxxxxxx')[min(2, max(0, (bar - 2) // 2))] if bar >= 4 else '........x.......'
            s.drums(bar, {KICK: 'x...x...x...x...' if bar < 6 else 'x...x...x.......', SNARE: pat},
                    vel={'x': 56 + bar * 5, 'o': 60, '-': 40})
        else:                                    # the drop: supersaw chords on the off-beats, big tune
            for k in range(8):
                s.add('bass', b0 + k * 0.5, 0.42, r + (12 if k % 2 else 0), 96)
            pump_chords(s, bar, ch, 'saw', n('G4'), 80)
            pump_chords(s, bar, ch, 'poly', n('G3'), 70)
            s.drums(bar, {KICK: 'x...x...x...x...', CLAP: '....x.......x...', SNARE: '....x.......x...',
                          OHAT: '..x...x...x...x.', HAT: 'x.x.x.x.x.x.x.x.'})
    tune(s, [('lead', 0), ('lead', -1), ('bell', 1)], shift=0)
    s.add('drums', 32, 1.0, CRASH, 100)
    gm = dict(bass=38, pluck=46, saw=81, poly=90, lead=81, bell=11)
    mix = {'lead': (-21.5, 0.0, 0.30, 5500), 'bell': (-29.0, 0.2, 0.30, 6000), 'saw': (-25.0, -0.25, 0.20, 5000),
           'poly': (-27.0, 0.25, 0.20, 4000), 'pluck': (-25.0, 0.0, 0.40, 6000), 'bass': (-22.0, 0.0, 0.0, 2500),
           'drums': (-21.5, 0.0, 0.10, 8000)}
    return s, 'c_edm_drop', 'Shift Racer Turbo - style C: EDM build and drop', gm, mix, 0.75, 0.35


# ------------------------------------------------------------ D: electro-pop nitro
def electro():
    s = Song(140, 4, PROG, seed=11)
    for bar, ch in enumerate(PROG):
        b0, r = bar * 4, low(ROOT[ch], n('E2'))
        for k in range(16):                      # 16th saw bass pulse
            s.add('bass', b0 + k * 0.25, 0.24, r + (12 if k % 4 == 2 else 0), 90 if k % 4 == 0 else 72)
        for p in voicing(ch, n('G4')):           # "vocal chop" stabs
            for off in (0, 0.75, 1.5, 2.5, 3.0):
                s.add('vox', b0 + off, 0.3, p, 70)
        s.drums(bar, {KICK: 'x...x...x...x...', CLAP: '....x.......x...', HAT: '.x.x.x.x.x.x.x.x',
                      OHAT: '..x...x...x...x.'})
        if bar % 8 == 7:
            s.drums(bar, {SNARE: '........x.x.xxxx'})
    tune(s, [('lead', 0), ('lead2', 1)], shift=-12)
    end_crash(s)
    gm = dict(bass=87, vox=85, lead=84, lead2=80)
    mix = {'lead': (-22.0, 0.0, 0.28, 5000), 'lead2': (-28.0, 0.0, 0.30, 5000), 'vox': (-26.0, 0.2, 0.25, 5000),
           'bass': (-22.5, 0.0, 0.0, 1600), 'drums': (-21.5, 0.0, 0.08, 6500)}
    return s, 'd_electro_pop', 'Shift Racer Turbo - style D: electro-pop nitro', gm, mix, 0.75, 0.3


def out_of_key(s):
    bad = 0
    for part, notes in s.P.items():
        if part == 'drums':
            continue
        bad += sum(1 for _t, _d, p, _v in notes if p % 12 not in SCALE)
    return bad


if __name__ == '__main__':
    os.makedirs(OUT, exist_ok=True)
    comment = 'Shift Racer Turbo (Spitz Arcade). Original audio. Instruments: FluidR3_GM SoundFont (c) Frank Wen, MIT license.'
    pieces = []
    for make in (synthpop, house, edm, electro):
        s, name, title, gm, mix, eb, fb = make()
        print(name, 'out-of-key notes:', out_of_key(s))
        render_song(s, name, title, gm, mix, OUT, echo_beats=eb, feedback=fb, target_lufs=-16.0)
        # plain MP3 sample: one pass + 1.2 s fade into the start of the next pass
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
    encode(os.path.join(OUT, '_tmp.wav'), os.path.join(OUT, 'shift_racer_styles_r1.mp3'), 'Shift Racer Turbo - 4 styles', codec='libmp3lame', q='2', comment=comment)
    os.remove(os.path.join(OUT, '_tmp.wav'))
    print('\n'.join(stamps))
