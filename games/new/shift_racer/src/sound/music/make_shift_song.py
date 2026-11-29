#!/usr/bin/env python3
"""Shift Racer Turbo race song "Turbo Nights": the approved round-2 B2 'sax answers' (dance-pop house, 124 BPM, G major),
grown into a 40-bar loop + a CHASE layer of the same length that the game fades in during police HEAT.
Rules (Kody 2026-11-29): plain triads only, voicing under the tune, long tune notes = chord tones, every note in key,
tune in unison/octaves only, straight four-on-the-floor.
  bars  0-7  groove + sax hook        bars  8-15 tune + sax answers     bars 16-23 second tune (Em C G D) + sax answers
  bars 24-31 tune up top + bell oct.  bars 32-39 groove + sax hook, snare build into the loop point
    python3 make_shift_song.py -> ../music/song/race_loop.ogg, chase_layer.ogg, previews"""
import os
import numpy as np
from audio_engine import Song, n, line, render_song, write_wav16, decode, SR, encode, lufs
import make_shift_r1 as r1

OUT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..', '..', 'music', 'song')   # games/new/shift_racer/music/song (not committed)
A = ['C', 'G', 'D', 'Em', 'C', 'G', 'D', 'D']
B = ['Em', 'C', 'G', 'D', 'Em', 'C', 'G', 'D']
PROG = A + A + B + A + A
TUNE = list(r1.MOTIF); TUNE[0] = 'G5:0.5 r:0.5 G5:0.5 E5:0.5 G5:1 E5:1'
TUNE2 = ['B5:1 G5:0.5 B5:0.5 E6:1 B5:1', 'C6:1 G5:0.5 E5:0.5 G5:1 E5:1', 'D6:1 B5:0.5 G5:0.5 B5:1 D6:1', 'F#5:1 A5:0.5 D6:0.5 A5:2',
         'E6:1 B5:0.5 G5:0.5 B5:1 G5:1', 'E5:1 G5:0.5 C6:0.5 E6:1 C6:1', 'D6:1 B5:0.5 G5:0.5 D5:1 G5:1', 'A5:1 F#5:0.5 A5:0.5 D6:2']
HOOK = {'C': ['E5', 'G5', 'C6'], 'G': ['D5', 'G5', 'B5'], 'D': ['D5', 'F#5', 'A5'], 'Em': ['E5', 'G5', 'B5']}
TRI = {k: r1.CH7[k][:3] for k in ('C', 'G', 'D', 'Em')}
KICK, SNARE, CLAP, HAT, OHAT, SHAKER, CRASH, RIDE, TOM_LO, TOM_HI = 36, 38, 39, 42, 46, 82, 49, 51, 43, 47
GM = dict(bass=38, piano=0, pad=89, lead=80, bell=11, sax=65)
MIX = {'sax': (-21.5, 0.0, 0.26, 6000), 'lead': (-22.5, 0.0, 0.32, 4500), 'bell': (-29.0, 0.2, 0.30, 6000),
       'piano': (-25.0, -0.15, 0.18, 6000), 'pad': (-31.0, 0.15, 0.25, 3500), 'bass': (-22.0, 0.0, 0.0, 2200),
       'drums': (-21.5, 0.0, 0.08, 8000)}
CHASE_GM = dict(cbass=38, cstab=65, csaw=81, siren=80, trem=48)
CHASE_MIX = {'cbass': (-23.0, 0.0, 0.0, 1800), 'cstab': (-24.0, 0.25, 0.20, 5500), 'csaw': (-28.0, -0.25, 0.25, 4000),
             'siren': (-25.0, 0.0, 0.22, 4500), 'trem': (-27.0, -0.3, 0.15, 5000),
             'drums': (-21.0, 0.0, 0.06, 8000)}


def tri(ch, lo):
    return sorted(r1.low(t, lo) for t in TRI[ch])


