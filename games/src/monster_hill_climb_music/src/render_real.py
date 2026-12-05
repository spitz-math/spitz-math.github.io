#!/usr/bin/env python3
"""Round 3 (Kody 12-04 "real instruments"): the Hair Metal take re-rendered with recorded-instrument samples.
Guitars: MuseScore General SoundFont (MIT) clean electric guitar, played through a code amp + 4x12 cabinet model
(two tube-like clipping stages at 4x oversampling). Bass: MuseScore picked bass with light drive.
Drums: AVL Drumkits "Red Zeppelin" (recorded acoustic kit by Glen MacArthur, CC BY-SA 3.0 -> this track is CC BY-SA 3.0 too).
Seamless loop: render one pass + tail, fold tail onto the start; all filters/echo/reverb are circular over one loop."""
import os, sys, subprocess
import numpy as np
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import audio_engine as E
from audio_engine import SR, write_midi, note_events, decode, circ_filter, gauss_lp, highpass, console_echo, lufs, write_wav16
import make_hc_music_r2 as R2
OUT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'music')
MSG = '/usr/share/sounds/sf2/MuseScore_General_Full.sf2'
AVL = '/usr/share/sounds/sf2/Red_Zeppelin_4_LV2.sf2'

def bell(fc, oct_w, db):
    return lambda f: 10 ** (db / 20 * np.exp(-0.5 * (np.log2(np.maximum(f, 1) / fc) / oct_w) ** 2))
def lp_steep(fc, order=4):
    return lambda f: 1 / np.sqrt(1 + (f / fc) ** (2 * order))
def chain(*fs):
    return lambda f: np.prod([g(f) for g in fs], axis=0)

