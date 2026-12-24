from geo import *
V,F=mc(lambda q:outer(near(q)),.045);V=near(V)
def edge_in(p): return smp(Fstar,p)
_u=edge_in(V);_m=(_u<-.006)&(_u>-.075)&(np.abs(star(V))<.012) # Push points near the edge of the top of the star outwards, so its sides are steep and the tips do not collapse into a dark rim
_g=np.stack([edge_in(V+np.array([.004,0,0]))-edge_in(V-np.array([.004,0,0])),edge_in(V+np.array([0,.004,0]))-edge_in(V-np.array([0,.004,0]))],-1);_g/=np.maximum(np.linalg.norm(_g,axis=1,keepdims=True),1e-6)
_n=-.010-(np.clip(-_u,.010,.075)-.010)**1.7*(.065**-.7);V[_m,:2]+=(_g*(_n-_u)[:,None])[_m];print('star edge pts',_m.sum(),np.abs(_n-_u)[_m].max())
for _ in range(8): V[_m,2]-=np.clip(outer(V[_m]),-.03,.03)*.8
N=grad(outer,V);log('outer',V.shape,F.shape)
CV,CF=mc(core,.06,-.055);CN=grad(core,CV,.02);log('core',CV.shape,CF.shape)
print('bbox',V.min(0),V.max(0))
# ---------- seeds, variable density
area=np.linalg.norm(np.cross(V[F[:,1]]-V[F[:,0]],V[F[:,2]]-V[F[:,0]]),axis=1)/2
cand=V[F[rng.choice(len(F),40000,p=area/area.sum())]].mean(1)
NS=2500
# irregular pattern: random sites with a locally varying minimum distance (small splinters next to big plates)
rad=.038+.060*np.clip(noise(cand,2.3)*.8+.4+.35*rng.normal(size=len(cand)),0,1)
bz=noise(cand,.01)*0+cand[:,2];rad=np.where(bz<-.30,rad*2.6,rad*1.06)
seeds=[]
P2=np.zeros((0,3));
for i in range(len(cand)):
    if len(seeds) and np.min(((cand[i]-cand[seeds])**2).sum(1))<rad[i]**2: continue
    seeds.append(i)
    if len(seeds)==NS: break
# fill holes that no site covers
d,_=cKDTree(cand[seeds]).query(cand)
while d.max()>.2: j=int(np.argmax(d));seeds.append(j);d=np.minimum(d,np.linalg.norm(cand-cand[j],axis=1))
NS=len(seeds);print('NS',NS)
S=cand[seeds]
warp=lambda p:p+.018*np.stack([fbm(p,3.2,2),fbm(p+31,3.2,2),fbm(p+57,3.2,2)],-1)+.012*np.stack([noise(p,13),noise(p+5,13),noise(p+11,13)],-1)
W=warp(V);WS=warp(S);tree=cKDTree(WS);_,nn=tree.query(W,k=18)
bond={};shards=[];tri_poly=[[] for _ in range(NS)]
S2=(WS**2).sum(1)
same=(nn[F[:,0],0]==nn[F[:,1],0])&(nn[F[:,0],0]==nn[F[:,2],0])
for t,f in enumerate(F):
    if same[t]: tri_poly[nn[f[0],0]].append((t,np.eye(3),[-1,-1,-1]));continue
    cs=np.unique(nn[f,:12]);w=W[f]
    for c in np.unique(nn[f,:3]):
        B=np.eye(3);E_=[-1,-1,-1]
        for o in cs:
            if o==c: continue
            # keep |w-c|<=|w-o|  ->  2 w.(o-c) <= |o|^2-|c|^2
            s=B@(2*(w@(WS[o]-WS[c]))-(S2[o]-S2[c]))
            if (s<=0).all(): continue
            if (s>0).all(): B=None;break
            nB=[];nE=[];m=len(s)
            for i in range(m):
                j=(i+1)%m
                if s[i]<=0:
                    nB.append(B[i]);
                    if s[j]<=0: nE.append(E_[i])
                    else:
                        nE.append(E_[i]);a=s[i]/(s[i]-s[j]);nB.append(B[i]+(B[j]-B[i])*a);nE.append(int(o))
                elif s[j]<=0:
                    a=s[i]/(s[i]-s[j]);nB.append(B[i]+(B[j]-B[i])*a);nE.append(E_[i])
            B=np.array(nB);E_=nE
            if len(B)<3: B=None;break
        if B is not None: tri_poly[c].append((t,B,E_))
