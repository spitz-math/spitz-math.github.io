/* Splat Carnival sounds. Synth helpers adapted from the Shift Racer kit v2 (tools/sound/shift_racer_kit2.js). */
var SC_RATE = 44100;
var SC_SEED = 7;
function scRnd() { SC_SEED = (SC_SEED * 1664525 + 1013904223) >>> 0; return SC_SEED / 4294967296 * 2 - 1; }
function scBuf(d) { return new Float32Array(Math.ceil(d * SC_RATE)); }
/* envelope: attack a, hold h, then exponential decay with time constant d (seconds) */
function scEnv(t, a, h, d) { return (t < a ? t / a : 1) * (t > a + h ? Math.exp(-(t - a - h) / d) : 1); }
/* tone: sum of harmonics, pitch glides f0 -> f1 (exponential, over gl seconds), optional vibrato */
function scTone(o, p) {
  var at = Math.floor((p.at || 0) * SC_RATE), n = Math.floor(p.dur * SC_RATE), ph = 0, H = p.h || [1], gl = p.gl || p.dur, f1 = p.f1 || p.f0;
  for (var i = 0; i < n && at + i < o.length; i++) {
    var t = i / SC_RATE, k = Math.min(1, t / gl), f = p.f0 * Math.pow(f1 / p.f0, p.ease ? 1 - Math.pow(1 - k, p.ease) : k);
    if (p.vib) f *= 1 + p.vib[1] * Math.sin(6.2832 * p.vib[0] * t);
    ph += 6.2832 * f / SC_RATE; var s = 0;
    for (var j = 0; j < H.length; j++) if (H[j] && f * (j + 1) < 9000) s += H[j] * Math.sin(ph * (j + 1));
    o[at + i] += s * p.vol * scEnv(t, p.a == null ? .004 : p.a, p.hold || 0, p.d || .1);
  }
}
/* noise through a sweeping filter (TPT state variable): type 'bp' | 'lp' | 'hp' */
function scNoise(o, p) {
  var at = Math.floor((p.at || 0) * SC_RATE), n = Math.floor(p.dur * SC_RATE), i1 = 0, i2 = 0, f1 = p.f1 || p.f0, kq = 1 / (p.q || 1), ty = p.type || 'bp', fm = p.fm;
  for (var i = 0; i < n && at + i < o.length; i++) {
    var t = i / SC_RATE, k = t / p.dur, f = fm ? p.f0 * Math.pow(fm / p.f0, Math.sin(Math.PI * k)) : p.f0 * Math.pow(f1 / p.f0, k);
    var g = Math.tan(Math.PI * Math.min(f, 15000) / SC_RATE), a1 = 1 / (1 + g * (g + kq)), a2 = g * a1, a3 = g * a2, x = scRnd();
    var v3 = x - i2, v1 = a1 * i1 + a2 * v3, v2 = i2 + a2 * i1 + a3 * v3; i1 = 2 * v1 - i1; i2 = 2 * v2 - i2;
    var y = ty == 'bp' ? v1 * kq * 2 : ty == 'lp' ? v2 : x - kq * v1 - v2;
    var e = p.hump ? Math.pow(Math.sin(Math.PI * k), p.hump) : scEnv(t, p.a == null ? .004 : p.a, p.hold || 0, p.d || .1);
    o[at + i] += y * p.vol * e * (p.crackle ? (.35 + .65 * Math.abs(Math.sin(t * p.crackle + 3 * Math.sin(t * p.crackle * .37)))) : 1);
  }
}
/* filter a whole buffer in place (lowpass or highpass, 12 dB) */
function scFilt(o, f, ty, q) { var g = Math.tan(Math.PI * f / SC_RATE), kq = 1 / (q || .707), a1 = 1 / (1 + g * (g + kq)), a2 = g * a1, a3 = g * a2, i1 = 0, i2 = 0;
  for (var i = 0; i < o.length; i++) { var v3 = o[i] - i2, v1 = a1 * i1 + a2 * v3, v2 = i2 + a2 * i1 + a3 * v3; i1 = 2 * v1 - i1; i2 = 2 * v2 - i2; o[i] = ty == 'hp' ? o[i] - kq * v1 - v2 : v2; } return o; }
function scEcho(o, dl, fb) { var d = Math.floor(dl * SC_RATE); for (var i = d; i < o.length; i++) o[i] += o[i - d] * fb; return o; }
/* finish: remove rumble, soft-saturate, set the peak, fade the last 10 ms so nothing clicks */
function scDone(o, peak, drive) { scFilt(o, 140, 'hp'); var i, m = 0, dr = drive || 1;
  for (i = 0; i < o.length; i++) m = Math.max(m, Math.abs(o[i])); m = m || 1;
  for (i = 0; i < o.length; i++) o[i] = Math.tanh(o[i] / m * dr) / Math.tanh(dr) * peak;
  var f = Math.floor(.01 * SC_RATE); for (i = 0; i < f; i++) { o[o.length - 1 - i] *= i / f; } for (i = 0; i < 44; i++) o[i] *= i / 44; return o; }
