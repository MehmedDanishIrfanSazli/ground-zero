# Turns public-domain map data into the images and the binary table the game loads.
import json,sys,numpy as np,struct
from PIL import Image,ImageDraw,ImageFilter
from scipy import ndimage as nd
Image.MAX_IMAGE_PIXELS=None
src,out=sys.argv[1],sys.argv[2]
img=src+'/node_modules/three-globe/example/img/'
def raster(polys,W,H,im=None,val=1,mode='L'):
    im=im or Image.new(mode,(W,H),0);d=ImageDraw.Draw(im)
    for poly in polys:
        for k,ring in enumerate(poly):
            p=[((x+180)/360*W,(90-y)/180*H) for x,y in ring]
            if len(p)>2:d.polygon(p,fill=val if k==0 else 0)
    return im
W,H=8192,4096
land=np.array(raster(json.load(open(src+'/land.json')),W,H))>0
land[int(H*(90+86)/180):]=True
# Big lakes, with rivers opened away.
wat=(np.array(Image.open(img+'earth-water.png').convert('L').resize((3200,1600),Image.BICUBIC))>128)
wat=nd.binary_opening(wat,iterations=5)
lake=np.array(Image.fromarray((wat*255).astype('uint8')).resize((W,H),Image.BICUBIC))>128
land&=~lake
land[int(H*(90+80)/180):]=True
sd=nd.distance_transform_edt(land)-nd.distance_transform_edt(~land)
sd=np.clip(sd*6+128,0,255).astype('uint8').reshape(2048,2,4096,2).mean((1,3))
Image.fromarray(sd.astype('uint8')).save(out+'/land.png',optimize=True)
Image.open(img+'earth-blue-marble.jpg').save(out+'/color.jpg',quality=82)
Image.open(img+'earth-topology.png').convert('L').filter(ImageFilter.GaussianBlur(.6)).save(out+'/elev.jpg',quality=90)
# Countries: id raster and label anchor.
cs=[c for c in json.load(open(src+'/ctry.json')) if c['p']]
w,h=1440,720
ras=Image.new('L',(w,h),0)
area=[]
for c in cs:
    a=np.array(raster(c['p'],w,h))>0
    lat=(np.arange(h)+.5)/h*np.pi;area.append(float((a*np.sin(lat)[:,None]).sum()))
order=sorted(range(len(cs)),key=lambda i:-area[i]);cs=[cs[i] for i in order][:254];area=[area[i] for i in order]
labels=[]
full={'United States of America':'United States','Dem. Rep. Congo':'DR Congo','Central African Rep.':'Central African Republic','Dominican Rep.':'Dominican Republic','W. Sahara':'Western Sahara','S. Sudan':'South Sudan','Bosnia and Herz.':'Bosnia and Herzegovina','Eq. Guinea':'Equatorial Guinea','Solomon Is.':'Solomon Islands','Falkland Is.':'Falkland Islands','N. Cyprus':'Northern Cyprus','S. Geo. and the Is.':'South Georgia','U.S. Virgin Is.':'US Virgin Islands','British Virgin Is.':'British Virgin Islands','Wallis and Futuna Is.':'Wallis and Futuna','Turks and Caicos Is.':'Turks and Caicos Islands','Indian Ocean Ter.':'Indian Ocean Territories','Heard I. and McDonald Is.':'Heard and McDonald Islands','St. Pierre and Miquelon':'Saint Pierre and Miquelon','Br. Indian Ocean Ter.':'British Indian Ocean Territory','Ashmore and Cartier Is.':'Ashmore and Cartier Islands','Pitcairn Is.':'Pitcairn Islands','Marshall Is.':'Marshall Islands','Cayman Is.':'Cayman Islands','Cook Is.':'Cook Islands','Faeroe Is.':'Faroe Islands','Fr. Polynesia':'French Polynesia','St. Vin. and Gren.':'Saint Vincent and the Grenadines','Antigua and Barb.':'Antigua and Barbuda','Fr. S. Antarctic Lands':'French Southern Lands','N. Mariana Is.':'Northern Mariana Islands','St. Kitts and Nevis':'Saint Kitts and Nevis','eSwatini':'Eswatini'}
for i,c in enumerate(cs):
    raster(c['p'],w,h,ras,i+1)
A=np.array(ras)
sin=np.sin((np.arange(h)+.5)/h*np.pi)
for i,c in enumerate(cs):
    m=A==i+1
    if m.any():
        # Deepest inland point, with longitude shrunk by latitude, pulled toward the middle of the mass.
        y0,y1=np.where(m.any(1))[0][[0,-1]];s=max(.15,sin[(y0+y1)//2])
        d=nd.distance_transform_edt(np.pad(m,1),sampling=(1,s))[1:-1,1:-1]
        lab,k=nd.label(m);big=lab==np.argmax(np.bincount(lab.ravel())[1:])+1
        cy,cx=nd.center_of_mass(big);yy,xx=np.mgrid[:h,:w]
        r=np.hypot((xx-cx)*s,yy-cy);q=np.where(big,d-r*.25,-1e9);y,x=np.unravel_index(q.argmax(),q.shape)
        lon,la=(x+.5)/w*360-180,90-(y+.5)/h*180
    else:
        pts=np.array(c['p'][0][0]);lon,la=pts[:,0].mean(),pts[:,1].mean()
        X,Y=int((lon+180)/360*w)%w,int((90-la)/180*h);A[Y,X]=i+1
    labels.append((la,lon,area[i],full.get(c['n'],c['n'])))
dist,(iy,ix)=nd.distance_transform_edt(A==0,return_indices=True)
A=np.where(dist<=5,A[iy,ix],0).astype('uint8')
runs=bytearray()
for row in A:
    e=np.flatnonzero(np.diff(row))+1;s=[0,*e];t=[*e,w]
    for a,b in zip(s,t):
        k=b-a
        while k>0: q=min(k,255);runs+=bytes([q,int(row[a])]);k-=q
cities=json.load(open(src+'/cities.json'))
o=bytearray(struct.pack('<4I',len(runs),len(labels),len(cities),0))+runs
while len(o)%4:o.append(0)
for la,lon,ar,n in labels:o+=struct.pack('<ffff',la,lon,ar,len(n))
for la,lon,p,_ in cities:o+=struct.pack('<fff',la,lon,p)
open(out+'/world.bin','wb').write(o)
json.dump([l[3] for l in labels],open(out+'/names.json','w'),ensure_ascii=False)
print(len(runs),len(labels),len(cities),len(o));print([l[3] for l in labels if '.' in l[3]]);print([(l[3],round(l[0]),round(l[1])) for l in labels[:25]])
