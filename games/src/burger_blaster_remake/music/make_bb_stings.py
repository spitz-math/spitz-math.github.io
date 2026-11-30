#!/usr/bin/env python3
"""Burger Blaster Deluxe stings, played by the same funk band as the soundtrack (Kody 2026-11-29:
"intro and ending fanfares in the style of the bands").
  sting_intro   game start: the Spitz jingle notes (G C E G E G, same rhythm as kit.js) on trumpet + sax, band hit on the last note
  sting_clear   fort cleared: horn pickup into a big C stab, trumpet on top
  sting_win     King fed (D major, like the King's song): tune opening, run up, big held D chord with drum roll
  sting_over    out of burgers: a friendly muted-trumpet 'wah' line that lands home on C (never mocking)
Every note in key, tune in unison/octaves only.   python3 make_bb_stings.py -> OUT/*.ogg + one listen MP3"""
import os
import numpy as np
from audio_engine import Song, n, render_song, write_wav16, decode, SR, encode

OUT = '/mnt/project-files/downloads/burger_blaster/music/stings'
KICK, SNARE, HAT, CRASH, TOM_L, TOM_M, TOM_H, RIDE = 36, 38, 42, 49, 45, 47, 50, 51
C_MAJ = {0, 2, 4, 5, 7, 9, 11}; D_MAJ = {(x + 2) % 12 for x in C_MAJ}
GM = dict(trumpet=56, sax=65, horns=61, bass=36, clav=7, mute=59)
MIX = {'trumpet': (-21.0, 0.05, 0.22, 5000), 'sax': (-24.5, -0.05, 0.20, 4500), 'mute': (-21.5, 0.05, 0.20, 4500),
       'horns': (-24.0, 0.2, 0.18, 4500), 'clav': (-28.0, -0.3, 0.10, 5000), 'bass': (-25.5, 0.0, 0.0, 2600),
       'drums': (-23.0, 0.0, 0.08, 8000)}


def lead(s, notes, parts=(('trumpet', 0), ('sax', -12)), vel=96):
    for t, d, nm in notes:
        for part, sh in parts:
            s.add(part, t, d, n(nm) + sh, vel)


def chord(s, t, d, names, part='horns', vel=96):
    for nm in names:
        s.add(part, t, d, n(nm), vel)


def intro():
    s = Song(108, 4, ['C'], seed=21)
    k = 108 / 60.0                                       # kit.js jingle times are in seconds: keep its rhythm exactly
    J = [('G4', 0, 0.12), ('C5', 0.13, 0.12), ('E5', 0.26, 0.12), ('G5', 0.40, 0.34), ('E5', 0.78, 0.12), ('G5', 0.92, 0.7)]
    lead(s, [(t * k, d * k, nm) for nm, t, d in J], parts=(('trumpet', 12), ('sax', 0)))
    t1 = 0.92 * k
    chord(s, t1, 1.6, ['E4', 'G4', 'C5']); s.add('bass', t1, 1.2, n('C2'), 104); s.add('bass', 0.40 * k, 0.3, n('G2'), 92)
    for off in (0.0, 0.5): chord(s, t1 + off, 0.2, ['E4', 'G4', 'C5'], 'clav', 74)
    s.add('drums', 0, 0.2, KICK, 90); s.add('drums', 0.40 * k, 0.2, SNARE, 80)
    s.add('drums', 0.78 * k, 0.2, SNARE, 70); s.add('drums', t1, 1, KICK, 104); s.add('drums', t1, 1, CRASH, 96)
    return s, 'sting_intro', 'Burger Blaster Deluxe - intro sting', C_MAJ, 2.6


def clear():
    s = Song(108, 4, ['C'], seed=22)
    lead(s, [(0, 0.25, 'G4'), (0.25, 0.25, 'A4'), (0.5, 0.25, 'B4'), (0.75, 0.5, 'C5'), (1.5, 0.25, 'E5'), (1.75, 0.25, 'G5'), (2.0, 1.4, 'C6')],
         parts=(('trumpet', 0), ('sax', -12)))
    chord(s, 0.75, 0.4, ['E4', 'G4', 'C5']); chord(s, 2.0, 1.6, ['G4', 'C5', 'E5'])
    s.add('bass', 0.75, 0.3, n('C2'), 100); s.add('bass', 1.5, 0.25, n('G2'), 90); s.add('bass', 2.0, 1.2, n('C2'), 104)
    for off in (0.75, 2.0, 2.5): chord(s, off, 0.2, ['E4', 'G4', 'C5'], 'clav', 74)
    for i, d in enumerate((TOM_H, TOM_M, TOM_L)): s.add('drums', i * 0.25, 0.2, d, 84)
    s.add('drums', 0.75, 0.2, KICK, 96); s.add('drums', 0.75, 0.2, SNARE, 86)
    s.add('drums', 1.5, 0.2, SNARE, 70); s.add('drums', 1.75, 0.2, SNARE, 80)
    s.add('drums', 2.0, 1, KICK, 104); s.add('drums', 2.0, 1, CRASH, 100)
    return s, 'sting_clear', 'Burger Blaster Deluxe - fort clear sting', C_MAJ, 2.6


