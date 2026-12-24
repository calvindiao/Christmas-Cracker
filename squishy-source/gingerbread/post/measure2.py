import sys,numpy as np
from PIL import Image
from scipy import ndimage as ndi
from skimage import color
# thin-highlight stats: bright, low-saturation ridges vs their surroundings, relative to object width
def stats(f,box,objw):
    im=np.asarray(Image.open(f).convert('RGB').crop(box));L=color.rgb2lab(im)[...,0]
    k=objw/450; d=L-ndi.median_filter(L[::1,::1],size=int(max(3,round(25*k))))
    m=d>9; l,n=ndi.label(m); a=ndi.sum(m,l,range(1,n+1)) if n else np.zeros(1); m2=m
    dt=ndi.distance_transform_edt(m); from skimage.morphology import skeletonize; sk=skeletonize(m); w=2*dt[sk]/k
    print(f"{f.split('/')[-1]:14s} glint area {100*m.mean():.2f}%  width med {np.median(w):.2f} p90 {np.percentile(w,90):.2f} (px at 450 wide)  peak L p99.5 {np.percentile(L,99.5):.0f} contrast p99 {np.percentile(d,99):.0f}  L std {L.std():.1f}")
r='ref/'
for f,b in(('f3.2.png',(100,120,570,330)),('f4.7.png',(80,60,480,520)),('f5.8.png',(60,40,480,520)),('f6.5.png',(120,40,560,560))): stats(r+f,b,450)
T=sys.argv[1]
for f in('rest','press','two','side'):
    try: stats(f'shots/{T}-{f}.jpg',(270,420,720,950) if Image.open(f'shots/{T}-{f}.jpg').width==900 else (330,513,880,1161),450 if Image.open(f'shots/{T}-{f}.jpg').width==900 else 550)
    except FileNotFoundError: pass
stats(f'shots/{T}-mid.jpg',(240,300,640,900),450)
