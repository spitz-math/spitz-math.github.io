/* Brick Breaker Overdrive sounds (neon synth). Synth helpers from the Splat Carnival kit (sc_sound.js), renamed bs*. */
var BS_RATE = 44100;
var BS_SEED = 7;
function bsRnd() { BS_SEED = (BS_SEED * 1664525 + 1013904223) >>> 0; return BS_SEED / 4294967296 * 2 - 1; }
function bsBuf(d) { return new Float32Array(Math.ceil(d * BS_RATE)); }
/* envelope: attack a, hold h, then exponential decay with time constant d (seconds) */
function bsEnv(t, a, h, d) { return (t < a ? t / a : 1) * (t > a + h ? Math.exp(-(t - a - h) / d) : 1); }
/* tone: sum of harmonics, pitch glides f0 -> f1 (exponential, over gl seconds), optional vibrato */
function bsTone(o, p) {
  var at = Math.floor((p.at || 0) * BS_RATE), n = Math.floor(p.dur * BS_RATE), ph = 0, H = p.h || [1], gl = p.gl || p.dur, f1 = p.f1 || p.f0;
  for (var i = 0; i < n && at + i < o.length; i++) {
    var t = i / BS_RATE, k = Math.min(1, t / gl), f = p.f0 * Math.pow(f1 / p.f0, p.ease ? 1 - Math.pow(1 - k, p.ease) : k);
    if (p.vib) f *= 1 + p.vib[1] * Math.sin(6.2832 * p.vib[0] * t);
    ph += 6.2832 * f / BS_RATE; var s = 0;
    for (var j = 0; j < H.length; j++) if (H[j] && f * (j + 1) < 9000) s += H[j] * Math.sin(ph * (j + 1));
    o[at + i] += s * p.vol * bsEnv(t, p.a == null ? .004 : p.a, p.hold || 0, p.d || .1);
  }
}
/* noise through a sweeping filter (TPT state variable): type 'bp' | 'lp' | 'hp' */
function bsNoise(o, p) {
  var at = Math.floor((p.at || 0) * BS_RATE), n = Math.floor(p.dur * BS_RATE), i1 = 0, i2 = 0, f1 = p.f1 || p.f0, kq = 1 / (p.q || 1), ty = p.type || 'bp', fm = p.fm;
  for (var i = 0; i < n && at + i < o.length; i++) {
    var t = i / BS_RATE, k = t / p.dur, f = fm ? p.f0 * Math.pow(fm / p.f0, Math.sin(Math.PI * k)) : p.f0 * Math.pow(f1 / p.f0, k);
    var g = Math.tan(Math.PI * Math.min(f, 15000) / BS_RATE), a1 = 1 / (1 + g * (g + kq)), a2 = g * a1, a3 = g * a2, x = bsRnd();
    var v3 = x - i2, v1 = a1 * i1 + a2 * v3, v2 = i2 + a2 * i1 + a3 * v3; i1 = 2 * v1 - i1; i2 = 2 * v2 - i2;
    var y = ty == 'bp' ? v1 * kq * 2 : ty == 'lp' ? v2 : x - kq * v1 - v2;
    var e = p.hump ? Math.pow(Math.sin(Math.PI * k), p.hump) : bsEnv(t, p.a == null ? .004 : p.a, p.hold || 0, p.d || .1);
    o[at + i] += y * p.vol * e * (p.crackle ? (.35 + .65 * Math.abs(Math.sin(t * p.crackle + 3 * Math.sin(t * p.crackle * .37)))) : 1);
  }
}
/* filter a whole buffer in place (lowpass or highpass, 12 dB) */
function bsFilt(o, f, ty, q) { var g = Math.tan(Math.PI * f / BS_RATE), kq = 1 / (q || .707), a1 = 1 / (1 + g * (g + kq)), a2 = g * a1, a3 = g * a2, i1 = 0, i2 = 0;
  for (var i = 0; i < o.length; i++) { var v3 = o[i] - i2, v1 = a1 * i1 + a2 * v3, v2 = i2 + a2 * i1 + a3 * v3; i1 = 2 * v1 - i1; i2 = 2 * v2 - i2; o[i] = ty == 'hp' ? o[i] - kq * v1 - v2 : v2; } return o; }
