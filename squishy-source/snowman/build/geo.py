"""Snowman: body, hat, fur trim, scarf and face shaped from SDFs. 1 unit = 112 px of the reference picture, origin at (432,670)."""
import numpy as np, pickle, time
from scipy import ndimage as ndi
from scipy.spatial import cKDTree
from skimage import measure
from PIL import Image
rng=np.random.default_rng(7); T0=time.time()
def log(*a): print(f'{time.time()-T0:5.1f}s',*a,flush=True)
U=112.
P=lambda x,y:((x-432)/U,(670-y)/U)
UX0,UY0,USC=-1.98,-2.42,1360/4.0          # Front texture: 1360x2048, 340 px per unit
_perm=rng.random((64,64,64)).astype(np.float32)
def noise(p,f):
    q=(np.asarray(p,np.float32)*f+100)%64
    return ndi.map_coordinates(_perm,[q[...,0],q[...,1],q[...,2]],order=1,mode='grid-wrap')*2-1
def snoise(p,f): # Smoother noise, for geometry
    q=np.asarray(p,np.float32)*f+100;i=np.floor(q);t=q-i;return noise((i+t*t*(3-2*t)-100)/f,f)
def fbm(p,f,o=3):
    s=0;a=1;t=0
    for i in range(o): s=s+a*noise(np.asarray(p)+i*7.3,f);t+=a;a*=.5;f*=2.03
    return s/t
def smin(a,b,k):
    h=np.maximum(k-np.abs(a-b),0)/k; return np.minimum(a,b)-h*h*k*.25
def sst(a,b,x): t=np.clip((x-a)/(b-a),0,1);return t*t*(3-2*t)
def ell(p,c,r):
    q=(p-np.array(c))/np.array(r);k0=np.linalg.norm(q,axis=-1);k1=np.linalg.norm(q/np.array(r),axis=-1)
    return k0*(k0-1)/np.maximum(k1,1e-6)
def sell(p,c,r,n): # A slightly squarer ellipse
    q=np.abs((p-np.array(c))/np.array(r))+1e-6;k=(q**n).sum(-1)**(1/n);g=np.sqrt((((q/k[...,None])**(n-1)/np.array(r))**2).sum(-1));t=np.clip((k-.12)/.6,0,1);t=t*t*(3-2*t);g=g*t+(1-t)*np.mean(1/np.array(r));return (k-1)/np.maximum(g,1e-6)
def cap2(p,a,b,ra,rb):
    a=np.array(a);b=np.array(b);ab=b-a;t=np.clip(((p-a)@ab)/(ab@ab),0,1)
    return np.linalg.norm(p-a-t[...,None]*ab,axis=-1)-(ra+(rb-ra)*t)
def poly(p,pts): # Distance to the polyline and position along it from 0 to 1
    d=np.full(len(p),9e9);s=np.zeros(len(p));L=np.r_[0,np.cumsum(np.linalg.norm(np.diff(pts,axis=0),axis=1))]
    for i,(a,b) in enumerate(zip(pts[:-1],pts[1:])):
        ab=b-a;t=np.clip(((p-a)@ab)/(ab@ab),0,1);q=((p-a-t[:,None]*ab)**2).sum(-1);m=q<d;d=np.where(m,q,d);s=np.where(m,(L[i]+t*(L[i+1]-L[i]))/L[-1],s)
    return np.sqrt(d),s
def catmull(pts,n=7):
    P_=np.array([2*np.array(pts[0])-pts[1],*pts,2*np.array(pts[-1])-pts[-2]],float);o=[]
    for i in range(1,len(P_)-2):
        for t in np.arange(n)/n:
            a,b,c,d=P_[i-1:i+3];o.append(.5*(2*b+(c-a)*t+(2*a-5*b+4*c-d)*t*t+(3*b-a-3*c+d)*t**3))
    o.append(P_[-2]);return np.array(o)
# ---------- Body: head + belly + two small hands
headc,bellyc=P(436,620),P(437,808)
head2=lambda q:sell(q,headc,(1.165,.80),2.35)
belly2=lambda q:sell(q,bellyc,(1.285,1.0),2.35)
def rell(q,c,r,a): # Tilted ellipse
    c_,s_=np.cos(a),np.sin(a);d=q-np.array(c);return sell(np.stack([d[...,0]*c_+d[...,1]*s_,-d[...,0]*s_+d[...,1]*c_],-1),(0,0),r,2.15)
def arm2(q): return np.minimum(rell(q,P(291,779),(.42,.665),-.47),rell(q,P(578,778),(.42,.665),.47))
def puff(d,p,R,dome,flat=.0):
    dm=dome*(1-np.exp(np.minimum(d,0)*2.2));z=p[:,2]
    q0=d+R;q1=np.abs(z)-np.where(z>0,dm,dm*.25)
    return np.minimum(np.maximum(q0,q1),0)+np.hypot(np.maximum(q0,0),np.maximum(q1,0))-R
