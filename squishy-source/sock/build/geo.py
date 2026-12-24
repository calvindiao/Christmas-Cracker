"""Christmas stocking: SDF body. 1 unit = 112 px of the reference picture, origin at (432,670). The bag uses the same coordinates, see bag/."""
import numpy as np, pickle, time
from scipy import ndimage as ndi
from scipy.spatial import cKDTree
from skimage import measure
from PIL import Image
from matplotlib.path import Path
rng=np.random.default_rng(7); T0=time.time()
def log(*a): print(f'{time.time()-T0:5.1f}s',*a,flush=True)
K=lambda x,y:((200+x/4-432)/112,(670-470-y/4)/112) # Pixels of the stocking area of the reference picture enlarged 4 times -> units
# ---------- Noise
_perm=rng.random((64,64,64)).astype(np.float32)
def noise(p,f):
    q=(np.asarray(p,np.float32)*f+100)%64
    return ndi.map_coordinates(_perm,[q[...,0],q[...,1],q[...,2]],order=1,mode='grid-wrap')*2-1
def fbm(p,f,o=3):
    s=0;a=1;t=0
    for i in range(o): s=s+a*noise(np.asarray(p)+i*7.3,f);t+=a;a*=.5;f*=2.03
    return s/t
def smin(a,b,k): h=np.maximum(k-np.abs(a-b),0)/k; return np.minimum(a,b)-h*h*k*.25
def smax(a,b,k): return -smin(-a,-b,k)
def ss(a,b,x): t=np.clip((x-a)/(b-a),0,1);return t*t*(3-2*t)
# ---------- Outline -> 2D distance field
G0,GS,GN=np.array([-2.5,-2.7]),.01,(500,480)
_gx,_gy=np.meshgrid(G0[0]+np.arange(GN[1])*GS,G0[1]+np.arange(GN[0])*GS)
def spline(pts,n=10,cyc=True):
    P=np.array([K(*q) for q in pts]);m=len(P);o=[]
    for i in range(m if cyc else m-1):
        a,b,c,d=[P[j%m] if cyc else P[np.clip(j,0,m-1)] for j in(i-1,i,i+1,i+2)]
        for t in np.arange(n)/n: o.append(.5*(2*b+(c-a)*t+(2*a-5*b+4*c-d)*t*t+(3*b-a-3*c+d)*t**3))
    return np.array(o)
def field(poly,sg=True):
    D=np.r_[poly,poly[:1]] if sg else poly;s=np.r_[0,np.cumsum(np.hypot(*np.diff(D,axis=0).T))];u=np.linspace(0,s[-1],int(s[-1]/.004));Q=np.c_[np.interp(u,s,D[:,0]),np.interp(u,s,D[:,1])]
    g=np.c_[_gx.ravel(),_gy.ravel()];d=cKDTree(Q).query(g)[0]
    if sg: d=np.where(Path(D).contains_points(g),-d,d)
    return d.reshape(GN).astype(np.float32)