def win():
    s = Song(124, 4, ['D'], seed=23)
    # the tune's opening (in D, like the King's song), then a run up to the top D
    lead(s, [(0, 0.5, 'D5'), (0.5, 0.5, 'D5'), (1.0, 0.5, 'F#5'), (1.5, 0.5, 'A5'), (2.0, 0.5, 'B5'), (2.5, 0.5, 'A5'),
             (3.0, 0.25, 'F#5'), (3.25, 0.25, 'G5'), (3.5, 0.25, 'A5'), (3.75, 0.25, 'C#6'), (4.0, 3.2, 'D6')],
         parts=(('trumpet', 0), ('sax', -12), ('horns', -12)))
    for off in (0.5, 1.5, 2.5): chord(s, off, 0.3, ['F#4', 'A4', 'D5'], 'clav', 72)
    chord(s, 4.0, 3.4, ['F#4', 'A4', 'D5']); chord(s, 4.0, 3.4, ['D4', 'A4'], 'sax', 80)
    for t, nm in ((0, 'D2'), (1.0, 'D3'), (1.5, 'A2'), (2.0, 'B2'), (3.0, 'A2'), (3.5, 'C#3'), (4.0, 'D2')):
        s.add('bass', t, 0.4 if t < 4 else 2.6, n(nm), 100)
    s.drums(0, {KICK: 'x...x...x...x...', SNARE: '....x.......x.xx', HAT: 'x.x.x.x.x.x.x.x.'})
    for i in range(12): s.add('drums', 4.0 + 2.0 + i * 0.125, 0.1, SNARE, 50 + i * 4)   # roll into the last hit
    s.add('drums', 4.0, 1, CRASH, 104); s.add('drums', 4.0, 1, KICK, 104)
    s.add('drums', 7.5, 1, CRASH, 110); s.add('drums', 7.5, 1, KICK, 110); chord(s, 7.5, 0.5, ['F#4', 'A4', 'D5'], 'horns', 108)
    s.add('trumpet', 7.5, 0.5, n('D6'), 108); s.add('bass', 7.5, 0.6, n('D2'), 110)
    return s, 'sting_win', 'Burger Blaster Deluxe - King fed sting', D_MAJ, 4.6


def over():
    s = Song(96, 4, ['G', 'C'], seed=24)
    lead(s, [(0, 0.75, 'G5'), (0.75, 0.75, 'F5'), (1.5, 0.75, 'E5'), (2.25, 0.75, 'D5'), (3.0, 0.5, 'B4'), (3.5, 0.5, 'D5'), (4.0, 2.2, 'C5')],
         parts=(('mute', 0), ('sax', -12)), vel=88)
    chord(s, 0, 2.8, ['F4', 'G4', 'B4'], 'horns', 66); chord(s, 4.0, 2.4, ['E4', 'G4', 'C5'], 'horns', 74)
    s.add('bass', 0, 0.5, n('G2'), 88); s.add('bass', 1.5, 0.5, n('G2'), 80); s.add('bass', 3.0, 0.5, n('B2'), 82); s.add('bass', 4.0, 1.6, n('C2'), 92)
    for t in (0, 1.5, 3.0): s.add('drums', t, 0.2, KICK, 70)
    s.add('drums', 2.25, 0.2, SNARE, 50); s.add('drums', 4.0, 1, KICK, 84); s.add('drums', 4.0, 1, RIDE, 70)
    return s, 'sting_over', 'Burger Blaster Deluxe - out of burgers sting', C_MAJ, 4.4


def out_of_key(s, scale):
    return sum(1 for part, notes in s.P.items() if part != 'drums' for _t, _d, p, _v in notes if p % 12 not in scale)


if __name__ == '__main__':
    os.makedirs(OUT, exist_ok=True)
    comment = 'Burger Blaster Deluxe (Spitz Arcade). Original audio. Instruments: FluidR3_GM SoundFont (c) Frank Wen, MIT license.'
    allx, t, stamps = [], 0.0, []
    for make in (intro, clear, win, over):
        s, name, title, scale, secs = make()
        print(name, 'out-of-key notes:', out_of_key(s, scale))
        render_song(s, name, title, GM, MIX, OUT, loop=False, echo_beats=0.75, feedback=0.25, target_lufs=-16.0, max_seconds=secs, fade_seconds=0.6)
        x = decode(os.path.join(OUT, name + '.wav')); os.remove(os.path.join(OUT, name + '.wav'))
        stamps.append(f'{int(t // 60)}:{int(t % 60):02d}  {name}')
        for rep in range(2):
            allx += [x, np.zeros((int(1.0 * SR), 2))]; t += len(x) / SR + 1.0
    write_wav16(os.path.join(OUT, '_tmp.wav'), np.concatenate(allx))
    encode(os.path.join(OUT, '_tmp.wav'), os.path.join(OUT, 'burger_blaster_stings.mp3'), 'Burger Blaster Deluxe - stings', codec='libmp3lame', q='2', comment=comment)
    os.remove(os.path.join(OUT, '_tmp.wav'))
    print('\n'.join(stamps))
