/* Playtest Loop P3: the AI review step. brief() turns a playtest.json report into the openai_worker brief
   (studio/playtest/review_prompt.md); check() reads the reviewer's answer and refuses anything outside the fixed format,
   so an answer that skips a question, cites a picture it was not shown or mixes up the build is never shown as findings.
   Measurements stay facts; every line here is an AI opinion. No review is requested for a run that did not complete. */
const fs = require('fs'), path = require('path');

const FORMAT = 'spitz-playtest-review/1';
const MAX_SHOTS = 4;            // the openai_worker shows the model only the 4 newest pictures on a task
const MAX_EXTRA = 5;
const VERDICTS = ['ok', 'concern', 'cannot_tell'], SEVERITIES = ['none', 'low', 'medium', 'high'], CONFIDENCE = ['low', 'medium', 'high'];
const TEMPLATE = path.join(__dirname, '..', '..', '..', 'studio', 'playtest', 'review_prompt.md');

function template(file = TEMPLATE) {
  const src = fs.readFileSync(file, 'utf8');
  const fm = src.match(/^---\n([\s\S]*?)\n---\n/), ver = fm && (fm[1].match(/^review_format:[ \t]*(\S+)[ \t]*$/m) || [])[1];
  if (ver !== FORMAT) throw new Error(`${path.basename(file)} says review_format ${ver || '(none)'}, this checker reads ${FORMAT}`);
  const i = src.indexOf('\n----\n');
  if (i < 0) throw new Error(`${path.basename(file)} has no ---- line before the prompt`);
  return src.slice(i + 6);
}

const short = (s, n) => String(s || '').slice(0, n);
/* one line, no template braces: labels and Kody's focus are data and must not add prompt lines or placeholders.
   Tokens become a space, never '': deleting could join '>>{{>' into '>>>'. */
const oneLine = (s, n) => String(s || '').replace(/[\u0000-\u001f\u007f-\u009f\u2028\u2029]+/g, ' ').replace(/\{\{|\}\}|<<<|>>>/g, ' ').replace(/\s+/g, ' ').trim().slice(0, n);
/* a sentence: at least 3 letters or digits, so "..." is not an answer */
const isSentence = s => (String(s).match(/[\p{L}\p{N}]/gu) || []).length >= 3;
/* the report must name a full build before a brief or a BUILD line is trusted */
function buildIds(report) {
  if (typeof report.commit_sha !== 'string' || !/^[0-9a-f]{40}$/.test(report.commit_sha)) throw new Error('the report has no full commit sha (40 hex)');
  if (typeof report.build_sha256 !== 'string' || !/^[0-9a-f]{64}$/.test(report.build_sha256)) throw new Error('the report has no full build sha256 (64 hex)');
  return `BUILD ${report.commit_sha.slice(0, 7)} ${report.build_sha256.slice(0, 12)}`;
}

/* report = playtest.json; shots = [{asset_id, label}] already dropped on the review task (at most 4);
   opts = {task: playtest task id, focus: Kody's words or ''}. Throws when a review must not be requested. */
function brief(report, shots, opts = {}) {
  if (!report || report.schema !== 'spitz-playtest/1') throw new Error('not a playtest.json report (schema spitz-playtest/1)');
  if (report.status !== 'completed' || report.outcome === 'did_not_run')
    throw new Error(`the run did not complete (${report.status}${report.detail ? ': ' + report.detail : ''}), so no AI review is requested`);
  const qs = Array.isArray(report.review_questions) ? report.review_questions : [];
  if (!qs.length) throw new Error('the profiles have no (review) questions');
  buildIds(report);
  if (!Array.isArray(shots) || !shots.length) throw new Error('no screenshots: drop at least one on the review task first');
  if (shots.length > MAX_SHOTS) throw new Error(`at most ${MAX_SHOTS} screenshots (the reviewer only sees the ${MAX_SHOTS} newest pictures on a task)`);
  const ids = shots.map(s => s && s.asset_id);
  if (ids.some(id => typeof id !== 'string' || !/^[A-Za-z0-9-]{4,64}$/.test(id) || id.toLowerCase() === 'none')) throw new Error('every screenshot needs a Sprite Drop asset_id');
  if (new Set(ids).size !== ids.length) throw new Error('a screenshot is listed twice');
  const n = s => report.checks.filter(c => c.status === s).length;
  const headline = `${report.outcome}: ${n('pass')} pass, ${n('fail')} fail, ${n('flaky')} flaky, ${n('not_run')} not run, ${n('unsupported')} unsupported, ${n('errored')} errored`;
  const notable = report.checks.filter(c => c.status !== 'pass').slice(0, 25)
    .map(c => `- ${c.id}: ${c.status}${c.detail ? ' (' + String(c.detail).replace(/\s+/g, ' ').slice(0, 160) + ')' : ''}`);
  const vals = {
    GAME: report.game, NAME: report.name || report.game, COMMIT: report.commit_sha, BUILD: report.build_sha256, BUILD_PATH: report.build_path,
    PROFILE: report.profile_version, HEADLINE: headline, MEASURED: notable.length ? notable.join('\n') : '- every measured check passed',
    ASSETS: shots.map(s => `- ${s.asset_id}${oneLine(s.label, 120) ? ': ' + oneLine(s.label, 120) : ''}`).join('\n'),
    QUESTIONS: qs.map(q => `- ${q.id}: ${q.text}`).join('\n'),
    QUESTION_LINES: qs.map(q => `Q ${q.id} | ... | ... | ... | ... | ...`).join('\n'),
    PLAYTEST_TASK: opts.task || '(not given)', FOCUS: oneLine(opts.focus, 600) ? '<<< ' + oneLine(opts.focus, 600) + ' >>>' : 'none given, review everything',
    COMMIT_SHORT: short(report.commit_sha, 7), BUILD_SHORT: short(report.build_sha256, 12),
  };
  const unknown = new Set();   // checked on the template itself, never on inserted values (focus text may mention {{GAME}})
  const out = template(opts.template).replace(/\{\{([A-Z_]+)\}\}/g, (m, k) => (k in vals ? String(vals[k]) : (unknown.add(m), m)));
  if (unknown.size) throw new Error('review_prompt.md has unknown placeholders: ' + [...unknown].join(', '));
  return out;
}

