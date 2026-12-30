# City lights for the night side: the satellite picture plus a glow for each city by population.
import json,sys,numpy as np
from PIL import Image
from scipy import ndimage as nd
src,out=sys.argv[1],sys.argv[2];W,H=4096,2048
n=np.array(Image.open(src+'/node_modules/three-globe/example/img/earth-night.jpg').convert('RGB')).astype(float)
g=np.clip((n[...,0]-n[...,2]*.42-14)*3,0,255)
s=np.zeros((H,W))
for la,lo,p,_ in json.load(open(src+'/cities.json')):
    s[min(H-1,int((90-la)/180*H)),int((lo+180)/360*W)%W]+=(p/1e5)**.62
s=nd.gaussian_filter(s,.7)*330+nd.gaussian_filter(s,3)*420
Image.fromarray(np.clip(np.maximum(g*.8,s),0,255).astype('uint8')).save(out+'/night.jpg',quality=78)
