#!/usr/bin/env python3
"""Shift Racer Turbo music, round 2: Kody picked B (dance-pop house, 124 BPM).
Fixes: chords are plain triads (no 7ths), piano + pad share ONE voicing that stays below the tune,
the tune's held A over C is gone (every long tune note is a chord tone). Adds the sax hook.
Two versions: b2_sax_lead (sax carries the tune, synth doubles quietly) and b2_sax_answers
(synth tune as before, sax plays the hook answers between phrases)."""
import os
import numpy as np
from audio_engine import Song, n, render_song, write_wav16, decode, SR, encode
import make_shift_r1 as r1

OUT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..', '..', 'music', 'round2')
PROG = r1.PROG
MOTIF = list(r1.MOTIF)
MOTIF[0] = 'G5:0.5 r:0.5 G5:0.5 E5:0.5 G5:1 E5:1'      # was ...G5:1 A5:1 (A held over C)
r1.MOTIF[:] = MOTIF
KICK, CLAP, HAT, OHAT, SHAKER, CRASH = 36, 39, 42, 46, 82, 49
# sax hook: short rising answer at the end of every 2nd bar, all chord tones of that bar
HOOK = {'C': ['E5', 'G5', 'C6'], 'G': ['D5', 'G5', 'B5'], 'D': ['D5', 'F#5', 'A5'], 'Em': ['E5', 'G5', 'B5']}


def tri(ch, lo):
    return sorted(r1.low(t, lo) for t in r1.CH7[ch][:3])


def bed(s):
    for bar, ch in enumerate(PROG):
        b0, r = bar * 4, r1.low(r1.ROOT[ch], n('E2'))
        for k in range(4):
            s.add('bass', b0 + k + 0.5, 0.4, r, 92)
        v = tri(ch, n('G3'))                    # one triad voicing, G3-F#4, under the tune
        for k in range(4):
            for p in v:
                s.add('piano', b0 + k + 0.5, 0.38, p, 76)
        for p in v:
            s.add('pad', b0, 3.9, p, 50)
        s.drums(bar, {KICK: 'x...x...x...x...', CLAP: '....x.......x...', HAT: 'xxxxxxxxxxxxxxxx',
                      OHAT: '..x...x...x...x.', SHAKER: '.o.o.o.o.o.o.o.o'}, vel={'x': 92, 'o': 64, '-': 44})
    s.add('drums', 0, 1.0, CRASH, 84); s.add('drums', 32, 1.0, CRASH, 84)


def hook(s, bars, vel=94):
    for bar in bars:
        ch = PROG[bar]
        for i, nm in enumerate(HOOK[ch]):
            s.add('sax', bar * 4 + 2.5 + i * 0.5, 0.42 if i < 2 else 0.9, n(nm) - 12, vel)


GM = dict(bass=38, piano=0, pad=89, lead=80, sax=65)


def sax_lead():
    s = Song(124, 4, PROG, seed=5)
    bed(s)
    hook(s, [1, 3, 5, 7])                      # groove bars: the sax hook calls out
    r1.tune(s, [('sax', -1), ('lead', 0)], shift=0)
    mix = {'sax': (-21.0, 0.0, 0.26, 6000), 'lead': (-28.0, 0.1, 0.30, 4500), 'piano': (-25.0, -0.15, 0.18, 6000),
           'pad': (-31.0, 0.15, 0.25, 3500), 'bass': (-22.0, 0.0, 0.0, 2200), 'drums': (-21.5, 0.0, 0.08, 8000)}
    return s, 'b2_sax_lead', 'Shift Racer Turbo - B2 house, sax carries the tune', mix


def sax_answers():
    s = Song(124, 4, PROG, seed=5)
    bed(s)
    hook(s, [1, 3, 5, 7, 9, 11, 13])           # sax answers between the synth phrases
    for bar in range(8, 16):                   # synth tune, but rest where the sax answers
        text = MOTIF[bar % 8]
        s.melody('lead', bar, text, 88, gate=0.92)
    # drop tune notes that land under the sax answer (beats 2.5-4 of odd bars)
    s.P['lead'] = [e for e in s.P['lead'] if not ((int(e[0] // 4) % 2 == 1) and (e[0] % 4) >= 2.5)]
    mix = {'sax': (-21.5, 0.0, 0.26, 6000), 'lead': (-22.5, 0.0, 0.32, 4500), 'piano': (-25.0, -0.15, 0.18, 6000),
           'pad': (-31.0, 0.15, 0.25, 3500), 'bass': (-22.0, 0.0, 0.0, 2200), 'drums': (-21.5, 0.0, 0.08, 8000)}
    return s, 'b2_sax_answers', 'Shift Racer Turbo - B2 house, synth tune with sax answers', mix


def clashes(s):
    """Long tune notes (>= 1 beat) that are not in the bar's triad."""
    bad = 0
    for part in ('lead', 'sax'):
        for t, d, p, _v in s.P[part]:
            ch = PROG[int(t // 4)]
            if d >= 0.9 and p % 12 not in {r1.pc(x) for x in r1.CH7[ch][:3]}:
                bad += 1
    return bad


if __name__ == '__main__':
    os.makedirs(OUT, exist_ok=True)
    comment = 'Shift Racer Turbo (Spitz Arcade). Original audio. Instruments: FluidR3_GM SoundFont (c) Frank Wen, MIT license.'
    pieces = []
    for make in (sax_lead, sax_answers):
        s, name, title, mix = make()
        print(name, 'out-of-key:', r1.out_of_key(s), ' long non-chord tune notes:', clashes(s),
              ' 7th-chord notes:', sum(1 for e in s.P['piano'] if e[2] % 12 not in {r1.pc(x) for x in r1.CH7[PROG[int(e[0] // 4)]][:3]}))
        render_song(s, name, title, GM, mix, OUT, echo_beats=0.75, feedback=0.3, target_lufs=-16.0)
        x = decode(os.path.join(OUT, name + '.wav'))
        y = np.concatenate([x, x[:int(1.2 * SR)] * np.linspace(1, 0, int(1.2 * SR))[:, None]])
        write_wav16(os.path.join(OUT, '_t.wav'), y)
        encode(os.path.join(OUT, '_t.wav'), os.path.join(OUT, name + '.mp3'), title, codec='libmp3lame', q='2', comment=comment)
        pieces.append(y)
    gap = np.zeros((int(1.5 * SR), 2))
    write_wav16(os.path.join(OUT, '_t.wav'), np.concatenate([pieces[0], gap, pieces[1]]))
    encode(os.path.join(OUT, '_t.wav'), os.path.join(OUT, 'shift_racer_house_r2.mp3'), 'Shift Racer Turbo - house round 2', codec='libmp3lame', q='2', comment=comment)
    os.remove(os.path.join(OUT, '_t.wav'))
    print('second starts at', round((len(pieces[0]) + len(gap)) / SR, 1), 's')