def song():
    s = Song(124, 4, PROG, seed=5)
    for bar, ch in enumerate(PROG):
        b0, r = bar * 4, r1.low(r1.ROOT[ch], n('E2'))
        for k in range(4):
            s.add('bass', b0 + k + 0.5, 0.4, r, 92)
        v = tri(ch, n('G3'))
        for k in range(4):
            for p in v:
                s.add('piano', b0 + k + 0.5, 0.38, p, 76)
        for p in v:
            s.add('pad', b0, 3.9, p, 50)
        s.drums(bar, {KICK: 'x...x...x...x...', CLAP: '....x.......x...', HAT: 'xxxxxxxxxxxxxxxx',
                      OHAT: '..x...x...x...x.', SHAKER: '.o.o.o.o.o.o.o.o'}, vel={'x': 92, 'o': 64, '-': 44})
        if bar == len(PROG) - 1:
            s.drums(bar, {SNARE: '........o-o-xxxx'})
        sec = bar // 8
        if bar % 2 == 1:                                        # sax hook / answers on every 2nd bar
            for i, nm in enumerate(HOOK[ch]):
                s.add('sax', b0 + 2.5 + i * 0.5, 0.42 if i < 2 else 0.9, n(nm) - 12 + (12 if sec == 3 else 0), 94)
        if sec in (1, 2, 3):                                    # the tune, resting where the sax answers
            text = (TUNE2 if sec == 2 else TUNE)[bar % 8]
            for off, dur, p in line(text, 4):
                if bar % 2 == 1 and off >= 2.5:
                    continue
                s.add('lead', b0 + off, dur * 0.92, p + (0 if sec != 3 else 0), 88 + (5 if off % 2 == 0 else 0))
                if sec == 3:
                    s.add('bell', b0 + off, dur * 0.92, p + 12, 70)
    for b in (0, 8, 16, 24, 32):
        s.add('drums', b * 4, 1.0, CRASH, 84)
    return s


def chase():
    """Same length, same chords; faded in by the game during HEAT. v2 (Kody 2026-11-29: louder, more panic):
    two-tone 'siren' synth (5th <-> root above, in 8ths), tremolo strings in 16ths, rising chord-tone runs into every 4th bar,
    rolling 16th bass, sax stabs, power-chord saw, driving snare 8ths + toms, crash every 4 bars."""
    s = Song(124, 4, PROG, seed=17)
    for bar, ch in enumerate(PROG):
        b0, r = bar * 4, r1.low(r1.ROOT[ch], n('E2'))
        for k in range(16):
            if k % 4 != 2:                                      # leave the house off-beat bass room
                s.add('cbass', b0 + k * 0.25, 0.2, r + 12 * (k % 2), 86 if k % 4 == 0 else 70)
        for p in tri(ch, n('G4')):
            s.add('cstab', b0 + 0, 0.3, p, 92)
            s.add('cstab', b0 + 0.75, 0.3, p, 84)
        for k in range(8):
            for p in (r + 12, r + 19):                         # root + fifth saw drive (power chord, no thirds)
                s.add('csaw', b0 + k * 0.5, 0.42, p, 74 if k % 2 else 86)
        fifth, top = r1.low(r1.ROOT[ch], n('C6')) - 5, r1.low(r1.ROOT[ch], n('C6'))
        for k in range(8):                                      # the two-tone siren: 5th below, root, 5th below, root ...
            s.add('siren', b0 + k * 0.5, 0.46, fifth if k % 2 == 0 else top, 84)
        v = tri(ch, n('E4'))
        if bar % 4 == 3:                                        # rising run of chord tones into the next phrase
            run = [x + 12 * o for o in (0, 1) for x in v] + [v[0] + 24, v[1] + 24]
            for k in range(8):
                for p in v[:2]:
                    s.add('trem', b0 + k * 0.25, 0.22, p, 80)
            for k, p in enumerate(run):
                s.add('trem', b0 + 2 + k * 0.25, 0.22, p, 86 + k)
        else:
            for k in range(16):
                for p in v[:2]:
                    s.add('trem', b0 + k * 0.25, 0.22, p, 82 if k % 4 == 0 else 70)
        s.drums(bar, {SNARE: 'o.-.x.-.o.-.x.-.', RIDE: 'x.x.x.x.x.x.x.x.', KICK: '......o.......o.',
                      TOM_LO: '..............o.' if bar % 2 == 1 else '................',
                      TOM_HI: '............o...' if bar % 4 == 3 else '................'})
        if bar % 4 == 0:
            s.add('drums', b0, 1.0, CRASH, 90)
    return s