/* answer = the reviewer's text; report = the same playtest.json; shots = the same list given to brief().
   Returns {ok, problems[], findings[]} where a finding is {fingerprint, question, verdict, severity, confidence, evidence, note}.
   ok is false on ANY problem: a half-valid answer is not shown as findings. */
function check(answer, report, shots) {
  const problems = [], findings = [];
  const lines = String(answer || '').replace(/\r/g, '').split('\n').map(l => l.trim()).filter(Boolean);
  const qs = (report.review_questions || []).map(q => q.id), seen = new Set(), assets = new Set((shots || []).map(s => s.asset_id));
  if (lines[0] !== 'REVIEW ' + FORMAT) problems.push(`first line must be "REVIEW ${FORMAT}"`);
  let want = null; try { want = buildIds(report); } catch (e) { problems.push(e.message); }
  if (want && lines[1] !== want) problems.push(`second line must be "${want}" (the build that was played)`);
  const end = lines.indexOf('END');
  if (end < 0) problems.push('no END line');
  else if (end !== lines.length - 1) problems.push('text after END');
  let extra = 0;
  for (const [i, l] of lines.slice(2, end < 0 ? lines.length : end).entries()) {
    // the sentence is the last part and may itself contain "|": split off at most 5 (Q) or 4 (F) fields before it
    const at = `line ${i + 3}`, cut = (k) => { const a = l.split('|'); return a.length > k ? [...a.slice(0, k), a.slice(k).join('|')].map(s => s.trim()) : a.map(s => s.trim()); };
    const parts = cut(/^F /.test(l) ? 4 : 5);
    const ev = (v, verdict) => {
      if (v === 'none') { if (verdict === 'concern') problems.push(`${at}: a concern must cite a screenshot`); return null; }
      if (!assets.has(v)) { problems.push(`${at}: "${v}" is not one of the screenshots it was shown`); return null; }
      return v;
    };
    if (/^Q /.test(l)) {
      if (parts.length !== 6) { problems.push(`${at}: a Q line has 6 parts separated by |`); continue; }
      const id = parts[0].slice(2).trim(), [verdict, severity, confidence, evid, note] = parts.slice(1);
      if (!qs.includes(id)) { problems.push(`${at}: "${id}" is not one of the questions`); continue; }
      if (seen.has(id)) { problems.push(`${at}: ${id} answered twice`); continue; }
      seen.add(id);
      if (!VERDICTS.includes(verdict)) problems.push(`${at}: verdict must be ${VERDICTS.join(', ')}`);
      if (!SEVERITIES.includes(severity)) problems.push(`${at}: severity must be ${SEVERITIES.join(', ')}`);
      if (!CONFIDENCE.includes(confidence)) problems.push(`${at}: confidence must be ${CONFIDENCE.join(', ')}`);
      if (verdict === 'concern' && severity === 'none') problems.push(`${at}: a concern needs a severity of low, medium or high`);
      if (verdict !== 'concern' && SEVERITIES.includes(severity) && severity !== 'none') problems.push(`${at}: ${verdict} takes severity none`);
      if (!isSentence(note)) problems.push(`${at}: the sentence is missing`);
      findings.push({ fingerprint: id, question: id, verdict, severity, confidence, evidence: ev(evid, verdict), note: note.slice(0, 400) });
    } else if (/^F /.test(l)) {
      if (parts.length !== 5) { problems.push(`${at}: an F line has 5 parts separated by |`); continue; }
      const slug = parts[0].slice(2).trim(), [severity, confidence, evid, note] = parts.slice(1);
      if (++extra > MAX_EXTRA) { problems.push(`${at}: at most ${MAX_EXTRA} extra findings`); continue; }
      if (!/^[a-z0-9]+(-[a-z0-9]+){0,7}$/.test(slug)) problems.push(`${at}: the slug must be lowercase words joined by dashes`);
      if (!['low', 'medium', 'high'].includes(severity)) problems.push(`${at}: severity must be low, medium or high`);
      if (!CONFIDENCE.includes(confidence)) problems.push(`${at}: confidence must be ${CONFIDENCE.join(', ')}`);
      if (!isSentence(note)) problems.push(`${at}: the sentence is missing`);
      const fp = 'ai:' + slug;
      if (findings.some(f => f.fingerprint === fp)) problems.push(`${at}: ${fp} listed twice`);
      findings.push({ fingerprint: fp, question: null, verdict: 'concern', severity, confidence, evidence: ev(evid, 'concern'), note: note.slice(0, 400) });
    } else problems.push(`${at}: every line between BUILD and END starts with "Q " or "F "`);
  }
  for (const q of qs) if (!seen.has(q)) problems.push(`question ${q} was not answered`);
  return { ok: problems.length === 0, problems, findings: problems.length ? [] : findings };
}

module.exports = { FORMAT, MAX_SHOTS, MAX_EXTRA, template, brief, check };