log('clipped')
fn=np.cross(V[F[:,1]]-V[F[:,0]],V[F[:,2]]-V[F[:,0]])
back=fn[:,2]<0
SV=dict(p=[],n=[],uv=[],s=[],ba=[],bb=[],ins=[],ty=[]);SI=[];nv=0
segs={};cent=np.zeros((NS,3));sarea=np.zeros(NS);nid=0
def bid(a,b):
    k=(min(a,b),max(a,b))
    if k not in bond: bond[k]=len(bond);segs[k]=[]
    return bond[k]
edge_v=[]
for c in range(NS):
    key={};P_=[];N_=[];BK=[];bs=[];ins=[];walls=[]
    for t,B,E_ in tri_poly[c]:
        p=B@V[F[t]];n=B@N[F[t]];n/=np.linalg.norm(n,axis=1,keepdims=True);ids=[]
        for i in range(len(p)):
            k=(*np.round(p[i]*2e4).astype(int),bool(back[t]))
            if k not in key: key[k]=len(P_);P_.append(p[i]);N_.append(n[i]);BK.append(back[t]);bs.append([]);ins.append(np.zeros(3))
            ids.append(key[k])
        for i in range(1,len(ids)-1):
            if ids[0]!=ids[i]!=ids[i+1]!=ids[0]:
                SI.append((nv+ids[0],nv+ids[i],nv+ids[i+1]))
                a=np.linalg.norm(np.cross(p[i]-p[0],p[i+1]-p[0]))/2;sarea[c]+=a;cent[c]+=a*(p[0]+p[i]+p[i+1])/3
        for i,o in enumerate(E_):
            if o<0: continue
            j=(i+1)%len(p)
            if np.linalg.norm(p[i]-p[j])<1e-5: continue
            b=bid(c,o);nn_=n[i]+n[j];inw=np.cross(nn_,p[j]-p[i]);inw/=np.linalg.norm(inw)+1e-9
            for q in(ids[i],ids[j]):
                if b not in bs[q]: bs[q].append(b)
                ins[q]=ins[q]+inw
            
            if S[c][2]>-.42: walls.append((ids[i],ids[j],inw,b))
            if c<o: segs[(c,o)].append((p[i],p[j]))
    if not P_: continue
    P_=np.array(P_);N_=np.array(N_);ins=np.array(ins);l=np.linalg.norm(ins,axis=1,keepdims=True);ins=np.where(l>1e-6,ins/np.maximum(l,1e-6),0)
    m=len(P_);A=lambda i:[(b[i] if len(b)>i else (b[0] if b else 65535)) for b in bs]
    SV['p'].append(P_);SV['n'].append(N_);SV['uv'].append(uvmap(P_,np.array(BK)));SV['s'].append(np.full(m,c));SV['ba'].append(A(0));SV['bb'].append(A(1));SV['ins'].append(ins);SV['ty'].append(np.zeros(m));nv+=m
    if walls:
        w=np.array([(a,b) for a,b,_,_ in walls]);iw=np.array([x[2] for x in walls]);bb=np.array([x[3] for x in walls])
        q=P_[w.ravel()];cs_=core(q);g=grad(core,q,.02);low=q-g*np.clip(cs_+.065,.05,.2)[:,None]
        # leave the lower rim slightly undercut, wax breaks conchoidally
        k=len(q);nn_=-np.repeat(iw,2,0);u=uvmap(q,np.array(BK)[w.ravel()]);ba=np.array(A(0))[w.ravel()];b2=np.array(A(1))[w.ravel()];ii=ins[w.ravel()]
        for pp,ty in((q,1),(low+ii*.012,2)):
            SV['p'].append(pp);SV['n'].append(nn_);SV['uv'].append(u);SV['s'].append(np.full(k,c));SV['ba'].append(ba);SV['bb'].append(b2);SV['ins'].append(ii);SV['ty'].append(np.full(k,ty))
        for e in range(len(w)):
            a,b=nv+2*e,nv+2*e+1;SI+= [(b,a,a+k),(b,a+k,b+k)]
        nv+=2*k
