"""Some triangles on the sides of the bow and the icing had the cookie colour (golden triangles and brown gaps showed at the first press). Finds small cookie-coloured patches fully surrounded by a decoration colour and paints them in that colour.
Usage: fix_albedo.py <model.json> <albedo input> <output>"""
import json,base64,sys,numpy as np
from PIL import Image,ImageDraw
from scipy import ndimage as ndi
from scipy.sparse import coo_matrix
from scipy.sparse.csgraph import connected_components
J=json.load(open(sys.argv[1]));b=base64.b64decode(J['b64']);T={'int16':np.int16,'int8':np.int8,'uint8':np.uint8,'uint16':np.uint16,'uint32':np.uint32,'float32':np.float32}
A={k:np.frombuffer(b,T[a['t']],a['n'],a['o']) for k,a in J['arrays'].items()}
P=A['sp'].reshape(-1,4)[:,:3]/J['ps'];ty=A['sn'].reshape(-1,4)[:,3];uv=A['su'].reshape(-1,2)/65535;I=A['idx'].reshape(-1,3);I=I[(ty[I]<=20).all(1)]
im=Image.open(sys.argv[2]).convert('RGB');a=np.asarray(im).astype(np.float32);S=a.shape[0];flip=1
def samp(u): x=np.clip((u[...,0]*S).astype(int),0,S-1);y=np.clip(((1-u[...,1] if flip else u[...,1])*S).astype(int),0,S-1);return a[y,x]
tu=uv[I];c=(samp(tu.mean(1))*2+samp(tu[:,0]*.6+tu.mean(1)*.4)+samp(tu[:,1]*.6+tu.mean(1)*.4)+samp(tu[:,2]*.6+tu.mean(1)*.4))/5
R,G,B=c.T;mx=c.max(1)+1;cls=np.where((G/mx<.36)&(B/mx<.45)&(R>50),1,np.where((c.min(1)/mx>.68)&(mx>90),2,np.where((R<78)&(R-B<38),3,0))) # red white black cookie
print('triangles',len(I),'cookie/red/white/black',np.bincount(cls,minlength=4))
key=np.round(P*2000).astype(np.int64);_,vid=np.unique(key,axis=0,return_inverse=True);V=vid.reshape(-1)[I]
area=.5*np.linalg.norm(np.cross(P[I[:,1]]-P[I[:,0]],P[I[:,2]]-P[I[:,0]]),axis=1)
e=np.sort(np.r_[V[:,[0,1]],V[:,[1,2]],V[:,[2,0]]],1);t=np.tile(np.arange(len(I)),3);o=np.lexsort(e.T);e,t=e[o],t[o];s=(e[1:]==e[:-1]).all(1);p,q=t[:-1][s],t[1:][s]
same=cls[p]==cls[q];n,lab=connected_components(coo_matrix((np.ones(same.sum()),(p[same],q[same])),(len(I),)*2),directed=False);ar=np.bincount(lab,area,n);lc=np.zeros(n,int);lc[lab]=cls
dif=~same;bt=np.zeros((n,4));np.add.at(bt,(lab[p[dif]],cls[q[dif]]),1);np.add.at(bt,(lab[q[dif]],cls[p[dif]]),1)
btm=bt.argmax(1);small=(ar<.03)&(bt.sum(1)>0)&(lc==0)&((btm==1)|(btm==2))&(bt.max(1)>.72*bt.sum(1)) # Touches only cookie colour enclosed by red or white
print('small patches',small.sum(),'area',ar[small].sum().round(3),'by colour',np.bincount(lc[small],minlength=4));bad=np.where(small[lab])[0];new=np.where(small,btm,lc)[lab]
adj=coo_matrix((np.ones(2*len(p)),(np.r_[p,q],np.r_[q,p])),(len(I),)*2).tocsr();ctr=P[I].mean(1)
for k,r in((2,4),): # Thin gaps connected to the cookie: one closing step on the decoration colour (grow, then shrink) joins them
    m=(cls==k)|((new==k));g=m.astype(float)
    for _ in range(r): g=((adj@g+g)>0).astype(float)
    h=1-g
    for _ in range(r): h=((adj@h+h)>0).astype(float)
    cd=(h==0)&~m&(cls==0);w=cd[p]&cd[q];_,l2=connected_components(coo_matrix((np.ones(w.sum()),(p[w],q[w])),(len(I),)*2),directed=False);nw,na=np.zeros(l2.max()+1),np.zeros(l2.max()+1)
    for u,v in((p,q),(q,p)): f=cd[u]&~cd[v];np.add.at(na,l2[u[f]],1);np.add.at(nw,l2[u[f]],m[v[f]])
    x=np.where(cd&((nw/np.maximum(na,1))[l2]>.74))[0]; # Counts as an enclosed gap only when at least six tenths of its border is decoration
    new[x]=k;bad=np.r_[bad,x];print('closed',k,len(x),area[x].sum().round(3))
bad=np.unique(bad);out=im.copy();dr=ImageDraw.Draw(out);nb=[[] for _ in range(len(I))]
for x,y in zip(p,q): nb[x].append(y);nb[y].append(x)
med=[np.median(c[cls==k],axis=0) for k in range(4)];col=c.copy();todo=set(bad.tolist())
for _ in range(20): # Take the colour from the decoration triangles around it
    done=[]
    for x in todo:
        g=[y for y in nb[x] if y not in todo and cls[y]==new[x]]
        if g: col[x]=np.mean(col[g],0);done.append(x);
    for x in done:cls[x]=new[x]
    todo-=set(done)
for x in todo: col[x]=med[new[x]]
for x in bad:
    q3=[(float(u[0]*S),float((1-u[1] if flip else u[1])*S)) for u in tu[x]];f=tuple(int(v) for v in col[x]);dr.polygon(q3,fill=f,outline=f);dr.line(q3+q3[:1],fill=f,width=3)
out.save(sys.argv[3],quality=92);print('painted',len(bad))
