/**
 * Spitz Arcade student profiles: sign-in proof of concept (Apps Script).
 *
 * SEPARATE FROM CHECKPOINT: its own script project, its own Sheet, its own secrets.
 * Nothing here reads or writes Checkpoint data.
 *
 * Deploy (Kody, school Google account, once):
 *   1. script.google.com > New project, name it "Spitz Arcade Profiles". Paste this file as Code.gs.
 *   2. Run setup() once from the editor and accept the permission prompt (your account only).
 *   3. Deploy > New deployment > Web app.
 *        Execute as:      Me
 *        Who has access:  Anyone within <the school domain>
 *   4. Copy the /exec URL and send it to the Claude thread.
 *   Updating later: Deploy > Manage deployments > pencil > Version: New version > Deploy (same URL).
 *
 * Students never see a permission prompt: the script runs as Kody and only asks Google
 * which school account is visiting (Session.getActiveUser), the same way Checkpoint does.
 *
 * What leaves this script: a profile id (a keyed hash, never the email), a short display
 * hint for the student's own screen ("Jane D." or "your school account"), signed match
 * tickets and the profile.
 * Emails stay in Kody's Sheet (tab "people") for recovery only.
 */

// ---- settings -------------------------------------------------------------------------
var ALLOWED_ORIGINS = ['https://spitzmath.com', 'https://www.spitzmath.com', 'https://spitz-math.github.io'];
var TICKET_MAX_HOURS = 3;            // a match must finish within 3 h of tipoff
var MIN_MATCH_SECONDS = { poc: 20, hoop_buds_street: 200 };   // shortest real match per game
var DEFAULT_MIN_MATCH_SECONDS = 120;
var KEEP_MATCHES = 60;               // per game: recent counted matches kept for duplicate/overlap checks
var GAMES = { poc: 1, hoop_buds_street: 1 };   // games allowed to record matches
// Games that keep a saved career on the student's account (not on the device), with the
// largest saved record each may write, in characters. One record per student per game,
// in the "progress" tab. A save names the revision it was built on; if another device
// saved first the server answers STALE with the newer record, and the game merges.
var PROGRESS_GAMES = { fit_check: 45000 };
// Names (student emails are ID numbers, so Google can't say who they are):
//   'roster+type' = Kody's Names tab first; a student not on it types First L. once.
//   'roster'      = Names tab only.
var NAME_MODE = 'roster+type';

// PUBLIC FUNCTIONS: only doGet, api and the owner-only editor tools (setup, recoverFromSheet,
// lookupStudent) have names without a trailing underscore. Apps Script lets any visitor call
// a public function with google.script.run, so the editor tools refuse anyone but Kody, and
// every other function ends in _ (private).

