#!/usr/bin/env python3
"""Objective checks on every delivered file. Measures; cannot judge how it sounds.

    python3 verify.py > ../verification_report.txt
"""
import glob, os, re, subprocess
import numpy as np
import audio_engine as E
from audio_engine import SR

ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..')
db = lambda v: 20 * np.log10(max(v, 1e-12))


def true_peak(path):
    err = subprocess.run(['ffmpeg', '-hide_banner', '-nostats', '-i', path, '-af', 'ebur128=peak=true',
                          '-f', 'null', '-'], capture_output=True, text=True).stderr
    return float(re.search(r'Peak:\s+(-?[\d.]+)', err[err.rindex('Summary'):]).group(1))


def hf(x, cut):
    X = np.abs(np.fft.rfft(x.mean(axis=1) if x.ndim > 1 else x)) ** 2
    f = np.fft.rfftfreq(len(x), 1 / SR)
    return 10 * np.log10(max(X[f >= cut].sum(), 1e-20) / X.sum())


def seam(x):
    """Sample step across the wrap vs steps inside; >6 kHz energy at the wrap vs at bar-like hits."""
    step_all = np.abs(np.diff(x, axis=0)).max(axis=1)
    step = np.abs(x[0] - x[-1]).max()
    X = np.fft.rfft(x, axis=0); f = np.fft.rfftfreq(len(x), 1 / SR); X[f < 6000] = 0
    h = np.fft.irfft(X, n=len(x), axis=0)
    fr = 240; m = (len(h) // fr) * fr
    e = np.sqrt((h[:m] ** 2).reshape(-1, fr, 2).mean(axis=(1, 2)))
    at = max(np.sqrt((h[:480] ** 2).mean()), np.sqrt((h[-480:] ** 2).mean()))
    return step, np.median(step_all), np.percentile(step_all, 99), at, np.percentile(e, 99)


print('== MUSIC LOOPS  (OGG decoded and compared with the WAV master)')
print('file               length s   samples ogg=wav  LUFS   true peak  clipped  step@seam / median / 99%   >6k@seam / 99%   max 100ms rise  >8 kHz')
for wav in sorted(glob.glob(os.path.join(ROOT, 'music', '*_loop.wav')) + glob.glob(os.path.join(ROOT, 'music', 'masters_wav', '*_loop.wav'))):
    ogg = wav.replace('/masters_wav', '')[:-4] + '.ogg'
    w, o = E.decode(wav), E.decode(ogg)
    st, med, p99, at, e99 = seam(o)
    hop = SR // 10
    ext = np.vstack([o, o[:4 * hop]])
    lv = np.array([db(np.sqrt((ext[i:i + 4 * hop] ** 2).mean())) for i in range(0, len(o), hop)])
    rise = np.diff(np.concatenate([lv, lv[:1]])).max()
    print(f'{os.path.basename(ogg):18s} {len(o) / SR:8.3f}   {"yes" if len(o) == len(w) else "NO ":3s} {len(o):8d}  {E.lufs(o):6.1f}  '
          f'{true_peak(ogg):6.1f} dBTP  {int((np.abs(o) >= 0.9886).sum()):5d}   {db(st):6.1f} / {db(med):6.1f} / {db(p99):6.1f}   '
          f'{db(at):6.1f} / {db(e99):6.1f}   {rise:5.1f} dB       {hf(o, 8000):6.1f} dB')

print('\n== ONE-SHOTS (not looped)')
for ogg in sorted(glob.glob(os.path.join(ROOT, 'music', '*_sting.ogg')) + glob.glob(os.path.join(ROOT, 'music', '*_2min.ogg'))):
    o = E.decode(ogg)
    print(f'{os.path.basename(ogg):18s} {len(o) / SR:6.2f} s  {E.lufs(o):6.1f} LUFS  true peak {true_peak(ogg):6.1f} dBTP  '
          f'starts at {db(np.abs(o[:48]).max()):6.1f} dBFS, ends at {db(np.abs(o[-48:]).max()):6.1f} dBFS  >8 kHz {hf(o, 8000):6.1f} dB')

import make_sfx
print('\n== SOUND EFFECTS, version 2 (soft synth)')
print('Target levels were lowered ON PURPOSE in this version (the first pack was -20 throughout):')
print('  -30 shared level; -26 for answers, rewards and the Warden laugh/defeat; -28 for hurt, hearts,')
print('  chest, secrets, room cleared and the intro scene; -32 to -36 for the sounds that repeat')
print('  constantly; -40 for footsteps and the two telegraph warnings.')
print('Level = K-weighted loudest 200 ms (a file shorter than 200 ms is measured over its whole length).\n')
print('file                       length  target  level   off     peak    first/last 1 ms   >6 kHz   ogg length')
worst, bad = 0.0, []
for name, (_fn, length, target, _what) in make_sfx.SFX.items():
    wav = os.path.join(ROOT, 'sfx', 'wav', name + '.wav')
    x = E.decode(wav, channels=1)
    o = E.decode(os.path.join(ROOT, 'sfx', 'ogg', name + '.ogg'), channels=1)
    level = make_sfx.loudest_window_db(x)
    olevel = make_sfx.loudest_window_db(o[:len(x)])     # Vorbis may pad a few ms of silence on the end
    pad_db = db(np.abs(o[len(x):]).max()) if len(o) > len(x) else -120.0
    first, last, top = db(np.abs(x[:48]).max()), db(np.abs(x[-48:]).max()), hf(x, 6000)
    worst = max(worst, abs(level - target))
    if abs(level - target) > 0.3 or abs(olevel - target) > 0.6 or abs(len(x) / SR - length) > 0.001 \
            or first > -60 or last > -60 or top > -30 or pad_db > -50:
        bad.append(name)
    print(f'{name + ".wav":26s} {len(x) / SR:5.2f} s  {target:5d}  {level:6.1f}  {level - target:+5.1f}  {db(np.abs(x).max()):6.1f}   '
          f'{first:6.1f} / {last:6.1f}   {top:6.1f}   {len(o) / SR:5.2f} s')
files = len(glob.glob(os.path.join(ROOT, 'sfx', 'wav', '*.wav')))
print(f'\n{len(make_sfx.SFX)} effects defined, {files} WAV files on disk. Largest distance from its own target: {worst:.2f} dB.')
print('Checks per file: level within 0.3 dB of target (OGG within 0.6), exact WAV length, first and last 1 ms')
print('(Some OGGs decode up to 20 ms longer than the WAV: that is silent Vorbis padding, checked below -50 dBFS.)')
print(f'below -60 dBFS, energy above 6 kHz at least 30 dB down. Files failing any check: {bad if bad else "none"}')
