"""Textures: albedo / normal / rough. One straight projection each for front and back"""
from geo import *
import sys
D=pickle.load(open('geo.pkl','rb'));V,N=D['V'],D['N']
def side(w,sc,sgn,st):
    xs=X0+(np.arange(w//st)+.5)*st/sc;ys=Y0+WU-(np.arange(w//st)+.5)*st/sc;X,Y=np.meshgrid(xs,ys);sel=N[:,2]*sgn>.02;vv=V[sel]
    d,i=cKDTree(vv[:,:2]).query(np.c_[X.ravel(),Y.ravel()],k=3);z=vv[i,2].max(1) if sgn>0 else vv[i,2].min(1)
    near=d[:,0]<.07;p=np.c_[X.ravel(),Y.ravel(),z+sgn*.05];p[~near]=vv[i[~near,0]]
    for _ in range(9): p[near,2]-=sgn*np.clip(outer(p[near]),-.1,.1)*.8
    bad=np.abs(outer(p))>.03;p[bad]=vv[i[bad,0]]
    ds=np.stack(alld(p),-1);n=w//st;up=lambda a:ndi.zoom(a.reshape(n,n,-1),(st,st,1),order=1,grid_mode=True,mode='nearest').astype(np.float32);log('side',sgn);return up(p),up(ds)
def hexc(h): return np.array([int(h[i:i+2],16) for i in(0,2,4)],np.float32)/255
def lines(w,sc,n,seed,ln,wd,bend=1.): # Fine creases from shaping by hand: short curved lines, low on one side and high on the other
    r=np.random.default_rng(seed);h=np.zeros((w,w),np.float32)
    for _ in range(n):
        x,y=r.random(2)*w;L=r.uniform(*ln)*sc;b=max(.7,r.uniform(*wd)*sc);th=r.normal(-.35,.7);k=r.normal(0,.6*bend)/L;m=int(L/2+b*3+2);x0,y0=int(x),int(y)
        if x0<m or y0<m or x0>=w-m or y0>=w-m: continue
        yy,xx=np.mgrid[-m:m+1,-m:m+1];u=xx*np.cos(th)+yy*np.sin(th);v=-xx*np.sin(th)+yy*np.cos(th)-k*u*u-.6*b*np.sin(u/L*9+x);e=np.clip(1-(2*u/L)**2,0,1)**.7
        h[y0-m:y0+m+1,x0-m:x0+m+1]+=r.uniform(.35,1)*e*(-np.exp(-(v/b)**2)+.35*np.exp(-((v-1.9*b)/b)**2))
    return h
def flake(X,Y,c,R_,rot,sx): # Six-armed snowflake: returns the distance to its skeleton
    x=(X-c[0])/sx;y=Y-c[1];d=np.full(X.shape,9.,np.float32)
    def seg(a,b): 
        nonlocal d
        a=np.array(a);b=np.array(b);ab=b-a;t=np.clip(((x-a[0])*ab[0]+(y-a[1])*ab[1])/(ab@ab),0,1);d=np.minimum(d,np.hypot(x-a[0]-t*ab[0],y-a[1]-t*ab[1]))
    for i in range(6):
        a=rot+i*np.pi/3;e=lambda q,w=0:(R_*(q*np.cos(a)-w*np.sin(a)),R_*(q*np.sin(a)+w*np.cos(a)));seg((0,0),e(.93))
        for s in(1,-1): seg(e(.52),e(.78,.27*s))
    return d
def paint(p,ds,sc,sgn):
    w=p.shape[0];bias=np.array([0,0,.002,.012,.010,.012,-.020],np.float32);q=ds-bias;r=np.argmin(q,-1);X,Y=p[...,0],p[...,1]
    G=lambda a,s:ndi.gaussian_filter(a,s*sc)
    n1=fbm(p,1.1,3);n2=fbm(p+3,5,3);n3=fbm(p+8,24,2);n4=noise(p+5,52);rg=np.random.default_rng(5)
    leather=G(rg.normal(0,1,(w,w)).astype(np.float32),.0085);leather/=leather.std() # Fine grain of the clay surface
    lump=ndi.zoom(ndi.gaussian_filter(rg.normal(0,1,(w//8+1,w//8+1)),.085*sc/8),8,order=1)[:w,:w];lump=(lump/lump.std()).astype(np.float32)
    # Fingerprints: a few oval groups of fine parallel arcs
    fp=np.zeros((w,w),np.float32)
    for cx,cy,a0,s in [(-.75,-.95,.4,.24),(.05,.55,-.5,.26),(-1.55,-1.2,1.1,.22),(1.35,-1.35,.2,.25),(-.35,1.25,.1,.22),(1.05,1.2,-.3,.24),(-.3,-1.6,.9,.22)]:
        x=X-cx;y=Y-cy;u=x*np.cos(a0)+y*np.sin(a0);v=-x*np.sin(a0)+y*np.cos(a0);e=np.exp(-((u/s)**2+(v/(s*1.25))**2)**1.6);fp+=e*np.sin((np.hypot(u*1.25,v+.55*s)+.012*n2)*2*np.pi/.026)
    cr=.8*lines(w,sc,34 if sgn>0 else 20,3,(.08,.34),(.007,.014))+.45*lines(w,sc,130 if sgn>0 else 60,9,(.03,.09),(.005,.009))
    pit=lines(w,sc,300 if sgn>0 else 60,12,(.012,.03),(.005,.010))
    clay=.0048*lump+.0005*leather+.00028*fp+.0040*cr+.0030*pit+.005*n2+.0004*n3
    e_=lambda a:a[...,None]
    red=hexc('a3111a')*(1+.05*e_(n1)+.035*e_(n2)+.014*e_(n3)+.008*e_(leather))*(1-.12*e_(np.clip(-cr,0,1)))+hexc('401418')*.10*e_(np.clip(n1,0,1))
    cream=hexc('dbd6cb')*(1+.022*e_(n1)+.018*e_(n2)+.008*e_(leather))*(1-np.array([.05,.065,.10],np.float32)*e_(np.clip(-cr-.6*pit,0,1)));cream=cream*(1-np.array([.0,.02,.05],np.float32)*e_(np.clip(-n2,0,1)))
    green=hexc('1e5735')*(1+.08*e_(n1)+.07*e_(n2)+.05*e_(n3)+.03*e_(leather))*(1-.16*e_(np.clip(-cr,0,1)))
    brown=hexc('412519')*(1+.10*e_(n2)+.08*e_(n3));white=hexc('dfddd6')*(1+.012*e_(n2));yel=hexc('f5c21c')*(1+.03*e_(n2))
    cols=[red,cream,cream,green,brown,white,yel];hs=[clay,.0056*lump+.0005*leather+.00022*fp+.0036*cr+.0034*pit+.005*n2,None,.0034*lump+.0006*leather+.0026*cr+.003*n2,.003*lump+.0016*leather+.004*n2,.0012*lump+.0004*leather,.0010*lump+.0004*leather];hs[2]=hs[1]
    ro_=[.52,.66,.66,.50,.52,.36,.32];alb=np.zeros(p.shape,np.float32);h=np.zeros((w,w),np.float32);ro=np.zeros((w,w),np.float32)
    for i in range(7): m=r==i;alb[m]=np.broadcast_to(cols[i],p.shape)[m];h[m]=hs[i][m];ro[m]=ro_[i]
    ro+=.05*n2+.03*n1
    # Seams: a thin dark line where two pieces of clay meet, plus a little contact shadow (the ring where decorations press on the body)
    sd=np.sort(q,-1);gap=sd[...,1]-sd[...,0]
    orn=np.minimum.reduce([ds[...,k] for k in(3,4,5,6)]);sh=np.zeros((w,w),np.float32)
    if sgn>0:
        on=(r>=3).astype(np.float32);k=int(.035*sc);sf=G(ndi.shift(on,(k,k*.8),order=0),.028);sh=np.clip(sf,0,1)*(r<3)*.42;up=(r>=5).astype(np.float32);sf=G(ndi.shift(up,(k*.6,k*.5),order=0),.018);sh=np.maximum(sh,sf*((r==3)|(r==4))*.40);tr=((r==3)).astype(np.float32);sf=G(ndi.shift(tr,(k*.9,k*.4),order=0),.02);sh=np.maximum(sh,sf*(r==4)*.5)
    seam=np.exp(-gap/.012)*((r<3)|(r==4));dk=(1-.50*seam)*(1-sh);tint=np.where((r==1)[...,None]|(r==2)[...,None],np.array([.75,1.05,1.25],np.float32),np.array([.85,1.05,1.05],np.float32))
    alb=alb*(1-(1-dk)[...,None]*tint)
    # ---- Snowflakes: too fine to model, so painted into the texture with some relief
    if sgn>0:
        for c,R_,rot,sx in((K(764,1062),.212,1.70,1.),(K(1515,732),.205,1.47,.80)):
            f=flake(X,Y,c,R_,rot,sx);rr=.0245;a=ss(rr+.003,rr-.003,f)*(r==0);shd=G(ndi.shift(a,(5,4),order=1),.010)*(1-a)*.55;alb=alb*(1-shd[...,None])
            dome=np.sqrt(np.clip(1-(f/rr)**2,0,1))*.020;alb=alb*(1-a[...,None])+hexc('e2e0da')*(1+.02*n2[...,None])*a[...,None];h=np.where(a>.5,dome,h*(1-a));ro=ro*(1-a)+.36*a
    hh=ndi.gaussian_filter(h,.8);gx=np.gradient(hh,axis=1)*sc;gy=-np.gradient(hh,axis=0)*sc;ed=ss(.0,.012,gap)[...,None];nr=np.stack([-gx,-gy,np.ones_like(gx)],-1);nr[...,:2]*=ed;nr/=np.linalg.norm(nr,axis=-1,keepdims=True)
    return np.clip(alb,0,1),nr*.5+.5,np.clip(ro,0,1)
if __name__=='__main__': # maps.py front|back|join. Results of side() are stored, so changing only colours needs no new computation
    import os
    J=dict(front=(1600,SF,1,4,440),back=(420,SB,-1,1616,8));m=sys.argv[1]
    if m in J:
        w,sc,sgn,x0,y0=J[m];f=f'side_{m}.npz'
        if os.path.exists(f) and os.path.getmtime(f)>max(os.path.getmtime('geo.py'),os.path.getmtime('geo.pkl')): z=np.load(f);p,ds=z['p'],z['ds']
        else: p,ds=side(w,sc,sgn,2);np.savez(f,p=p,ds=ds)
        a,n,o=paint(p,ds,sc,sgn);np.savez(f'tex_{m}.npz',a=(a*255+.5).astype(np.uint8),n=(n*255+.5).astype(np.uint8),o=(o*255+.5).astype(np.uint8));log('painted',m)
    else:
        A=np.zeros((2048,2048,3),np.uint8);A[:]=(184,22,30);M=np.zeros_like(A);M[:]=(128,128,255);O=np.full((2048,2048),128,np.uint8)
        for k,(w,_,_,x0,y0) in J.items(): z=np.load(f'tex_{k}.npz');t=2048-y0-w;A[t:t+w,x0:x0+w]=z['a'];M[t:t+w,x0:x0+w]=z['n'];O[t:t+w,x0:x0+w]=z['o']
        for a,f in((A,'albedo'),(M,'normal'),(O,'rough')):Image.fromarray(a).save(f+'.png')
        Image.open('albedo.png').crop((4,8,1604,1608)).resize((1200,1200)).save('/tmp/s/alb.png')