function bsEcho(o, dl, fb) { var d = Math.floor(dl * BS_RATE); for (var i = d; i < o.length; i++) o[i] += o[i - d] * fb; return o; }
/* finish: remove rumble, soft-saturate, set the peak, fade the last 10 ms so nothing clicks */
function bsDone(o, peak, drive) { bsFilt(o, 140, 'hp'); var i, m = 0, dr = drive || 1;
  for (i = 0; i < o.length; i++) m = Math.max(m, Math.abs(o[i])); m = m || 1;
  for (i = 0; i < o.length; i++) o[i] = Math.tanh(o[i] / m * dr) / Math.tanh(dr) * peak;
  var f = Math.floor(.01 * BS_RATE); for (i = 0; i < f; i++) { o[o.length - 1 - i] *= i / f; } for (i = 0; i < 44; i++) o[i] *= i / 44; return o; }
/* a mallet/bell note for jingles: fundamental + quick bright partials */
function bsNote(o, f, at, vol, d) { bsTone(o, { f0: f, dur: d * 4, at: at, vol: vol, d: d, h: [1, .28, .1], a: .003 });
  bsTone(o, { f0: f * 4.02, dur: .12, at: at, vol: vol * .22, d: .03, a: .001 }); bsTone(o, { f0: f * 1.004, dur: d * 4, at: at, vol: vol * .35, d: d * .8, a: .003 }); }

var BS_SQ = [1, 0, .33, 0, .2, 0, .14], BS_SAW = [1, .5, .33, .25, .2, .16];
function bsBrk(f) { return { t: 'brick breaks at combo pitch ' + Math.round(f) + ' Hz: glassy neon blip, the core reward (climbs C D E G A with combo)', lv: .46, mk: function () { var o = bsBuf(.2);
  bsTone(o, { f0: f, f1: f * 1.5, gl: .04, dur: .16, vol: 1, d: .045, h: BS_SQ }); bsTone(o, { f0: f * 2, dur: .1, at: .02, vol: .35, d: .03, h: [1] });
  bsNoise(o, { dur: .05, f0: 5200, q: 1.2, vol: .35, d: .012, a: .001 }); return bsDone(o, this.lv, 1.4); } }; }
