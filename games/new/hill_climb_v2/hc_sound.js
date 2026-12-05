/* Monster Hill Climb sound kit (2026-12-04). Built in code at load as small layered samples, no audio files.
   Helpers and the engine model come from the Shift Racer kit v2 (tools/sound/shift_racer_kit2.js); the sounds and the truck engine tuning are this game's.
   Game code calls srSfx('name'); the engine is three looped samples cross-faded by revs (srEngineMake). The answer chimes stay the remake kit's. */
var SR_RATE = 44100;
var SR_SEED = 7;
function srRnd() { SR_SEED = (SR_SEED * 1664525 + 1013904223) >>> 0; return SR_SEED / 4294967296 * 2 - 1; }
function srBuf(d) { return new Float32Array(Math.ceil(d * SR_RATE)); }
/* envelope: attack a, hold h, then exponential decay with time constant d (seconds) */
function srEnv(t, a, h, d) { return (t < a ? t / a : 1) * (t > a + h ? Math.exp(-(t - a - h) / d) : 1); }
/* tone: sum of harmonics, pitch glides f0 -> f1 (exponential, over gl seconds), optional vibrato */
function srTone(o, p) {
  var at = Math.floor((p.at || 0) * SR_RATE), n = Math.floor(p.dur * SR_RATE), ph = 0, H = p.h || [1], gl = p.gl || p.dur, f1 = p.f1 || p.f0;
  for (var i = 0; i < n && at + i < o.length; i++) {
    var t = i / SR_RATE, k = Math.min(1, t / gl), f = p.f0 * Math.pow(f1 / p.f0, p.ease ? 1 - Math.pow(1 - k, p.ease) : k);
    if (p.vib) f *= 1 + p.vib[1] * Math.sin(6.2832 * p.vib[0] * t);
    ph += 6.2832 * f / SR_RATE; var s = 0;
    for (var j = 0; j < H.length; j++) if (H[j] && f * (j + 1) < 9000) s += H[j] * Math.sin(ph * (j + 1));
    o[at + i] += s * p.vol * srEnv(t, p.a == null ? .004 : p.a, p.hold || 0, p.d || .1);
  }
}
/* noise through a sweeping filter (TPT state variable): type 'bp' | 'lp' | 'hp' */
function srNoise(o, p) {
  var at = Math.floor((p.at || 0) * SR_RATE), n = Math.floor(p.dur * SR_RATE), i1 = 0, i2 = 0, f1 = p.f1 || p.f0, kq = 1 / (p.q || 1), ty = p.type || 'bp', fm = p.fm;
  for (var i = 0; i < n && at + i < o.length; i++) {
    var t = i / SR_RATE, k = t / p.dur, f = fm ? p.f0 * Math.pow(fm / p.f0, Math.sin(Math.PI * k)) : p.f0 * Math.pow(f1 / p.f0, k);
    var g = Math.tan(Math.PI * Math.min(f, 15000) / SR_RATE), a1 = 1 / (1 + g * (g + kq)), a2 = g * a1, a3 = g * a2, x = srRnd();
    var v3 = x - i2, v1 = a1 * i1 + a2 * v3, v2 = i2 + a2 * i1 + a3 * v3; i1 = 2 * v1 - i1; i2 = 2 * v2 - i2;
    var y = ty == 'bp' ? v1 * kq * 2 : ty == 'lp' ? v2 : x - kq * v1 - v2;
    var e = p.hump ? Math.pow(Math.sin(Math.PI * k), p.hump) : srEnv(t, p.a == null ? .004 : p.a, p.hold || 0, p.d || .1);
    o[at + i] += y * p.vol * e * (p.crackle ? (.35 + .65 * Math.abs(Math.sin(t * p.crackle + 3 * Math.sin(t * p.crackle * .37)))) : 1);
  }
}
/* filter a whole buffer in place (lowpass or highpass, 12 dB) */
function srFilt(o, f, ty, q) { var g = Math.tan(Math.PI * f / SR_RATE), kq = 1 / (q || .707), a1 = 1 / (1 + g * (g + kq)), a2 = g * a1, a3 = g * a2, i1 = 0, i2 = 0;
  for (var i = 0; i < o.length; i++) { var v3 = o[i] - i2, v1 = a1 * i1 + a2 * v3, v2 = i2 + a2 * i1 + a3 * v3; i1 = 2 * v1 - i1; i2 = 2 * v2 - i2; o[i] = ty == 'hp' ? o[i] - kq * v1 - v2 : v2; } return o; }
