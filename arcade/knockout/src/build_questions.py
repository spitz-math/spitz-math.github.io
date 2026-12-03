"""Builds arcade/knockout/questions_party.js: the live games/questions.js plus the Saturday School additions (party only, not the shared file).
   dr gets 'Open & closed ends' and 'Graphs that stop'; sys gets 'Standard form first' and 'Write the system'; a new 'fb' (Find b) set.
   Run: python3 arcade/knockout/src/build_questions.py   (from the repo root)"""
import re, pathlib
root = pathlib.Path(__file__).resolve().parents[3]
src = (root/'games/questions.js').read_text()
here = pathlib.Path(__file__).parent
dr, sy, fb = [(here/n).read_text() for n in ('dr_add.js', 'sys_add.js', 'fb_add.js')]

def insert_after_gen(text, fname, add):
    i = text.index('function '+fname+'(')
    j = text.index('\n  };\n  function build(type)', i)
    return text[:j+5] + add.rstrip('\n') + '\n' + text[j+5:]

src = insert_after_gen(src, 'makeDomRng', dr)
src = insert_after_gen(src, 'makeSys', sy)
src = src.replace("\nvar SETS={", '\n' + fb.rstrip('\n') + '\n\nvar SETS={', 1)
a = "['story','Word problems',['drStory']]] },"
assert a in src
src = src.replace(a, "['story','Word problems',['drStory']],['ends','Open & closed ends',['drEnds'],2],['stop','Graphs that stop',['drStop'],2]] },")
b = "['eq','Solutions from equations',['sysEq']]] }"
assert b in src
src = src.replace(b, "['eq','Solutions from equations',['sysEq']],['std','Standard form first',['sysStd'],2],['write','Write the system',['sysWrite'],2]] },\n  fb:{ name:'Find b', make:makeFindB, topics:[['point','Slope and a point',['fbPoint']],['table','From a table',['fbTable']],['par','Parallel through a point',['fbPar']],['perp','Perpendicular through a point',['fbPerp']]] }", 1)
src = src.replace("window.SpitzQ={", "window.SpitzQ={ party:{ light:light, dedupe:dedupe }, ", 1)
assert 'party:{ light' in src
src = '/* PARTY COPY, built by arcade/knockout/src/build_questions.py from games/questions.js. Do not edit; edit arcade/knockout/src/*.js and rebuild. */\n' + src
(root/'arcade/knockout/questions_party.js').write_text(src)
print('ok', len(src))
