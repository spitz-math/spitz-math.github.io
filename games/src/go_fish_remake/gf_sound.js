/* Go Fish: Midnight Trench sounds, made in code (no files). Synth helpers from the Brick Breaker Overdrive kit (bb_sound.js), renamed gs*,
   plus a plucked-string (Karplus-Strong) voice for the koto feel. Everything sits in the D yo scale (D E G A B) like the music. */
var GS_RATE = 44100;
var GS_SEED = 7;
function gsRnd() { GS_SEED = (GS_SEED * 1664525 + 1013904223) >>> 0; return GS_SEED / 4294967296 * 2 - 1; }
function gsBuf(d) { return new Float32Array(Math.ceil(d * GS_RATE)); }
/* envelope: attack a, hold h, then exponential decay with time constant d (seconds) */
function gsEnv(t, a, h, d) { return (t < a ? t / a : 1) * (t > a + h ? Math.exp(-(t - a - h) / d) : 1); }
/* tone: sum of harmonics, pitch glides f0 -> f1 (exponential, over gl seconds), optional vibrato */
function gsTone(o, p) {
  var at = Math.floor((p.at || 0) * GS_RATE), n = Math.floor(p.dur * GS_RATE), ph = 0, H = p.h || [1], gl = p.gl || p.dur, f1 = p.f1 || p.f0;
  for (var i = 0; i < n && at + i < o.length; i++) {
    var t = i / GS_RATE, k = Math.min(1, t / gl), f = p.f0 * Math.pow(f1 / p.f0, p.ease ? 1 - Math.pow(1 - k, p.ease) : k);
    if (p.vib) f *= 1 + p.vib[1] * Math.sin(6.2832 * p.vib[0] * t);
    ph += 6.2832 * f / GS_RATE; var s = 0;
    for (var j = 0; j < H.length; j++) if (H[j] && f * (j + 1) < 9000) s += H[j] * Math.sin(ph * (j + 1));
    o[at + i] += s * p.vol * gsEnv(t, p.a == null ? .004 : p.a, p.hold || 0, p.d || .1);
  }
}
/* noise through a sweeping filter (TPT state variable): type 'bp' | 'lp' | 'hp' */
function gsNoise(o, p) {
  var at = Math.floor((p.at || 0) * GS_RATE), n = Math.floor(p.dur * GS_RATE), i1 = 0, i2 = 0, f1 = p.f1 || p.f0, kq = 1 / (p.q || 1), ty = p.type || 'bp', fm = p.fm;
  for (var i = 0; i < n && at + i < o.length; i++) {
    var t = i / GS_RATE, k = t / p.dur, f = fm ? p.f0 * Math.pow(fm / p.f0, Math.sin(Math.PI * k)) : p.f0 * Math.pow(f1 / p.f0, k);
    var g = Math.tan(Math.PI * Math.min(f, 15000) / GS_RATE), a1 = 1 / (1 + g * (g + kq)), a2 = g * a1, a3 = g * a2, x = gsRnd();
    var v3 = x - i2, v1 = a1 * i1 + a2 * v3, v2 = i2 + a2 * i1 + a3 * v3; i1 = 2 * v1 - i1; i2 = 2 * v2 - i2;
    var y = ty == 'bp' ? v1 * kq * 2 : ty == 'lp' ? v2 : x - kq * v1 - v2;
    var e = p.hump ? Math.pow(Math.sin(Math.PI * k), p.hump) : gsEnv(t, p.a == null ? .004 : p.a, p.hold || 0, p.d || .1);
    o[at + i] += y * p.vol * e * (p.crackle ? (.35 + .65 * Math.abs(Math.sin(t * p.crackle + 3 * Math.sin(t * p.crackle * .37)))) : 1);
  }
}
/* filter a whole buffer in place (lowpass or highpass, 12 dB) */
function gsFilt(o, f, ty, q) { var g = Math.tan(Math.PI * f / GS_RATE), kq = 1 / (q || .707), a1 = 1 / (1 + g * (g + kq)), a2 = g * a1, a3 = g * a2, i1 = 0, i2 = 0;
  for (var i = 0; i < o.length; i++) { var v3 = o[i] - i2, v1 = a1 * i1 + a2 * v3, v2 = i2 + a2 * i1 + a3 * v3; i1 = 2 * v1 - i1; i2 = 2 * v2 - i2; o[i] = ty == 'hp' ? o[i] - kq * v1 - v2 : v2; } return o; }