function srEcho(o, dl, fb) { var d = Math.floor(dl * SR_RATE); for (var i = d; i < o.length; i++) o[i] += o[i - d] * fb; return o; }
/* finish: remove rumble, soft-saturate, set the peak, fade the last 10 ms so nothing clicks */
function srDone(o, peak, drive) { srFilt(o, 140, 'hp'); var i, m = 0, dr = drive || 1;
  for (i = 0; i < o.length; i++) m = Math.max(m, Math.abs(o[i])); m = m || 1;
  for (i = 0; i < o.length; i++) o[i] = Math.tanh(o[i] / m * dr) / Math.tanh(dr) * peak;
  var f = Math.floor(.01 * SR_RATE); for (i = 0; i < f; i++) { o[o.length - 1 - i] *= i / f; } for (i = 0; i < 44; i++) o[i] *= i / 44; return o; }
/* a mallet/bell note for jingles: fundamental + quick bright partials */
function srNote(o, f, at, vol, d) { srTone(o, { f0: f, dur: d * 4, at: at, vol: vol, d: d, h: [1, .28, .1], a: .003 });
  srTone(o, { f0: f * 4.02, dur: .12, at: at, vol: vol * .22, d: .03, a: .001 }); srTone(o, { f0: f * 1.004, dur: d * 4, at: at, vol: vol * .35, d: d * .8, a: .003 }); }

