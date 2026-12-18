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
 *   4. Copy the /exec URL and send it to the Claude thread (or add ?api=<url> to the test page).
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
var KEEP_MATCH_IDS = 60;             // per game, for duplicate checks
var ALLOW_SELF_RESET = true;         // proof of concept only: "start over" button on the test page
var GAMES = { poc: 1, hoop_buds_street: 1 };   // games allowed to record matches
// Names (student emails are ID numbers, so Google can't say who they are):
//   'roster+type' = Kody's Names tab first; a student not on it types First L. once.
//   'type'        = every student types First L. once (Names tab still overrides).
//   'roster'      = Names tab only.
var NAME_MODE = 'roster+type';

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
      var nm = displayName_(who.email, readProfile_(pid));
      msg.ok = true;
      msg.pid = pid;
      msg.hint = nm.name || hint_(who.email);
      msg.needName = nm.canType;
    }
  } catch (err) {
    msg.reason = 'SERVER: ' + String(err && err.message || err).replace(/[<>&]/g, '').slice(0, 120);
  }
  var html = '<!DOCTYPE html><html><head><meta charset="utf-8"></head>' +
    '<body style="font:16px Arial;background:#14121f;color:#fff;padding:24px;text-align:center">' +
    '<p>' + (msg.ok ? 'Signed in. Keep this small window open while you play.' : 'Not signed in with a school account (' + (msg.reason || '?') + ').') + '</p>' +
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
function api(req) {
  try {
    var who = who_();
    if (!who.email || !who.school) return { ok: false, reason: 'NOSIGNIN' };
    return route_(pid_(who.email), req || {}, who.email);
  } catch (err) {
    return { ok: false, reason: String(err && err.message || err).slice(0, 80) };
  }
}

function route_(pid, req, email) {
  if (req.op === 'read') {
    var prof = readProfile_(pid), nm = displayName_(email, prof);
    return { ok: true, profile: prof, name: nm.name, needName: nm.canType };
  }
  if (req.op === 'setName') return setName_(pid, email, req.name);
  if (req.op === 'startMatch') {
    var g = String(req.game || '');
    if (!GAMES[g]) return { ok: false, reason: 'BADGAME' };
    return { ok: true, ticket: sign_({ p: pid, g: g, m: Utilities.getUuid(), t: Date.now() }) };
  }
  if (req.op === 'finishMatch') return finishMatch_(pid, req.ticket);
  if (req.op === 'resetMe' && ALLOW_SELF_RESET) return withLock_(function () {
    writeProfile_(pid, blankProfile_());
    return { ok: true, profile: readProfile_(pid) };
  });
  return { ok: false, reason: 'BADOP' };
}

// One finished match = one credit, once. Checks, in order: the ticket was made for this
// student, it is not too old, the match lasted long enough, this match id was not counted,
// and the last counted match in this game was at least one match-length ago (so ten
// tickets opened in ten tabs can't all pay out together).
function finishMatch_(pid, ticket) {
  var t = verify_(ticket);
  if (!t || t.p !== pid || !GAMES[t.g]) return { ok: false, reason: 'BADTICKET' };
  var now = Date.now(), min = (MIN_MATCH_SECONDS[t.g] || DEFAULT_MIN_MATCH_SECONDS) * 1000;
  if (now - t.t > TICKET_MAX_HOURS * 3600e3) return { ok: false, reason: 'OLDTICKET' };
  if (now - t.t < min) return { ok: false, reason: 'TOOSHORT' };
  return withLock_(function () {
    var prof = readProfile_(pid);
    var g = prof.games[t.g] || (prof.games[t.g] = { matches: 0, ids: [], last: 0 });
    if (g.ids.indexOf(t.m) >= 0) return { ok: true, counted: false, reason: 'ALREADY', profile: prof };
    if (now - g.last < min) return { ok: true, counted: false, reason: 'TOOSOON', profile: prof };
    g.matches += 1;
    g.last = now;
    g.ids.push(t.m);
    if (g.ids.length > KEEP_MATCH_IDS) g.ids = g.ids.slice(-KEEP_MATCH_IDS);
    writeProfile_(pid, prof);
    log_(pid, t.g, t.m, 'counted');
    return { ok: true, counted: true, profile: prof };
  });
}

// ---- profile record -------------------------------------------------------------------
// Shape (v1). Built so later arcade-wide pieces slot in without a migration:
//   games.<catalog id>  : { matches, ids[], last }   per-game progress the server can count
//   unlocks.<game>      : [item ids]                 for unlocks that aren't a match ladder
//   locker              : { owned: [ids], equipped: { slot: id } }   (not built yet)
//   collection          : { <set>: [ids] }                           (not built yet)
// Item ids are versioned strings like "hbs.char.viper" so a game can ignore ones it doesn't know.
function blankProfile_() {
  return { v: 1, games: {}, unlocks: {}, locker: { owned: [], equipped: {} }, collection: {}, created: Date.now(), updated: Date.now() };
}

function readProfile_(pid) {
  var row = findRow_('profiles', pid);
  if (!row) return blankProfile_();
  try { return JSON.parse(sheet_('profiles').getRange(row, 2).getValue()) || blankProfile_(); }
  catch (e) { return blankProfile_(); }
}

function writeProfile_(pid, prof) {
  prof.updated = Date.now();
  var sh = sheet_('profiles'), row = findRow_('profiles', pid), json = JSON.stringify(prof);
  if (row) sh.getRange(row, 2, 1, 2).setValues([[json, new Date()]]);
  else { sh.appendRow([pid, json, new Date()]); CacheService.getScriptCache().remove('row_profiles_' + pid); }
}

