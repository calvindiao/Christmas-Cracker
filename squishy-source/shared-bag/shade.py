"""Shadow on the table shade.jpg (x -6..6, y -7.5..6.5, sRGB 128 = unchanged). Usage: python3 shade.py <body .npz (V vertices, or none)> <output>. Includes the shadows of charms and bag"""
import numpy as np,pickle,sys
from PIL import Image
from scipy import ndimage as ndi
TZ=-.84;n=.05;bx=np.arange(-6,6,n);by=np.arange(-7.5,6.5,n);BX,BY=np.meshgrid(bx,by);sh=BX.shape
def span(V):
    T=np.full(sh,-9.);B=np.full(sh,9.);i=np.clip(((V[:,1]+7.5)/n).round().astype(int),0,sh[0]-1);j=np.clip(((V[:,0]+6)/n).round().astype(int),0,sh[1]-1);np.maximum.at(T,(i,j),V[:,2]);np.minimum.at(B,(i,j),V[:,2]);return ndi.grey_closing(T,3),ndi.grey_opening(B,3)
sl=np.arange(-.78,1.05,.075);ma=np.zeros((len(sl),)+sh,np.float32)
if sys.argv[1]!='none': T,B=span(np.load(sys.argv[1])['V']);ma=np.stack([((T>z)&(B<=z+.03)) for z in sl]).astype(np.float32)
hm=np.zeros_like(ma)
for kd,mt,v,t,nm in pickle.load(open('hw.pkl','rb')):
    if mt=='thread':continue
    c=v[t].mean(1);k=np.clip(((c[:,2]+.78)/.075).astype(int),0,len(sl)-1);hm[k,((c[:,1]+7.5)/n+.5).astype(int),((c[:,0]+6)/n+.5).astype(int)]=1
hm=np.stack([ndi.binary_closing(h,iterations=1) for h in hm]).astype(np.float32);ma=np.maximum(ma,hm)
use=[k for k in range(len(sl)) if ma[k].any()]
def vis(dirs):
    o=np.zeros(sh,np.float32)
    for d in dirs:
        u=np.zeros(sh,np.float32)
        for k in use: h=sl[k]-TZ;u=np.maximum(u,ndi.shift(ma[k],(-d[1]/d[2]*h/n,-d[0]/d[2]*h/n),order=1,mode='constant'))
        o+=u
    return 1-o/len(dirs)
key=np.array([-6.,7.,13.5]);key/=np.linalg.norm(key);fib=lambda N:(np.arange(N)+.5)/N;u=np.cross(key,[0,1,0]);u/=np.linalg.norm(u);w=np.cross(key,u)
N=40;ph=np.arange(N)*2.39996;rr=np.sqrt(fib(N))*.17;kv=vis([key+u*a+w*b for a,b in zip(rr*np.cos(ph),rr*np.sin(ph))])
N=80;ph=np.arange(N)*2.39996;rr=np.sqrt(fib(N))*.97;ao=vis(np.c_[rr*np.cos(ph),rr*np.sin(ph),np.sqrt(1-rr**2)])
Z=4;up=lambda a:ndi.zoom(ndi.gaussian_filter(a,1.),Z,order=1,mode='nearest',grid_mode=True);kv,ao=up(kv),up(ao);H,W=kv.shape;uu=W/12;X=-6+(np.arange(W)+.5)/uu;Y=-7.5+(np.arange(H)+.5)/uu;X,Y=np.meshgrid(X,Y)
R=(.48*(.22+.78*ao)+.52*(.10+.90*kv))[...,None]+(1-ao)[...,None]*np.array([.030,.012,-.006])
# Bag: transparent, only a contact shadow along the edge and a very light soft shadow at the lower right
m=np.array(Image.open('film1.png'))[...,2].astype(np.float32)/255;sil=ndi.map_coordinates(m,[(4.25-Y)/8.45*1400,(X+3.15)/6.2*1024],order=1,mode='constant');sil=ndi.gaussian_filter(sil,.05*uu) # The shadow does not copy the scalloped edge
S=lambda dx,dy,s:ndi.gaussian_filter(ndi.shift(sil,(-dy*uu,dx*uu),order=1),s*uu);k=.26*S(.06,.08,.06)+.17*S(.20,.26,.20)+.08*S(.45,.55,.55);out=1-sil*.80
R=R*(1-(k*out)[...,None]*np.array([.94,1.,1.06]))
yy,xx=np.mgrid[0:1:H*1j,0:1:W*1j];eb=np.clip(np.minimum(np.minimum(xx,1-xx),np.minimum(yy,1-yy))/.09-.08,0,1);eb=(eb*eb*(3-2*eb))[...,None];R=1+(np.clip(R,.05,1.9)-1)*eb
L=np.clip(R*.2140,0,1);a=np.where(L<=.0031308,L*12.92,1.055*L**(1/2.4)-.055)[::-1];Image.fromarray((np.clip(a,0,1)*255+.5).astype(np.uint8)).resize((720,840),3).save(sys.argv[2],quality=94);print('shade',R.min().round(3),R.max().round(3))