function gsEcho(o, dl, fb) { var d = Math.floor(dl * GS_RATE); for (var i = d; i < o.length; i++) o[i] += o[i - d] * fb; return o; }
/* finish: remove rumble, soft-saturate, set the peak, fade the last 10 ms so nothing clicks */
function gsDone(o, peak, drive) { gsFilt(o, 140, 'hp'); var i, m = 0, dr = drive || 1;
  for (i = 0; i < o.length; i++) m = Math.max(m, Math.abs(o[i])); m = m || 1;
  for (i = 0; i < o.length; i++) o[i] = Math.tanh(o[i] / m * dr) / Math.tanh(dr) * peak;
  var f = Math.floor(.01 * GS_RATE); for (i = 0; i < f; i++) { o[o.length - 1 - i] *= i / f; } for (i = 0; i < 44; i++) o[i] *= i / 44; return o; }
/* a mallet/bell note for jingles: fundamental + quick bright partials */
function gsNote(o, f, at, vol, d) { gsTone(o, { f0: f, dur: d * 4, at: at, vol: vol, d: d, h: [1, .28, .1], a: .003 });
  gsTone(o, { f0: f * 4.02, dur: .12, at: at, vol: vol * .22, d: .03, a: .001 }); gsTone(o, { f0: f * 1.004, dur: d * 4, at: at, vol: vol * .35, d: d * .8, a: .003 }); }

/* plucked string: Karplus-Strong with a soft pick (bright 0..1 = how hard the pick) and a decay time constant d (s) */
function gsPluck(o, f, at, vol, d, bright) { var s0 = Math.floor(at * GS_RATE), P = Math.max(2, Math.round(GS_RATE / f)), buf = new Float32Array(P), i, lp = 0, br = bright == null ? .6 : bright;
  for (i = 0; i < P; i++) { lp += (gsRnd() - lp) * br; buf[i] = lp; } var m = 0; for (i = 0; i < P; i++) m += buf[i]; m /= P; for (i = 0; i < P; i++) buf[i] -= m;
  var n = Math.min(o.length - s0, Math.floor(d * 5 * GS_RATE)), loss = Math.exp(-1 / (d * f)), k = 0;
  for (i = 0; i < n; i++) { var j = k % P, nx = (k + 1) % P, v = buf[j]; buf[j] = (v + buf[nx]) * .5 * loss; o[s0 + i] += v * vol * 3 * Math.min(1, i / 30); k++; } }
var GS_D = [293.66, 329.63, 392, 440, 493.88, 587.33, 659.25, 783.99, 880, 987.77, 1174.66, 1318.51];   /* D yo scale, D4 up */
function gsCatch(k) { var f = GS_D[Math.min(GS_D.length - 1, 2 + k)]; return { t: 'fish hooked on the way up, step ' + (k + 1) + ' (' + Math.round(f) + ' Hz): bright koto pluck that climbs the scale as the haul grows (the core reward)', lv: .42,
  mk: function () { var o = gsBuf(.5); gsPluck(o, f, 0, 1, .16, .45); gsPluck(o, f * 2, .0, .2, .06, .5); return gsDone(o, this.lv, 1.3); } }; }