def oversample(x, k):
    X = np.fft.rfft(x); Y = np.zeros(len(x) * k // 2 + 1, complex); Y[:len(X)] = X
    return np.fft.irfft(Y, n=len(x) * k) * k
def undersample(y, k):
    Y = np.fft.rfft(y); n = len(y) // k
    return np.fft.irfft(Y[:n // 2 + 1], n=n) / k

def amp(x, drive_db=30, tight=110, mid_db=4, bright=0):
    """mono in -> mono out. Pre-EQ, two clipping stages, cabinet."""
    x = x / (np.abs(x).max() + 1e-9)
    x = circ_filter(x, chain(highpass(tight, 2), bell(900, 1.2, mid_db), lp_steep(7000, 2)))
    y = oversample(x, 4)
    g = 10 ** (drive_db / 20)
    y = np.tanh(g * 0.25 * y + 0.08) - np.tanh(0.08)            # stage 1 (asymmetric: even harmonics, warmth)
    yf = np.fft.rfft(y); f = np.fft.rfftfreq(len(y), 1 / (SR * 4)); yf *= lp_steep(9000, 1)(f) * highpass(140, 1)(f); y = np.fft.irfft(yf, n=len(y))
    y = np.tanh(g * 0.12 * y / (np.abs(y).max() + 1e-9) * 4)     # stage 2
    y = undersample(y, 4)
    cab = chain(highpass(75, 3), bell(115, 0.6, 4), bell(450, 0.9, -5), bell(2400, 0.8, 4 + bright), lp_steep(4800, 5))
    return circ_filter(y, cab)

def room(x, secs=0.9, mix=0.12, seed=3):
    """Circular convolution with a decaying-noise room tail (stereo out)."""
    rng = np.random.default_rng(seed); L = len(x); n = int(secs * SR)
    out = np.zeros((L, 2))
    for c in range(2):
        ir = np.zeros(L); t = np.arange(n) / SR; ir[:n] = rng.standard_normal(n) * np.exp(-t / (secs / 5.5))
        ir = circ_filter(ir, chain(highpass(250, 1), gauss_lp(5000)))
        ir /= np.sqrt((ir ** 2).sum())
        src = x if x.ndim == 1 else x[:, c]
        out[:, c] = np.fft.irfft(np.fft.rfft(src) * np.fft.rfft(ir), n=L)
    return out * mix

def render_part(song, notes, sf2, prog, chan, L, tail, tmp):
    write_midi(tmp + '.mid', [note_events(notes, chan, prog, 60.0 / song.bpm, end_sec=(L + tail) / SR + 0.5, tmap=song.sec)])
    subprocess.run(['fluidsynth', '-ni', '-q', '-F', tmp + '.wav', '-r', str(SR), '-O', 'float', '-R', '0', '-C', '0', '-g', '0.5', sf2, tmp + '.mid'], check=True, capture_output=True)
    x = decode(tmp + '.wav'); os.remove(tmp + '.wav'); os.remove(tmp + '.mid')
    s = x[:L].copy(); s[:tail] += x[L:L + tail]
    return s.mean(axis=1)

def pan2(m, p):
    return np.stack([m * min(1, 1 - p), m * min(1, 1 + p)], axis=1)

def rms_to(x, db):
    a = np.abs(x).max(axis=-1) if x.ndim > 1 else np.abs(x); act = a > 1e-3 * a.max()
    return x * 10 ** (db / 20) / np.sqrt((x[act] ** 2).mean())

def render(song, name, title):
    L = int(round(song.sec(song.beats) * SR)); tail = int(8 * SR); spb = 60 / song.bpm
    P = song.P; mix = np.zeros((L, 2)); send = np.zeros((L, 2)); verb = np.zeros((L, 2)); tmp = os.path.join(OUT, '_r3')
    # rhythm guitars: two takes, hard-ish left/right, slightly different drive and timing (double-tracked)
    for part, p, dly, drv in (('gtr', -0.7, 0, 32), ('gtr2', 0.7, int(0.011 * SR), 29)):
        m = amp(render_part(song, P[part], MSG, 27, 0, L, tail, tmp), drive_db=drv)
        m = rms_to(np.roll(m, dly), -21.5); s = pan2(m, p); mix += s; verb += s * 0.5
    # bass: picked bass, gentle drive, kept centred
    b = render_part(song, P['bass'], MSG, 34, 1, L, tail, tmp)
    b = circ_filter(np.tanh(2.2 * b / np.abs(b).max()), chain(highpass(38, 2), bell(800, 1.0, 3), lp_steep(3500, 3)))
    mix += pan2(rms_to(b, -21.0), 0)
    # leads: hotter amp, delay + room
    for part, p, drv in (('lead', 0.12, 38), ('lead2', -0.2, 36)):
        if not P.get(part): continue
        m = amp(render_part(song, P[part], MSG, 27, 2, L, tail, tmp), drive_db=drv, tight=180, mid_db=7, bright=2)
        s = pan2(rms_to(m, -20.0 if part == 'lead' else -24.0), p); mix += s; send += s * 0.35; verb += s * 0.9
    # drums: recorded acoustic kit (melodic channel 0: the AVL kit is preset 0:0)
    TOMS = {48: 47}   # AVL map: 48 is not a tom on this kit
    d = render_part(song, [(t, du, TOMS.get(k, k), v) for t, du, k, v in P['drums']], AVL, 0, 0, L, tail, tmp)
    d = circ_filter(d, chain(highpass(35, 2), bell(4000, 1.2, 2)))
    d = np.tanh(1.6 * d / np.abs(d).max()) / np.tanh(1.6)               # a touch of bus glue
    ds = pan2(rms_to(d, -18.5), 0); mix += ds; verb += ds * 0.6
    out = mix + console_echo(send, int(round(0.75 * spb * SR)), 0.3, lp_hz=3500) + room(verb, 1.1, 0.16)
    out = circ_filter(out, chain(highpass(30, 2), lp_steep(15000, 2)))
    g = min(10 ** ((-16.5 - lufs(out)) / 20), 10 ** (-1.5 / 20) / np.abs(out).max()); out *= g
    wav = os.path.join(OUT, name + '.wav'); write_wav16(wav, out)
    E.encode(wav, os.path.join(OUT, name + '.ogg'), title, comment='Monster Hill Climb. Original music. Guitars/bass: MuseScore General SoundFont (MIT). Drums: AVL Drumkits Red Zeppelin by Glen MacArthur (CC BY-SA 3.0). Track licence: CC BY-SA 3.0.')
    print(f'{name} {len(out)/SR:.3f}s {lufs(out):.1f} LUFS peak {20*np.log10(np.abs(out).max()):.1f} dBFS')

if __name__ == '__main__':
    render(R2.song_b(), 'hc3_hairmetal_real_loop', 'Monster Hill Climb - Hair Metal (real instruments)')
