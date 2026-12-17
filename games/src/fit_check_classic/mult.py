# makes the self-contained test copy that opens straight into multiplication facts (never for the site)
import sys
d=sys.argv[1]; src=open(d+'/fit_check.html').read()
q=open(d+'/questions.js').read(); sc=open(d+'/scorecode.js').read()
pre="<script>window.SpitzTopics={hidden:[],off:{},assign:[],suggest:{sets:[],note:''},bonus:0};\nif(!/[?&]set=/.test(location.search)) try{ history.replaceState(null,'',location.pathname+'?set=mult'); }catch(e){}</script>\n"
src=src.replace('<script src="questions.js"></script>', pre+'<script>'+q+'</script>',1).replace('<script src="scorecode.js"></script>','<script>'+sc+'</script>',1)
assert 'src="questions.js"' not in src
open(d+'/fit_check_mult.html','w').write(src); print('mult copy', len(src))

# 2026-10-24: the shared pieces (brand styles, F hint, music switch + engine, confetti, set name, the burger credit) now come from
# games/kit.js; this last step takes them out of what was just built (tools/kit_pass.py). Test copies get kit.js built in.
import sys as _sys; _sys.path.insert(0, '/mnt/project-files/games/tools'); from kit_pass import kit_files
kit_files([d+'/fit_check_mult.html'], None)
