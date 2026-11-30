#!/usr/bin/env python3
"""HEAT v3 for the game (Kody picked "A with the alarm built in", 2026-11-29 6:15 PM): option A2 from make_chase_options.py at
the race loop's full 40 bars, loudness-matched 1.5 dB over the race loop and soft-limited. game.js crossfades race <-> chase.
    python3 make_chase_final.py && python3 make_music_js.py     (writes ../../../music/song/race_loop.wav + chase_layer.wav)"""
import os
import numpy as np
from audio_engine import render_song, write_wav16, lufs
import make_shift_song as ms, make_chase_options as mo

OUT = ms.OUT
os.makedirs(OUT, exist_ok=True)
race = render_song(ms.song(), 'race_loop', 'Shift Racer Turbo - Turbo Nights (race loop)', ms.GM, ms.MIX, OUT, echo_beats=0.75, feedback=0.3, target_lufs=-16.0)
s, gm, mix = mo.opt_a2(5)
y = render_song(s, 'chase_layer', 'Shift Racer Turbo - Turbo Nights (police chase)', gm, mix, OUT, echo_beats=0.75, feedback=0.25, target_lufs=-14.5)
assert y.shape == race.shape, (y.shape, race.shape)
for _ in range(3):
    y = np.tanh(y * 10 ** ((lufs(race) + 1.5 - lufs(y)) / 20) * 1.1) / 1.1
y *= 0.95
print('chase %.1f LUFS, peak %.2f; race %.1f LUFS' % (lufs(y), np.abs(y).max(), lufs(race)))
write_wav16(os.path.join(OUT, 'chase_layer.wav'), y)
