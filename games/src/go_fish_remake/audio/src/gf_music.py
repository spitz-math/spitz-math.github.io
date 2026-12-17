"""Go Fish: Midnight Trench music. D yo-scale (D E G A B), 80 BPM so one beat = 36000 samples at 48 kHz.
lake_loop and deep_loop share tempo, length and chords so the game can crossfade them by depth."""
import sys; sys.path.insert(0,'/tmp/gfmus/src')
from audio_engine import Song, n, chord, root_at, triad, render_song
OUT='/tmp/gfmus/out'
KOTO,SHAKU,PAD,STR,SLOW,CHOIR,CEL,BASS,TAIKO,HARP=107,77,89,48,49,52,8,32,116,46
PROG=['D','Bm','G','A','D','Bm','Em','A','G','D','Bm','A','G','A','D','D']
MEL={4:'A4:1.5 B4:0.5 D5:2',5:'E5:1 D5:1 B4:2',6:'G4:1.5 A4:0.5 B4:1 G4:1',7:'A4:4',
     8:'B4:1.5 D5:0.5 E5:2',9:'D5:1 B4:1 A4:2',10:'B4:1 A4:1 G4:1 E4:1',11:'A4:3 r:1',
     12:'G4:1 A4:1 B4:1 D5:1',13:'E5:2 D5:1 B4:1',14:'A4:1 B4:1 A4:1 G4:0.5 E4:0.5',15:'D4:4'}
def lake():
    s=Song(80,4,PROG,seed=21)
    for bar in range(s.bars):
        for name,t,span in s.chords(bar):
            r,th=root_at(name,n('D3')),chord(name)[1]
            for i,iv in enumerate((0,7,12,12+th,19,12+th,12,7)):
                s.add('koto',t+i*.5,1.4,r+iv,66 if i==0 else 50)
            for p in triad(name,n('A3')): s.add('pad',t,span*.98,p,40,0)
            s.add('bass',t,3.6,root_at(name,n('D2')),56)
        if bar in MEL: s.melody('shaku',bar,MEL[bar],70,accent=0)
        if bar in (3,7,11): s.melody('cel',bar,'r:2 B5:1 D6:1',40,accent=0)
    render_song(s,'lake_loop','Go Fish: Midnight Trench - Lake',dict(koto=KOTO,pad=PAD,bass=BASS,shaku=SHAKU,cel=CEL),
      {'shaku':(-23.0,-.05,.38,5000),'koto':(-24.0,.15,.30,6000),'pad':(-29.0,0,.20,4000),'bass':(-28.0,0,0,2500),'cel':(-31.0,-.2,.40,6000)},
      OUT,vib={'shaku':40},echo_beats=.75,feedback=.42)
def deep():
    s=Song(80,4,PROG,seed=22)
    for bar in range(s.bars):
        for name,t,span in s.chords(bar):
            r,th=root_at(name,n('D2')),chord(name)[1]
            s.add('koto',t,2.5,r+12,58); s.add('koto',t+2,2.5,r+19,46)
            for p in triad(name,n('D3')): s.add('slow',t,span*.98,p,44,0); s.add('choir',t,span*.98,p,34,0)
            s.add('bass',t,3.8,root_at(name,n('D2')),60)
        if bar in (8,9,10,11): s.melody('shaku',bar,MEL[bar],56,shift=-12,accent=0)
        if bar % 4 == 1: s.melody('cel',bar,'r:1 A5:1 r:1 E5:1',32,accent=0)
    render_song(s,'deep_loop','Go Fish: Midnight Trench - Deep',dict(koto=KOTO,slow=SLOW,choir=CHOIR,bass=BASS,shaku=SHAKU,cel=CEL),
      {'slow':(-25.0,0,.25,3000),'choir':(-29.0,0,.30,2800),'koto':(-27.0,.15,.35,4000),'bass':(-26.0,0,0,2000),'shaku':(-26.0,-.1,.40,3500),'cel':(-32.0,-.2,.45,5000)},
      OUT,vib={'shaku':50},echo_beats=.75,feedback=.45)
def sting():
    s=Song(80,4,['Dm','Dm'],seed=23)
    s.add('taiko',0,1,n('D3'),100,0); s.add('taiko',.5,1,n('D3'),80,0); s.add('taiko',1.5,1.5,n('D3'),112,0)
    s.add('shaku',1.5,2.5,n('D4'),80,0); s.add('shaku',1.5,2.5,n('A4'),60,0)
    for p in (n('D2'),n('A2'),n('D3'),n('F3')): s.add('slow',1.5,3,p,70,0)
    render_song(s,'midnight_sting','Go Fish: Midnight Trench - Old Midnight',dict(taiko=TAIKO,shaku=SHAKU,slow=SLOW),
      {'taiko':(-20.0,0,.2,4000),'shaku':(-24.0,0,.3,4000),'slow':(-24.0,0,.2,3000)},OUT,loop=False,max_seconds=3.4,fade_seconds=.8,target_lufs=-17)
lake(); deep(); sting()
