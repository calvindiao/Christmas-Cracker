from geo import *
D=pickle.load(open('geo.pkl','rb'));V,N,top,hx,hy=D['V'],D['N'],D['top'],D['hx'],D['hy']
X0,Y0,SC=UX0,UY0,USC
def side(w,hh,sc,sgn):
    q=4 if sgn>0 else 2
    xs=X0+(np.arange(w//q)+.5)*q/sc;ys=Y0+(hh-(np.arange(hh//q)+.5)*q)/sc
    X,Y=np.meshgrid(xs,ys);sel=N[:,2]*sgn>.02;vv=V[sel]
    d,i=cKDTree(vv[:,:2]).query(np.c_[X.ravel(),Y.ravel()],k=3)
    z=(vv[i,2]).max(1)*1.0 if sgn>0 else vv[i,2].min(1)
    near=d[:,0]<.08;p=np.c_[X.ravel(),Y.ravel(),z+sgn*.05];p[~near]=vv[i[~near,0]]
    for _ in range(10):
        o=np.concatenate([outer(c) for c in np.array_split(p[near],4)]);p[near,2]-=sgn*np.clip(o,-.1,.1)*.8
    bad=np.abs(np.concatenate([outer(c) for c in np.array_split(p,4)]))>.03;p[bad]=vv[i[bad,0]]
    img=p.reshape(len(ys),len(xs),3)
    up=lambda a,k:np.asarray(ndi.zoom(a,(k,k)+(1,)*(a.ndim-2),order=1,grid_mode=True,mode='nearest'),np.float32)
    s=2 if q==4 else 1
    p2=up(img,s) if s>1 else img
    pf=p2.reshape(-1,3);C=lambda f:np.concatenate([f(c) for c in np.array_split(pf,8)])
    ds=np.stack([C(f).reshape(p2.shape[:2]) for f in parts],-1);fr=C(lambda c:np.stack(fringe(c),-1)).reshape(*p2.shape[:2],3)
    log('dist',sgn);k=hh//p2.shape[0]
    return up(p2,k),up(ds,k),up(fr,k)
def hexc(h): return np.array([int(h[i:i+2],16) for i in(0,2,4)],np.float32)/255
def paint(p,ds,fr,sc,sgn):
    H_,W_=p.shape[:2];r=np.argmin(ds,-1)
    # A few badly sampled white specks in the scarf: merge small patches into the large ones around them
    for c in range(6):
        l,n=ndi.label(r==c);z=np.bincount(l.ravel());sm=(z<500)[l]&(l>0)
        if sm.any(): ix=ndi.distance_transform_edt(ndi.binary_dilation(sm,iterations=6),return_distances=False,return_indices=True);q=ndi.binary_dilation(sm,iterations=6);r=np.where(q,r[tuple(ix)],r);ds=np.where(q[...,None],ds[tuple(ix)],ds);p=np.where(q[...,None],p[tuple(ix)],p);fr=np.where(q[...,None],fr[tuple(ix)],fr)
    S=lambda q,f:snoise(q,f).astype(np.float32)
    def sf(q,f,o=3):
        s=0;a=1;t=0
        for i in range(o): s=s+a*S(q+i*7.3,f);t+=a;a*=.5;f*=2.03
        return s/t
    n1=sf(p,1.2);n2=sf(p+3,5,3);n3=sf(p+8,22,2);n4=sf(p*[1,1.25,1]+15,9,3)
    # White body: hand-shaped clay, warm white, with faint fingerprints and smears
    base=hexc('e2e1df')[None,None]*(1+.012*n1[...,None]+.014*n2[...,None])
    e=sst(-.60,-.02,np.minimum(np.minimum(head2(p[...,:2].reshape(-1,2)),belly2(p[...,:2].reshape(-1,2))),arm2(p[...,:2].reshape(-1,2))).reshape(H_,W_))[...,None]
    base=base*(1-e*np.array([.10,.095,.08])) # Slightly cooler at the edges, which gives the white body its volume
    smth=np.exp(-(((p[...,0]-P(487,0)[0])/.42)**2+((p[...,1]-P(0,815)[1])/.42)**2)**2) # A very smooth area on the right of the belly
    ht=(.015*np.abs(n4)+.010*n2+.0026*n3)*(1-.75*smth)
    dent=np.zeros((H_,W_),np.float32);R2=np.random.default_rng(3)
    for i in range(150):
        x,y=R2.random()*W_,R2.random()*H_;b=R2.random()**2;a=(4+11*b)*sc/340;bb=a*(1+1.6*R2.random());th=R2.normal(.4,.9);m=int(bb*2.4+3);x0,y0=int(x),int(y)
        if x0<m or y0<m or x0>=W_-m or y0>=H_-m: continue
        yy,xx=np.mgrid[-m:m+1,-m:m+1];u=xx*np.cos(th)+yy*np.sin(th);v=-xx*np.sin(th)+yy*np.cos(th)
        s=dent[y0-m:y0+m+1,x0-m:x0+m+1];np.maximum(s,(.4+.6*R2.random())*np.exp(-((u/bb)**2+(v/a)**2)**1.3),out=s)
    ht=ht-.008*dent*(1-smth)
    if sgn>0:
        for cx,cy in((372,639),(503,639)):
            c=P(cx,cy);dd=np.hypot((p[...,0]-c[0])/.188,(p[...,1]-c[1])/.166);a=(.74*np.exp(-dd**2.0*1.0)*(1+.10*n2))[...,None];base=base*(1-a)+hexc('f49a98')*a
    hatc=hexc('c1262b')*(1+.09*n1[...,None]+.05*n2[...,None]);hh=.016*n2+.0035*n3+.010*np.abs(n4)
    g1=S(p,11.);g2=S(p+5,21.);g3=S(p+9,38.);pit=sst(-.05,-.75,g1*.6+g2*.6);tr=hexc('e0dfdc')*(1-.07*pit[...,None]*np.array([.9,1,1.15]));th_=.028*g1+.019*g2+.005*g3-.004*pit
    nh=p[...,2]-nz[2];no=hexc('ffa233')*(1+.05*n2[...,None])*(1-.05*sst(.55,1,np.cos(nh*52))[...,None])
    dk=hexc('35262a')*(1+.15*n2[...,None])
    g,ln,fm=fr[...,0],fr[...,1],fr[...,2]
    scf=hexc('6aa3cf')*(1+.035*n1[...,None]+.03*n2[...,None])*(1-.20*g[...,None])*(1-.10*ln[...,None]);sh=.009*n2+.0025*n3+.012*np.abs(n4)-.030*g-.012*ln
    cols=[base,hatc,tr,no,dk,scf];hs=[ht,hh,th_,.002*n2,.004*n2,sh];rg=[.60,.42,.78,.42,.40,.44]
    alb=np.zeros_like(base);h=np.zeros((H_,W_),np.float32);ro=np.zeros((H_,W_),np.float32)
    for i in range(6): m=r==i;alb[m]=cols[i][m];h[m]=hs[i][m];ro[m]=rg[i]
    ro+=.10*n2*(r==0)
    sd=np.sort(ds,-1);gap=sd[...,1]-sd[...,0];own=(r==0)|(r==2)
    alb*=1-(np.exp(-gap/.030)[...,None]*np.where(own[...,None],np.array([.26,.27,.25]),.34))
    gx=np.gradient(ndi.gaussian_filter(h,.8),axis=1)*sc;gy=-np.gradient(ndi.gaussian_filter(h,.8),axis=0)*sc
    f=sst(.0,.02,gap);gx*=f;gy*=f
    nr=np.stack([-gx,-gy,np.ones_like(gx)],-1);nr/=np.linalg.norm(nr,axis=-1,keepdims=True)
    return np.clip(alb,0,1),nr*.5+.5,np.clip(ro,0,1)
A=np.zeros((2048,2048,3),np.float32);A[:]=hexc('dddcda');M=np.zeros_like(A);M[:]=(.5,.5,1);O=np.full((2048,2048),.6,np.float32)
for w,hh,sc,sgn,x0,y1 in((1360,2048,SC,1,0,2048),(680,1024,SC*.5,-1,1364,2044)):
    p,ds,fr=side(w,hh,sc,sgn);a,n,o=paint(p,ds,fr,sc,sgn)
    A[y1-hh:y1,x0:x0+w]=a;M[y1-hh:y1,x0:x0+w]=n;O[y1-hh:y1,x0:x0+w]=o;log('painted',sgn)
sv=lambda a,f:Image.fromarray((np.clip(a,0,1)*255+.5).astype(np.uint8)).save(f)
sv(A,'albedo.png');sv(M,'normal.png');sv(O,'rough.png')
