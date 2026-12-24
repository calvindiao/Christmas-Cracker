"""After cloth.py: split the fine cloth into a light mesh (cloth.pkl, for pack.py) + a normal map holding the rest (film1.png),
and bake what the bag does to the light on the table (shade.jpg): soft key shadow, contact shadow, light bent by the film folds."""
import numpy as np,pickle,sys
from PIL import Image
from scipy import ndimage as ndi
src=sys.argv[1] if len(sys.argv)>1 else 'cB.pkl';C=pickle.load(open(src,'rb'));g=C['xs'][1]-C['xs'][0];K=C['keep'];D=pickle.load(open('geo.pkl','rb'));Fm=pickle.load(open('film.pkl','rb'))
W,H=1024,1400;gx=-3.15+(np.arange(W)+.5)/W*6.2;gy=4.25-(np.arange(H)+.5)/H*8.45;GX,GY=np.meshgrid(gx,gy)
X,Y=np.meshgrid(C['xs'],C['ys']);_,ix=ndi.distance_transform_edt(~K,return_indices=True);I=np.full(K.shape,-1);I[K]=np.arange(K.sum())
v=C['v'][I[ix[0],ix[1]]];P=np.stack([X,Y,v[...,2]],-1);P[...,0]+=v[...,0]-X[ix[0],ix[1]];P[...,1]+=v[...,1]-Y[ix[0],ix[1]]
def samp(f,g,xs,ys,X,Y,o=3): return np.stack([ndi.map_coordinates(ndi.spline_filter(f[...,c]) if o>1 else f[...,c],[(Y-ys[0])/g,(X-xs[0])/g],order=o,mode='nearest',prefilter=False) for c in range(f.shape[-1])],-1)
def slope(Q,dx,dy): # param surface -> dz/dx, dz/dy of the visible side
    a=np.gradient(Q,axis=1)/dx;b=np.gradient(Q,axis=0)/dy;n=np.cross(a,b);n*=np.sign(n[...,2:]);z=np.maximum(n[...,2],.16*np.linalg.norm(n,axis=-1));return np.stack([-n[...,0]/z,-n[...,1]/z],-1)
# where the film is sucked onto the body it is smooth: only the big tension folds stay
tq=ndi.gaussian_filter(ndi.maximum_filter(ndi.median_filter(np.where(D['top']<-5,-.79,D['top']),3),3),1.6);hb=ndi.map_coordinates(tq,[(P[...,1]+4.4)/.05,(P[...,0]+3)/.05],order=1,mode='nearest');gp=np.clip(P[...,2]-hb-.045,0,9);P[...,2]=np.where(gp>0,hb+.045+gp*gp/(gp+.16),P[...,2]);tw=ndi.gaussian_filter(1-np.clip((P[...,2]-hb-.12)/.30,0,1),.07/g)[...,None]
bl=lambda k:np.stack([ndi.gaussian_filter(P[...,c],k/g) for c in range(3)],-1)
P=bl(.018)*(1-tw)+bl(.15)*tw;mg=np.clip((27-ndi.map_coordinates(np.load('dt.npy'),[650-P[...,1]*100,P[...,0]*100+445],order=1,mode='nearest'))/6,0,1)[...,None];fl=np.stack([X,Y,ndi.gaussian_filter(P[...,2],.30/g)],-1);P=P*(1-mg)+fl*mg
# light mesh
cg=.042;cx=np.arange(-3.15,3.05,cg);cy=np.arange(-4.2,4.25,cg);CX,CY=np.meshgrid(cx,cy);S=np.stack([ndi.gaussian_filter(P[...,c],cg/g*.45) for c in range(3)],-1);Q=samp(S,g,C['xs'],C['ys'],CX,CY)
dt=np.load('dt.npy');ck=ndi.map_coordinates(dt,[650-CY*100,CX*100+445],order=1,mode='nearest')>-9
top=D['top'];tp=np.where(top<-5,-.79,top);hs=ndi.map_coordinates(tq,[(Q[...,1]+4.4)/.05,(Q[...,0]+3)/.05],order=1,mode='nearest');gap=np.clip(Q[...,2]-hs,0,1)
ins=ndi.map_coordinates(dt,[650-CY*100,CX*100+445],order=1,mode='nearest')
pickle.dump(dict(xs=cx,ys=cy,keep=ck,v=Q[ck].astype(np.float32),gap=ndi.gaussian_filter(gap,.8)[ck].astype(np.float32)),open('cloth.pkl','wb'))
# fine slopes minus what the mesh already shows
s1=slope(P,g,g);s1=samp(s1,g,C['xs'],C['ys'],GX,GY,3);s0=samp(slope(Q,cg,cg),cg,cx,cy,GX,GY,1)
A=np.load('crease.npy');pc=W/6.2;cr=np.stack([np.gradient(A,axis=1)*pc,-np.gradient(A,axis=0)*H/8.45],-1)
r=s1-s0;m=np.array(Image.open('film1.png'))[...,2];ed=np.clip(ndi.map_coordinates(dt,[650-GY*100,GX*100+445],order=1,mode='nearest')/27,0,1)[...,None]**2
s=r*ed-cr*1.0   # sign: map stores -dz/dx like the shader wants
ct=ndi.map_coordinates(tw[...,0],[(GY-C['ys'][0])/g,(GX-C['xs'][0])/g],order=1,mode='nearest')[...,None];cr=cr*(1.7-1.45*ct);s=-(r*ed+cr*ed);KK=2.0;e=np.sign(s)*np.sqrt(np.clip(np.abs(s)/KK,0,1));print('resid',np.abs(r).mean(),np.abs(cr).mean(),np.percentile(np.abs(s),[50,90,99]))
Image.fromarray(np.dstack([np.round(e*127+128).astype(np.uint8),m])).save('film1.png')
# ---- table light
TZ=-.84;n=.05;bx=np.arange(-6,6,n);by=np.arange(-7.5,6.5,n);BX,BY=np.meshgrid(bx,by);V=D['V']
T=ndi.map_coordinates(np.where(top<-5,-9,top),[(BY+4.4)/.05,(BX+3)/.05],order=0,mode='constant',cval=-9)
bot=np.full(BX.shape,9.);np.minimum.at(bot,(((V[:,1]+7.5)/n).round().astype(int),((V[:,0]+6)/n).round().astype(int)),V[:,2]);bot=ndi.minimum_filter(bot,3);bot=np.where(bot>5,-.4,bot)
sl=np.arange(-.78,1.0,.075);ma=np.stack([((T>z)&(bot<=z+.03)) for z in sl]).astype(np.float32)
hw=pickle.load(open('hw.pkl','rb'));hm=np.zeros_like(ma)
for kd,mt,vv,t in hw:
    if mt=='thread':continue
    for tri in t[::2]:
        c=vv[tri].mean(0);k=int(np.clip((c[2]+.78)/.075,0,len(sl)-1));i,j=int((c[1]+7.5)/n+.5),int((c[0]+6)/n+.5)
        if 0<=i<ma.shape[1] and 0<=j<ma.shape[2]: hm[k,i,j]=1