// ---- web app entry points -------------------------------------------------------------
// The page on spitzmath.com loads this as a hidden frame (or a small pop-up). The frame is
// the BRIDGE: it says hello, then passes the page's requests to api() with
// google.script.run, which runs signed in as the visiting student. This is needed because
// a domain-only web app refuses plain fetch calls from another site (they arrive signed out).
function doGet(e) {
  var p = (e && e.parameter) || {};
  var origin = ALLOWED_ORIGINS.indexOf(p.origin) >= 0 ? p.origin : ALLOWED_ORIGINS[0];
  var nonce = String(p.nonce || '').replace(/[^A-Za-z0-9_-]/g, '').slice(0, 40);
  var mode = p.mode === 'popup' ? 'popup' : 'frame';
  var msg = { type: 'spitz-profile-hello', nonce: nonce, ok: false };
  try {
    var who = who_();
    if (!who.email) msg.reason = 'NOSIGNIN';
    else if (!who.school) msg.reason = 'NOTSCHOOL';
    else {
      var pid = pid_(who.email);
      remember_(pid, who.email);
      msg.ok = true;
      msg.pid = pid;
    }
  } catch (err) {
    console.error('doGet: ' + (err && err.stack || err));
    msg.reason = 'SERVER';
  }
  var html = '<!DOCTYPE html><html><head><meta charset="utf-8"></head>' +
    '<body style="font:16px Arial;background:#14121f;color:#fff;padding:24px;text-align:center">' +
    '<p>' + (msg.ok ? 'Signed in. Keep this small window open while you play.' : 'Not signed in with a school account (' + msg.reason + ').') + '</p>' +
    '<script>(function(){var m=' + JSON.stringify(msg).replace(/</g, '\\u003c') + ',o=' + JSON.stringify(origin) + ',n=m.nonce;' +
    'var targets=[];try{targets.push(window.top)}catch(e){}' +
    (mode === 'popup' ? 'try{if(window.top.opener)targets.push(window.top.opener)}catch(e){}' : '') +
    'targets.forEach(function(t){try{t.postMessage(m,o)}catch(e){}});' +
    'if(!m.ok)return;' +
    'window.addEventListener("message",function(ev){var r=ev.data;if(ev.origin!==o||!r||r.type!=="spitz-profile-call"||r.nonce!==n)return;' +
    'var src=ev.source,send=function(x){try{src.postMessage({type:"spitz-profile-reply",nonce:n,id:r.id,res:x},o)}catch(e){}};' +
    'google.script.run.withSuccessHandler(send).withFailureHandler(function(err){send({ok:false,reason:"SERVER"})}).api(r.req);});' +
    '})();</script></body></html>';
  return HtmlService.createHtmlOutput(html)
    .setTitle('Spitz Arcade sign-in')
    .setXFrameOptionsMode(HtmlService.XFrameOptionsMode.ALLOWALL);
}

// Called by the bridge with google.script.run. Identity comes ONLY from Google's
// signed-in session (Session.getActiveUser), never from anything the page sends.
// Every answer carries the pid it was made for, so the page can refuse a mismatch.
// Errors come back as fixed codes; details go to the script's Executions log only.
function api(req) {
  try {
    var who = who_();
    if (!who.email || !who.school) return { ok: false, reason: 'NOSIGNIN' };
    var pid = pid_(who.email);
    req = req || {};
    // The page says which student it signed in as; Google says who is actually calling.
    // If they differ (another student took over the browser), nothing runs at all.
    if (req.expect !== pid) return { ok: false, reason: 'WRONGSTUDENT' };
    var out = route_(pid, req, who.email);
    out.pid = pid;
    return out;
  } catch (err) {
    console.error('api: ' + (err && err.stack || err));
    return { ok: false, reason: String(err && err.message) === 'BUSY' ? 'BUSY' : 'SERVER' };
  }
}

function route_(pid, req, email) {
  if (req.op === 'read') {
    var prof = readProfile_(pid), nm = displayName_(email, prof);
    return { ok: true, profile: prof, name: nm.name || hint_(email), needName: nm.canType };
  }
  if (req.op === 'setName') return setName_(pid, email, req.name);
  if (req.op === 'startMatch') {
    var g = String(req.game || '');
    if (!GAMES[g]) return { ok: false, reason: 'BADGAME' };
    return { ok: true, ticket: sign_({ p: pid, g: g, m: Utilities.getUuid(), t: Date.now() }) };
  }
  if (req.op === 'finishMatch') return finishMatch_(pid, req.ticket);
  if (req.op === 'loadProgress') return loadProgress_(pid, String(req.game || ''));
  if (req.op === 'saveProgress') return saveProgress_(pid, String(req.game || ''), req.rev, req.data, req.id);
  return { ok: false, reason: 'BADOP' };
}