var SR_KIT2 = {
  land: { t: 'landing: big tyre thump with a suspension bounce', lv: .5, mk: function () { var o = srBuf(.34);
    srTone(o, { f0: 360, f1: 210, dur: .16, vol: 1, d: .05, h: [1, .55, .3, .15], gl: .09 }); srNoise(o, { dur: .1, f0: 600, q: 1.1, vol: .9, d: .028, a: .001 });
    srTone(o, { at: .13, f0: 330, f1: 240, dur: .12, vol: .35, d: .035, h: [1, .4] }); srNoise(o, { at: .13, dur: .06, f0: 560, q: 1.4, vol: .25, d: .018 });
    srNoise(o, { at: .04, dur: .22, f0: 1300, f1: 900, q: 6, vol: .12, a: .02, d: .05 }); return srDone(o, this.lv, 1.6); } },
  landBig: { t: 'hard landing from big air: heavier slam, springs creak', lv: .66, mk: function () { var o = srBuf(.5);
    srNoise(o, { dur: .02, f0: 1500, q: .7, vol: 1.2, d: .006, a: .0005 }); srTone(o, { f0: 320, f1: 170, dur: .22, vol: 1, d: .07, h: [1, .6, .35, .2], gl: .12 });
    srNoise(o, { dur: .16, f0: 520, f1: 380, q: 1, vol: 1, d: .045, a: .001 }); srTone(o, { at: .1, f0: 900, f1: 700, dur: .3, vol: .12, a: .02, d: .08, h: [1, .5, .3], vib: [18, .03] });
    srTone(o, { at: .2, f0: 300, f1: 230, dur: .14, vol: .35, d: .04, h: [1, .4] }); return srDone(o, this.lv, 1.8); } },
  flip: { t: 'flip landed: whoosh up into a bright two-note "ta-da" (G5 C6)', lv: .5, mk: function () { var o = srBuf(.6);
    srNoise(o, { dur: .22, f0: 600, f1: 2200, q: 1.3, vol: .5, hump: 1.2 }); srNote(o, 783.99, .14, .8, .08); srNote(o, 1046.5, .24, 1, .16);
    return srDone(srEcho(o, .1, .2), this.lv, 1.2); } },
  perfect: { t: 'perfect landing: clean bell ding on top of the thump (E6)', lv: .44, mk: function () { var o = srBuf(.5);
    srNote(o, 1318.5, 0, 1, .12); srTone(o, { f0: 2637, dur: .3, vol: .1, d: .08, vib: [8, .004] }); return srDone(srEcho(o, .09, .2), this.lv, 1.1); } },
  turbo: { t: 'turbo fires: ignition pop, then a jet roar; loudest thing you trigger yourself', lv: .64, mk: function () { var o = srBuf(.6);
    srNoise(o, { dur: .05, f0: 1300, q: .8, vol: 1, d: .015, a: .001 }); srNoise(o, { dur: .58, f0: 360, f1: 2100, q: 1.1, vol: 1, a: .04, hold: .2, d: .12, crackle: 170 });
    srTone(o, { f0: 200, f1: 560, dur: .55, vol: .55, a: .03, hold: .22, d: .1, h: [1, .6, .45, .3, .2, .12], ease: .7 }); return srDone(o, this.lv, 2); } },
  can: { t: 'gas can grabbed: liquid "glug-glug" then a rising blip (C5 to G5)', lv: .4, mk: function () { var o = srBuf(.4);
    for (var k = 0; k < 2; k++) srTone(o, { at: k * .07, f0: 380 + k * 60, f1: 620 + k * 80, dur: .07, vol: .7, d: .03, h: [1, .3], ease: 2 });
    srTone(o, { at: .15, f0: 523.25, f1: 783.99, dur: .2, vol: .9, a: .005, d: .07, h: [1, .25, .08], gl: .06 }); return srDone(o, this.lv, 1.2); } },
  star: { t: 'star picked up: small sparkle blip (D6 to G6)', lv: .3, mk: function () { var o = srBuf(.22);
    srTone(o, { f0: 1174.7, dur: .05, vol: .8, d: .03, h: [1, .2] }); srTone(o, { at: .045, f0: 1568, dur: .15, vol: 1, d: .045, h: [1, .2, .06] }); return srDone(o, this.lv, 1.1); } },
  crate: { t: 'crate smashed: dry wood crack and splinters', lv: .52, mk: function () { var o = srBuf(.32);
    srNoise(o, { dur: .03, f0: 1800, q: .8, vol: 1.2, d: .008, a: .0005 }); srNoise(o, { dur: .25, f0: 900, f1: 600, q: 1.6, vol: .8, d: .05, crackle: 330 });
    srTone(o, { f0: 420, f1: 300, dur: .1, vol: .5, d: .03, h: [1, .6, .3] }); for (var k = 0; k < 4; k++) srNoise(o, { at: .05 + k * .045, dur: .03, f0: 1400 + k * 250, q: 3, vol: .3, d: .008, a: .001 });
    return srDone(o, this.lv, 1.7); } },
  checkpoint: { t: 'checkpoint passed: two soft mallet notes (E5 G5)', lv: .32, mk: function () { var o = srBuf(.5);
    srNote(o, 659.25, 0, .8, .07); srNote(o, 783.99, .09, .9, .12); return srDone(srEcho(o, .1, .15), this.lv, 1.1); } },
  flag: { t: 'flag reached: C5 E5 G5 C6 run on a mallet', lv: .46, mk: function () { var o = srBuf(1.0), N = [523.25, 659.25, 783.99, 1046.5];
    for (var k = 0; k < 4; k++) srNote(o, N[k], k * .09, .85, k == 3 ? .2 : .08); return srDone(srEcho(o, .12, .22), this.lv, 1.1); } },
  lowGas: { t: 'gas getting low: two soft knocks, a nudge not an alarm', lv: .34, mk: function () { var o = srBuf(.3);
    for (var k = 0; k < 2; k++) { srTone(o, { at: k * .12, f0: 494, f1: 440, dur: .1, vol: 1, d: .03, h: [1, .45, .2] }); srNoise(o, { at: k * .12, dur: .03, f0: 800, q: 3, vol: .4, d: .01, a: .001 }); }
    return srDone(o, this.lv, 1.3); } },
  crash: { t: 'truck on its roof: metal crunch and a clang, the loudest driving sound', lv: .9, mk: function () { var o = srBuf(.6);
    srNoise(o, { dur: .02, f0: 1800, q: .6, vol: 1.4, d: .006, a: .0005 }); srNoise(o, { dur: .55, f0: 560, f1: 320, q: .9, vol: 1.2, a: .002, d: .11, crackle: 240 });
    srNoise(o, { dur: .4, f0: 1400, f1: 850, q: 1.2, vol: .5, a: .002, d: .07, crackle: 380 }); srTone(o, { f0: 280, f1: 180, dur: .2, vol: .9, d: .05, h: [1, .5, .3] });
    var P = [494, 767, 1230, 1780], k; for (k = 0; k < 4; k++) srTone(o, { f0: P[k], dur: .4, vol: .2 - k * .03, d: .07 + k * .01, a: .001 }); return srDone(o, this.lv, 2.2); } },
  fell: { t: 'fell in a canyon gap: falling whistle, then a far-off thud', lv: .5, mk: function () { var o = srBuf(.6);
    srTone(o, { f0: 1500, f1: 420, dur: .42, vol: .6, a: .01, hold: .3, d: .05, h: [1, .15], ease: 1.4 }); srTone(o, { at: .44, f0: 300, f1: 200, dur: .14, vol: .8, d: .04, h: [1, .5, .3] });
    srNoise(o, { at: .44, dur: .1, f0: 520, q: 1, vol: .6, d: .03 }); return srDone(o, this.lv, 1.5); } },
  reset: { t: 'back to the checkpoint: quick rewind "zwip" down', lv: .34, mk: function () { var o = srBuf(.3);
    srTone(o, { f0: 1100, f1: 380, dur: .26, vol: .8, a: .01, hold: .1, d: .06, h: [1, .3, .1], ease: .6 }); srNoise(o, { dur: .26, f0: 2000, f1: 700, q: 1.6, vol: .3, hump: 1 }); return srDone(o, this.lv, 1.2); } },
  outGas: { t: 'out of gas: engine coughs three times and sags', lv: .45, mk: function () { var o = srBuf(.5);
    for (var k = 0; k < 4; k++) { srTone(o, { at: k * .1, f0: 380 - k * 30, f1: 270 - k * 22, dur: .09, vol: 1 - k * .15, d: .03, h: [1, .6, .45, .3, .2] }); srNoise(o, { at: k * .1, dur: .07, f0: 650, q: 1, vol: .5 - k * .08, d: .02 }); }
    return srDone(o, this.lv, 1.8); } },
  megaGo: { t: 'off the Mega Ramp lip: huge rising whoosh with a spring boing', lv: .7, mk: function () { var o = srBuf(.6);
    srTone(o, { f0: 240, f1: 760, dur: .5, vol: .8, a: .01, hold: .15, d: .12, h: [1, .35, .15], vib: [22, .03], ease: 2 }); srNoise(o, { dur: .58, f0: 450, f1: 2400, q: 1.1, vol: .9, hump: 1.1 });
    return srDone(o, this.lv, 1.6); } },
  megaLand: { t: 'Mega Ramp landed: fanfare G4 C5 E5 G5 then a held C chord, the biggest moment', lv: 1, mk: function () { var o = srBuf(1.6), N = [392, 523.25, 659.25, 783.99], k;
    srTone(o, { f0: 320, f1: 170, dur: .22, vol: .8, d: .07, h: [1, .6, .35] }); for (k = 0; k < 4; k++) srNote(o, N[k], .06 + k * .12, .75, .1);
    for (k = 0; k < 3; k++) srNote(o, [1046.5, 1318.5, 783.99][k], .56, .7, .28); return srDone(srEcho(o, .14, .24), this.lv, 1.3); } },
  over: { t: 'run over: gentle G4 E4 C4, not a sad trombone', lv: .36, mk: function () { var o = srBuf(1.2), N = [392, 329.63, 261.63];
    for (var k = 0; k < 3; k++) srTone(o, { at: k * .17, f0: N[k], dur: .6, vol: 1, a: .012, d: k == 2 ? .2 : .11, h: [1, .35, .15, .06] }); return srDone(srEcho(o, .15, .2), this.lv, 1.1); } },
};
/* ---- Engine. Each loop is a real-engine model: cylinders fire unevenly into an "exhaust pipe" (a bank of resonances),
   so the low note you would lose on a laptop still reads through the 300-1500 Hz growl. Three loops (idle, mid, high revs). */