def smp(F,p): return ndi.map_coordinates(F,[(p[...,1]-G0[1])/GS,(p[...,0]-G0[0])/GS],order=1,mode='nearest')
SOCK=[(590,300),(588,450),(590,600),(596,690),(588,770),(548,852),(465,912),(360,952),(240,985),(140,1055),(76,1160),(52,1290),(62,1410),(110,1520),(200,1618),(320,1682),(450,1712),(620,1716),(900,1720),(1200,1715),(1430,1690),(1580,1615),(1680,1490),(1728,1330),(1742,1180),(1722,1010),(1690,850),(1676,700),(1676,560),(1682,420),(1660,300),(1500,240),(1100,240),(750,250)]
CUFF=[(498,230),(536,166),(640,124),(800,96),(1000,76),(1300,50),(1500,50),(1640,74),(1712,132),(1744,230),(1748,330),(1728,398),(1680,424),(1590,412),(1480,412),(1340,402),(1200,420),(1080,434),(950,440),(800,466),(680,494),(592,528),(540,512),(502,440),(487,330)]
CUT=[(300,700),(338,900),(352,955),(380,1005),(432,1112),(500,1250),(542,1420),(564,1560),(576,1712),(585,1900)]
TREE=[(1165,696),(1232,706),(1330,790),(1396,856),(1416,902),(1402,950),(1394,984),(1442,1022),(1480,1066),(1472,1104),(1456,1126),(1512,1170),(1547,1240),(1532,1312),(1474,1360),(1390,1371),(1318,1350),(1288,1396),(1210,1421),(1132,1402),(1086,1364),(1020,1396),(930,1402),(862,1352),(835,1272),(860,1202),(904,1160),(886,1108),(902,1056),(950,1000),(966,974),(934,926),(946,886),(1030,790),(1100,712)]
TRUNK=[(1104,1372),(1200,1366),(1312,1372),(1322,1440),(1328,1488),(1300,1506),(1200,1512),(1122,1516),(1088,1496),(1094,1430)]
SN1=[(990,950),(1060,958),(1112,942),(1200,938),(1270,920),(1322,906),(1376,913),(1397,945),(1382,975),(1314,989),(1286,1016),(1240,1023),(1190,1003),(1120,1010),(1080,1035),(1030,1040),(984,1018),(964,984)]
SN2=[(935,1147),(980,1148),(1020,1161),(1120,1158),(1220,1146),(1290,1128),(1360,1120),(1410,1107),(1450,1122),(1457,1156),(1430,1186),(1360,1195),(1310,1212),(1240,1216),(1174,1240),(1134,1280),(1097,1291),(1064,1270),(1038,1240),(980,1233),(920,1229),(893,1200),(904,1165)]
def starp(c,R,r,rot): return [(c[0]+q*np.sin(rot+i*np.pi/5),c[1]-q*np.cos(rot+i*np.pi/5)) for i in range(10) for q in[(R,r)[i%2]]]
_tg=lambda P,k=.955,c=(1190,1130):[(c[0]+(x-c[0])*k,c[1]+(y-c[1])*k) for x,y in P] # Shrink the whole tree a little: raised parts are nearer the camera and look larger
TREE,TRUNK,SN1,SN2=[_tg(q) for q in(TREE,TRUNK,SN1,SN2)]
STAR_C=_tg([(1166,692)])[0]
def poly(pts): return np.array([K(*q) for q in pts])
Fs,Fc,Ft,Fk,F1,F2=[field(spline(x)) for x in(SOCK,CUFF,TREE,TRUNK,SN1,SN2)]
Fstar=field(poly(starp(STAR_C,82,43,-.09)))
_c=spline(CUT,10,False);Fcut=field(_c,False);_cx=np.interp(_gy.ravel(),_c[::-1,1],_c[::-1,0]).reshape(GN);Fcut=np.where(_gx>_cx,Fcut,-Fcut).astype(np.float32) # >0 on the red side
Fstar=ndi.gaussian_filter(Fstar,2.2)
# Use a smoothed distance field for the bulge, otherwise a ridge appears along the middle axis
Ds,Dc,Dt=[ndi.gaussian_filter(ss(0,w,-F),b/GS) for F,w,b in((Fs,1.5,.16),(Fc,.5,.10),(Ft,.35,.05))]
# ---------- Body
R=.50
def body(p):
    d=smp(Fs,p)-.0;dome=.20*smp(Ds,p);q0=d+R;q1=np.abs(p[:,2])-dome*(p[:,2]>0)-.05*dome-.07*(p[:,2]>0)-.04
    return np.minimum(np.maximum(q0,q1),0)+np.hypot(np.maximum(q0,0),np.maximum(q1,0))-R+.022*fbm(p,1.3,2)+.006*noise(p,4.2)
def plate(d2,b,h,r): # A plate with round edges lying on the surface of the body
    q0=d2+r;q1=b-(h-r);return np.minimum(np.maximum(q0,q1),0)+np.hypot(np.maximum(q0,0),np.maximum(q1,0))-r
def toe(p,b=None):
    b=body(p) if b is None else b;return smax(b-.055-.012*noise(p,2.1),smp(Fcut,p)+.02*noise(p,3.),.13)