// One finished match = one credit, once. A ticket counts only if: it was made for this
// student, it is under 3 h old, the match lasted at least one match length, its id hasn't
// counted, and no counted match in this game STARTED within one match length of it (so
// ten tickets opened in ten tabs can't all pay, but two real back-to-back matches both
// count even when the first one's finish arrives late).
// Final answers (the page should stop retrying): counted, ALREADY, OVERLAP, BADTICKET,
// OLDTICKET, TOOSHORT. Anything else (BUSY, SERVER, offline) is worth retrying.
function finishMatch_(pid, ticket) {
  var t = verify_(ticket);
  if (!t || t.p !== pid || !GAMES[t.g] || typeof t.t !== 'number' || typeof t.m !== 'string') return { ok: false, reason: 'BADTICKET' };
  var now = Date.now(), min = (MIN_MATCH_SECONDS[t.g] || DEFAULT_MIN_MATCH_SECONDS) * 1000;
  if (now - t.t > TICKET_MAX_HOURS * 3600e3) return { ok: false, reason: 'OLDTICKET' };
  if (now - t.t < min) return { ok: false, reason: 'TOOSHORT' };
  return withLock_(function () {
    var prof = readProfile_(pid);
    var g = prof.games[t.g] || (prof.games[t.g] = { matches: 0, recent: [] });
    if (!Array.isArray(g.recent)) g.recent = [];
    for (var i = 0; i < g.recent.length; i++) {
      if (g.recent[i].m === t.m) return { ok: true, counted: false, reason: 'ALREADY', profile: prof };
    }
    for (var j = 0; j < g.recent.length; j++) {
      if (Math.abs(g.recent[j].t - t.t) < min) return { ok: true, counted: false, reason: 'OVERLAP', profile: prof };
    }
    g.matches += 1;
    g.recent.push({ m: t.m, t: t.t });
    if (g.recent.length > KEEP_MATCHES) g.recent = g.recent.slice(-KEEP_MATCHES);
    writeProfile_(pid, prof);
    log_(pid, t.g, t.m, 'counted');
    return { ok: true, counted: true, profile: prof };
  });
}

// ---- saved careers (progress tab) -----------------------------------------------------
// Row key = profile id + '|' + game, so one student's row can never answer for another.
// The record is { rev, data }; data is the game's own career object, stored as JSON.
// Fails closed: a row that can't be read stops the call instead of starting the student over.
function readProgress_(pid, game) {
  var key = pid + '|' + game, row = findRow_('progress', key);
  if (!row) return { rev: 0, data: null, ops: [] };   // only a missing row means a new career
  var v = sheet_('progress').getRange(row, 1, 1, 2).getValues()[0];
  if (String(v[0]) !== key) throw new Error('row moved');
  var rec;
  try { rec = JSON.parse(String(v[1])); } catch (e) { throw new Error('unreadable progress ' + key); }
  if (!rec || typeof rec.rev !== 'number' || rec.rev < 1 || Math.floor(rec.rev) !== rec.rev ||
      !rec.data || typeof rec.data !== 'object' || Array.isArray(rec.data)) throw new Error('unreadable progress ' + key);
  if (!Array.isArray(rec.ops)) rec.ops = [];
  return rec;
}
function progressGame_(game) { return Object.prototype.hasOwnProperty.call(PROGRESS_GAMES, game) ? PROGRESS_GAMES[game] : 0; }
var OP_ID_ = /^[A-Za-z0-9_-]{8,64}$/;
var KEEP_OPS = 40;   // recent save ids kept, so a save whose reply was lost is never applied twice
function loadProgress_(pid, game) {
  if (!progressGame_(game)) return { ok: false, reason: 'BADGAME' };
  var rec = readProgress_(pid, game);
  return { ok: true, rev: rec.rev, data: rec.data };
}
// Final answers: saved, DUP (this save id was already applied: its reply was lost), STALE (rev
// differs, newer record returned), TOOBIG, BADDATA, BADGAME. Every save carries an id (op); the
// server remembers the last KEEP_OPS ids, so resending a save after a lost reply never counts twice.
function saveProgress_(pid, game, rev, data, op) {
  var max = progressGame_(game);
  if (!max) return { ok: false, reason: 'BADGAME' };
  if (typeof op !== 'string' || !OP_ID_.test(op)) return { ok: false, reason: 'BADDATA' };
  if (typeof rev !== 'number' || rev < 0 || Math.floor(rev) !== rev) return { ok: false, reason: 'BADDATA' };
  if (!data || typeof data !== 'object' || Array.isArray(data)) return { ok: false, reason: 'BADDATA' };
  var json = JSON.stringify(data);
  if (json.length > max) return { ok: false, reason: 'TOOBIG' };
  return withLock_(function () {
    var cur = readProgress_(pid, game);
    if (cur.ops.indexOf(op) >= 0) return { ok: true, dup: true, rev: cur.rev, data: cur.data };
    if (cur.rev !== rev) return { ok: false, reason: 'STALE', rev: cur.rev, data: cur.data };
    var ops = cur.ops.concat([op]).slice(-KEEP_OPS);
    var next = { rev: cur.rev + 1, data: data, ops: ops }, key = pid + '|' + game;
    var sh = sheet_('progress'), body = JSON.stringify(next), row = findRow_('progress', key);
    if (row) {
      if (String(sh.getRange(row, 1).getValue()) !== key) throw new Error('row moved');
      sh.getRange(row, 2, 1, 2).setValues([[body, new Date()]]);
    } else {
      sh.appendRow([key, body, new Date()]);
    }
    return { ok: true, rev: next.rev };
  });
}

