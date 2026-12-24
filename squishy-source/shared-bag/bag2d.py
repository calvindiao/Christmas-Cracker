"""The flat part of the bag, measured from two reference pictures (both show the same bag).
Units: 1 = 112 px of the reference picture, origin at (432,670). Input ../sock100.png ../snow100.png (already scaled to 1 unit = 100 px, origin at (445,650)).
Output: film1.png (B = mask of the scalloped edge) film2.png (B = distance to the stitching) bag.npy (176×126, in thousandths, >0 is inside the stitching) stitch.npy outline.npy"""
import numpy as np
from PIL import Image
from scipy import ndimage as ndi
from scipy.spatial import cKDTree
from matplotlib.path import Path
A=[np.array(Image.open(f'../{n}100.png')).astype(np.float32) for n in('sock','snow')]
H,W=A[0].shape[:2];yy,xx=np.mgrid[:H,:W];ux=(xx-445)/100;uy=(650-yy)/100;th=np.arctan2(uy,ux);rr=np.hypot(ux,uy)
al=np.minimum(A[0][...,3],A[1][...,3])/255
# ---- Centre line of the stitching: red pixels, median radius by angle
near=ndi.distance_transform_edt(ndi.binary_opening(al>.6,np.ones((9,9))))
P=[]
for a in A:
    R,G,B,_=np.moveaxis(a,-1,0);red=(R-np.maximum(G,B)>55)&(near>10)&(near<62);P.append(np.c_[th[red],rr[red]])
P=np.concatenate(P);nb=900;b=((P[:,0]+np.pi)/(2*np.pi)*nb).astype(int)%nb
rc=np.array([np.median(P[b==i,1]) if (b==i).sum()>5 else np.nan for i in range(nb)]);t=(np.arange(nb)+.5)/nb*2*np.pi-np.pi
top=np.abs(t-np.pi/2)<.09;rc[top]=np.nan;ok=~np.isnan(rc);print('stitching angle coverage',ok.mean())
rc=np.interp(t,t[ok],rc[ok],period=2*np.pi);rc=ndi.median_filter(rc,9,mode='wrap');rc=ndi.gaussian_filter1d(rc,7,mode='wrap')
C=np.c_[rc*np.cos(t),rc*np.sin(t)]
def resample(C,n): D=np.r_[C,C[:1]];s=np.r_[0,np.cumsum(np.hypot(*np.diff(D,axis=0).T))];u=np.linspace(0,s[-1],n,endpoint=False);return np.c_[np.interp(u,s,D[:,0]),np.interp(u,s,D[:,1])],s[-1]
C,L=resample(C,2400);C=np.c_[ndi.gaussian_filter1d(C[:,0],10,mode='wrap'),ndi.gaussian_filter1d(C[:,1],10,mode='wrap')];C,L=resample(C,2400);print('stitching length',L,'range',C.min(0),C.max(0))
np.save('outline.npy',C)
# ---- Scalloped edge: outline of the real picture without the part covered by the charms
m=al.copy();X=(445+(np.array([392,455])-432)/1.12);tx=(xx-X.mean())/(X[1]-X[0])*2;edge=650-(670-320)/1.12
m[(np.abs(tx)<=1.02)&(yy<edge+11*tx**2)]=0;m[yy<edge-3]=0
o=ndi.binary_opening(m>.5,np.hypot(*np.mgrid[-8:9,-8:9])<=8);l,n=ndi.label(o);k=np.argmax(ndi.sum(o,l,range(1,n+1)))+1;o=ndi.binary_fill_holes(l==k)
# Remove the burr of the small fold on the right, then round the edge
o=ndi.binary_opening(ndi.binary_closing(o,np.hypot(*np.mgrid[-3:4,-3:4])<=3),np.hypot(*np.mgrid[-10:11,-10:11])<=10)
sdf=ndi.distance_transform_edt(o)-ndi.distance_transform_edt(~o);sdf=ndi.gaussian_filter(sdf,1.6)
def field(X,Y):
    d,_=cKDTree(C).query(np.stack([X,Y],-1).reshape(-1,2));d=d.reshape(X.shape);ins=Path(C).contains_points(np.stack([X,Y],-1).reshape(-1,2)).reshape(X.shape);return np.where(ins,d,-d)
print('scalloped edge to stitching',np.percentile(ndi.map_coordinates(sdf,[650-C[:,1]*100,445+C[:,0]*100],order=1),[2,50,98]))
FW,FH=1024,1400;gx=-3.15+(np.arange(FW)+.5)/FW*6.2;gy=4.25-(np.arange(FH)+.5)/FH*8.45;GX,GY=np.meshgrid(gx,gy)
d=field(GX,GY)*100;e=ndi.map_coordinates(sdf,[650-GY*100,445+GX*100],order=1,mode='nearest');mk=np.clip(e*.6+.5,0,1);mk[ndi.map_coordinates((yy<0).astype(float),[650-GY*100,445+GX*100],order=0,cval=1)>0]=0
IN=np.where(d>0,27+d,27*np.clip(e,0,None)/np.maximum(np.clip(e,0,None)-d,1e-3));IN=np.clip(IN/60,0,1)
z=np.full_like(mk,.5);q=lambda a:(a*255+.5).astype(np.uint8)
Image.fromarray(np.stack([q(z),q(z),q(mk)],-1)).save('film1.png');Image.fromarray(np.stack([q(z),q(z),q(IN)],-1)).save('film2.png')
bx=-3.2+np.arange(126)*.05;by=-4.4+np.arange(176)*.05;BX,BY=np.meshgrid(bx,by);bag=np.maximum(field(BX,BY),-.87)
# The eyelet clamps both layers: the small area from eyelet to stitching does not count as inside the bag (this prevents leaks)
EY=np.array([0.,2.54]);p,q2=EY,EY+[0,.9];tt=np.clip(((BY-p[1])/.9),0,1);dd=np.hypot(BX-p[0],BY-p[1]-tt*.9)-.265;k=.12;h=np.clip(.5+.5*(dd-bag)/k,0,1);n_=dd*(1-h)+bag*h-k*h*(1-h);bag=np.where(dd>1.2,bag,np.minimum(n_,bag))
np.save('bag.npy',np.round(bag*1000).astype(np.int16))
# ---- Zigzag stitching
T=int(round(L/.128));u=np.linspace(0,L,2*T,endpoint=False);D=np.r_[C,C[:1]];s=np.linspace(0,L,len(D));cx=np.interp(u,s,D[:,0]);cy=np.interp(u,s,D[:,1]);tx=np.roll(cx,-1)-np.roll(cx,1);ty=np.roll(cy,-1)-np.roll(cy,1);l=np.hypot(tx,ty)
r=np.random.default_rng(3);am=np.where(np.arange(2*T)%2,1,-1)*(.076+r.normal(0,.003,2*T));np.save('stitch.npy',np.c_[cx-ty/l*am,cy+tx/l*am,np.full(2*T,-.39)+.03*np.sin(cx*2.3+1)*np.cos(cy*1.9)+.012])
print('stitches',T,'area',(IN>.45).mean()*6.2*8.45)
Image.fromarray(np.dstack([q(IN),q(mk),q(mk)])).resize((512,700)).save('/tmp/s/bag2d.png')
