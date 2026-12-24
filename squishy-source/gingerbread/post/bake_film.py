"""Cloth simulation -> normal map of the film. film1: RG = slope of the large folds (±1.6), B = outline of the bag. film2: RG = slope of the fine wrinkles (±.8), B = distance to the edge."""
import numpy as np,sys
from PIL import Image
from scipy import ndimage as ndi
from scipy.interpolate import LinearNDInterpolator
from scipy.spatial import cKDTree
from skimage import measure
src,out=sys.argv[1],sys.argv[2];C=np.load(src+'.npz');Z,keep,g=C['Z'],C['keep'],float(C['g'])
W,Hh=1024,1400;px,py=6.2/W,8.45/Hh;gx=-3.15+(np.arange(W)+.5)*px;gy=4.25-(np.arange(Hh)+.5)*py;GX,GY=np.meshgrid(gx,gy)
o1=np.asarray(Image.open('web0/film1.jpg'));o2=np.asarray(Image.open('web0/film2.jpg'));ins=ndi.gaussian_filter(o2[...,2].astype(np.float32)/255,1.5)
f=LinearNDInterpolator(np.c_[C['vx'],C['vy']],Z[keep]);h=f(GX[::2,::2],GY[::2,::2]);h=np.where(np.isnan(h),-.42,h).astype(np.float32);h=ndi.zoom(h,2,order=1,grid_mode=True,mode='nearest')
h=ndi.gaussian_filter(h,(g*.45/py,g*.45/px))
inside=np.clip((ins-.44)/.10,0,1);sg=.34;w=ndi.gaussian_filter((ins>.44).astype(np.float32),(sg/py/4,sg/px/4))
lo=ndi.zoom(ndi.gaussian_filter(h[::4,::4],(sg/py/4,sg/px/4)),4,order=1,grid_mode=True,mode='nearest');d=(h-lo)*inside
# The thread pulls the film down stitch by stitch: small bumps along it, and short folds running inwards
con=max(measure.find_contours(ins[::2,::2],.45),key=len)*2;P=np.c_[-3.15+con[:,1]*px,4.25-con[:,0]*py];s=np.r_[0,np.cumsum(np.hypot(*np.diff(P,axis=0).T))]
near=np.abs(ins-.45)<.45;dd,i=cKDTree(P).query(np.c_[GX[near],GY[near]]);S=np.zeros_like(h);S[near]=s[i];Dd=np.full_like(h,9.);Dd[near]=dd*np.sign(ins[near]-.45)
k=round(s[-1]/.20);t=S/s[-1]*k*2*np.pi;r=np.random.default_rng(3);am=np.interp(S/s[-1]*k,np.arange(k+1),r.uniform(.3,1,k+1))
puck=.0075*np.cos(t)*am*np.exp(-np.abs(Dd-.03)/.085)
n=190;u0=np.sort(r.uniform(0,s[-1],n));ln=r.uniform(.18,.85,n)**1.2;tk=np.zeros_like(h);sk=r.normal(0,.22,n)
order=np.argsort(u0)
for j in range(n): # Each short fold: a sharp ridge that gets wider and flatter further in
    m=near&(np.abs(S-u0[j])<.45)&(Dd>-.02)&(Dd<ln[j]); q=S[m]-u0[j]-sk[j]*Dd[m]; a=Dd[m]/ln[j]; ww=.016+.045*a; tk[m]+=.017*(.5+ln[j])*np.exp(-np.abs(q)/ww)*np.clip(Dd[m]*14+.3,0,1)*(1-a)**1.5*r.choice([1,1,-.7])
d=d*1.0+puck+ndi.gaussian_filter(tk,1.2)
def slope(h,s): h=ndi.gaussian_filter(h,s);return np.gradient(h,axis=1)/px,-np.gradient(h,axis=0)/py
# Fine wrinkles: crumpled plastic film, small flat faces + straight creases (upper envelope of planes)
def crumple(seed,f,amp):
    r=np.random.default_rng(seed);h=np.full((Hh//2,W//2),0,np.float32);X,Y=GX[::2,::2],GY[::2,::2]
    pts=np.c_[r.uniform(-3.4,3.3,int(52*f*f)),r.uniform(-4.5,4.5,int(52*f*f))];sl=r.normal(0,1,(len(pts),2));c=r.normal(0,.10/f,len(pts))
    dd,i=cKDTree(pts).query(np.stack([X,Y],-1).reshape(-1,2),k=6);v=(sl[i]*(np.stack([X,Y],-1).reshape(-1,1,2)-pts[i])).sum(-1)*.35+c[i]-dd**2*f*.9;return amp*v.max(1).reshape(X.shape).astype(np.float32)
c=crumple(1,2.0,.30)+crumple(2,4.6,.22);c=ndi.zoom(c,2,order=1,grid_mode=True,mode='nearest');c-=ndi.gaussian_filter(c[::4,::4],16).repeat(4,0).repeat(4,1)*1.
s1=slope(d,1.0);s2=slope(c,1.4);print('slope p99',[round(float(np.percentile(np.abs(a),99)),3) for a in(*s1,*s2)],'std',[round(float(a.std()),3) for a in(*s1,*s2)])
e=lambda a,m:(np.clip(a/m*.5+.5,0,1)*255+.5).astype(np.uint8)
Image.fromarray(np.stack([e(s1[0],1.6),e(s1[1],1.6),o1[...,2]],-1)).save(out+'/film1.jpg',quality=94,subsampling=0);Image.fromarray(np.stack([e(s2[0],.8),e(s2[1],.8),o2[...,2]],-1)).save(out+'/film2.jpg',quality=94,subsampling=0)
N=np.stack([-s1[0],-s1[1],1+0*s1[0]],-1);N/=np.linalg.norm(N,axis=-1,keepdims=True);L=np.array([-.72,.64,.56])/1.116;R=2*N[...,2:3]*N-np.array([0,0,1]);Image.fromarray((np.clip(.35+.25*(N@L)+.8*np.exp(-(1-R@L)*22),0,1)*255).astype(np.uint8)).resize((768,1050),3).save('cl/bake.png')