// ---- profile record -------------------------------------------------------------------
// Shape (v1). Built so later arcade-wide pieces slot in without a migration:
//   games.<catalog id>  : { matches, recent[{m,t}] }  per-game progress the server can count
//   unlocks.<game>      : [item ids]                  for unlocks that aren't a match ladder
//   locker              : { owned: [ids], equipped: { slot: id } }   (not built yet)
//   collection          : { <set>: [ids] }                           (not built yet)
//   name, nameBy        : the name the student typed (Kody's Names tab overrides it)
// Item ids are versioned strings like "hbs.char.viper" so a game can ignore ones it doesn't know.
function blankProfile_() {
  return { v: 1, games: {}, unlocks: {}, locker: { owned: [], equipped: {} }, collection: {}, created: Date.now(), updated: Date.now() };
}

// Reads the id and the record together and checks the id, so a sorted or edited tab can
// never hand one student another student's row. A record that exists but can't be read
// stops the call (fail closed) instead of starting the student over.
function readProfile_(pid) {
  var row = findRow_('profiles', pid);
  if (!row) return blankProfile_();
  var v = sheet_('profiles').getRange(row, 1, 1, 2).getValues()[0];
  if (String(v[0]) !== pid) throw new Error('row moved');
  var prof;
  try { prof = JSON.parse(String(v[1])); } catch (e) { throw new Error('unreadable profile ' + pid); }
  if (!prof || typeof prof !== 'object' || !prof.games) throw new Error('unreadable profile ' + pid);
  return prof;
}

// Always called inside withLock_. Finds the row fresh and checks it again just before writing.
function writeProfile_(pid, prof) {
  prof.updated = Date.now();
  var sh = sheet_('profiles'), json = JSON.stringify(prof), row = findRow_('profiles', pid);
  if (row) {
    if (String(sh.getRange(row, 1).getValue()) !== pid) throw new Error('row moved');
    sh.getRange(row, 2, 1, 2).setValues([[json, new Date()]]);
  } else {
    sh.appendRow([pid, json, new Date()]);
  }
}

// ---- names -----------------------------------------------------------------------------
// Kody's Names tab: column A = Checkpoint Student Code, school email, or the part before the @,
// column B = the name to show ("Jane D." or a full name, which is shortened). It always wins
// over a typed name. Re-read at most once a minute.
function rosterNames_() {
  var c = CacheService.getScriptCache(), hit = c.get('names_v2');
  if (hit) return JSON.parse(hit);
  var map = {}, sh = sheet_('names');
  if (sh && sh.getLastRow() > 1) sh.getRange(2, 1, sh.getLastRow() - 1, 2).getDisplayValues().forEach(function (r) {
    var k = String(r[0] || '').trim().toLowerCase(), v = shortName_(r[1]);
    if (k && v) map[k] = v;
  });
  try { c.put('names_v2', JSON.stringify(map), 60); } catch (e) {}
  return map;
}

function displayName_(email, prof) {
  var roster = rosterNames_();
  var key = String(email || '').toLowerCase(), id = key.split('@')[0], ck = checkpointCode_(key);
  var fromRoster = roster[key] || roster[id] || (ck && roster[ck.toLowerCase()]);
  if (fromRoster) return { name: fromRoster, canType: false };
  if (NAME_MODE !== 'roster' && prof && prof.name) return { name: prof.name, canType: false };
  return { name: '', canType: NAME_MODE !== 'roster' };
}