function srEngLoop(fire, fires, F, bright) {
  var n = Math.round(fires / fire * SR_RATE), x = new Float32Array(n), per = SR_RATE / fire, A = [1, .7, .92, .62], i, k, c;
  for (k = 0; k < fires; k++) { var p0 = Math.floor(k * per + srRnd() * per * .025), w = Math.floor(per * .42), amp = A[k % 4] * (1 + srRnd() * .1);
    for (i = 0; i < w; i++) { var u = i / w, j = (p0 + i + n) % n; x[j] += amp * (Math.sin(Math.PI * u) * Math.exp(-u * 2.2) + srRnd() * bright * Math.exp(-u * 5)); } }
  var o = new Float32Array(n);
  for (c = 0; c < F.length; c++) { var g = Math.tan(Math.PI * F[c][0] / SR_RATE), kq = 1 / F[c][1], a1 = 1 / (1 + g * (g + kq)), a2 = g * a1, a3 = g * a2, i1 = 0, i2 = 0;
    for (var pass = 0; pass < 2; pass++) for (i = 0; i < n; i++) { var v3 = x[i] - i2, v1 = a1 * i1 + a2 * v3, v2 = i2 + a2 * i1 + a3 * v3; i1 = 2 * v1 - i1; i2 = 2 * v2 - i2; if (pass) o[i] += v1 * kq * F[c][2]; } }
  var m = 0; for (i = 0; i < n; i++) m = Math.max(m, Math.abs(o[i])); for (i = 0; i < n; i++) o[i] = Math.tanh(o[i] / m * 1.8) * .6; return o;
}
/* Kody 2026-12-04: use Shift Racer's own engine (exact firing rates and resonances from shift_racer_kit2.js) */
var SR_ENG = [ // [firing rate Hz, firings in the loop, resonances [Hz, Q, gain], grit]
  { f: 40, mk: function () { return srEngLoop(40, 40, [[120, 2.5, .5], [330, 4, 1], [620, 5, .9], [1150, 5, .45]], .12); } },
  { f: 95, mk: function () { return srEngLoop(95, 96, [[190, 2.5, .45], [420, 4, 1], [860, 5, 1], [1500, 5, .5], [2400, 4, .14]], .16); } },
  { f: 180, mk: function () { return srEngLoop(180, 180, [[360, 3, .6], [620, 4, 1], [1150, 5, 1], [1900, 5, .5], [2900, 4, .16]], .2); } },
];
var SR_BUFS = null;
function srBuild() { if (SR_BUFS) return SR_BUFS; SR_SEED = 7; var B = { eng: [] }, k; for (k in SR_KIT2) B[k] = SR_KIT2[k].mk(); for (k = 0; k < 3; k++) B.eng.push(SR_ENG[k].mk());
  var w = srBuf(2); srNoise(w, { dur: 2, f0: 800, q: .6, vol: 1, a: .001, hold: 3, d: 1 }); B.wind = w; SR_BUFS = B; return B; }
