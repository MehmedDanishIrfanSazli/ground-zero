# Packs the program, map pictures and sounds into one HTML file.
import base64,json
b=lambda p:base64.b64encode(open(p,'rb').read()).decode()
h=open('page.html').read()
h=h.replace('@@WASM@@',b('groundzero.wasm')).replace('@@WORLD@@',b('data/world.bin')).replace('@@NAMES@@',json.dumps(json.load(open('data/names.json')),ensure_ascii=False))
for k,m in(('color.jpg','jpeg'),('land.png','png'),('elev.jpg','jpeg'),('night.jpg','jpeg')):
    h=h.replace('@@'+k+'@@','data:image/%s;base64,%s'%(m,b('data/'+k)))
for k in('blast','shock','fall','click'): h=h.replace('@@'+k+'@@',b('data/'+k+'.mp3'))
open('groundzero.html','w').write(h);print('html',len(h))
