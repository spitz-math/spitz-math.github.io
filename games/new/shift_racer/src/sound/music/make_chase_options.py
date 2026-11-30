#!/usr/bin/env python3
"""Shift Racer Turbo HEAT round 3 (Kody 2026-11-29: v2 "still just ups the energy, not the urgency").
Urgency comes from harmony and rhythm, not volume, so the chase is now its OWN cue in E minor (same 124 BPM,
same loop length, so the game can crossfade race <-> chase without losing the beat). Three 16-bar options:
  A pursuit : Em C Am B (harmonic minor, B major pulls hard back to Em), 16th string ostinato, brass stabs, snare roll every 4 bars
  B clock   : E Phrygian (Em <-> F half-step), clock tick 16ths, low pulse, strings climbing a half step each 4 bars
  C alarm   : Em with the sax hook turned minor + a two-note alarm (E<->F) in brass, taiko toms, rising chromatic hits
    python3 make_chase_options.py -> music/heat_r3/option_X.mp3 + demo_X.mp3 (race 12 s -> chase -> race)"""
import os
import numpy as np
from audio_engine import Song, n, render_song, write_wav16, encode, SR, lufs
import make_shift_song as ms

OUT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..', '..', 'music', 'heat_r3')
KICK, SNARE, HAT, OHAT, CRASH, TOM_L, TOM_M, TOM_H, CLAVE, WOOD = 36, 38, 42, 46, 49, 41, 45, 48, 75, 76
TRI = {'Em': [40, 43, 47], 'C': [36, 40, 43], 'Am': [45, 48, 52], 'B': [47, 51, 54], 'F': [41, 45, 48], 'D': [38, 42, 45]}


def up(ch, lo):
    return sorted(lo + (p - lo) % 12 for p in TRI[ch])


def roll(s, bar, k):
    """snare roll that crescendos over the last 2 beats of a 4-bar phrase"""
    for i in range(16):
        s.add('drums', bar * 4 + 2 + i * 0.125, 0.1, SNARE, 50 + i * 4, 2)


def opt_a(reps=2):
    P = ['Em', 'Em', 'C', 'C', 'Am', 'Am', 'B', 'B'] * reps
    s = Song(124, 4, P, seed=31)
    for bar, ch in enumerate(P):
        b0, r = bar * 4, up(ch, 28)[0] if ch != 'Em' else 28
        r = 28 + (TRI[ch][0] - 28) % 12
        for k in range(16):                                   # string ostinato: root root 3rd root ... (16ths)
            v = up(ch, n('E4'))
            pat = [v[0], v[0], v[1], v[0], v[2], v[0], v[1], v[0]]
            s.add('ostin', b0 + k * 0.25, 0.2, pat[k % 8], 88 if k % 4 == 0 else 72)
        for k in range(8):
            s.add('bass', b0 + k * 0.5, 0.42, r + (12 if k % 2 else 0), 92)
        if bar % 2 == 0:
            for p in up(ch, n('E3')):                         # brass stabs on the push: 1, the and of 2, 4
                for t in (0, 1.5, 3):
                    s.add('brass', b0 + t, 0.35, p, 96)
        else:
            for p in up(ch, n('E3')):
                s.add('brass', b0 + 0, 0.35, p, 90)
        for p in up(ch, n('B4')):
            s.add('strings', b0, 3.9, p, 70)
        s.drums(bar, {KICK: 'x.....x.x.....x.', SNARE: '....x.......x...', HAT: 'xxxxxxxxxxxxxxxx'}, vel={'x': 94, 'o': 72, '-': 50})
        if bar % 4 == 3:
            roll(s, bar, 0)
        if bar % 4 == 0:
            s.add('drums', b0, 1, CRASH, 96)
    return s, dict(ostin=44, bass=39, brass=61, strings=48), \
        {'ostin': (-22, 0.2, 0.15, 6000), 'bass': (-21, 0, 0, 1800), 'brass': (-22, -0.2, 0.2, 5000),
         'strings': (-28, 0.1, 0.3, 4000), 'drums': (-20.5, 0, 0.06, 8000)}


def opt_a2(reps=2):
    """A + the two-note alarm from C (Kody 2026-11-29 6:15 PM: "a with the alarm built in?"). The alarm is E<->F on Em/C/Am,
    and D#<->E on the B bars (leading tone pulling home) so it never rubs against B major's F#."""
    s, gm, mix = opt_a(reps)
    for bar, ch in enumerate(s.prog):
        lo, hi = (n('D#5'), n('E5')) if ch[0] == 'B' else (n('E5'), n('F5'))
        for k in range(8):
            s.add('alarm', bar * 4 + k * 0.5, 0.45, lo if k % 2 == 0 else hi, 86)
    gm = dict(gm, alarm=80); mix = dict(mix, alarm=(-24.5, 0.25, 0.2, 4000))
    return s, gm, mix


