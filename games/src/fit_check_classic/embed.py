import sys,base64,re,glob
G='/tmp/claude-0/-home-claude-spitz-arcade/8c2da2f3-2daa-54a3-b196-97ef75523707/scratchpad/gf/ofl/'
src=open(sys.argv[1]).read()
def ff(name,path,w):
    b=base64.b64encode(open(glob.glob(G+path)[0],'rb').read()).decode()
    return "@font-face{font-family:'%s';font-weight:%s;font-display:block;src:url(data:font/ttf;base64,%s) format('truetype');}"%(name,w,b)
css='<style>'+ff('Paytone One','paytoneone/PaytoneOne-Regular.ttf','400')+ff('Lexend','lexend/Lexend*.ttf','100 900')+ff('Inter','inter/Inter[[]opsz*.ttf','100 900')+'</style>'
src=re.sub(r'<link href="https://fonts.googleapis.com[^>]*>',lambda m:css,src,1)
open(sys.argv[2],'w').write(src)
