/* Does a student get the same question again too soon? Draws from every question set without a browser, the whole set and then one topic at a time,
   with a third of the answers wrong.   node tools/qa/question_repeats_test.js [question file ...]   (exit code 1 when a rule is broken)
   "The same" is what a student would call it: the same words, picture and right answer, whatever the wrong answers are. For facts the two numbers count,
   so 7 × 8 and 8 × 7 are the same. The numbers are seeded, so a file gives the same result every time. */
const vm = require('vm'), fs = require('fs'), path = require('path');
const ROOT = path.join(__dirname, '../..'), files = process.argv.slice(2);
if (!files.length) files.push(path.join(ROOT, 'games/questions.js'), path.join(ROOT, 'arcade/knockout/questions_party.js'));
let bad = 0;
const say = (ok, what) => { if (!ok) bad++; console.log((ok ? 'PASS ' : 'FAIL ') + what); };

for (const file of files) {
  let seed = 20261225; const M = Object.create(Math);
  M.random = () => { seed = seed + 0x6D2B79F5 | 0; let t = Math.imul(seed ^ seed >>> 15, 1 | seed); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
  const page = { Math: M, console, location: { search: '', pathname: '/', hash: '', href: 'http://localhost/' }, history: { state: null, replaceState() {} }, document: { createElement: () => ({}), head: { appendChild() {} } } };
  page.window = page; vm.runInContext(fs.readFileSync(file, 'utf8'), vm.createContext(page));
  const Q = page.SpitzQ, game = (id, topic) => { page.location.search = '?set=' + id + (topic ? '&topics=' + topic : ''); return Q.forGame('qa'); };
  const right = q => { const c = q.choices.find(c => c.ok); return c.key || c.html; };
  const same = (set, q) => set.whole ? Math.min(q.data.a, q.data.b) + 'x' + Math.max(q.data.a, q.data.b) : q.prompt + '|' + (q.visual || '') + '|' + right(q);
  const count = { whole: { n: 0, row: 0, near: 0, ex: '' }, topic: { n: 0, row: 0, near: 0, ex: '' } };
  let missed = 0, back = 0;

  for (const id of Object.keys(Q.sets)) {
    const set = Q.sets[id];
    for (const topic of [''].concat(set.whole ? [] : set.topics.map(t => t[0]))) for (let run = 0; run < (topic ? 10 : 40); run++) {
      const g = game(id, topic), last = [], c = count[topic ? 'topic' : 'whole'];
      for (let i = 0; i < 25; i++) {
        const q = g.next(), me = same(set, q); c.n++;
        if (last[0] === me) { c.row++; c.ex = c.ex || id + (topic ? '/' + topic : '') + ', ' + q.prompt.replace(/<[^>]*>/g, ''); }
        if (last.includes(me)) c.near++;
        last.unshift(me); last.length = Math.min(last.length, 3);
        if (M.random() < 0.35) Q.missed(q);
      }
    }
    /* only the third question is ever missed, every time it comes: it has to come back twice, the first time 4 to 9 questions later */
    for (let run = 0; run < 10; run++) {
      const g = game(id), all = q => q.prompt + (q.visual || '') + q.choices.map(c => c.html).sort().join('|'); let mine = '', at = [];
      for (let i = 0; i < 30; i++) { const q = g.next(); if (i === 2) mine = all(q); else if (i < 2 || all(q) !== mine) continue; at.push(i); Q.missed(q); }
      missed++; if (at.length >= 3 && at[1] >= 6 && at[1] <= 11) back++;
    }
  }
  console.log(path.relative(ROOT, path.resolve(file)));
  const { whole: w, topic: t } = count;
  say(w.near === 0, 'whole sets: at least three other questions come before the same one again (' + w.near + ' too soon in ' + w.n + ', ' + w.row + ' of them twice in a row' + (w.ex ? ', such as ' + w.ex : '') + ')');
  say(t.row < t.n / 1000, 'links with one topic: hardly ever twice in a row (' + t.row + ' in ' + t.n + (t.ex ? ', such as ' + t.ex : '') + ')');
  say(back === missed, 'a missed question comes back twice, the first time 4 to 9 questions later (' + back + ' of ' + missed + ')');
}
process.exitCode = bad ? 1 : 0;
