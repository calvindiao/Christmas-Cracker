from geo import *
D=pickle.load(open('geo.pkl','rb'));top,hx,hy=D['top'],D['hx'],D['hy']
im=np.array(Image.open('/mnt/user-data/uploads/a8abc1a2-______1.webp'))[...,3]
print('alpha inside bag',im[700,200],im[900,450],im[600,680])
m=im>90;yy,xx=np.mgrid[:im.shape[0],:im.shape[1]]
m&=~(((xx-288)**2+(yy-209)**2)<37**2);m[:232,:330]=0;m[:252,:228]=0
st=lambda r:(np.hypot(*np.mgrid[-r:r+1,-r:r+1])<=r)
m=ndi.binary_fill_holes(m);o=ndi.binary_opening(m,st(12));l,n=ndi.label(o);k=np.argmax(ndi.sum(o,l,range(1,n+1)))+1
m=ndi.binary_dilation(l==k,st(5))&m;m=ndi.binary_fill_holes(m)
Image.fromarray((m*255).astype(np.uint8)).save('mask.png')
sm=ndi.gaussian_filter(ndi.binary_opening(ndi.binary_closing(m,st(14)),st(20)).astype(float),7)>.5
dt=ndi.gaussian_filter(ndi.distance_transform_edt(sm),3)
np.save('dt.npy',np.where(sm,dt,-ndi.distance_transform_edt(~sm)).astype(np.float32))
con=max(measure.find_contours(dt,27),key=len)[:, ::-1]  # px x,y
s=np.r_[0,np.cumsum(np.linalg.norm(np.diff(con,axis=0),axis=1))];T=int(s[-1]/10.4)
u=np.linspace(0,s[-1],2*T+1);cx=np.interp(u,s,con[:,0]);cy=np.interp(u,s,con[:,1])
tx,ty=np.gradient(cx),np.gradient(cy);L=np.hypot(tx,ty);sg=np.where(np.arange(len(u))%2,1,-1)*7.5
sx,sy=cx-ty/L*sg,cy+tx/L*sg
SEAM=-.42;sampz=.035*np.sin(u*.021)+.02*np.sin(u*.057+1)
np.save('stitch.npy',np.c_[(sx-445)/100,(650-sy)/100,SEAM+sampz+.03])
# --- drape: film mesh grid
fx=np.arange(-3.15,3.05,.0625);fy=np.arange(-4.2,4.3,.0625);FX,FY=np.meshgrid(fx,fy)
smp=lambda a,X,Y,**k:ndi.map_coordinates(a.astype(float),[650-Y*100,X*100+445],order=1,mode='nearest',**k)
inside=smp(dt,FX,FY);H=ndi.map_coordinates(ndi.maximum_filter(top,3),[(FY+4.4)/.05,(FX+3)/.05],order=1,mode='nearest')+.035
fixed=inside<26;z=np.where(H>-5,H,SEAM)
z0=SEAM+.03*np.sin(FX*2.3+1)*np.cos(FY*1.9);z=np.where(fixed,z0,z)
for i in range(2500):
    a=(np.roll(z,1,0)+np.roll(z,-1,0)+np.roll(z,1,1)+np.roll(z,-1,1))/4
    z=np.where(fixed,z0,np.maximum(a+.0006,H))
z=np.where(fixed,z,np.maximum(ndi.gaussian_filter(z,.8),z-.02))
# --- crease maps
W_,H_=1024,1400;gx=-3.15+(np.arange(W_)+.5)/W_*6.2;gy=4.25-(np.arange(H_)+.5)/H_*8.45;GX,GY=np.meshgrid(gx,gy)
pc=W_/6.2
def creases(n,seed,lr,wr,amp):
    r=np.random.default_rng(seed);h=np.zeros((H_,W_),np.float32)
    for i in range(n):
        if r.random()<.62:
            j=r.integers(len(cx));a=np.array([(cx[j]-445)/100,(650-cy[j])/100]);inn=-np.array([ty[j],-tx[j]]);d=-a/np.linalg.norm(a);th=np.arctan2(d[1],d[0])+r.normal(0,.5)
        else: a=np.array([r.uniform(-2.7,2.6),r.uniform(-3.6,3.6)]);th=r.uniform(0,2*np.pi)
        ln=r.uniform(*lr);w=r.uniform(*wr);d=np.array([np.cos(th),np.sin(th)]);b=a+d*ln
        x0,x1=np.clip((np.array([min(a[0],b[0])-.4,max(a[0],b[0])+.4])+3.15)*pc,0,W_).astype(int);y0,y1=np.clip((4.25-np.array([max(a[1],b[1])+.4,min(a[1],b[1])-.4]))*H_/8.45,0,H_).astype(int)
        X=GX[y0:y1,x0:x1]-a[0];Y=GY[y0:y1,x0:x1]-a[1];t=(X*d[0]+Y*d[1])/ln;q=-X*d[1]+Y*d[0]+.05*np.sin(t*4+i)*r.normal()
        ww=w*(.25+1.0*np.clip(t,0,1));e=np.exp(-np.abs(q)/ww)*np.clip(t*8,0,1)*np.clip((1-t)*1.6,0,1)*np.where(q>0,1,.6)
        h[y0:y1,x0:x1]+=amp*r.choice([1,1,-1])*r.uniform(.4,1)*e*(w/.1)
    return h
def facets(seed,f,amp):
    r=np.random.default_rng(seed);h=np.zeros((H_,W_),np.float32)
    p=np.stack([GX,GY,np.full_like(GX,seed*1.7)],-1);p=p+.12*np.stack([fbm(p,1.3,2),fbm(p+9,1.3,2),0*GX],-1)
    pts=np.c_[r.uniform(-3.3,3.2,int(52*f*f)),r.uniform(-4.4,4.4,int(52*f*f))]
    d,i=cKDTree(pts).query(p[...,:2].reshape(-1,2),k=2);hv=r.normal(0,1,len(pts))
    d=d.reshape(H_,W_,2);return amp*(d[...,1]-d[...,0]).astype(np.float32)/f*.0+amp*np.minimum(d[...,0],.6/f).astype(np.float32)
A=creases(95,1,(.5,1.7),(.03,.12),.055)+facets(2,1.1,.075)+.05*fbm(np.stack([GX,GY,0*GX],-1),.8,2)
B=creases(190,5,(.25,1.0),(.02,.07),.06)+facets(6,2.2,.11)+facets(8,4.2,.05)
def nrm(h,s): h=ndi.gaussian_filter(h,s);a=-np.gradient(h,axis=1)*pc;b=np.gradient(h,axis=0)*H_/8.45;return np.clip(a*.5+.5,0,1),np.clip(b*.5+.5,0,1)
mk=np.clip((ndi.gaussian_filter(m.astype(float),1.0)-.5)*2.2+.5,0,1);MK=smp(mk,GX,GY)
IN=np.clip(smp(dt,GX,GY)/60,0,1)
a1,a2=nrm(A,1.3);b1,b2=nrm(B,1.1);cv=lambda a:(a*255+.5).astype(np.uint8)
Image.fromarray(np.stack([cv(a1),cv(a2),cv(MK)],-1)).save('film1.png');Image.fromarray(np.stack([cv(b1),cv(b2),cv(IN)],-1)).save('film2.png')
pickle.dump(dict(fx=fx,fy=fy,z=z,H=H),open('film.pkl','wb'));log('film',z.shape,z.min(),z.max(),'teeth',T)
