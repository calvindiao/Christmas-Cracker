"""Resting shape of the thicker bag -> film1/film2. Like the product picture: the whole sheet is flat and fairly thick, with a few long folds spreading from the inner curves of the stitching (cone-shaped, small flat faces + straight creases) and only gentle waves between them.
Usage: bake_film2.py <prefix of the cloth simulation npz> <output folder>. Only the large waves of the simulation are used."""
import numpy as np,sys
from PIL import Image
from scipy import ndimage as ndi
from scipy.interpolate import LinearNDInterpolator
from scipy.spatial import cKDTree
from skimage import measure
src,out=sys.argv[1],sys.argv[2];C=np.load(src+'.npz');Z,keep,g=C['Z'],C['keep'],float(C['g']);r=np.random.default_rng(11)
W,Hh=1024,1400;px,py=6.2/W,8.45/Hh;gx=-3.15+(np.arange(W)+.5)*px;gy=4.25-(np.arange(Hh)+.5)*py;GX,GY=np.meshgrid(gx,gy)
o1=np.asarray(Image.open('web0/film1.jpg'));o2=np.asarray(Image.open('web0/film2.jpg'));ins=ndi.gaussian_filter(o2[...,2].astype(np.float32)/255,1.5)
G=lambda h,s:ndi.gaussian_filter(h,(s/py,s/px)); 
def big(h,s): q=ndi.gaussian_filter(h[::4,::4],(s/py/4,s/px/4));return ndi.zoom(q,4,order=1,grid_mode=True,mode='nearest')
f=LinearNDInterpolator(np.c_[C['vx'],C['vy']],Z[keep]);h=f(GX[::2,::2],GY[::2,::2]);h=np.where(np.isnan(h),-.42,h).astype(np.float32);h=ndi.zoom(h,2,order=1,grid_mode=True,mode='nearest')
inside=np.clip((ins-.44)/.10,0,1); lo=big(h,.42);d=(big(h,.10)-lo)*inside*.55 # Keep only the large waves
con=max(measure.find_contours(ins[::2,::2],.45),key=len)*2;P=np.c_[-3.15+con[:,1]*px,4.25-con[:,0]*py]
if np.sum(P[:-1,0]*P[1:,1]-P[1:,0]*P[:-1,1])<0:P=P[::-1]
s=np.r_[0,np.cumsum(np.hypot(*np.diff(P,axis=0).T))];n=len(P);step=s[-1]/n;k=int(.35/step)
T=np.roll(P,-k,0)-np.roll(P,k,0);T/=np.linalg.norm(T,axis=1,keepdims=True);Nn=np.c_[-T[:,1],T[:,0]] # Inwards
Ta,Tb=np.roll(T,k,0),np.roll(T,-k,0);cur=Ta[:,0]*Tb[:,1]-Ta[:,1]*Tb[:,0];cur=ndi.gaussian_filter1d(cur,k*.6,mode='wrap') # <0 is an inner curve
cand=np.argsort(cur);ap=[]
for c in cand:
    if len(ap)>=6 or cur[c]>-.02:break
    if all(min(abs(s[c]-s[a]),s[-1]-abs(s[c]-s[a]))>1.6 for a in ap):ap.append(c)
nc=len(ap)
for u in r.permutation(n):
    if len(ap)>=nc+7:break
    if all(min(abs(s[u]-s[a]),s[-1]-abs(s[u]-s[a]))>1.15 for a in ap):ap.append(u)
print('fold starts',[(round(float(P[a][0]),2),round(float(P[a][1]),2)) for a in ap],'on inner curves',nc)
F=np.zeros_like(h)
for j,a in enumerate(ap):
    strong=j<nc; X,Y=GX-P[a][0]-Nn[a][0]*.02,GY-P[a][1]-Nn[a][1]*.02; rho=np.hypot(X,Y); th=np.arctan2(X*Nn[a][1]-Y*Nn[a][0],X*Nn[a][0]+Y*Nn[a][1])
    m=int(r.integers(6,9) if strong else r.integers(4,6)); kn=np.sort(np.r_[-1.45,np.linspace(-1.05,1.05,m)+r.normal(0,.10,m),1.45]); v=np.r_[0,r.uniform(.35,1.,m)*np.where(np.arange(m)%2,1,-1),0]
    L=(r.uniform(1.0,1.5) if strong else r.uniform(.5,.95)); Lr=L*np.interp(th,kn,np.r_[.6,r.uniform(.6,1.5,m),.6]); amp=.115 if strong else .075
    F+=amp*rho*np.interp(th,kn,v)*np.exp(-(rho/Lr)**1.6)
