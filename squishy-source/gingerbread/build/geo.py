"""Gingerbread squishy: SDF body -> shell shards, soft core, bag film, maps. 1 unit = 100 ref px."""
import numpy as np, pickle, time
from scipy import ndimage as ndi
from scipy.spatial import cKDTree
from skimage import measure
from PIL import Image
rng=np.random.default_rng(7); T0=time.time()
def log(*a): print(f'{time.time()-T0:5.1f}s',*a,flush=True)
P=lambda x,y:((x-445)/100,(650-y)/100)
C=lambda x,y:P(x/2+210,y/2+330)
# ---------- noise
_perm=rng.random((64,64,64)).astype(np.float32)
def noise(p,f):
    q=(np.asarray(p,np.float32)*f+100)%64
    return ndi.map_coordinates(_perm,[q[...,0],q[...,1],q[...,2]],order=1,mode='grid-wrap')*2-1
def fbm(p,f,o=3):
    s=0;a=1;t=0
    for i in range(o): s=s+a*noise(np.asarray(p)+i*7.3,f);t+=a;a*=.5;f*=2.03
    return s/t
# ---------- sdf helpers
def smin(a,b,k):
    h=np.maximum(k-np.abs(a-b),0)/k; return np.minimum(a,b)-h*h*k*.25
def cap2(p,a,b,ra,rb):
    a=np.array(a);b=np.array(b);ab=b-a;t=np.clip(((p-a)@ab)/(ab@ab),0,1)
    return np.linalg.norm(p-a-t[...,None]*ab,axis=-1)-(ra+(rb-ra)*t)
def ell(p,c,r):
    q=(p-np.array(c))/np.array(r);k0=np.linalg.norm(q,axis=-1);k1=np.linalg.norm(q/np.array(r),axis=-1)
    return k0*(k0-1)/np.maximum(k1,1e-6)
def poly3(p,pts,r):
    d=np.full(len(p),9e9)
    for a,b in zip(pts[:-1],pts[1:]):
        ab=b-a;t=np.clip(((p-a)@ab)/(ab@ab),0,1);d=np.minimum(d,((p-a-t[:,None]*ab)**2).sum(-1))
    return np.sqrt(d)-r
def catmull(pts,n=7):
    P_=np.array([2*np.array(pts[0])-pts[1],*pts,2*np.array(pts[-1])-pts[-2]],float);o=[]
    for i in range(1,len(P_)-2):
        for t in np.arange(n)/n:
            a,b,c,d=P_[i-1:i+3];o.append(.5*(2*b+(c-a)*t+(2*a-5*b+4*c-d)*t*t+(3*b-a-3*c+d)*t**3))
    o.append(P_[-2]);return np.array(o)
# ---------- body
def body2(q):
    d=ell(q,P(445,503),(1.19,.92))
    tor=cap2(q,P(445,640),P(445,760),.92,1.10)
    arm=np.minimum(cap2(q,P(400,655),P(290,661),.58,.55),cap2(q,P(490,655),P(596,661),.58,.55))
    leg=np.minimum(cap2(q,P(405,760),P(342,876),.80,.73),cap2(q,P(485,760),P(548,876),.80,.73))
    b=smin(tor,arm,.35);b=smin(b,leg,.12)
    return smin(d,b,.30)
R=.52
def body(p):
    d=body2(p[:,:2])
    dome=.10*np.clip(-d/1.0,0,1)
    q0=d+R;q1=np.abs(p[:,2])-dome-.06*(p[:,2]>0)
    s=np.minimum(np.maximum(q0,q1),0)+np.hypot(np.maximum(q0,0),np.maximum(q1,0))-R
    return s+.012*fbm(p,2.2,2)
def hat(p):
    a=ell(p,(*P(440,447),.05),(1.21,1.02,.66))
    def c3(a,b,ra,rb):
        a=np.array(a);b=np.array(b);ab=b-a;t=np.clip(((p-a)@ab)/(ab@ab),0,1)
        return np.linalg.norm(p-a-t[:,None]*ab,axis=1)-(ra+(rb-ra)*t)
    b=c3((*P(372,415),.08),(*P(312,455),.10),.50,.33);c=c3((*P(312,455),.10),(*P(277,515),.10),.33,.17)
    s=smin(smin(a,b,.25),c,.12)
    # cut the hat along the brim so that it does not wrap the face
    x=p[:,0]*100+445;py=650-p[:,1]*100
    brim=np.interp(x,[230,300,335,380,440,500,560,620],[640,560,492,455,432,428,445,470])
    cut=(py-brim)/100
    s=np.maximum(s,cut*.9)
    fold=.03*np.sin((x*.8+py)*.16+2*noise(p,1.2))*np.clip((400-x)/90,0,1)
    return s+fold
trim_c=catmull([(*P(343,484),.10),(*P(372,461),.30),(*P(408,443),.42),(*P(450,434),.46),(*P(492,434),.42),(*P(528,444),.30),(*P(548,458),.12)],6)
trim_b=trim_c*[1,1,-1]
def wool(p):
    q=p+.03*np.stack([noise(p,6),noise(p+9,6),noise(p+19,6)],-1)
    g=q*9.; b=np.abs(np.sin(g[:,0]+1.3*np.sin(g[:,1]*.7))*np.sin(g[:,1]*1.1+g[:,2]))
    return .055*b+.03*noise(p,11)
def trim(p,det=True):
    s=np.minimum(poly3(p,trim_c,.30),poly3(p,trim_b,.30)); return s-(wool(p)-.03 if det else 0)
