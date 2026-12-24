# Quick look at the shape: front and side coloured by normals
from geo import *
import sys
V,F=mc(outer,.05);print(V.shape,F.shape,V.min(0),V.max(0));N=grad(outer,V)
def ren(R,n):
    W=900;v=V@R.T;m=N@R.T;fc=v[F].mean(1);s=150;im=np.zeros((W,W,3));zb=np.full((W,W),-9.)
    # Point splatting
    r=np.random.default_rng(0);a=r.random((len(F),14,2));a=np.where(a.sum(-1,keepdims=True)>1,1-a,a);b=np.concatenate([1-a.sum(-1,keepdims=True),a],-1)
    p=np.einsum('fsk,fkd->fsd',b,v[F]).reshape(-1,3);q=np.einsum('fsk,fkd->fsd',b,m[F]).reshape(-1,3);w=np.einsum('fsk,fkd->fsd',b,V[F]).reshape(-1,3)
    i=(W/2-p[:,1]*s).astype(int);j=(W/2+p[:,0]*s).astype(int);o=np.argsort(p[:,2])
    ds=np.stack([np.concatenate([f(c) for c in np.array_split(w,10)]) for f in parts],-1).argmin(1)
    C=np.array([[.95,.94,.92],[.8,.1,.1],[1,1,1],[.95,.5,.1],[.2,.15,.15],[.45,.72,.92]])[ds]
    l=np.clip(q@np.array([-.5,.6,.62]),0,1)[:,None]*.75+.25
    for k in(0,1): im[np.clip(i[o]+k,0,W-1),np.clip(j[o],0,W-1)]=(C*l)[o];im[np.clip(i[o]+k,0,W-1),np.clip(j[o]+1,0,W-1)]=(C*l)[o]
    return im
a=.9;R=np.array([[np.cos(a),0,-np.sin(a)],[0,1,0],[np.sin(a),0,np.cos(a)]])
Image.fromarray((np.hstack([ren(np.eye(3),0),ren(R,1)])*255).astype(np.uint8)).save('pv.png')