def body(p,k=.16,det=True):
    q=p[:,:2]
    b=smin(puff(head2(q),p,.56,.20),puff(belly2(q),p,.58,.26),k)
    b=smin(b,puff(arm2(q),p-[0,0,.04],.36,.04),.055)
    return b+(.018*snoise(p,1.5)+.004*snoise(p+5,4.2) if det else 0)
# ---------- Hat
def c3(p,a,b,ra,rb):
    a=np.array(a);b=np.array(b);ab=b-a;t=np.clip(((p-a)@ab)/(ab@ab),0,1)
    return np.linalg.norm(p-a-t[:,None]*ab,axis=1)-(ra+(rb-ra)*t)
trim_c=catmull([P(322,589),P(335,575),P(358,563),P(394,550),P(437,543),P(487,545),P(521,555),P(538,564),P(550,576)],5)
def hat(p):
    a=ell(p,(*P(440,548),.06),(1.06,.925,.70))
    b=c3(p,(*P(392,512),.08),(*P(328,528),.12),.42,.26);c=c3(p,(*P(328,528),.12),(*P(286,568),.12),.26,.15)
    s=smin(smin(a,b,.16),c,.12)
    x=p[:,0]*U+432;y=670-p[:,1]*U
    brim=np.interp(x,(trim_c[:,0]*U+432),(670-trim_c[:,1]*U))+4;brim=np.where(x<306,680,brim)
    s=np.maximum(s,(y-brim)/U*.9)
    # A soft fold between the hanging tip and the body of the hat
    d,t=poly(p[:,:2],np.array([P(372,478),P(350,500),P(330,538)]))
    return s+.075*np.exp(-(d/.06)**2)*(p[:,2]>0)*np.sin(np.pi*np.clip(t*.8+.15,0,1))+.012*snoise(p+3,2.6)
def wool(p): return .030+.020*snoise(p,4.6)+.010*snoise(p+7,9.5) # The fur trim is kneaded white clay: low bumps, with fine grain left to the texture
def hb(p): return smin(body(p,det=False),hat(p),.1)
def trim(p,det=True):
    d,_=poly(p[:,:2],trim_c);v=hb(p)-.03;s=ell(np.stack([d,v],-1),(0,0),(.268,.215))
    return s-(wool(p)-.03 if det else 0)
pomc=(*P(265,583),.10)
def pom(p,det=True):
    s=np.linalg.norm(p-np.array(pomc),axis=1)-.300; return s-(wool(p)-.03 if det else 0)
def frontz(xy,f,z0=1.4):
    p=np.c_[xy,np.full(len(xy),z0)].astype(float)
    for _ in range(80): p[:,2]-=np.clip(f(p),-.2,.2)*.8
    return p
# ---------- Scarf: a wide band around the neck and two hanging ends with fringes
nb=lambda p:puff(sell(p[:,:2],P(436,705),(1.09,1.05),2.7),p,.56,.235)
sc_x=[300,330,363,400,437,475,510,545,572];sc_y=[696,701,706,710,711,709,705,699,692]
def scarf_band(p):
    x=p[:,0]*U+432;yc=(670-np.interp(x,sc_x,sc_y))/U;yc=np.where(p[:,2]<0,yc+.05*np.clip(-p[:,2]*3,0,1),yc)
    u=p[:,1]-yc;v=nb(p)-.005;w=(.222+.012*np.sin(x*.045))*(1-.24*sst(.92,1.26,np.abs(p[:,0]-.035)))
    # A thick strip with round edges, solid towards the inside
    a,b=np.abs(u)-(w-.12),v-(.125-.12)
    s=np.hypot(np.maximum(a,0),np.maximum(b,0))+np.minimum(np.maximum(a,b),0)-.12
    s=np.maximum(s,-(v+.35))
    return s*.92+.010*np.sin(u*15+2.2*snoise(p,1.1))*sst(.0,.06,v)+.014*snoise(p+11,2.6)
def tail(p,c,w0,w1,o0,o1,th,on=None):
    d,t=poly(p[:,:2],c);k=np.clip(t,0,1);ab=c[-1]-c[0];n=np.array([-ab[1],ab[0]])/np.linalg.norm(ab)
    j=np.argmin(((p[:,None,:2]-c[None])**2).sum(-1),1) if len(p)<1 else None
    # Position across (with sign)
    cx=np.stack([np.interp(k,np.linspace(0,1,len(c)),c[:,i]) for i in(0,1)],-1);u=((p[:,:2]-cx)@n)
    e=(p[:,:2]-c[-1])@(ab/np.linalg.norm(ab));w=w0+(w1-w0)*k
    a=np.abs(u)-(w-.075);v=(body(p,det=False) if on is None else on)-(o0+(o1-o0)*sst(0,.55,k));b=np.abs(v)-(th-.075);g=np.maximum(e+.06,-(p[:,:2]-c[0])@(ab/np.linalg.norm(ab))-.035)
    q=np.maximum(np.stack([a,b,g],-1),0);s=np.linalg.norm(q,axis=-1)+np.minimum(np.maximum(np.maximum(a,b),g),0)-.075;s=np.where(p[:,2]<0,np.maximum(s,.3),s)
    return s,u,e,w