def in_check(s, parts):
    out_key = sum(1 for p in parts for e in s.P[p] if e[2] % 12 not in r1.SCALE)
    long_bad = sum(1 for p in parts for t, d, q, v in s.P[p] if d >= 0.9 and q % 12 not in {r1.pc(x) for x in TRI[PROG[int(t // 4)]]})
    return out_key, long_bad


if __name__ == '__main__':
    os.makedirs(OUT, exist_ok=True)
    comment = 'Shift Racer Turbo (Spitz Arcade). Original audio. Instruments: FluidR3_GM SoundFont (c) Frank Wen, MIT license.'
    s = song(); c = chase()
    print('race  out-of-key / long non-chord:', in_check(s, ['lead', 'bell', 'sax', 'piano', 'bass']))
    print('chase out-of-key / long non-chord:', in_check(c, ['cbass', 'cstab', 'csaw', 'siren', 'trem']))
    x = render_song(s, 'race_loop', 'Shift Racer Turbo - Turbo Nights (race loop)', GM, MIX, OUT, echo_beats=0.75, feedback=0.3, target_lufs=-16.0)
    y = render_song(c, 'chase_layer', 'Shift Racer Turbo - Turbo Nights (police chase layer)', CHASE_GM, CHASE_MIX, OUT,
                    echo_beats=0.75, feedback=0.25, target_lufs=-17.0)
    assert x.shape == y.shape
    both = x + y
    print('race+chase together: %.1f LUFS, peak %.1f dBFS' % (lufs(both), 20 * np.log10(np.abs(both).max())))
    # previews (plain MP3): the loop played twice; the chase version = race + chase layer
    for name, z in (('preview_race_x2', np.concatenate([x, x])), ('preview_chase_x2', np.concatenate([both, both]) * (0.84 / np.abs(both).max()))):
        write_wav16(os.path.join(OUT, '_t.wav'), z)
        encode(os.path.join(OUT, '_t.wav'), os.path.join(OUT, name + '.mp3'), 'Shift Racer Turbo - ' + name, codec='libmp3lame', q='2', comment=comment)
    # demo: normal for 40 s, HEAT fades in for 30 s, fades out (what the game does)
    L = len(x); xx = np.concatenate([x, x]); yy = np.concatenate([y, y]); t = np.arange(len(xx)) / SR
    g = np.clip((t - 40) / 1.5, 0, 1) * np.clip((72 - t) / 2.5, 0, 1)
    write_wav16(os.path.join(OUT, '_t.wav'), (xx + yy * g[:, None]) * (0.84 / np.abs(both).max()))
    encode(os.path.join(OUT, '_t.wav'), os.path.join(OUT, 'preview_heat_demo.mp3'), 'Shift Racer Turbo - heat demo', codec='libmp3lame', q='2', comment=comment)
    os.remove(os.path.join(OUT, '_t.wav'))
    # game copies: Opus in OGG (small), exact length known
    for name, ch, br in (('race_loop', 2, '72k'), ('chase_layer', 1, '48k')):
        os.system(f"ffmpeg -v error -y -i {OUT}/{name}.wav -ac {ch} -c:a libopus -b:a {br} -metadata comment='{comment}' {OUT}/{name}_game.opus.ogg")
        print(name, 'game file', os.path.getsize(f'{OUT}/{name}_game.opus.ogg') // 1024, 'KB')
    print('loop samples', L, '=', L / SR, 's')