cent/=np.maximum(sarea,1e-9)[:,None]
SV={k:np.concatenate([np.asarray(x) for x in v]) for k,v in SV.items()};SI=np.array(SI);log('shell verts',nv,'tris',len(SI),'bonds',len(bond))
# ---------- bond graph
nb=len(bond);bp=np.zeros((nb,2),int);corner={};bm=np.zeros((nb,3));bl=np.zeros(nb);bc=np.full((nb,2),-1)
pk={}
for k,sg in segs.items():
    b=bond[k];bp[b]=k
    for a,q in sg:
        l=np.linalg.norm(a-q);bl[b]+=l;bm[b]+=l*(a+q)/2
        for x in(a,q): pk.setdefault(tuple(np.round(x*2e3).astype(int)),{}).setdefault(b,[0,x]);pk[tuple(np.round(x*2e3).astype(int))][b][0]+=1
bm/=np.maximum(bl,1e-9)[:,None]
cpos=[]
for k,d_ in pk.items():
    if len(d_)>=2:
        ci=len(cpos);cpos.append(list(d_.values())[0][1])
        for b in d_:
            if bc[b,0]<0: bc[b,0]=ci
            elif bc[b,1]<0: bc[b,1]=ci
cpos=np.array(cpos);log('corners',len(cpos),'bonds w/ 2 corners',(bc.min(1)>=0).mean())
bc[bc[:,0]<0]=0;m1=bc[:,1]<0;bc[m1,1]=bc[m1,0]
# ---------- core
_,cs=cKDTree(cent).query(CV)
dd=np.stack([body(CV),cuff(CV),toe(CV)],1);cr=np.argmin(dd,1)
# ---------- lattice
h=.25;l0=np.array([-2.95,-3.45,-.85]);dim=np.array([22,28,8])
G=np.stack(np.meshgrid(*[np.arange(n) for n in dim],indexing='ij'),-1).reshape(-1,3)*h+l0
cin=np.zeros(dim-1,bool)
sub=np.array([(a,b,c) for a in(.1,.5,.9) for b in(.1,.5,.9) for c in(.1,.5,.9)])
cc=np.stack(np.meshgrid(*[np.arange(n-1) for n in dim],indexing='ij'),-1).reshape(-1,3)
occ=np.mean([core(cc*h+l0+q*h)<-.02 for q in sub],0).reshape(dim-1);cin=occ>.12
log('cells',cin.sum())
# ---------- heightfield of top surface for chips/film
hx=np.arange(-3.0,3.0,.05);hy=np.arange(-4.4,4.4,.05)
HX,HY=np.meshgrid(hx,hy);top=np.full(HX.shape,-9.)
t2=cKDTree(V[:,:2])
fz=V[N[:,2]>.0];ix=np.round((fz[:,0]+3)/.05).astype(int);iy=np.round((fz[:,1]+4.4)/.05).astype(int)
np.maximum.at(top,(iy,ix),fz[:,2]);
filled=ndi.grey_closing(top,size=(3,3));top=np.where(top<-5,filled,top)
pickle.dump(dict(V=V,F=F,N=N,back=back,uv=None,SV=SV,SI=SI,cent=cent,sarea=sarea,bp=bp,bm=bm,bl=bl,bc=bc,cpos=cpos,CV=CV,CF=CF,CN=CN,cs=cs,cr=cr,h=h,l0=l0,dim=dim,cin=cin,top=top,hx=hx,hy=hy),open('geo.pkl','wb'))
log('done')