// ---- names -----------------------------------------------------------------------------
// Kody's Names tab: column A = Checkpoint Student Code, school email, or the part before the @,
// column B = the name to show ("Jane D."). It always wins over a typed name.
function rosterNames_() {
  var c = CacheService.getScriptCache(), hit = c.get('names_v1');
  if (hit) return JSON.parse(hit);
  var map = {}, sh = sheet_('names');
  if (sh && sh.getLastRow() > 1) sh.getRange(2, 1, sh.getLastRow() - 1, 2).getValues().forEach(function (r) {
    var k = String(r[0] || '').trim().toLowerCase(), v = cleanName_(r[1]);
    if (k && v) map[k] = v;
  });
  try { c.put('names_v1', JSON.stringify(map), 300); } catch (e) {}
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

// "jane d", "Jane D.", "JANE DOE" -> "Jane D." (letters, spaces, ' and - only; first name up to 14).
function cleanName_(raw) {
  var t = String(raw || '').replace(/[^A-Za-z' -]/g, ' ').replace(/\s+/g, ' ').trim();
  var m = t.match(/^([A-Za-z][A-Za-z'-]{0,13})(?: ([A-Za-z]))?/);
  if (!m) return '';
  var first = m[1].charAt(0).toUpperCase() + m[1].slice(1).toLowerCase();
  return m[2] ? first + ' ' + m[2].toUpperCase() + '.' : first;
}

// A student may set their own name once, only when Kody's tab has none for them.
// Kody fixes a name by adding the student to the Names tab.
function setName_(pid, email, raw) {
  var nm = cleanName_(raw);
  if (!/ [A-Z]\.$/.test(nm)) return { ok: false, reason: 'NAMEFORMAT' };
  return withLock_(function () {
    var prof = readProfile_(pid), cur = displayName_(email, prof);
    if (!cur.canType) return { ok: false, reason: 'NAMESET', name: cur.name };
    prof.name = nm;
    prof.nameBy = 'student';
    writeProfile_(pid, prof);
    var row = findRow_('people', pid);
    if (row) sheet_('people').getRange(row, 4).setValue(nm);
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

// Profile id = keyed hash of the email. Stable for the same student on any device,
// unreadable without the script's secret, and never the email itself.
function pid_(email) {
  var raw = Utilities.computeHmacSha256Signature(email, secret_('PID_SALT'));
  return 'p' + Utilities.base64EncodeWebSafe(raw).replace(/=+$/, '').slice(0, 20);
}

// What the student sees on their own screen. Never the email.
function hint_(email) {
  var local = email.split('@')[0];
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

// ---- signed match tickets --------------------------------------------------------------------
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
    var obj = JSON.parse(Utilities.newBlob(Utilities.base64DecodeWebSafe(pad)).getDataAsString());
    if (obj.e && Date.now() > obj.e) return null;
    return obj;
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

function findRow_(tab, pid) {
  var c = CacheService.getScriptCache(), key = 'row_' + tab + '_' + pid, hit = c.get(key);
  if (hit) return Number(hit);
  var cell = sheet_(tab).getRange('A:A').createTextFinder(pid).matchEntireCell(true).findNext();
  if (!cell) return 0;
  c.put(key, String(cell.getRow()), 21600);
  return cell.getRow();
}

function log_(pid, game, matchId, result) {
  sheet_('grants').appendRow([new Date(), pid, game, matchId, result]);
}

function withLock_(fn) {
  var lock = LockService.getScriptLock();
  lock.waitLock(15000);
  try { return fn(); } finally { lock.releaseLock(); }
}

// ---- run from the editor ----------------------------------------------------------------
// Creates the profile Sheet (in your Drive, separate from Checkpoint) and the secrets.
function setup() {
  var props = PropertiesService.getScriptProperties();
  if (!props.getProperty('SHEET_ID')) {
    var ss = SpreadsheetApp.create('Spitz Arcade Profiles (not Checkpoint)');
    ss.getSheets()[0].setName('profiles').appendRow(['profile_id', 'profile_json', 'updated']);
    ss.insertSheet('people').appendRow(['profile_id', 'school_email (private, recovery only)', 'first_seen']);
    ss.insertSheet('grants').appendRow(['time', 'profile_id', 'game', 'match_id', 'result']);
    props.setProperty('SHEET_ID', ss.getId());
  }
  var book = SpreadsheetApp.openById(props.getProperty('SHEET_ID'));
  if (!book.getSheetByName('names')) book.insertSheet('names').appendRow(['student ID or school email', 'name to show (First L.)', 'note']);
  var ppl = book.getSheetByName('people');
  if (ppl && !ppl.getRange(1, 4).getValue()) ppl.getRange(1, 4).setValue('name the student typed');
  secret_('PID_SALT');
  secret_('TOKEN_KEY');
  Logger.log('Sheet: https://docs.google.com/spreadsheets/d/' + props.getProperty('SHEET_ID'));
  Logger.log('School check: anyone the deployment lets in (set DOMAINS to narrow it).');
}

// Recovery by hand: look a student up by school email, then give back credit if needed.
function lookupStudent(email) {
  var pid = pid_(String(email).trim().toLowerCase());
  Logger.log(pid + ' ' + JSON.stringify(readProfile_(pid)));
}

function addMatchesByHand(email, game, count) {
  var pid = pid_(String(email).trim().toLowerCase());
  withLock_(function () {
    var prof = readProfile_(pid);
    var g = prof.games[game] || (prof.games[game] = { matches: 0, ids: [], last: 0 });
    g.matches += Number(count) || 0;
    writeProfile_(pid, prof);
    log_(pid, game, 'by-hand', '+' + count);
  });
  lookupStudent(email);
}