def cuff(p):
    d=smp(Fc,p);re=.33;z=p[:,2]-.07;q0=d+re;q1=np.abs(z)-(.44+.07*smp(Dc,p)+.025*noise(p,1.1))
    return np.minimum(np.maximum(q0,q1),0)+np.hypot(np.maximum(q0,0),np.maximum(q1,0))-re+.020*fbm(p+4,1.6,2)
fr=lambda p,s:np.where(p[:,2]>.1,s,9.)
TH=.115
def tree(p,b=None): d=smp(Ft,p);b=body(p) if b is None else b;return fr(p,plate(d,b+.012*noise(p,2.6),TH+.03*smp(Dt,p),.085))
def trunk(p,b=None): b=body(p) if b is None else b;return fr(p,plate(smp(Fk,p),b,.095,.05))
dim=[K(*q) for q in _tg([(1318,945),(1388,1142)])]
_sc=np.array(K(*STAR_C)[:2])
def near(q): # Grid coordinates → space: cells near the star are more than twice as dense, so its tips can be formed
    p=np.array(q,copy=True);d=q[...,:2]-_sc;p[...,:2]=_sc+d*(1-.63*np.exp(-(d**2).sum(-1,keepdims=True)/.48**2));return p
def snow(p,b=None):
    b=body(p) if b is None else b;d=np.minimum(smp(F1,p),smp(F2,p));dm=sum(.030*np.exp(-((p[:,0]-c[0])**2+(p[:,1]-c[1])**2)/.0038) for c in dim)
    return fr(p,plate(d,b+dm+.006*noise(p,7),TH+.095,.05))
def star(p,b=None): d=smp(Fstar,p);b=body(p) if b is None else b;return fr(p,plate(d,b,TH+.055+.045*ss(0,.13,-d),.04))
PN=('body','cuff','toe','tree','trunk','snow','star')
def alld(p):
    b=body(p);return [b,cuff(p),toe(p,b),tree(p,b),trunk(p,b),snow(p,b),star(p,b)]
KS=(0,.035,.02,.018,.018,.012,.012)
def outer(p):
    L=alld(p);d=L[0]
    for f,k in zip(L[1:],KS[1:]): d=smin(d,f,k)
    return d
def core(p): b=body(p);return smin(smin(b,cuff(p),.10),toe(p,b),.06)
def grad(f,p,e=.006):
    g=np.stack([f(p+np.eye(3)[i]*e)-f(p-np.eye(3)[i]*e) for i in range(3)],-1);return g/np.maximum(np.linalg.norm(g,axis=1,keepdims=True),1e-9)
lo=np.array([-2.25,-2.35,-.85]);hi=np.array([2.1,1.95,1.12])
def mc(f,h,iso=0):
    ax=[np.arange(a,b+h,h) for a,b in zip(lo,hi)];G=np.stack(np.meshgrid(*ax,indexing='ij'),-1).reshape(-1,3)
    v=np.concatenate([f(c) for c in np.array_split(G,8)]).reshape([len(a) for a in ax])
    V,F,_,_=measure.marching_cubes(v.astype(np.float32),iso,spacing=(h,)*3);V=V+lo
    for _ in range(3): V=V-grad(f,V)*np.clip(f(V)-iso,-h*.4,h*.4)[:,None]
    fn=np.cross(V[F[:,1]]-V[F[:,0]],V[F[:,2]]-V[F[:,0]]);g=grad(f,V[F].mean(1))
    if (fn*g).sum()<0: F=F[:,::-1]
    return V,F
# ---------- Texture layout: front 1600×1600 at the upper left, back 420×420 on the right, 2048² in total
X0,Y0,WU=-2.1,-2.3,4.2;SF=1600/WU;SB=420/WU
def uvmap(p,back):
    u=np.where(back,1616+(p[:,0]-X0)*SB,(p[:,0]-X0)*SF+4);v=np.where(back,8+(p[:,1]-Y0)*SB,(p[:,1]-Y0)*SF+440)
    return np.c_[u,v]/2048