// Kody's choice (12-18): his Checkpoint roster can be pasted into the Names tab as-is.
// Checkpoint's Student Code is a keyed hash of the school email; with a copy of Checkpoint's
// STUDENT_KEY in this script's properties (CHECKPOINT_STUDENT_KEY) the same code can be made
// here. Only the key value is shared: this script never opens Checkpoint's files.
function checkpointCode_(email) {
  var k = PropertiesService.getScriptProperties().getProperty('CHECKPOINT_STUDENT_KEY');
  if (!k || !email) return '';
  var b = Utilities.computeHmacSha256Signature(String(email).trim().toLowerCase(), k);
  return b.slice(0, 6).map(function (x) { var h = ((x + 256) % 256).toString(16); return h.length < 2 ? '0' + h : h; }).join('').toUpperCase();
}

// Letters from any language (José, María, Nguyễn), plus ' and -.
var NAME_WORD_ = /^[\p{L}\p{M}][\p{L}\p{M}'-]{0,13}$/u;
function cap_(w) { return w.charAt(0).toLocaleUpperCase() + w.slice(1).toLocaleLowerCase(); }

// Names tab: a full name or "First L." -> "First L." (first word + first letter of the last word).
function shortName_(raw) {
  var words = String(raw || '').normalize('NFC').replace(/[^\p{L}\p{M}' -]/gu, ' ').replace(/\s+/g, ' ').trim().split(' ');
  if (!words[0] || !NAME_WORD_.test(words[0])) return '';
  var first = cap_(words[0]);
  if (words.length < 2) return first;
  var last = Array.from(words[words.length - 1])[0];
  return first + ' ' + last.toLocaleUpperCase() + '.';
}

// What a student types: exactly a first name and a last initial ("José R" or "José R.").
// Anything else is refused, never silently changed.
function typedName_(raw) {
  var t = String(raw || '').normalize('NFC').replace(/\s+/g, ' ').trim();
  var m = t.match(/^([\p{L}\p{M}][\p{L}\p{M}'-]{0,13}) (\p{L})\.?$/u);
  return m ? cap_(m[1]) + ' ' + m[2].toLocaleUpperCase() + '.' : '';
}

// A student may set their own name once, only when Kody's tab has none for them.
// Kody fixes a name by adding the student to the Names tab.
function setName_(pid, email, raw) {
  var nm = typedName_(raw);
  if (!nm) return { ok: false, reason: 'NAMEFORMAT' };
  return withLock_(function () {
    var prof = readProfile_(pid), cur = displayName_(email, prof);
    if (!cur.canType) return { ok: false, reason: 'NAMESET', name: cur.name };
    prof.name = nm;
    prof.nameBy = 'student';
    writeProfile_(pid, prof);
    var row = findRow_('people', pid), ppl = sheet_('people');
    if (row && String(ppl.getRange(row, 1).getValue()) === pid) ppl.getRange(row, 4).setValue(nm);
    return { ok: true, name: nm, profile: prof };
  });
}

// ---- identity -------------------------------------------------------------------------
function who_() {
  var email = String(Session.getActiveUser().getEmail() || '').trim().toLowerCase();
  var dom = email.split('@')[1] || '';
  // The deployment's "Anyone within <district>" setting is the real school check: Google
  // only lets district accounts reach this script at all. Student accounts often use a
  // different domain from staff, so any email that got through counts as school, unless
  // Kody lists domains in the DOMAINS script property.
  var set = PropertiesService.getScriptProperties().getProperty('DOMAINS');
  var ok = !!email && (!set || set.toLowerCase().split(/\s*,\s*/).indexOf(dom) >= 0);
  return { email: email, school: ok };
}

// True only when Kody runs a function himself (from the editor). A student calling it
// through google.script.run is the "active" user while the script runs as Kody.
function isOwnerRun_() {
  var me = String(Session.getEffectiveUser().getEmail() || '').toLowerCase();
  return !!me && String(Session.getActiveUser().getEmail() || '').toLowerCase() === me;
}
function ownerOnly_() { if (!isOwnerRun_()) throw new Error('Only the script owner can run this.'); }

// Profile id = keyed hash of the email. Stable for the same student on any device,
// unreadable without the script's secret, and never the email itself.
function pid_(email) {
  var raw = Utilities.computeHmacSha256Signature(email, secret_('PID_SALT'));
  return 'p' + Utilities.base64EncodeWebSafe(raw).replace(/=+$/, '').slice(0, 20);
}

// What the student sees before a name is known. Never the email.
function hint_(email) {
  var local = String(email || '').split('@')[0];
  var m = local.match(/^([a-z]+)[._]([a-z])[a-z]*/);
  if (m) return m[1].charAt(0).toUpperCase() + m[1].slice(1, 14) + ' ' + m[2].toUpperCase() + '.';
  return 'your school account';
}

function remember_(pid, email) {
  var c = CacheService.getScriptCache();
  if (c.get('seen_' + pid)) return;
  if (!findRow_('people', pid)) withLock_(function () {
    if (!findRow_('people', pid)) sheet_('people').appendRow([pid, email, new Date()]);
  });
  c.put('seen_' + pid, '1', 21600);
}

// ---- signed match tickets ---------------------------------------------------------------
function sign_(obj) {
  var body = Utilities.base64EncodeWebSafe(JSON.stringify(obj), Utilities.Charset.UTF_8).replace(/=+$/, '');
  return body + '.' + mac_(body);
}

function verify_(tok) {
  if (typeof tok !== 'string' || tok.length > 2000) return null;
  var i = tok.lastIndexOf('.');
  if (i < 1) return null;
  var body = tok.slice(0, i);
  if (mac_(body) !== tok.slice(i + 1)) return null;
  try {
    var pad = body + '===='.slice(body.length % 4 || 4);
    return JSON.parse(Utilities.newBlob(Utilities.base64DecodeWebSafe(pad)).getDataAsString());
  } catch (e) { return null; }
}

function mac_(body) {
  return Utilities.base64EncodeWebSafe(Utilities.computeHmacSha256Signature(body, secret_('TOKEN_KEY'))).replace(/=+$/, '');
}

function secret_(name) {
  var props = PropertiesService.getScriptProperties(), v = props.getProperty(name);
  if (!v) { v = Utilities.getUuid() + Utilities.getUuid(); props.setProperty(name, v); }
  return v;
}

// ---- sheet helpers --------------------------------------------------------------------
function sheet_(name) {
  var id = PropertiesService.getScriptProperties().getProperty('SHEET_ID');
  if (!id) throw new Error('Run setup() first');
  var sh = SpreadsheetApp.openById(id).getSheetByName(name);
  if (!sh && name !== 'names') throw new Error('Missing tab ' + name + ': run setup()');
  return sh;
}

// Row of a profile id in column A. A cached row is only trusted after re-reading its
// column A cell; if Kody sorted or deleted rows, the cache is dropped and the tab searched.
function findRow_(tab, pid) {
  var sh = sheet_(tab), c = CacheService.getScriptCache(), key = 'row2_' + tab + '_' + pid, hit = Number(c.get(key) || 0);
  if (hit > 1 && hit <= sh.getLastRow() && String(sh.getRange(hit, 1).getValue()) === pid) return hit;
  if (hit) c.remove(key);
  var cell = sh.getRange('A:A').createTextFinder(pid).matchEntireCell(true).findNext();
  if (!cell) return 0;
  c.put(key, String(cell.getRow()), 21600);
  return cell.getRow();
}

function log_(pid, game, matchId, result) {
  sheet_('grants').appendRow([new Date(), pid, game, matchId, result]);
}

// One writer at a time. Sheet writes are flushed before the lock is released, so the next
// writer reads them. If the lock can't be had in 15 s the call fails as BUSY (retryable).
function withLock_(fn) {
  var lock = LockService.getScriptLock();
  if (!lock.tryLock(15000)) throw new Error('BUSY');
  try {
    var out = fn();
    SpreadsheetApp.flush();
    return out;
  } finally {
    lock.releaseLock();
  }
}

// ---- owner-only tools: run these from the editor -----------------------------------------
// Creates the profile Sheet (in your Drive, separate from Checkpoint), adds any missing tabs
// and the secrets. Safe to run again.
function setup() {
  ownerOnly_();
  var props = PropertiesService.getScriptProperties();
  if (!props.getProperty('SHEET_ID')) {
    var ss = SpreadsheetApp.create('Spitz Arcade Profiles (not Checkpoint)');
    ss.getSheets()[0].setName('profiles').appendRow(['profile_id', 'profile_json', 'updated']);
    ss.insertSheet('people').appendRow(['profile_id', 'school_email (private, recovery only)', 'first_seen', 'name the student typed']);
    ss.insertSheet('grants').appendRow(['time', 'profile_id', 'game', 'match_id', 'result']);
    props.setProperty('SHEET_ID', ss.getId());
  }
  var book = SpreadsheetApp.openById(props.getProperty('SHEET_ID'));
  var names = book.getSheetByName('names');
  if (!names) names = book.insertSheet('names');
  if (!names.getRange(1, 1).getValue()) names.getRange(1, 1, 1, 3).setValues([['Checkpoint code, student ID or school email', 'name (full name or First L.)', 'note']]);
  names.getRange('A:A').setNumberFormat('@');   // keeps leading zeros in IDs
  if (!book.getSheetByName('progress')) book.insertSheet('progress').getRange(1, 1, 1, 3).setValues([['profile_id|game', 'saved career json', 'updated']]);
  var rec = book.getSheetByName('recover');
  if (!rec) book.insertSheet('recover').getRange(1, 1, 1, 4).setValues([['school email', 'game (e.g. hoop_buds_street)', 'matches to add', 'done (filled in by recoverFromSheet)']]);
  var ppl = book.getSheetByName('people');
  if (ppl && !ppl.getRange(1, 4).getValue()) ppl.getRange(1, 4).setValue('name the student typed');
  secret_('PID_SALT');
  secret_('TOKEN_KEY');
  CacheService.getScriptCache().remove('names_v2');
  Logger.log('Sheet: https://docs.google.com/spreadsheets/d/' + props.getProperty('SHEET_ID'));
}

// Recovery: fill rows in the "recover" tab (email, game, matches to add), then run this.
// Each row is applied once and marked done.
function recoverFromSheet() {
  ownerOnly_();
  var sh = sheet_('recover'), n = sh.getLastRow() - 1;
  if (n < 1) return Logger.log('Nothing to recover.');
  for (var i = 0; i < n; i++) {
    var rowNo = i + 2;
    withLock_(function () {
      // Re-read the row inside the lock, and record a recovery id in the profile in the
      // same write, so a second run (or a run cut off half way) never adds twice.
      var r = sh.getRange(rowNo, 1, 1, 4).getValues()[0];
      var email = String(r[0] || '').trim().toLowerCase(), game = String(r[1] || '').trim(), add = Math.floor(Number(r[2]) || 0);
      if (!email || !GAMES[game] || add <= 0 || r[3]) return;
      var pid = pid_(email), recId = 'R' + rowNo + ':' + game + ':' + add;
      var prof = readProfile_(pid);
      prof.recovered = Array.isArray(prof.recovered) ? prof.recovered : [];
      if (prof.recovered.indexOf(recId) < 0) {
        var g = prof.games[game] || (prof.games[game] = { matches: 0, recent: [] });
        g.matches += add;
        prof.recovered.push(recId);
        writeProfile_(pid, prof);
        log_(pid, game, 'by-hand row ' + rowNo, '+' + add);
      }
      sh.getRange(rowNo, 4).setValue('added ' + add + ' on ' + new Date().toLocaleString());
    });
  }
}

// Look a student up (run from the editor after typing the email into the recover tab's A2).
function lookupStudent() {
  ownerOnly_();
  var email = String(sheet_('recover').getRange(2, 1).getValue() || '').trim().toLowerCase();
  if (!email) return Logger.log('Type the school email into the recover tab, cell A2.');
  var pid = pid_(email);
  Logger.log(pid + ' ' + JSON.stringify(readProfile_(pid)));
}
