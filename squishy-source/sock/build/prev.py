from geo import *
V,F=mc(outer,.056);N=grad(outer,V);log('outer',V.shape,F.shape,V.min(0),V.max(0))
L=np.stack(alld(V),1);r=np.argmin(L-np.array([0,0,.002,.004,.004,.006,.006]),1)
col=np.array([[190,28,34],[236,230,214],[236,230,214],[40,105,62],[80,48,34],[246,246,244],[245,200,40]])/255.
s=110;W=460;img=np.zeros((W,W,3));zb=np.full((W,W),-9.)
c=V[F].mean(1);n=N[F].mean(1);k=n[:,2]>0
# Point splatting
r_=np.random.default_rng(0);a=np.linalg.norm(np.cross(V[F[:,1]]-V[F[:,0]],V[F[:,2]]-V[F[:,0]]),axis=1);i=r_.choice(len(F),1500000,p=a/a.sum());b=r_.dirichlet([1,1,1],len(i));P=(V[F[i]]*b[...,None]).sum(1);NN=(N[F[i]]*b[...,None]).sum(1);rr=r[F[i,np.argmax(b,1)]]
o=np.argsort(P[:,2]);P,NN,rr=P[o],NN[o],rr[o];x=((P[:,0]+2.1)*s).astype(int);y=((1.9-P[:,1])*s).astype(int)
l=np.array([-.45,.6,.66]);sh=.35+.75*np.clip(NN@l,0,1);img[y,x]=col[rr]*sh[:,None]
Image.fromarray((np.clip(img,0,1)*255).astype(np.uint8)).resize((1150,1150),3).save('/tmp/s/prev.png')
vol=0;print('area',(img.sum(-1)>0).sum()/s/s)