var BS_KIT = {
  paddle: { t: 'ball meets the paddle: soft round "bup" (most frequent, short, never harsh)', lv: .3, mk: function () { var o = bsBuf(.12);
    bsTone(o, { f0: 440, f1: 330, gl: .05, dur: .1, vol: 1, d: .03, h: [1, .3, .1] }); return bsDone(o, this.lv, 1.3); } },
  wall: { t: 'ball hits a side or top wall: tiny quiet tick, quieter than the paddle', lv: .14, mk: function () { var o = bsBuf(.05);
    bsTone(o, { f0: 1320, dur: .04, vol: 1, d: .01, h: [1, .2] }); return bsDone(o, this.lv, 1.1); } },
  brk1: bsBrk(523.25), brk2: bsBrk(587.33), brk3: bsBrk(659.25), brk4: bsBrk(783.99), brk5: bsBrk(880),
  ding: { t: 'hit a tough brick that does not break yet: hard metal "tink"', lv: .32, mk: function () { var o = bsBuf(.18);
    bsTone(o, { f0: 1480, dur: .15, vol: 1, d: .04, h: [1, 0, .5, 0, .2] }); bsTone(o, { f0: 2210, dur: .1, vol: .4, d: .025 }); return bsDone(o, this.lv, 1.3); } },
  boom: { t: 'TNT brick blows: punchy boom with a crackle mid layer (loudest action sound)', lv: .62, mk: function () { var o = bsBuf(.5);
    bsNoise(o, { dur: .45, f0: 2400, f1: 300, q: .8, vol: 1, d: .12, a: .002, crackle: 140 }); bsTone(o, { f0: 330, f1: 110, gl: .2, dur: .3, vol: .9, d: .09, h: [1, .6, .3] });
    return bsDone(o, this.lv, 2); } },
  boomb: { t: 'Bomb ball blast: smaller pop-boom', lv: .44, mk: function () { var o = bsBuf(.3);
    bsNoise(o, { dur: .26, f0: 2000, f1: 500, q: .9, vol: 1, d: .06, a: .002 }); bsTone(o, { f0: 400, f1: 180, gl: .12, dur: .18, vol: .7, d: .05, h: [1, .5] }); return bsDone(o, this.lv, 1.8); } },
  zap: { t: 'Spark ball chains: electric crackle "bzzt"', lv: .36, mk: function () { var o = bsBuf(.22);
    bsNoise(o, { dur: .2, f0: 3800, f1: 1800, q: 3, vol: 1, d: .06, a: .001, crackle: 520 }); bsTone(o, { f0: 1200, f1: 600, dur: .16, vol: .35, d: .05, h: BS_SAW, vib: [60, .08] }); return bsDone(o, this.lv, 1.6); } },
  burn: { t: 'Fire ball scorches a brick: quiet fizz', lv: .16, mk: function () { var o = bsBuf(.14);
    bsNoise(o, { dur: .12, f0: 4200, q: .8, vol: 1, d: .04, a: .004, crackle: 260 }); return bsDone(o, this.lv, 1.2); } },
  smash: { t: 'timed SMASH: whoosh + bright power chord stab (the skill move, feels great)', lv: .5, mk: function () { var o = bsBuf(.32);
    bsNoise(o, { dur: .2, f0: 800, f1: 5000, q: 1.4, vol: .6, d: .07, a: .01 });
    [523.25, 659.25, 783.99].forEach(function (f) { bsTone(o, { f0: f, dur: .28, at: .04, vol: .5, d: .08, h: BS_SAW }); }); return bsDone(o, this.lv, 1.6); } },
  whiff: { t: 'Smash too early: soft low "bwop" down, never a buzzer', lv: .22, mk: function () { var o = bsBuf(.16);
    bsTone(o, { f0: 392, f1: 262, dur: .14, vol: 1, d: .05, h: [1, .2] }); return bsDone(o, this.lv, 1.1); } },
  mega: { t: 'MEGA BALL fires: rising laser sweep into a boom', lv: .64, mk: function () { var o = bsBuf(.55);
    bsTone(o, { f0: 300, f1: 1600, gl: .3, ease: 2, dur: .32, vol: .8, d: .2, hold: .1, h: BS_SAW });
    bsNoise(o, { at: .28, dur: .26, f0: 2600, f1: 400, q: .8, vol: 1, d: .08, crackle: 140 }); return bsDone(o, this.lv, 1.9); } },
  megaready: { t: 'Mega Ball is charged: quick rising 3-note arp (C E G an octave up)', lv: .34, mk: function () { var o = bsBuf(.5);
    [1046.5, 1318.5, 1568].forEach(function (f, k) { bsTone(o, { f0: f, at: k * .07, dur: .2, vol: .8, d: .06, h: BS_SQ }); }); return bsDone(bsEcho(o, .09, .25), this.lv, 1.3); } },
  laser: { t: 'paddle laser: short "pew"', lv: .2, mk: function () { var o = bsBuf(.12);
    bsTone(o, { f0: 1800, f1: 700, dur: .1, vol: 1, d: .04, h: BS_SQ }); return bsDone(o, this.lv, 1.2); } },
  launch: { t: 'ball(s) launch from the paddle: quick upward swoosh', lv: .28, mk: function () { var o = bsBuf(.2);
    bsNoise(o, { dur: .18, f0: 600, f1: 3500, q: 1.6, vol: .8, d: .07, a: .02 }); bsTone(o, { f0: 440, f1: 880, dur: .14, vol: .4, d: .05, h: [1, .3] }); return bsDone(o, this.lv, 1.2); } },
  relaunch: { t: 'a squad ball goes back out: tiny upward blip', lv: .2, mk: function () { var o = bsBuf(.1);
    bsTone(o, { f0: 660, f1: 990, dur: .08, vol: 1, d: .03, h: [1, .3] }); return bsDone(o, this.lv, 1.1); } },
  dock: { t: 'a squad ball falls home to wait: soft down blip', lv: .15, mk: function () { var o = bsBuf(.12);
    bsTone(o, { f0: 784, f1: 523, dur: .1, vol: 1, d: .035, h: [1, .2] }); return bsDone(o, this.lv, 1.05); } },
  push: { t: 'the wall moves down a row: low "thunk" with a mid layer (a warning, not scary)', lv: .3, mk: function () { var o = bsBuf(.22);
    bsTone(o, { f0: 260, f1: 200, dur: .18, vol: 1, d: .06, h: [1, .7, .4, .2] }); bsNoise(o, { dur: .08, f0: 900, q: 1, vol: .3, d: .02 }); return bsDone(o, this.lv, 1.5); } },
  crush: { t: 'wall hits the red line: heavy crunch + falling tone (the worst moment, clearly different from TNT)', lv: .56, mk: function () { var o = bsBuf(.6);
    bsNoise(o, { dur: .35, f0: 1200, f1: 300, q: .7, vol: 1, d: .1, crackle: 90 });
    bsTone(o, { f0: 392, f1: 196, gl: .45, dur: .55, vol: .8, d: .2, hold: .1, h: BS_SAW }); return bsDone(o, this.lv, 1.7); } },
  miss: { t: 'white ball lost: soft two-note fall G4 to C4', lv: .32, mk: function () { var o = bsBuf(.5);
    bsTone(o, { f0: 392, dur: .22, vol: 1, d: .07, h: [1, .3, .1] }); bsTone(o, { at: .16, f0: 261.63, dur: .3, vol: 1, d: .1, h: [1, .3, .1] }); return bsDone(o, this.lv, 1.1); } },
  combo: { t: 'combo goes up a step: bright sparkle ping', lv: .3, mk: function () { var o = bsBuf(.3);
    bsTone(o, { f0: 1568, dur: .2, vol: 1, d: .05, h: [1, .3] }); bsTone(o, { at: .05, f0: 2093, dur: .2, vol: .7, d: .06 }); return bsDone(bsEcho(o, .07, .25), this.lv, 1.2); } },
  capsule: { t: 'catch a capsule: two-note pickup chime', lv: .32, mk: function () { var o = bsBuf(.35);
    bsNote(o, 783.99, 0, .8, .06); bsNote(o, 1046.5, .07, .8, .08); return bsDone(o, this.lv, 1.2); } },
  pick: { t: 'choose a ball on the pick card: soft confirm chime', lv: .3, mk: function () { var o = bsBuf(.45);
    bsNote(o, 659.25, 0, .8, .07); bsNote(o, 987.77, .08, .8, .1); return bsDone(bsEcho(o, .1, .2), this.lv, 1.1); } },
  pushback: { t: 'wall pushed back: upward whoosh + lift', lv: .38, mk: function () { var o = bsBuf(.4);
    bsNoise(o, { dur: .35, f0: 500, f1: 3000, q: 1.3, vol: .8, d: .12, a: .05 }); bsTone(o, { f0: 392, f1: 784, dur: .3, vol: .5, d: .1, h: [1, .3] }); return bsDone(o, this.lv, 1.3); } },
  sting: { t: 'zero right: wall +2 and short paddle: gentle low dip, never a buzzer', lv: .3, mk: function () { var o = bsBuf(.45);
    bsTone(o, { f0: 330, f1: 247, gl: .3, dur: .4, vol: 1, d: .12, h: [1, .35, .15] }); return bsDone(o, this.lv, 1.1); } },
  levelup: { t: 'LEVEL UP!: bright rising arp C E G C, a big reward', lv: .62, mk: function () { var o = bsBuf(1.0), N = [523.25, 659.25, 783.99, 1046.5];
    for (var k = 0; k < 4; k++) bsTone(o, { at: k * .08, f0: N[k], dur: k == 3 ? .5 : .2, vol: .9, d: k == 3 ? .18 : .06, h: BS_SQ });
    bsNote(o, 2093, .32, .5, .15); return bsDone(bsEcho(o, .11, .28), this.lv, 1.3); } },
  evolve: { t: 'a ball EVOLVES: rising sweep into a held bright chord, the biggest moment (loudest)', lv: .78, mk: function () { var o = bsBuf(1.5);
    bsTone(o, { f0: 200, f1: 1200, gl: .45, ease: 2, dur: .5, vol: .55, d: .3, hold: .2, h: BS_SAW });
    [523.25, 659.25, 783.99, 1046.5].forEach(function (f) { bsTone(o, { at: .45, f0: f, dur: 1, vol: .45, d: .3, hold: .1, h: BS_SAW, vib: [5, .006] }); });
    bsNote(o, 2093, .45, .5, .2); return bsDone(bsEcho(o, .13, .3), this.lv, 1.4); } },
  overdrive: { t: 'OVERDRIVE (last 60 s): two rising siren sweeps, urgent but musical', lv: .6, mk: function () { var o = bsBuf(1.2);
    for (var k = 0; k < 2; k++) bsTone(o, { at: k * .45, f0: 440, f1: 880, gl: .35, dur: .45, vol: .8, d: .25, hold: .15, h: BS_SAW });
    return bsDone(bsEcho(o, .12, .25), this.lv, 1.5); } },
  go: { t: 'run starts: three count blips then a high GO', lv: .45, mk: function () { var o = bsBuf(1.1);
    for (var k = 0; k < 3; k++) bsTone(o, { at: k * .2, f0: 523.25, dur: .12, vol: .8, d: .04, h: BS_SQ }); bsTone(o, { at: .6, f0: 1046.5, dur: .45, vol: 1, d: .14, h: BS_SQ });
    return bsDone(o, this.lv, 1.2); } },
  over: { t: 'run over: falling arp G E C then a soft low C', lv: .44, mk: function () { var o = bsBuf(1.3), N = [783.99, 659.25, 523.25, 261.63];
    for (var k = 0; k < 4; k++) bsTone(o, { at: k * .16, f0: N[k], dur: k == 3 ? .6 : .2, vol: .9, d: k == 3 ? .2 : .07, h: [1, .3, .1] }); return bsDone(bsEcho(o, .14, .22), this.lv, 1.1); } }
};
var BS_JINGLE = { levelup: 1, evolve: 1, overdrive: 1, go: 1, over: 1 };   /* rare moments, up to 1.6 s; everything else is a short sound, up to 0.6 s */
var BS_GAIN = .32;   /* ears 12-13: at .6 the busy wall mix sat -19 LUFS, ~13 dB over the answer chimes; Splat Carnival sits -26 */
var BS_BUFS = null, BS_AB = {}, BS_ACX = null, bsLastJ = null;
function bsBuild() { if (BS_BUFS) return BS_BUFS; BS_SEED = 11; var B = {}; for (var k in BS_KIT) B[k] = BS_KIT[k].mk(); BS_BUFS = B; return B; }
function bsPlay(ac, name, vol) { if (!ac || !BS_KIT[name]) return false; if (BS_ACX !== ac) { BS_ACX = ac; BS_AB = {}; } var B = bsBuild();
  if (!BS_AB[name]) { var b = ac.createBuffer(1, B[name].length, BS_RATE); b.getChannelData(0).set(B[name]); BS_AB[name] = b; }
  var s = ac.createBufferSource(), g = ac.createGain(); s.buffer = BS_AB[name]; s.playbackRate.value = 1 + bsRnd() * .03; g.gain.value = BS_GAIN * (vol == null ? 1 : vol); s.connect(g); g.connect(ac.destination);
  if (BS_JINGLE[name]) { try { if (bsLastJ) bsLastJ.stop(); } catch (e) {} bsLastJ = s; }   /* jingles never overlap */
  s.start(); return true; }
if (typeof module !== 'undefined') module.exports = { BS_KIT: BS_KIT, BS_JINGLE: BS_JINGLE, bsBuild: bsBuild, BS_RATE: BS_RATE };
