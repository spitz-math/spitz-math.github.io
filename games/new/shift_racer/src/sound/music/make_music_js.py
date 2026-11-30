#!/usr/bin/env python3
"""Pack the race song into ../../music.js (SRM): race loop (stereo Vorbis q2) + police chase cue (stereo Vorbis q2, v3),
both exactly SRM.len samples at 48 kHz, so the game can start them together and they stay in step.
    python3 make_shift_song.py && python3 make_music_js.py      (needs fluidsynth, FluidR3_GM, ffmpeg, numpy)"""
import base64, os, subprocess, wave
here = os.path.dirname(os.path.abspath(__file__))
song = os.path.join(here, '..', '..', '..', 'music', 'song')
C = 'Shift Racer Turbo (Spitz Arcade). Original audio. Instruments: FluidR3_GM SoundFont (c) Frank Wen, MIT license.'
out = {}
for key, wav, ch, q in (('race', 'race_loop.wav', 2, '2'), ('chase', 'chase_layer.wav', 2, '2')):
    src = os.path.join(song, wav); ogg = src[:-4] + '_game.ogg'
    with wave.open(src) as w:
        n = w.getnframes(); assert w.getframerate() == 48000
    out.setdefault('len', n); assert out['len'] == n
    subprocess.run(['ffmpeg', '-v', 'error', '-y', '-i', src, '-ac', str(ch), '-c:a', 'libvorbis', '-q:a', q,
                    '-metadata', 'comment=' + C, ogg], check=True)
    out[key] = base64.b64encode(open(ogg, 'rb').read()).decode()
js = ('/* Shift Racer Turbo race song "Turbo Nights" (sound/music/make_shift_song.py + make_music_js.py). Original; instruments FluidR3_GM SoundFont (MIT).\n'
      '   race = 77 s dance-pop house loop (124 BPM, G major), chase = police chase cue (E minor, v3), same length, crossfaded in by game.js while police are on you. */\n'
      'var SRM={"rate":48000,"len":%d,"race":"%s",\n"chase":"%s"};\n' % (out['len'], out['race'], out['chase']))
old = os.path.join(here, '..', '..', 'music.js')
if os.path.exists(old) and os.environ.get('NEW_RACE') != '1':   # keep the approved race loop byte-for-byte (Vorbis bytes differ each encode)
    import re
    prev = re.search(r'"race":"([^"]*)"', open(old).read()).group(1)
    js = js.replace(out['race'], prev)
open(old, 'w').write(js)
print('music.js', len(js) // 1024, 'KB, len', out['len'])