var GS_KIT = {
  cast: { t: 'drop the line: soft whoosh down into a water plop', lv: .3, mk: function () { var o = gsBuf(.5);
    gsNoise(o, { dur: .22, f0: 3200, f1: 900, q: 1.2, vol: .5, d: .08, a: .02 }); gsTone(o, { at: .2, f0: 900, f1: 380, gl: .06, dur: .14, vol: .8, d: .04, h: [1, .2] });
    gsNoise(o, { at: .21, dur: .2, f0: 1400, f1: 600, q: 1.5, vol: .45, d: .06 }); return gsDone(o, this.lv, 1.3); } },
  bite: { t: 'a fish bites on the way down and the line turns back: sharp low string snap + tug (a jolt, not a fail)', lv: .46, mk: function () { var o = gsBuf(.45);
    gsPluck(o, 146.83, 0, 1, .12, .95); gsPluck(o, 293.66, 0, .6, .1, .9); gsTone(o, { f0: 520, f1: 260, gl: .12, dur: .16, vol: .5, d: .05, h: [1, .4, .2] });
    gsNoise(o, { dur: .12, f0: 1800, f1: 700, q: 1.4, vol: .4, d: .04 }); return gsDone(o, this.lv, 1.6); } },
  turn: { t: 'line reaches its depth and turns for home: soft two-note rise E A', lv: .22, mk: function () { var o = gsBuf(.45);
    gsPluck(o, 329.63, 0, 1, .12, .5); gsPluck(o, 440, .09, 1, .16, .5); return gsDone(o, this.lv, 1.1); } },
  ghost: { t: 'Ghost Line slips past a fish: airy rising shimmer, no bump', lv: .26, mk: function () { var o = gsBuf(.4);
    gsTone(o, { f0: 1318.5, f1: 1760, dur: .3, vol: .5, d: .1, a: .03, h: [1, .2], vib: [9, .01] }); gsNoise(o, { dur: .3, f0: 5000, q: 2, vol: .25, d: .1, a: .04 }); return gsDone(o, this.lv, 1.1); } },
  golden: { t: 'Golden Minnow (250 points): sparkling bell pair, brighter than any catch', lv: .5, mk: function () { var o = gsBuf(.8);
    gsNote(o, 1174.66, 0, .8, .12); gsNote(o, 1760, .08, .8, .18); gsPluck(o, 880, 0, .6, .2, .8); return gsDone(gsEcho(o, .09, .3), this.lv, 1.3); } },
  milestone: { t: 'haul multiplier goes up (every 3rd fish): quick koto run up G A B D', lv: .44, mk: function () { var o = gsBuf(.6);
    [783.99, 880, 987.77, 1174.66].forEach(function (f, k) { gsPluck(o, f, k * .055, 1, .12, .75); }); return gsDone(gsEcho(o, .1, .22), this.lv, 1.3); } },
  land: { t: 'haul lands in the bucket: splash + wooden knock + soft chime', lv: .4, mk: function () { var o = gsBuf(.6);
    gsNoise(o, { dur: .3, f0: 2600, f1: 800, q: .9, vol: .7, d: .08, a: .003 }); gsTone(o, { f0: 420, f1: 300, dur: .1, vol: .8, d: .03, h: [1, .5, .3] });
    gsNote(o, 587.33, .1, .6, .1); gsNote(o, 880, .17, .5, .14); return gsDone(o, this.lv, 1.4); } },
  bigland: { t: 'big haul (10+ fish) lands: splash + bright 5-note koto cascade (a big reward)', lv: .58, mk: function () { var o = gsBuf(1.2);
    gsNoise(o, { dur: .4, f0: 3000, f1: 700, q: .8, vol: .7, d: .1, a: .003 }); [587.33, 659.25, 783.99, 880, 1174.66].forEach(function (f, k) { gsPluck(o, f, .08 + k * .07, 1, .2, .7); });
    gsNote(o, 1760, .45, .4, .2); return gsDone(gsEcho(o, .12, .28), this.lv, 1.4); } },
  fight: { t: 'the fight with Old Midnight starts: two taiko hits with a mid layer (tense, not scary)', lv: .56, mk: function () { var o = gsBuf(.9);
    [0, .28].forEach(function (at, k) { gsTone(o, { at: at, f0: 150, f1: 90, gl: .2, dur: .4, vol: k ? 1 : .8, d: .12, h: [1, .5, .25] }); gsTone(o, { at: at, f0: 330, f1: 280, dur: .15, vol: .45, d: .04, h: [1, .3] });
      gsNoise(o, { at: at, dur: .1, f0: 1200, q: .8, vol: .35, d: .025 }); }); return gsDone(o, this.lv, 1.8); } },
  legend: { t: 'Old Midnight LANDED: gong swell into a rising koto cascade and bell (the biggest moment, loudest)', lv: .8, mk: function () { var o = gsBuf(1.55);
    gsTone(o, { f0: 220, dur: 1.4, vol: .6, d: .5, h: [1, 0, .5, 0, .3, .2, .15], vib: [4, .004] }); gsTone(o, { f0: 330.5, dur: 1.2, vol: .3, d: .4 });
    [587.33, 659.25, 783.99, 880, 987.77, 1174.66, 1318.51, 1760].forEach(function (f, k) { gsPluck(o, f, .1 + k * .06, .9, .22, .7); });
    gsNote(o, 2349.3, .62, .4, .25); return gsDone(gsEcho(o, .14, .3), this.lv, 1.5); } },
  escape: { t: 'Old Midnight gets away: soft low fall A to D, never a buzzer', lv: .3, mk: function () { var o = gsBuf(.7);
    gsPluck(o, 440, 0, 1, .18, .4); gsPluck(o, 293.66, .2, 1, .3, .4); gsTone(o, { at: .2, f0: 293.66, f1: 270, dur: .4, vol: .3, d: .15, h: [1, .3] }); return gsDone(o, this.lv, 1.1); } },
  hurry: { t: '30 seconds left: two soft temple-bell strikes', lv: .38, mk: function () { var o = gsBuf(1.2);
    gsNote(o, 987.77, 0, .8, .25); gsNote(o, 987.77, .45, .8, .3); return gsDone(gsEcho(o, .15, .25), this.lv, 1.2); } },
  go: { t: 'run starts: a koto flourish down to a plucked D (yo scale)', lv: .44, mk: function () { var o = gsBuf(1.1);
    [1174.66, 987.77, 880, 783.99, 659.25, 587.33].forEach(function (f, k) { gsPluck(o, f, k * .05, .8, .14, .7); }); gsPluck(o, 293.66, .34, 1, .45, .6); gsPluck(o, 440, .34, .6, .35, .6);
    return gsDone(gsEcho(o, .12, .25), this.lv, 1.2); } },
  over: { t: 'time up: slow falling koto phrase B A G E D ending on a soft low D', lv: .42, mk: function () { var o = gsBuf(1.5);
    [987.77, 880, 783.99, 659.25].forEach(function (f, k) { gsPluck(o, f, k * .16, 1, .2, .6); }); gsPluck(o, 293.66, .66, 1, .5, .5); gsPluck(o, 587.33, .66, .5, .4, .5);
    return gsDone(gsEcho(o, .16, .25), this.lv, 1.1); } },
  pick: { t: 'choose a piece of tackle: soft koto confirm D A', lv: .3, mk: function () { var o = gsBuf(.45);
    gsPluck(o, 587.33, 0, 1, .14, .6); gsPluck(o, 880, .08, 1, .18, .6); return gsDone(gsEcho(o, .1, .2), this.lv, 1.1); } }
};
for (var gk = 0; gk < 8; gk++) GS_KIT['catch' + (gk + 1)] = gsCatch(gk);
var GS_JINGLE = { legend: 1, go: 1, over: 1, hurry: 1, bigland: 1 };   /* rare moments, up to 1.6 s; everything else is a short sound, up to 0.6 s */
var GS_GAIN = .14;   /* ears 12-14: effects about -36 LUFS, just over the music (Brick Breaker Overdrive sits at .1 after Kody asked for softer) */
var GS_BUFS = null, GS_AB = {}, GS_ACX = null, gsLastJ = null;
function gsBuild() { if (GS_BUFS) return GS_BUFS; GS_SEED = 11; var B = {}; for (var k in GS_KIT) B[k] = GS_KIT[k].mk(); GS_BUFS = B; return B; }
function gsPlay(ac, name, vol) { if (!ac || !GS_KIT[name]) return false; if (GS_ACX !== ac) { GS_ACX = ac; GS_AB = {}; } var B = gsBuild();
  if (!GS_AB[name]) { var b = ac.createBuffer(1, B[name].length, GS_RATE); b.getChannelData(0).set(B[name]); GS_AB[name] = b; }
  var s = ac.createBufferSource(), g = ac.createGain(); s.buffer = GS_AB[name]; s.playbackRate.value = 1 + gsRnd() * .02; g.gain.value = GS_GAIN * (vol == null ? 1 : vol); s.connect(g); g.connect(ac.destination);
  if (GS_JINGLE[name]) { try { if (gsLastJ) gsLastJ.stop(); } catch (e) {} gsLastJ = s; }   /* jingles never overlap */
  s.start(); return true; }
if (typeof module !== 'undefined') module.exports = { GS_KIT: GS_KIT, GS_JINGLE: GS_JINGLE, gsBuild: gsBuild, GS_RATE: GS_RATE };