hm=np.stack([ndi.binary_closing(h,iterations=1) for h in hm]).astype(np.float32);ma=np.maximum(ma,hm)
def vis(dirs):
    o=np.zeros(BX.shape,np.float32)
    for d in dirs:
        u=np.zeros(BX.shape,np.float32)
        for k,z in enumerate(sl): h=z-TZ;u=np.maximum(u,ndi.shift(ma[k],(-d[1]/d[2]*h/n,-d[0]/d[2]*h/n),order=1,mode='constant'))
        o+=u
    return 1-o/len(dirs)
rg=np.random.default_rng(1);key=np.array([-6.,7.,13.5]);key/=np.linalg.norm(key);fib=lambda N:(np.arange(N)+.5)/N
u=np.cross(key,[0,1,0]);u/=np.linalg.norm(u);w=np.cross(key,u);N=48;ph=np.arange(N)*2.39996;rr=np.sqrt(fib(N))*.17;kv=vis([key+u*a+w*b for a,b in zip(rr*np.cos(ph),rr*np.sin(ph))])
N=110;ph=np.arange(N)*2.39996;rr=np.sqrt(fib(N))*.97;ao=vis(np.c_[rr*np.cos(ph),rr*np.sin(ph),np.sqrt(1-rr**2)])
# film: each bit of film passes light on, bent a little by its slope
f=samp(P,g,C['xs'],C['ys'],GX,GY,1);sf=np.clip(ndi.gaussian_filter((s1+cr*.6)*ed,(3,3,0)),-1.6,1.6);ok=(m>128);hh=f[...,2]-TZ
Lx=f[...,0]-key[0]/key[2]*hh+.09*sf[...,0]*(hh+.2);Ly=f[...,1]-key[1]/key[2]*hh+.09*sf[...,1]*(hh+.2)
m2=.0125;sh=(int(14/m2),int(12/m2));wt=1/np.sqrt(1+.35*(sf**2).sum(-1));hist=np.histogram2d(((Ly+7.5)/m2)[ok],((Lx+6)/m2)[ok],bins=sh,range=((0,sh[0]),(0,sh[1])),weights=wt[ok])[0]
flat=(W/6.2)*(H/8.45)*m2*m2;dn=ndi.gaussian_filter(hist/flat,2.2);cv=ndi.gaussian_filter((hist>0).astype(float),4)
film=1+np.clip(cv*1.2-.1,0,1)*(np.clip(1.0*dn**.6,.78,1.5)-1);film=np.where(cv>.05,film,1)
up=lambda a:ndi.zoom(a,(sh[0]/a.shape[0],sh[1]/a.shape[1]),order=1,mode='nearest',grid_mode=True)
kv=up(ndi.gaussian_filter(kv,1.));ao=up(ndi.gaussian_filter(ao,1.))
fa=ndi.gaussian_filter((cv>.3).astype(float),14)
R=.48*(.22+.78*ao[...,None])*(1-.03*fa[...,None])+.52*((.10+.90*kv)*film)[...,None];warm=(1-ao)[...,None]*np.array([.030,.012,-.006]);R=np.clip(R+warm,.05,1.9)
yy,xx=np.mgrid[0:1:R.shape[0]*1j,0:1:R.shape[1]*1j];eb=np.clip(np.minimum(np.minimum(xx,1-xx),np.minimum(yy,1-yy))/.09-.08,0,1);eb=(eb*eb*(3-2*eb))[...,None];R=1+(R-1)*eb
o=np.clip(.5*R**(1/2.2),0,1)[::-1];Image.fromarray((o*255+.5).astype(np.uint8)).resize((720,840),3).save('shade.png');print('shade',R.min(),R.max())