F=G(F,.013)
# A few long folds across the body: one end at the stitching, curving inwards, wider and flatter the further they go
def ray(p,dirv,ln,bend,a,w0,w1):
    global F
    t=np.array(dirv,float);t/=np.linalg.norm(t);X,Y=GX-p[0],GY-p[1];u=X*t[0]+Y*t[1];o=-X*t[1]+Y*t[0]-bend*u*u;e=np.clip(u/ln,0,1);w=w0+(w1-w0)*e;q=o/w
    F+=a*np.where(q>0,np.exp(-q),np.exp(q*2.6))*np.clip(u*6,0,1)*(1-e)**1.2*(u>0)
for j,a in enumerate(ap[:nc]+ap[nc:nc+4]):
    dv=Nn[a]+T[a]*r.uniform(-.7,.7);ray(P[a],dv,r.uniform(1.7,2.7),r.uniform(-.12,.12),r.uniform(.030,.055),.035,.30)
low=sum(big(r.normal(0,1,(Hh,W)).astype(np.float32),q)*q*b for q,b in((.55,6.),(.30,2.2))) # Very gentle waves
low=low/low.std()*.022
# Small bumps of the thread, stitch by stitch
near=np.abs(ins-.45)<.45;dd,i=cKDTree(P).query(np.c_[GX[near],GY[near]]);S=np.zeros_like(h);S[near]=s[i];Dd=np.full_like(h,9.);Dd[near]=dd*np.sign(ins[near]-.45)
kk=round(s[-1]/.20);am=np.interp(S/s[-1]*kk,np.arange(kk+1),r.uniform(.3,1,kk+1));puck=.0075*np.cos(S/s[-1]*kk*2*np.pi)*am*np.exp(-np.abs(Dd-.03)/.085)
d=d+puck+(F+low)*np.clip((ins-.45)/.03,0,1)
def slope(h,s): h=ndi.gaussian_filter(h,s);return np.gradient(h,axis=1)/px,-np.gradient(h,axis=0)/py
def crumple(seed,f,amp):
    r=np.random.default_rng(seed);X,Y=GX[::2,::2],GY[::2,::2];pts=np.c_[r.uniform(-3.4,3.3,int(52*f*f)),r.uniform(-4.5,4.5,int(52*f*f))];sl=r.normal(0,1,(len(pts),2));c=r.normal(0,.10/f,len(pts))
    dd,i=cKDTree(pts).query(np.stack([X,Y],-1).reshape(-1,2),k=6);v=(sl[i]*(np.stack([X,Y],-1).reshape(-1,1,2)-pts[i])).sum(-1)*.35+c[i]-dd**2*f*.9;return amp*v.max(1).reshape(X.shape).astype(np.float32)
c=crumple(1,1.3,.34)+crumple(2,2.6,.16);c=ndi.zoom(c,2,order=1,grid_mode=True,mode='nearest');c-=big(c,.35)
s1=slope(d,1.0);s2=slope(c,1.8);print('slope p99',[round(float(np.percentile(np.abs(a),99)),3) for a in(*s1,*s2)],'std',[round(float(a.std()),3) for a in(*s1,*s2)])
e=lambda a,m:(np.clip(a/m*.5+.5,0,1)*255+.5).astype(np.uint8)
Image.fromarray(np.stack([e(s1[0],1.6),e(s1[1],1.6),o1[...,2]],-1)).save(out+'/film1.jpg',quality=95,subsampling=0);Image.fromarray(np.stack([e(s2[0],.8),e(s2[1],.8),o2[...,2]],-1)).save(out+'/film2.jpg',quality=94,subsampling=0)
