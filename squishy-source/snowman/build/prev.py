import sys;sys.path.insert(0,'/tmp/w/sn')
from geo import *
xs=np.linspace(-1.95,1.8,340);ys=np.linspace(2.0,-2.45,404);X,Y=np.meshgrid(xs,ys)
p=np.c_[X.ravel(),Y.ravel(),np.full(X.size,1.35)]
al=np.ones(len(p),bool)
for _ in range(32):
    d=outer(p[al]);p[al,2]-=np.clip(d,-.1,.25)*.9
    ix=np.where(al)[0];al[ix[(p[ix,2]<-.4)|(np.abs(d)<.003)]]=False
Z=p[:,2].reshape(X.shape);m=Z>-.4
r=np.argmin(np.stack([f(p) for f in parts],-1),-1).reshape(X.shape)
gx=np.gradient(Z,axis=1)/(xs[1]-xs[0]);gy=np.gradient(Z,axis=0)/(ys[1]-ys[0]);n=np.stack([-gx,-gy,np.ones_like(gx)],-1);n/=np.linalg.norm(n,axis=-1,keepdims=True)
L=np.array([-.4,.6,.7]);L/=np.linalg.norm(L);s=np.clip(n@L,0,1)*.75+.25
C=np.array([[235,233,230],[205,40,40],[240,238,235],[255,160,60],[60,45,48],[110,168,214]])[r]
o=(C*s[...,None]);o[~m]=200
Image.fromarray(o.astype(np.uint8)).resize((850,1010),3).save('/tmp/w/t/g1.png');log('x')
