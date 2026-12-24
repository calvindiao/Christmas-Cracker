"""Smooths small facets on bow, mouth and eyes: smooth_shell.py <model.json> <albedo.jpg> <output model.json>. Changes only sn (normals), the layout stays the same"""
import sys,json,base64
import numpy as np
from PIL import Image
from scipy import sparse
J=json.load(open(sys.argv[1])); B=bytearray(base64.b64decode(J['b64'])); A=J['arrays']; T=dict(int16='<i2',int8='i1',uint16='<u2',uint32='<u4',float32='<f4')
g=lambda k: np.frombuffer(B,T[A[k]['t']],A[k]['n'],A[k]['o'])
sp=g('sp').reshape(-1,4).copy(); sn=g('sn').reshape(-1,4).copy(); su=g('su').reshape(-1,2)/65535.; ix=g('idx').reshape(-1,3).astype(int)
im=np.asarray(Image.open(sys.argv[2]).convert('RGB')).astype(float)/255; h,w=im.shape[:2]
def samp(v): u=su; return im[np.clip(((v(u[:,1]))*h).astype(int),0,h-1),np.clip((u[:,0]*w).astype(int),0,w-1)]
c=samp(lambda y:1-y); ty=sn[:,3]
print('types',np.unique(ty,return_counts=True))
P,inv=np.unique(sp[:,:3],axis=0,return_inverse=True); inv=inv.ravel(); n=len(P); print('verts',len(sp),'merged',n)
sel=ty==ty.min() if False else ty<20
# Colour of each point: red (bow, hat) and dark brown (mouth, eyes)
red=(c[:,0]>.45)&(c[:,1]<.30)&(c[:,2]<.35); dark=(c.max(1)<.38)
top=ty==0
cnt=np.bincount(inv[top],minlength=n).clip(1); m=np.bincount(inv[top],(red|dark)[top].astype(float),minlength=n)/cnt
E=np.vstack([ix[:,[0,1]],ix[:,[1,2]],ix[:,[2,0]]]); okt=top[E].all(1); E=inv[E[okt]]; E=E[E[:,0]!=E[:,1]]; E=np.unique(np.sort(E,1),axis=0); i,j=np.r_[E[:,0],E[:,1]],np.r_[E[:,1],E[:,0]]
W=sparse.csr_matrix((np.ones(len(i)),(i,j)),(n,n)); d=np.asarray(W.sum(1)).ravel().clip(1)
for _ in range(2): m=.5*m+.5*(W@m)/d
m=np.clip((m-.45)/.4,0,1)
N=np.zeros((n,3)); np.add.at(N,inv[top],sn[top,:3].astype(float)/127); N/=np.linalg.norm(N,axis=1,keepdims=True).clip(1e-6); N0=N.copy()
L=np.linalg.norm(P[i]-P[j],axis=1)/J['ps']; print('edge len median',np.median(L),'masked',int((m>.5).sum()))
it=int(sys.argv[4]) if len(sys.argv)>4 else 4
for _ in range(it):
    wt=np.clip((N[i]*N[j]).sum(1)-.25,0,1); S=np.zeros((n,3)); np.add.at(S,i,N[j]*wt[:,None]); k=np.bincount(i,wt,minlength=n)[:,None]+1e-6; N=N*(1-.6*m[:,None])+.6*m[:,None]*(S+N*.2)/(k+.2); N/=np.linalg.norm(N,axis=1,keepdims=True).clip(1e-6)
print('angle change deg p50/95',np.degrees(np.percentile(np.arccos(np.clip((N*N0).sum(1),-1,1))[m>.5],[50,95])).round(1))
out=sn.copy(); nn=np.round(N[inv]*127); out[top,:3]=np.where(m[inv][top][:,None]>0,nn[top],sn[top,:3]) # Positions stay: moving them would make the edges of mouth and eyes cut into the cookie surface in a zigzag
def put(k,a): b=a.astype(T[A[k]['t']]).tobytes(); assert len(b)==A[k]['n']*np.dtype(T[A[k]['t']]).itemsize; B[A[k]['o']:A[k]['o']+len(b)]=b
put('sn',out.ravel()); J['b64']=base64.b64encode(bytes(B)).decode(); json.dump(J,open(sys.argv[3],'w'),separators=(',',':'))