/* a mallet/bell note for jingles: fundamental + quick bright partials */
function scNote(o, f, at, vol, d) { scTone(o, { f0: f, dur: d * 4, at: at, vol: vol, d: d, h: [1, .28, .1], a: .003 });
  scTone(o, { f0: f * 4.02, dur: .12, at: at, vol: vol * .22, d: .03, a: .001 }); scTone(o, { f0: f * 1.004, dur: d * 4, at: at, vol: vol * .35, d: d * .8, a: .003 }); }


/* Splat Carnival sound kit (2026-12-05). Built once at load as small layered samples (same method as Shift Racer kit v2, which Kody
   approved over bare ZzFX beeps): bodies between 250 Hz and 3 kHz so Chromebook speakers play them. Answer chimes stay the kit's soft
   C-major chimes (RK.snd right / wrong / pick). Game code calls RK.snd('<name>'), which keeps the 120 ms no-stack gap and M mute. */
var SC_KIT = {
  shot: { t: 'cannon fires: soft "thoomp" with a puff of air (the most frequent sound, short, never harsh)', lv: .34, mk: function () { var o = scBuf(.16);
    scTone(o, { f0: 330, f1: 190, dur: .1, vol: 1, d: .03, h: [1, .5, .25], gl: .06 }); scNoise(o, { dur: .12, f0: 900, f1: 500, q: 1.1, vol: .55, d: .03, a: .002 });
    return scDone(o, this.lv, 1.5); } },
  splat: { t: 'paint hits a target: wet "splat" (core reward, clearly louder than the shot)', lv: .5, mk: function () { var o = scBuf(.22);
    scNoise(o, { dur: .2, f0: 1500, f1: 600, q: 1.3, vol: 1, d: .045, a: .001, crackle: 330 }); scTone(o, { f0: 520, f1: 260, dur: .1, vol: .55, d: .03, h: [1, .4], gl: .05 });
    return scDone(o, this.lv, 1.7); } },
  clank: { t: 'tin can or bottle hit: bright little "tonk" on top of the splat', lv: .36, mk: function () { var o = scBuf(.26);
    var P = [880, 1394, 2210]; for (var k = 0; k < 3; k++) scTone(o, { f0: P[k], dur: .24, vol: .6 - k * .15, d: .05 + k * .01, a: .001 }); scNoise(o, { dur: .02, f0: 2500, q: 1, vol: .5, d: .005, a: .0005 });
    return scDone(o, this.lv, 1.2); } },
  pop: { t: 'balloon pops: quick round "pok"', lv: .42, mk: function () { var o = scBuf(.12);
    scNoise(o, { dur: .05, f0: 1700, q: 1.4, vol: 1, d: .012, a: .0005 }); scTone(o, { f0: 700, f1: 380, dur: .06, vol: .6, d: .02 }); return scDone(o, this.lv, 1.6); } },
  gold: { t: 'gold target hit: three-note sparkle, brighter than a normal hit', lv: .44, mk: function () { var o = scBuf(.5);
    scNote(o, 1046.5, 0, .7, .05); scNote(o, 1318.5, .05, .75, .06); scNote(o, 1568, .1, .9, .1); scTone(o, { at: .1, f0: 3136, dur: .3, vol: .1, d: .08, vib: [9, .004] });
    return scDone(scEcho(o, .08, .2), this.lv, 1.1); } },
  miss: { t: 'paint hits the wall: soft wet thud, quieter than a hit', lv: .26, mk: function () { var o = scBuf(.16);
    scNoise(o, { dur: .14, f0: 700, f1: 420, q: 1, vol: 1, d: .03, a: .002 }); scTone(o, { f0: 300, f1: 250, dur: .06, vol: .3, d: .02 }); return scDone(o, this.lv, 1.4); } },
  bud: { t: 'hit a Bud by mistake: rubber "boing" stepping down, an oops not a buzzer', lv: .38, mk: function () { var o = scBuf(.36);
    scTone(o, { f0: 520, f1: 330, dur: .3, vol: 1, a: .005, d: .08, h: [1, .3, .1], vib: [14, .05], ease: 1.5 }); return scDone(o, this.lv, 1.2); } },
  combo: { t: 'combo 3/6/10: quick rising slide-whistle blip', lv: .2, mk: function () { var o = scBuf(.3);
    scTone(o, { f0: 660, f1: 1320, dur: .22, vol: 1, a: .01, hold: .1, d: .05, h: [1, .2], ease: .7 }); return scDone(o, this.lv, 1.1); } },
  chain: { t: 'splash chain links: short liquid "bloop" upward', lv: .3, mk: function () { var o = scBuf(.18);
    scTone(o, { f0: 400, f1: 900, dur: .14, vol: 1, d: .04, h: [1, .35], ease: 2 }); scNoise(o, { dur: .1, f0: 1200, q: 3, vol: .3, d: .03 }); return scDone(o, this.lv, 1.3); } },
  paint: { t: 'paint lands on the Giant Canvas: soft brush "swash" (very frequent, quiet)', lv: .2, mk: function () { var o = scBuf(.14);
    scNoise(o, { dur: .13, f0: 600, f1: 1100, q: 1, vol: 1, hump: 1.2 }); return scDone(o, this.lv, 1.2); } },
  bomb: { t: 'paint bomb: big wet boom with a gold shimmer, the loudest thing you trigger yourself', lv: .66, mk: function () { var o = scBuf(.6);
    scNoise(o, { dur: .03, f0: 1800, q: .7, vol: 1.2, d: .008, a: .0005 }); scNoise(o, { dur: .55, f0: 700, f1: 320, q: .9, vol: 1.1, a: .003, d: .13, crackle: 210 });
    scTone(o, { f0: 280, f1: 150, dur: .3, vol: .7, d: .07, h: [1, .6, .35] }); scTone(o, { at: .05, f0: 2093, dur: .4, vol: .08, d: .1, vib: [8, .005] }); return scDone(o, this.lv, 2); } },
  bell: { t: 'stage starts: carnival bell "ding-ding"', lv: .34, mk: function () { var o = scBuf(.5);
    scNote(o, 1318.5, 0, .9, .08); scNote(o, 1318.5, .14, .9, .12); return scDone(scEcho(o, .1, .15), this.lv, 1.1); } },
  quota: { t: 'quota met: C5 E5 G5 on a soft mallet', lv: .42, mk: function () { var o = scBuf(.8);
    scNote(o, 523.25, 0, .8, .08); scNote(o, 659.25, .09, .8, .08); scNote(o, 783.99, .18, 1, .15); return scDone(scEcho(o, .11, .2), this.lv, 1.1); } },
  ticket: { t: 'ticket lost: gentle G4 E4 C4, not a sad trombone', lv: .34, mk: function () { var o = scBuf(1), N = [392, 329.63, 261.63];
    for (var k = 0; k < 3; k++) scTone(o, { at: k * .15, f0: N[k], dur: .5, vol: 1, a: .012, d: k == 2 ? .18 : .1, h: [1, .35, .15, .06] }); return scDone(scEcho(o, .14, .18), this.lv, 1.1); } },
  tock: { t: 'last 5 seconds of a stage: wood-block tick', lv: .26, mk: function () { var o = scBuf(.09);
    scTone(o, { f0: 1050, dur: .07, vol: 1, d: .014, a: .001, h: [1, .3] }); scNoise(o, { dur: .012, f0: 2200, q: 1, vol: .5, d: .004, a: .0005 }); return scDone(o, this.lv, 1.2); } },
  win: { t: 'Giant Canvas done: G4 C5 E5 G5 then a held C chord, the biggest moment', lv: .72, mk: function () { var o = scBuf(1.6), N = [392, 523.25, 659.25, 783.99], k;
    for (k = 0; k < 4; k++) scNote(o, N[k], k * .13, .75, .1); for (k = 0; k < 3; k++) scNote(o, [1046.5, 1318.5, 783.99][k], .56, .7, .26); return scDone(scEcho(o, .14, .24), this.lv, 1.2); } },
  over: { t: 'run over early: soft C5 G4 C4 settle', lv: .34, mk: function () { var o = scBuf(1.1), N = [523.25, 392, 261.63];
    for (var k = 0; k < 3; k++) scTone(o, { at: k * .17, f0: N[k], dur: .5, vol: 1, a: .012, d: k == 2 ? .2 : .1, h: [1, .35, .15] }); return scDone(scEcho(o, .15, .2), this.lv, 1.1); } }
};
var SC_JINGLE = { quota: 1, ticket: 1, win: 1, over: 1 };   /* rare moments, up to 1.6 s; everything else is a short sound, up to 0.6 s */
var SC_GAIN = .6;   /* whole kit: sits about 4 dB under where it was built so the soft answer chimes are not buried (ears 12-05) */
var SC_BUFS = null, SC_AB = {}, SC_ACX = null;
function scBuild() { if (SC_BUFS) return SC_BUFS; SC_SEED = 11; var B = {}; for (var k in SC_KIT) B[k] = SC_KIT[k].mk(); SC_BUFS = B; return B; }
/* play one; returns false when the name is not in the kit (the caller falls back to the remake kit's chime) */
var scLastJ = null;
function scPlay(ac, name, vol) { if (!ac || !SC_KIT[name]) return false; if (SC_ACX !== ac) { SC_ACX = ac; SC_AB = {}; } var B = scBuild();
  if (!SC_AB[name]) { var b = ac.createBuffer(1, B[name].length, SC_RATE); b.getChannelData(0).set(B[name]); SC_AB[name] = b; }
  var s = ac.createBufferSource(), g = ac.createGain(); s.buffer = SC_AB[name]; s.playbackRate.value = 1 + scRnd() * .03; g.gain.value = SC_GAIN * (vol == null ? 1 : vol); s.connect(g); g.connect(ac.destination);
  if (SC_JINGLE[name]) { try { if (scLastJ) scLastJ.stop(); } catch (e) {} scLastJ = s; }   /* jingles never overlap: a new one cuts the last */
  s.start(); return true; }
if (typeof module !== 'undefined') module.exports = { SC_KIT: SC_KIT, SC_JINGLE: SC_JINGLE, scBuild: scBuild, SC_RATE: SC_RATE };
