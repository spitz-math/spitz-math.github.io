#!/usr/bin/env node
/* Playtest Loop review step (studio/playbook.md "Playtest tasks"). lib/playtest_review.js does the work.
     node tools/qa/playtest_review.js brief qa-out/<game>/playtest.json --shots '<json>' --task <playtest task id> [--focus-file <file>]
         prints the openai_worker brief. --shots = [{"asset_id":"...","label":"start screen"}, ...] (1 to 4), inline JSON or a file. Kody's focus goes in a file
         (--focus-file) so his words never pass through a shell; --focus "<text>" is for hand use.
         Exit 2 (and no brief) when the run did not complete: no AI review for a run that did not finish.
     node tools/qa/playtest_review.js check <answer.txt> qa-out/<game>/playtest.json --shots '<same json>'
         prints {ok, problems, findings}. Exit 0 only when the answer is fully in the format; 1 otherwise (show nothing to Kody). */
const fs = require('fs');
const R = require('./lib/playtest_review');
const argv = process.argv.slice(2), cmd = argv[0];
const flag = k => { const i = argv.indexOf(k); return i >= 0 ? argv[i + 1] : null; };
const json = (v, what) => { if (!v) throw new Error(`${what} is missing`); try { return JSON.parse(fs.existsSync(v) ? fs.readFileSync(v, 'utf8') : v); } catch (e) { throw new Error(`${what} is not JSON: ${e.message}`); } };
try {
  if (cmd === 'brief') {
    const rep = json(argv[1], 'the playtest.json path');
    process.stdout.write(R.brief(rep, json(flag('--shots'), '--shots'), { task: flag('--task'), focus: flag('--focus-file') ? fs.readFileSync(flag('--focus-file'), 'utf8') : (flag('--focus') || '') }));
  } else if (cmd === 'check') {
    if (!argv[1] || !fs.existsSync(argv[1])) throw new Error('the answer file is missing');
    const res = R.check(fs.readFileSync(argv[1], 'utf8'), json(argv[2], 'the playtest.json path'), json(flag('--shots'), '--shots'));
    console.log(JSON.stringify(res, null, 1));
    process.exit(res.ok ? 0 : 1);
  } else { console.error('usage: playtest_review.js brief <playtest.json> --shots <json> --task <id> [--focus <text>] | check <answer.txt> <playtest.json> --shots <json>'); process.exit(2); }
} catch (e) { console.error('playtest review: ' + e.message); process.exit(2); }