tA=catmull([P(383,692),P(384,730),P(387,785),P(393,843)],5);tB=catmull([P(362,716),P(353,750),P(339,795),P(329,840)],5)
def tails(p):
    a,ua,ea,_=tail(p,tA,.185,.235,.03,.065,.10,smin(body(p,det=False),scarf_band(p),.30));b,ub,eb,_=tail(p,tB,.185,.195,.075,.06,.085)
    return a+.016*snoise(p+2,2.6),b+.016*snoise(p+8,2.6),ua,ea,ub,eb
FR=.165 # Length of the fringe
def fringe(p): # Grooves of the fringe, 0..1, only at the ends of the band
    a,b,ua,ea,ub,eb=tails(p);A=a<b;u=np.where(A,ua,ub);e=np.where(A,ea,eb);w=np.where(A,.445/5.5,.33/5.)
    g=np.abs(np.cos(np.pi*u/w+np.where(A,.0,np.pi/2)))**5
    m=sst(-FR-.012,-FR+.012,e);line=np.exp(-((e+FR)/.014)**2)
    return g*m,line,m
def scarf(p):
    a,b,ua,ea,ub,eb=tails(p);t=smin(a,b,.02);return smin(scarf_band(p),t,.02)
eye=frontz(np.array([P(391,609),P(478,609)]),body);btn=frontz(np.array([P(439,768),P(437,818)]),body)
smile=catmull([P(402,649),P(410,658),P(422,664),P(436,666),P(450,664),P(460,658),P(467,651)],4);smile=frontz(smile,body);smile[:,2]+=.010
nz=frontz(np.array([P(436,631)]),body)[0]
def dark(p):
    s=np.minimum(ell(p,eye[0]+[0,0,.02],(.102,.102,.085)),ell(p,eye[1]+[0,0,.02],(.102,.102,.085)))
    s=np.minimum(s,np.minimum(ell(p,btn[0]+[0,0,.02],(.099,.099,.085)),ell(p,btn[1]+[0,0,.02],(.086,.086,.075))))
    d,_=poly(p,smile);return np.minimum(s,d-.023)
def nose(p):
    s=c3(p,nz+[0,0,-.03],nz+[.0,-.02,.24],.158,.045);h=p[:,2]-nz[2];return s+.0025*np.cos(h*52)
parts=[body,hat,lambda p:np.minimum(trim(p),pom(p)),nose,dark,scarf]
def outer(p):
    d=body(p)
    for f,k in zip(parts[1:],(.03,.03,.02,.02,.025)): d=smin(d,f(p),k)
    return d
def core(p): return smin(smin(smin(body(p,det=False),hat(p),.08),smin(trim(p,False),pom(p,False),.05),.08),scarf_band(p)+.02,.08)
def grad(f,p,e=.006):
    g=np.stack([f(p+np.eye(3)[i]*e)-f(p-np.eye(3)[i]*e) for i in range(3)],-1);return g/np.maximum(np.linalg.norm(g,axis=1,keepdims=True),1e-9)
lo=np.array([-2.0,-2.5,-.95]);hi=np.array([1.95,2.2,1.35])
def mc(f,h,iso=0):
    ax=[np.arange(a,b+h,h) for a,b in zip(lo,hi)];G=np.stack(np.meshgrid(*ax,indexing='ij'),-1).reshape(-1,3)
    v=np.concatenate([f(c) for c in np.array_split(G,16)]).reshape([len(a) for a in ax])
    V,F,_,_=measure.marching_cubes(v.astype(np.float32),iso,spacing=(h,)*3);V=V+lo
    # Keep only the largest part
    from scipy.sparse import coo_matrix;from scipy.sparse.csgraph import connected_components
    _,l=connected_components(coo_matrix((np.ones(len(F)*2),(np.r_[F[:,0],F[:,1]],np.r_[F[:,1],F[:,2]])),(len(V),)*2),False);k=np.argmax(np.bincount(l));m=l==k;ix=np.cumsum(m)-1;F=ix[F[m[F].all(1)]];V=V[m]
    for _ in range(2): V=V-grad(f,V)*np.clip(f(V)-iso,-h*.4,h*.4)[:,None]
    fn=np.cross(V[F[:,1]]-V[F[:,0]],V[F[:,2]]-V[F[:,0]]);g=grad(f,V[F].mean(1))
    if (fn*g).sum()<0: F=F[:,::-1]
    return V,F
