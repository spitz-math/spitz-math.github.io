/* Spitz devkit: tuning panel (T) + flag-this-moment (G) for TEST COPIES only.
   Never ship in a live game. On spitzmath.com it switches itself off (sliders keep
   their default values, no panel, no keys, no recording), so a copy left in by
   mistake changes nothing for students. See README.md "Test-copy tools".

   var T = SpitzDev.tune('toyA', { gravity:{v:900,min:300,max:2000,step:10,label:'Gravity',group:'Physics'} });
   SpitzDev.use('toyA')                         // which tune set the panel shows
   SpitzDev.init({ game:'hill_toys', canvas, hz:120, seconds:15,
                   getState:fn, setState:fn, pause:fn(bool), info:fn });
   each fixed step:  bits = SpitzDev.step(liveBits);   // returns replayed bits during a replay
*/
(function () {
  'use strict';
  var D = {}, sets = {}, cur = null, o = null, stepNo = 0;
  var snaps = [], inputs = [], inputBase = 0, flags = [], replay = null, noteOpen = false;

  function ls(k, v) {
    try { if (v === undefined) return JSON.parse(localStorage.getItem(k) || 'null');
      localStorage.setItem(k, JSON.stringify(v)); } catch (e) { return null; }
  }
  function h(tag, cls, txt) { var e = document.createElement(tag); if (cls) e.className = cls; if (txt != null) e.textContent = txt; return e; }

  var CSS = '#sdv{position:fixed;top:0;right:0;width:330px;max-height:100vh;overflow:auto;background:#141821f2;color:#eef1f5;' +
    'font:15px/1.35 system-ui,sans-serif;border-left:2px solid #4a5568;z-index:99;padding:12px 14px 16px;display:none;box-sizing:border-box}' +
    '#sdv h3{margin:4px 0 8px;font-size:17px}#sdv h4{margin:14px 0 4px;font-size:14px;color:#9fb3c8;text-transform:uppercase;letter-spacing:.05em}' +
    '#sdv .row{margin:6px 0}#sdv .lab{display:flex;justify-content:space-between}#sdv .val{font-weight:700;color:#ffd166}' +
    '#sdv .val.ch{color:#7ee787}#sdv input[type=range]{width:100%;accent-color:#ffd166}' +
    '#sdv button{font:600 14px system-ui;background:#2d3748;color:#fff;border:1px solid #718096;border-radius:6px;padding:7px 10px;margin:4px 4px 0 0;cursor:pointer}' +
    '#sdv button:hover{background:#4a5568}#sdv textarea{width:100%;height:64px;background:#0b0e14;color:#eef1f5;border:1px solid #4a5568;font:13px monospace;margin-top:6px}' +
    '#sdv .fl{border-top:1px solid #2d3748;padding:6px 0}#sdv .hint{color:#a0aec0;font-size:14px}' +
    '#sdvnote{position:fixed;left:50%;top:40%;transform:translate(-50%,-50%);background:#141821;border:2px solid #ffd166;border-radius:10px;' +
    'padding:16px 18px;z-index:100;color:#fff;font:16px system-ui;display:none;width:420px}' +
    '#sdvnote input{width:100%;font:16px system-ui;padding:8px;margin-top:8px;box-sizing:border-box}' +
    '#sdvtoast{position:fixed;left:50%;bottom:24px;transform:translateX(-50%);background:#141821ee;color:#fff;border:1px solid #ffd166;' +
    'border-radius:8px;padding:8px 14px;font:600 16px system-ui;z-index:100;display:none}';

  var panel, body, ta, toastEl, toastT, note, noteIn;

  function toast(t, ms) {
    toastEl.textContent = t; toastEl.style.display = 'block';
    clearTimeout(toastT); toastT = setTimeout(function () { toastEl.style.display = 'none'; }, ms || 2200);
  }

  D.tune = function (name, spec) {
    var vals = {}, saved = (D.off ? null : ls('sdv_' + (o ? o.game : 'g') + '_' + name)) || {};
    for (var k in spec) vals[k] = (k in saved) ? saved[k] : spec[k].v;
    sets[name] = { spec: spec, vals: vals };
    if (!cur) cur = name;
    return vals;
  };
  D.use = function (name) { cur = name; if (panel && panel.style.display === 'block') build(); };
  D.vals = function (name) { return sets[name || cur].vals; };

  function save(name) { ls('sdv_' + o.game + '_' + name, sets[name].vals); }

  function changedLine(name) {
    var s = sets[name], out = [];
    for (var k in s.spec) if (s.vals[k] !== s.spec[k].v) out.push(k + '=' + s.vals[k]);
    return o.game + ' / ' + name + ': ' + (out.length ? out.join(', ') : '(all default)');
  }

  function fmt(v, step) { var d = String(step).indexOf('.') < 0 ? 0 : String(step).split('.')[1].length; return Number(v).toFixed(d); }

  function build() {
    var s = sets[cur]; body.innerHTML = '';
    var groups = {};
    Object.keys(s.spec).forEach(function (k) { var g = s.spec[k].group || 'Settings'; (groups[g] = groups[g] || []).push(k); });
    Object.keys(groups).forEach(function (g) {
      body.appendChild(h('h4', null, g));
      groups[g].forEach(function (k) {
        var sp = s.spec[k], row = h('div', 'row'), lab = h('div', 'lab'), val = h('span', 'val');
        lab.appendChild(h('span', null, sp.label || k)); lab.appendChild(val);
        var r = document.createElement('input'); r.type = 'range'; r.min = sp.min; r.max = sp.max; r.step = sp.step || 1; r.value = s.vals[k];
        function show() { val.textContent = fmt(s.vals[k], sp.step || 1); val.className = 'val' + (s.vals[k] !== sp.v ? ' ch' : ''); }
        r.oninput = function () { s.vals[k] = Number(r.value); show(); save(cur); };
        r.onchange = function () { r.blur(); };       // arrows go back to the game
        r.onpointerup = function () { setTimeout(function () { r.blur(); }, 0); };
        show(); row.appendChild(lab); row.appendChild(r); body.appendChild(row);
      });
    });
    ta.value = changedLine(cur);
    listFlags();
  }

  var flagList;
  function listFlags() {
    if (!flagList) return;
    flagList.innerHTML = '';
    if (!flags.length) { flagList.appendChild(h('div', 'hint', 'No flags yet. Press G while playing.')); return; }
    flags.forEach(function (f, i) {
      var r = h('div', 'fl'); r.appendChild(h('div', null, (i + 1) + '. ' + f.toy + ' @ ' + f.when + ' - ' + (f.note || '(no note)')));
      var b = h('button', null, 'Watch replay'); b.onclick = function () { D.replay(i); }; r.appendChild(b);
      flagList.appendChild(r);
    });
  }

  function makeUI() {
    var st = h('style'); st.textContent = CSS; document.head.appendChild(st);
    panel = h('div'); panel.id = 'sdv';
    panel.appendChild(h('h3', null, 'Tuning panel (T to close)'));
    panel.appendChild(h('div', 'hint', 'Drag a slider, then keep playing. Green = changed. Settings stay after reload.'));
    body = h('div'); panel.appendChild(body);
    panel.appendChild(h('h4', null, 'Send me your settings'));
    ta = h('textarea'); ta.readOnly = true; panel.appendChild(ta);
    var bc = h('button', null, 'Copy settings'); bc.onclick = function () {
      ta.value = changedLine(cur); ta.select();
      try { navigator.clipboard.writeText(ta.value).then(function () { toast('Copied. Paste it in the thread.'); }, function () { document.execCommand('copy'); toast('Copied.'); }); }
      catch (e) { document.execCommand('copy'); toast('Copied.'); }
      ta.blur();
    };
    var br = h('button', null, 'Reset to default'); br.onclick = function () {
      var s = sets[cur]; for (var k in s.spec) s.vals[k] = s.spec[k].v; save(cur); build(); toast('Back to default');
    };
    panel.appendChild(bc); panel.appendChild(br);
    panel.appendChild(h('h4', null, 'Flagged moments (G)'));
    flagList = h('div'); panel.appendChild(flagList);
    var bs = h('button', null, 'Save flags file'); bs.onclick = D.saveFile;
    var bo = h('button', null, 'Open flags file'); var fi = document.createElement('input'); fi.type = 'file'; fi.accept = '.json'; fi.style.display = 'none';
    fi.onchange = function () { var f = fi.files[0]; if (!f) return; f.text().then(function (t) { D.loadFlags(JSON.parse(t)); toast('Loaded ' + flags.length + ' flags'); }); };
    bo.onclick = function () { fi.click(); };
    var bx = h('button', null, 'Clear flags'); bx.onclick = function () { flags = []; ls('sdv_' + o.game + '_flags', []); listFlags(); };
    panel.appendChild(bs); panel.appendChild(bo); panel.appendChild(bx); panel.appendChild(fi);
    document.body.appendChild(panel);

    note = h('div'); note.id = 'sdvnote';
    note.appendChild(h('div', null, 'Flagged! What felt off? (Enter saves, Esc skips the note)'));
    noteIn = document.createElement('input'); noteIn.maxLength = 140; note.appendChild(noteIn);
    document.body.appendChild(note);
    toastEl = h('div'); toastEl.id = 'sdvtoast'; document.body.appendChild(toastEl);

    noteIn.addEventListener('keydown', function (e) {
      e.stopPropagation();
      if (e.key === 'Enter') finishFlag(noteIn.value.trim());
      if (e.key === 'Escape') finishFlag('');
    });
    window.addEventListener('keydown', function (e) {
      if (noteOpen || e.target === noteIn) return;
      if (e.code === o.keys.tune) { e.preventDefault(); D.toggle(); }
      else if (e.code === o.keys.flag) { e.preventDefault(); startFlag(); }
    }, true);
  }

  D.toggle = function () {
    var on = panel.style.display !== 'block';
    panel.style.display = on ? 'block' : 'none';
    if (on) build();
  };

  D.off = /(^|\.)spitzmath\.com$/i.test(location.hostname);
  D.init = function (opts) {
    o = opts; o.hz = o.hz || 60; o.seconds = o.seconds || 15;
    o.keys = o.keys || {}; o.keys.tune = o.keys.tune || 'KeyT'; o.keys.flag = o.keys.flag || 'KeyG';
    if (D.off) return;
    // reload saved tune values now that game name is known
    for (var n in sets) { var sv = ls('sdv_' + o.game + '_' + n); if (sv) for (var k in sv) if (k in sets[n].spec) sets[n].vals[k] = sv[k]; }
    flags = ls('sdv_' + o.game + '_flags') || [];
    makeUI();
  };

  D.step = function (bits) {
    if (D.off || !o) return bits;
    if (replay) {
      if (replay.i >= replay.inp.length) {
        var r = replay; replay = null; restoreTune(r); o.pause(true); toast('End of replay. Press Enter to play.', 3500);
        if (o.onReplayEnd) o.onReplayEnd(); return 0;
      }
      bits = parseInt(replay.inp[replay.i++], 16);
      stepNo++; return bits;
    }
    if (stepNo % o.hz === 0) {
      snaps.push({ step: stepNo, state: JSON.stringify(o.getState()) });
      var keep = (o.seconds + 2) * o.hz;
      while (snaps.length > 1 && snaps[0].step < stepNo - keep) snaps.shift();
      var drop = snaps[0].step - inputBase; if (drop > 0) { inputs.splice(0, drop); inputBase = snaps[0].step; }
    }
    inputs.push((bits & 255).toString(16));
    stepNo++;
    return bits;
  };

  var pending = null;
  function startFlag() {
    if (replay || !snaps.length) { toast(replay ? 'Watching a replay' : 'Play a few seconds first'); return; }
    var target = stepNo - o.seconds * o.hz, base = snaps[0];
    for (var i = 0; i < snaps.length; i++) if (snaps[i].step <= target) base = snaps[i];
    if (base.step > target) base = snaps[0];
    var inp = inputs.slice(base.step - inputBase).join('');
    var shot = '';
    try { var c = document.createElement('canvas'); c.width = 480; c.height = 270; c.getContext('2d').drawImage(o.canvas, 0, 0, 480, 270); shot = c.toDataURL('image/jpeg', 0.6); } catch (e) {}
    var info = o.info ? o.info() : {};
    pending = { toy: cur, when: info.when || '', info: info, tune: JSON.parse(JSON.stringify(sets[cur].vals)), tuneSet: cur,
      state: base.state, inputs: inp, seconds: +(inp.length / o.hz).toFixed(1), shot: shot, at: new Date().toISOString() };
    noteOpen = true; o.pause(true); note.style.display = 'block'; noteIn.value = ''; setTimeout(function () { noteIn.focus(); }, 0);
  }
  function finishFlag(txt) {
    pending.note = txt; flags.push(pending); pending = null;
    if (flags.length > 25) flags.shift();
    ls('sdv_' + o.game + '_flags', flags);
    note.style.display = 'none'; noteIn.blur(); noteOpen = false; o.pause(false);
    toast('Flag ' + flags.length + ' saved. Press T, then "Save flags file" when you finish.', 3200);
    listFlags();
  }

  function restoreTune(r) { var s = sets[r.set]; for (var k in r.saved) s.vals[k] = r.saved[k]; }

  D.replay = function (i) {
    var f = flags[i]; if (!f) return;
    var set = f.tuneSet; if (o.onReplayStart) o.onReplayStart(f);
    var saved = JSON.parse(JSON.stringify(sets[set].vals));
    for (var k in f.tune) sets[set].vals[k] = f.tune[k];
    o.setState(JSON.parse(f.state));
    replay = { inp: f.inputs, i: 0, set: set, saved: saved, note: f.note };
    panel.style.display = 'none'; o.pause(false);
    toast('Replay ' + (i + 1) + ': ' + (f.note || 'no note'), 3000);
  };
  D.replaying = function () { return replay ? { note: replay.note, left: (replay.inp.length - replay.i) / o.hz } : null; };
  D.flags = function () { return flags; };
  D.loadFlags = function (obj) { flags = (obj && obj.flags) || []; listFlags(); };
  D.saveFile = function () {
    var data = JSON.stringify({ game: o.game, saved: new Date().toISOString(), flags: flags });
    var a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([data], { type: 'application/json' }));
    a.download = o.game + '_flags.json'; document.body.appendChild(a); a.click(); a.remove();
    toast('Saved ' + o.game + '_flags.json to Downloads');
  };
  D.busy = function () { return noteOpen; };
  D.reset = function () { snaps = []; inputs = []; inputBase = stepNo; };
  window.SpitzDev = D;
})();