def pom(p,det=True):
    s=np.linalg.norm(p-np.array([*P(265,533),.08]),axis=1)-.385; return s-(wool(p)-.02 if det else 0)
def frontz(xy,f,z0=1.4):
    p=np.c_[xy,np.full(len(xy),z0)].astype(float)
    for _ in range(60): p[:,2]-=np.clip(f(p),-.2,.2)*.8
    return p
def base(p): return np.minimum(body(p),np.minimum(hat(p),trim(p,False)))
def lift(pts,dz,n=7):
    c=catmull(pts,n)[:, :2];q=frontz(c,body);q[:,2]+=dz;return q
ice=[lift([C(*q) for q in l],.035) for l in [
 [(160,578),(131,603),(155,643),(121,664),(140,688),(155,700),(137,722),(150,748)],
 [(777,572),(792,590),(764,625),(801,660),(792,690),(772,715),(776,738)],
 [(152,1042),(160,1086),(215,1073),(235,1130),(290,1106),(322,1160),(371,1130)],
 [(563,1133),(600,1163),(640,1104),(700,1131),(720,1072),(768,1086),(778,1038)]]]
smile=lift([P(404,536),P(412,556),P(428,567),P(446,571),P(464,567),P(480,556),P(488,536)],.015)
dots=lambda L:frontz(np.array([P(*q) for q in L]),body)
btn=dots([(447,667),(446,728),(446,786)]);eye=dots([(409,502),(481,502)])
def spheres(p,cs,r,fz): return np.min([ell(p,c+[0,0,.02],(r,r,r*fz)) for c in cs],0)
def icing(p): return np.min([poly3(p,c,.088) for c in ice],0)
def buttons(p): return spheres(p,btn,.178,.75)
def choc(p): return np.minimum(poly3(p,smile,.062),spheres(p,eye,.118,.85))
col=[]
for dy in (-8,8):
    c=catmull([P(331,585+dy*.8),P(352,597+dy),P(385,606+dy),P(446,614+dy),P(508,604+dy),P(536,595+dy),P(559,583+dy*.8)],5);q=frontz(c,body);q[:,2]=np.maximum(q[:,2],.12)+.05;col.append(q)
bz=frontz(np.array([P(446,617)]),body)[0,2]
def bow(p):
    s=np.min([poly3(p,c,.088) for c in col],0)
    k=ell(p,(*P(446,616),bz+.17),(.185,.18,.19))
    x=np.abs(p[:,0]-P(446,0)[0]);y=p[:,1]-P(0,618)[1]+.0*x;
    t=np.clip((x-.10)/.72,0,1.2);hh=.09+.25*np.clip(t,0,1)
    zc=bz+.13-.12*t*t; thick=.075+.075*np.sin(np.clip(t,0,1)*np.pi*.8)
    q=np.stack([np.maximum(np.abs(x-.44)-.29,0),np.maximum(np.abs(y)-hh+.06,0),np.maximum(np.abs(p[:,2]-zc)-thick+.05,0)],-1)
    w=(np.linalg.norm(q,axis=1)-.085)*.85
    w=w+.05*np.cos(y/np.maximum(hh,.05)*5.2)*np.clip(1.25-t,0,1)*np.clip(t*3,0,1)+.03*np.exp(-((np.abs(y)-hh*.55)/.05)**2)*(t>.35)*0
    f=lambda a,b,ra,rb:poly3(p,np.array([a,b]),(ra+rb)/2)
    tz=frontz(np.array([P(366,668)]),body)[0,2]
    tail=np.min([f((*P(388,645),tz+.08),(*P(e,g),tz+.03),.06,.06) for e,g in((354,675),(365,682),(377,680))],0)
    return smin(smin(smin(s,w,.03),k,.03),tail,.05)
parts=[body,hat,lambda p:np.minimum(trim(p),pom(p)),icing,choc,bow,buttons]
def outer(p):
    d=body(p)
    for f,k in zip(parts[1:],(.03,.03,.025,.02,.03,.02)): d=smin(d,f(p),k)
    return d
def core(p): return smin(smin(body(p),hat(p),.08),smin(trim(p,False),pom(p,False),.05),.08)
def grad(f,p,e=.006):
    g=np.stack([f(p+np.eye(3)[i]*e)-f(p-np.eye(3)[i]*e) for i in range(3)],-1);return g/np.maximum(np.linalg.norm(g,axis=1,keepdims=True),1e-9)
lo=np.array([-2.75,-3.25,-.95]);hi=np.array([2.3,3.3,1.15])
def mc(f,h,iso=0):
    ax=[np.arange(a,b+h,h) for a,b in zip(lo,hi)];G=np.stack(np.meshgrid(*ax,indexing='ij'),-1).reshape(-1,3)
    v=np.concatenate([f(c) for c in np.array_split(G,8)]).reshape([len(a) for a in ax])
    V,F,_,_=measure.marching_cubes(v.astype(np.float32),iso,spacing=(h,)*3);V=V+lo
    lab=measure.label  # keep all parts, everything is connected
    for _ in range(2): V=V-grad(f,V)*np.clip(f(V)-iso,-h*.4,h*.4)[:,None]
    fn=np.cross(V[F[:,1]]-V[F[:,0]],V[F[:,2]]-V[F[:,0]]);g=grad(f,V[F].mean(1))
    if (fn*g).sum()<0: F=F[:,::-1]
    return V,F
