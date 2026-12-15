"""Builds arcade/knockout/questions_party.js: the live games/questions.js plus the party hook (window.SpitzQ.party).
   The Saturday School sets that used to be added here (dr 'Open & closed ends' + 'Graphs that stop', sys 'Standard form first' +
   'Write the system', and the 'fb' Find b set) moved into games/questions.js on 2026-12-05, so the whole site has them.
   Run: python3 arcade/knockout/src/build_questions.py   (from the repo root)"""
import pathlib
root = pathlib.Path(__file__).resolve().parents[3]
src = (root/'games/questions.js').read_text()
for need in ("'drEnds'", "'sysWrite'", 'function makeFindB('):
    assert need in src, need
src = src.replace("window.SpitzQ={", "window.SpitzQ={ party:{ light:light, dedupe:dedupe }, ", 1)
assert 'party:{ light' in src
# the room lives two folders down (arcade/knockout/), so the teacher settings are at ../../data/topics.json, not ../data/ (404 on every load; overnight check 12-14)
assert src.count("new URL('../data/topics.json',src)") == 1
src = src.replace("new URL('../data/topics.json',src)", "new URL('../../data/topics.json',src)")
src = '/* PARTY COPY, built by arcade/knockout/src/build_questions.py from games/questions.js. Do not edit; edit games/questions.js and rebuild. */\n' + src
(root/'arcade/knockout/questions_party.js').write_text(src)
print('ok', len(src))
