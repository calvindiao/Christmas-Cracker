from geo import *
import sys
D=pickle.load(open('geo.pkl','rb'));V,N,top,hx,hy=D['V'],D['N'],D['top'],D['hx'],D['hy']
X0,Y0,SC=-2.75,-3.35,1360/5.1
def side(w,hh,sc,sgn):
    # surface position on a quarter grid, then full-res sub-distances
    q=4 if sgn>0 else 2
    xs=X0+(np.arange(w//q)+.5)*q/sc;ys=Y0+(hh-(np.arange(hh//q)+.5)*q)/sc
    X,Y=np.meshgrid(xs,ys);sel=N[:,2]*sgn>.02;vv=V[sel]
    d,i=cKDTree(vv[:,:2]).query(np.c_[X.ravel(),Y.ravel()],k=3)
    z=(vv[i,2]).max(1)*1.0 if sgn>0 else vv[i,2].min(1)
    near=d[:,0]<.08;p=np.c_[X.ravel(),Y.ravel(),z+sgn*.05];p[~near]=vv[i[~near,0]]
    for _ in range(10):
        o=outer(p[near]);p[near,2]-=sgn*np.clip(o,-.1,.1)*.8
    bad=np.abs(outer(p))>.03;p[bad]=vv[i[bad,0]]
    img=p.reshape(len(ys),len(xs),3)
    up=lambda a,k:np.asarray(ndi.zoom(a,(k,k)+(1,)*(a.ndim-2),order=1,grid_mode=True,mode='nearest'),np.float32)
    s=2 if q==4 else 1
    p2=up(img,s) if s>1 else img
    pf=p2.reshape(-1,3)
    ds=np.stack([np.concatenate([f(c) for c in np.array_split(pf,6)]).reshape(p2.shape[:2]) for f in parts],-1)
    log('dist',sgn)
    k=hh//p2.shape[0]
    return up(p2,k).astype(np.float32),up(ds,k)
def hexc(h): return np.array([int(h[i:i+2],16) for i in(0,2,4)],np.float32)/255
def smooth(a,b,x): t=np.clip((x-a)/(b-a),0,1);return t*t*(3-2*t)
def paint(p,ds,sc,sgn):
    H_,W_=p.shape[:2];r=np.argmin(ds,-1)
    n1=fbm(p,1.3,3);n2=fbm(p+3,6,3);n3=fbm(p+8,22,2)
    # --- ginger
    base=hexc('b8702d')[None,None]*(1+.13*n1[...,None]+.12*n2[...,None]+.07*n3[...,None])
    edge=smooth(-.55,-.02,body2(p[...,:2].reshape(-1,2)).reshape(H_,W_))
    base=base*(1-.30*edge[...,None]*np.array([.7,1,1.25]))
    ht=.016*n2+.0045*n3+.010*np.abs(fbm(p*[1,1.5,1]+5,9,3))
    # pores and little baking cracks
    pore=np.zeros((H_,W_),np.float32);R2=np.random.default_rng(3)
    for i in range(2600):
        x,y=R2.random()*W_,R2.random()*H_;big=R2.random()**4;a=(.8+2.5*big)*sc/267;b=a*(1+2.2*R2.random()*(R2.random()<.6));th=R2.normal(0,.8)
        m=int(b*2.5+3);x0,y0=int(x),int(y)
        if x0<m or y0<m or x0>=W_-m or y0>=H_-m: continue
        yy,xx=np.mgrid[-m:m+1,-m:m+1];u=xx*np.cos(th)+yy*np.sin(th);v=-xx*np.sin(th)+yy*np.cos(th)
        s=pore[y0-m:y0+m+1,x0-m:x0+m+1];np.maximum(s,(.25+.6*big)*np.exp(-((u/b)**2+(v/a)**2)**1.5),out=s)
    ht=ht-.030*pore;base=base*(1-.5*pore[...,None])
    if sgn>0:
        for cx,cy in((377,541),(513,541)):
            c=P(cx,cy);dd=np.hypot((p[...,0]-c[0])/.27,(p[...,1]-c[1])/.21);a=(.62*np.exp(-dd**2*1.1)*(1+.25*n2))[...,None];base=base*(1-a)+hexc('e2553a')*a
    # --- others
    w1=fbm(p*[1,1.6,1],3,3)
    hatc=hexc('b5161f')*(1+.16*w1[...,None]+.07*n3[...,None]);hh_=.02*w1+.003*n3
    wo=np.abs(noise(p+.02*n2[...,None],13));tr=hexc('f3efe6')*(1-.16*(1-smooth(0,.35,wo))[...,None]);th_=.028*np.sqrt(wo)+.004*n3
    ic=hexc('faf7f0')*(1+.02*n2[...,None]);ch=hexc('3b1a10')*(1+.12*n2[...,None]);bo=hexc('b3121c')*(1+.10*w1[...,None])
    cols=[base,hatc,tr,ic,ch,bo,ic];hs=[ht,hh_,th_,.002*n2,.002*n2,.008*w1,.0015*n2];rg=[.62,.46,.80,.34,.26,.40,.32]
    alb=np.zeros_like(base);h=np.zeros((H_,W_),np.float32);ro=np.zeros((H_,W_),np.float32)
    for i in range(7):
        m=r==i;alb[m]=cols[i][m];h[m]=hs[i][m];ro[m]=rg[i]
    ro+=.10*n2*(r==0)+.15*pore*(r==0)
    # soft contact darkening in the creases between parts
    sd=np.sort(ds,-1);gap=sd[...,1]-sd[...,0];alb*=(1-.42*np.exp(-gap/.028))[...,None]
    gx=np.gradient(ndi.gaussian_filter(h,.7),axis=1)*sc;gy=-np.gradient(ndi.gaussian_filter(h,.7),axis=0)*sc
    # keep detail off the boundaries
    f=smooth(.0,.02,gap);gx*=f;gy*=f
    nr=np.stack([-gx,-gy,np.ones_like(gx)],-1);nr/=np.linalg.norm(nr,axis=-1,keepdims=True)
    return np.clip(alb,0,1),nr*.5+.5,np.clip(ro,0,1)
A=np.zeros((2048,2048,3),np.float32);A[:]=hexc('b8702d');M=np.zeros_like(A);M[:]=(.5,.5,1);O=np.full((2048,2048),.6,np.float32)
for w,hh,sc,sgn,x0,y1 in((1360,2048,SC,1,0,2048),(680,1024,SC*.5,-1,1364,2044)):
    p,ds=side(w,hh,sc,sgn);a,n,o=paint(p,ds,sc,sgn)
    A[y1-hh:y1,x0:x0+w]=a;M[y1-hh:y1,x0:x0+w]=n;O[y1-hh:y1,x0:x0+w]=o;log('painted',sgn)
sv=lambda a,f:Image.fromarray((np.clip(a,0,1)*255+.5).astype(np.uint8)).save(f)
sv(A,'albedo.png');sv(M,'normal.png');sv(O,'rough.png')
