#!/usr/bin/env python3
"""Shift Racer Turbo sound pack -> ../sound.js (2026-11-29, Kody's picks: real engine E6 + E13, everything else arcade).
Source audio (44.1 kHz float32) lives in project files: tools/sound/shift_racer_street/src_audio/ (see its README for CC0 sources).
    python3 make_sound.py [src_audio_dir]"""
import sys, os, json, base64, numpy as np
A = sys.argv[1] if len(sys.argv) > 1 else '/mnt/project-files/tools/sound/shift_racer_street/src_audio/'
SR = 44100; OUT = 22050
def ld(n): return np.fromfile(os.path.join(A, n + '.f32'), dtype='<f4').astype(np.float64)
def lp(a, f):  # FFT low-pass before halving the rate
    S = np.fft.rfft(a); fq = np.fft.rfftfreq(len(a), 1 / SR); S[fq > f] *= np.clip(1 - (fq[fq > f] - f) / (f * .25), 0, 1); return np.fft.irfft(S, len(a))
def half(a): return lp(a, 9800)[::2]
def rms(a): act = a[np.abs(a) > np.abs(a).max() * .05]; return np.sqrt((act ** 2).mean())
def lvl(a, db, pk=.95): a = a - a.mean(); a = a * (10 ** (db / 20) / rms(a)); m = np.abs(a).max(); return a * min(1, pk / m)
def fade(a, i=.002, o=.02): a = a.copy(); n = int(i * SR); m = int(o * SR); a[:n] *= np.linspace(0, 1, n); a[-m:] *= np.linspace(1, 0, m); return a
def mulaw(a): y = np.sign(a) * np.log1p(255 * np.abs(np.clip(a, -1, 1))) / np.log(256); return base64.b64encode(((y + 1) * 127.5).round().astype(np.uint8).tobytes()).decode()
def i16(a): return base64.b64encode((np.clip(a, -1, 1) * 32767).astype('<i2').tobytes()).decode()
def loop_half(x):  # resample a loop without a seam: low-pass three copies, keep the middle
    y = lp(np.tile(x, 3), 9800)[len(x):2 * len(x)]; return y[::2]
t = np.arange(int(.5 * SR)) / SR
ding = (np.sin(2 * np.pi * 1318.5 * t) + .3 * np.sin(2 * np.pi * 2637 * t)) * np.exp(-t / .09) * .22
d2 = np.sin(2 * np.pi * 1975.5 * t) * np.exp(-t / .1) * .16; ding[int(.06 * SR):] += d2[:-int(.06 * SR)]
FX = {  # name: (array, loudness dB)   arcade effects; the shift itself is silent (Kody: the click spoiled every engine)
  'star': (ld('fx_star'), -21), 'gold': (ld('fx_gold'), -19), 'perfect': (ding, -21), 'lock': (ld('fx_lock'), -20),
  'crash': (ld('fx_crash'), -15), 'screech': (ld('fx_screech'), -22), 'nitro': (ld('fx_nitro'), -15), 'bog': (ld('fx_bog'), -20),
  'land': (ld('fx_land'), -19), 'pad': (ld('fx_pad'), -18), 'ramp': (ld('fx_ramp'), -18), 'close': (lp(ld('fx_close'), 2600), -22), 'draft': (ld('fx_draft'), -23),
  'red': (ld('fx_lightRed'), -18), 'go': (ld('fx_lightGo'), -17), 'flag': (ld('fx_flag'), -18), 'escape': (ld('fx_escape'), -19), 'tick': (ld('fx_tick'), -22), 'win': (ld('fx_win'), -17),
  'launch': (ld('launch_E4')[:int(1.4 * SR)] * np.linspace(1, 0, int(1.4 * SR)) ** 1.5, -22),
  'siren1': (ld('siren_P1'), -24), 'siren2': (ld('siren_P2'), -24), 'siren3': (ld('siren_P3'), -24)}
pack = {'rate': OUT, 'fx': {}, 'eng': {}}
for k, (a, db) in FX.items(): pack['fx'][k] = mulaw(half(fade(lvl(a, db))))
for k in ('E6', 'E13'): x = ld('engine_' + k); x = x - x.mean(); x = x / rms(x) * 10 ** (-20 / 20); pack['eng'][k] = i16(loop_half(x))
src = ('/* Shift Racer Turbo sound (make via sound/make_sound.py). Engine = real recordings E6 (opengameart "engine-sounds2") and E13 (opengameart "drag racing sfx"),\n'
       '   sirens (opengameart "sirens and alarm noise"), launch (opengameart "car sound effects pack"), all CC0; the other effects are made in code. */\n'
       'var SRS_PACK=' + json.dumps(pack, separators=(',', ':')) + ';\n')
open(os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'sound.js'), 'w').write(src)
print('sound.js', len(src) // 1024, 'KB')