def opt_b():
    P = ['Em', 'F', 'Em', 'F'] * 4
    s = Song(124, 4, P, seed=32)
    climb = [n('E4'), n('F4'), n('F#4'), n('G4')]
    for bar, ch in enumerate(P):
        b0 = bar * 4
        r = 28 if ch == 'Em' else 29
        for k in range(8):
            s.add('bass', b0 + k * 0.5, 0.3, r, 96 if k % 2 == 0 else 80)
            s.add('bass', b0 + k * 0.5, 0.3, r + 12, 70)
        for k in range(16):                                   # the clock
            s.add('drums', b0 + k * 0.25, 0.1, CLAVE if k % 4 == 0 else WOOD, 88 if k % 4 == 0 else 62, 2)
        c = climb[(bar // 4) % 4]                              # strings creep up a half step every phrase
        for k in range(16):
            s.add('trem', b0 + k * 0.25, 0.22, c + (1 if k % 2 else 0), 80)   # half-step trill = alarm
        for p in up(ch, n('E3')):
            s.add('brass', b0, 1.6, p, 92)
            s.add('brass', b0 + 2.5, 0.4, p, 88)
        s.drums(bar, {KICK: 'x...x...x...x...', SNARE: '....x.......x..o'})
        if bar % 4 == 3:
            roll(s, bar, 0)
        if bar % 4 == 0:
            s.add('drums', b0, 1, CRASH, 92)
    return s, dict(bass=38, trem=44, brass=62), \
        {'bass': (-21, 0, 0, 1800), 'trem': (-23, 0.2, 0.2, 6000), 'brass': (-23, -0.2, 0.2, 5000), 'drums': (-20.5, 0, 0.05, 8000)}


def opt_c():
    P = ['Em', 'Em', 'C', 'D'] * 4
    s = Song(124, 4, P, seed=33)
    for bar, ch in enumerate(P):
        b0 = bar * 4
        r = 28 + (TRI[ch][0] - 28) % 12
        for k in range(16):
            if k % 4 != 2:
                s.add('bass', b0 + k * 0.25, 0.2, r + 12 * (k % 2), 88)
        for k in range(8):                                    # two-note alarm, E <-> F above the band
            s.add('alarm', b0 + k * 0.5, 0.45, n('E5') if k % 2 == 0 else n('F5'), 86)
        if bar % 2 == 1:                                      # the sax hook, now in minor and climbing
            hook = {'Em': ['E5', 'G5', 'B5'], 'D': ['D5', 'F#5', 'A5'], 'C': ['E5', 'G5', 'C6']}[ch]
            for i, nm in enumerate(hook):
                s.add('sax', b0 + 2.5 + i * 0.5, 0.42 if i < 2 else 0.9, n(nm) - 12, 98)
        for p in up(ch, n('G3')):
            s.add('strings', b0, 0.25, p, 96); s.add('strings', b0 + 0.75, 0.25, p, 90); s.add('strings', b0 + 1.5, 0.25, p, 90)
        s.drums(bar, {KICK: 'x..x..x...x..x..', SNARE: '....x.......x...', TOM_L: '..............xx' if bar % 2 else '................',
                      TOM_M: '............xx..' if bar % 4 == 3 else '................', HAT: 'x.x.x.x.x.x.x.x.'})
        if bar % 4 == 3:
            for i, p in enumerate((n('E4'), n('F4'), n('F#4'), n('G4'))):   # rising chromatic hits into the next phrase
                s.add('hit', b0 + 3 + i * 0.25, 0.2, p, 100)
        if bar % 4 == 0:
            s.add('drums', b0, 1, CRASH, 94)
    return s, dict(bass=38, alarm=80, sax=65, strings=48, hit=55), \
        {'bass': (-21.5, 0, 0, 1800), 'alarm': (-25, 0.25, 0.2, 4000), 'sax': (-21.5, 0, 0.26, 6000),
         'strings': (-24, -0.2, 0.15, 5500), 'hit': (-24, 0, 0.3, 5000), 'drums': (-20.5, 0, 0.06, 8000)}


def mp3(z, name):
    w = os.path.join(OUT, '_t.wav'); write_wav16(w, z)
    encode(w, os.path.join(OUT, name + '.mp3'), 'Shift Racer Turbo - ' + name, codec='libmp3lame', q='2',
           comment='Shift Racer Turbo (Spitz Arcade). Original audio. FluidR3_GM SoundFont (c) Frank Wen, MIT license.')
    os.remove(w)


if __name__ == '__main__':
    os.makedirs(OUT, exist_ok=True)
    race = render_song(ms.song(), 'race_loop', 'race', ms.GM, ms.MIX, OUT, echo_beats=0.75, feedback=0.3, target_lufs=-16.0)
    import sys
    opts = {'A_pursuit': opt_a, 'B_clock': opt_b, 'C_alarm': opt_c, 'A2_pursuit_alarm': opt_a2}
    for key, f in ((k, opts[k]) for k in (sys.argv[1:] or opts)):
        s, gm, mix = f()
        y = render_song(s, 'chase_' + key, key, gm, mix, OUT, echo_beats=0.75, feedback=0.25, target_lufs=-14.5)
        for _ in range(3):                                   # match loudness: 1.5 dB above the race loop, soft-limited
            y = np.tanh(y * 10 ** ((lufs(race) + 1.5 - lufs(y)) / 20) * 1.1) / 1.1
        print(key, 'after limit %.1f LUFS (race %.1f)' % (lufs(y), lufs(race)))
        mp3(np.concatenate([y, y[:len(y) // 2]]) * 0.95, 'option_' + key)
        # demo: race 0-12 s, crossfade (1 s) into the chase cue at the same bar position, chase to 34 s, back to race
        T = int(46 * SR); xx = np.tile(race, (2, 1))[:T]; yy = np.tile(y, (3, 1))[:T]; t = np.arange(T) / SR
        g = np.clip((t - 12) / 1.0, 0, 1) * np.clip((34 - t) / 2.0, 0, 1)
        z = xx * (1 - g)[:, None] * 0.9 + yy * g[:, None]
        mp3(z * min(1, 0.95 / np.abs(z).max()), 'demo_' + key)
    for fn in os.listdir(OUT):
        if fn.endswith(('.wav', '.ogg', '.mid')): os.remove(os.path.join(OUT, fn))
