import sys;from PIL import Image
o,*f=sys.argv[1:];c=2;w,h=Image.open(f[0]).size;k=800/w;w2,h2=800,int(h*k)
s=Image.new('RGB',(w2*c,h2*((len(f)+c-1)//c)))
for i,n in enumerate(f):s.paste(Image.open(n).convert('RGB').resize((w2,h2)),((i%c)*w2,(i//c)*h2))
s.save(o)