/* ---- playing (browser). srInit(ac, dest) once; srSfx(name, vol) for one-shots. */
var SR_AC = null, SR_OUT = null, SR_AB = {};
function srAB(ac, f) { var b = ac.createBuffer(1, f.length, SR_RATE); b.getChannelData(0).set(f); return b; }
function srInit(ac, dest) { SR_AC = ac; SR_OUT = dest; var B = srBuild(); for (var k in SR_KIT2) SR_AB[k] = srAB(ac, B[k]); }
function srSfx(name, vol) { if (!SR_AC || !SR_AB[name]) return; var s = SR_AC.createBufferSource(), g = SR_AC.createGain(); s.buffer = SR_AB[name]; s.playbackRate.value = 1 + srRnd() * .025;
  g.gain.value = vol == null ? 1 : vol; s.connect(g); g.connect(SR_OUT); s.start(); }
/* engine: set({rpm 0-1, throttle 0-1, speed 0-1, nitro 0/1, on, vol}) every frame */
function srEngineMake(ac, dest) { var B = srBuild(), out = ac.createGain(); out.gain.value = 0;
  var lp = ac.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 1800; lp.Q.value = .5; lp.connect(out); out.connect(dest);
  var L = SR_ENG.map(function (e, i) { var s = ac.createBufferSource(), g = ac.createGain(); s.buffer = srAB(ac, B.eng[i]); s.loop = true; g.gain.value = 0; s.connect(g); g.connect(lp); s.start(); return { s: s, g: g, f: e.f }; });
  var ws = ac.createBufferSource(), wf = ac.createBiquadFilter(), wg = ac.createGain(); ws.buffer = srAB(ac, B.wind); ws.loop = true; wf.type = 'bandpass'; wf.Q.value = .8; wf.frequency.value = 700; wg.gain.value = 0;
  ws.connect(wf); wf.connect(wg); wg.connect(dest); ws.start();
  var wh = ac.createOscillator(), whg = ac.createGain(); wh.type = 'sine'; whg.gain.value = 0; wh.connect(whg); whg.connect(dest); wh.start();
  return { out: out, set: function (s) { var t = ac.currentTime, rpm = Math.max(0, Math.min(1, s.rpm || 0)), th = s.throttle == null ? 1 : s.throttle, f = 36 + rpm * 170 + (s.nitro ? 14 : 0), k = .035, V = s.on ? (s.vol == null ? .5 : s.vol) : 0;
      var w = [f < 50 ? 1 : f > 105 ? 0 : (105 - f) / 55, f < 50 ? 0 : f < 105 ? (f - 50) / 55 : f > 190 ? 0 : (190 - f) / 85, f < 105 ? 0 : f > 190 ? 1 : (f - 105) / 85];
      for (var i = 0; i < 3; i++) { L[i].s.playbackRate.setTargetAtTime(f / L[i].f, t, k); L[i].g.gain.setTargetAtTime(Math.sqrt(w[i]), t, .05); }
      lp.frequency.setTargetAtTime(900 + th * 1500 + rpm * 1600 + (s.nitro ? 900 : 0), t, .06);
      out.gain.setTargetAtTime(V * (.5 + .3 * th + .2 * rpm), t, .06);
      var sp = s.speed || 0; wg.gain.setTargetAtTime(V * (sp * sp * .16 + (s.nitro ? .3 : 0)), t, .12); wf.frequency.setTargetAtTime(500 + sp * 700 + (s.nitro ? 700 : 0), t, .12);
      wh.frequency.setTargetAtTime(1100 + rpm * 1500, t, .08); whg.gain.setTargetAtTime(V * (s.nitro ? .035 : .012 * rpm * th), t, .1); } };
}
if (typeof module !== 'undefined') module.exports = { SR_KIT2: SR_KIT2, SR_ENG: SR_ENG, srBuild: srBuild };
