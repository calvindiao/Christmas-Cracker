import numpy as np,pickle,json,base64
from PIL import Image
D=pickle.load(open('geo.pkl','rb'));Fm=pickle.load(open('film.pkl','rb'));hw=pickle.load(open('hw.pkl','rb'))
SV,SI=D['SV'],D['SI'];buf=[];meta={};off=0
def add(n,a,t):
    global off
    a=np.ascontiguousarray(a,dtype=t);b=a.tobytes();b+=b'\0'*(-len(b)%4);meta[n]=dict(t=np.dtype(t).name,o=off,n=int(a.size));buf.append(b);off+=len(b)
# weld wall vertices
k=np.c_[SV['s'],np.round(SV['p']*5e3).astype(int),SV['ty'],np.where(SV['ty']==0,np.arange(len(SV['s'])),0)].astype(np.int64)
u,fi,inv=np.unique(k,axis=0,return_index=True,return_inverse=True);inv=inv.ravel()
nn=np.zeros((len(u),3));np.add.at(nn,inv,SV['n']);nn/=np.maximum(np.linalg.norm(nn,axis=1,keepdims=True),1e-9)
I=inv[SI];I=I[(I[:,0]!=I[:,1])&(I[:,1]!=I[:,2])&(I[:,0]!=I[:,2])]
print('shell',len(u),len(I))
# a few vertices carry a normal that points into the body (white specks): use the geometric one there
pp=SV['p'][fi];fnm=np.cross(pp[I[:,1]]-pp[I[:,0]],pp[I[:,2]]-pp[I[:,0]]);gn=np.zeros_like(nn);[np.add.at(gn,I[:,c],fnm) for c in range(3)];gn/=np.maximum(np.linalg.norm(gn,axis=1,keepdims=True),1e-12)
t0=SV['ty'][fi]==0;sg=np.sign(np.median((gn*nn).sum(1)[t0]));bad=t0&((gn*nn).sum(1)*sg<.1);nn[bad]=gn[bad]*sg
_,wi=np.unique(np.round(pp*4e3).astype(int),axis=0,return_inverse=True);wi=wi.ravel()
for _ in range(2):
    pn=np.zeros((wi.max()+1,3));ct=np.zeros(wi.max()+1);np.add.at(pn,wi[t0],nn[t0]);np.add.at(ct,wi[t0],1);pn/=np.maximum(ct,1)[:,None]
    T=wi[I[t0[I].all(1)]];nb=np.zeros_like(pn);nc=np.zeros(len(pn))
    for a,b in((0,1),(1,2),(2,0)):np.add.at(nb,T[:,a],pn[T[:,b]]);np.add.at(nb,T[:,b],pn[T[:,a]]);np.add.at(nc,T[:,a],1);np.add.at(nc,T[:,b],1)
    nb/=np.maximum(nc,1)[:,None];l=np.linalg.norm(nb,axis=1);odd=(l>.72)&(((pn*nb).sum(1)/np.maximum(l,1e-9))<.62);q_=t0&odd[wi];nn[q_]=(nb/np.maximum(l,1e-9)[:,None])[wi[q_]];print('odd normals',odd.sum(),q_.sum())
n1=pn+.9*nb;n1/=np.maximum(np.linalg.norm(n1,axis=1,keepdims=True),1e-9);ok=t0&(l[wi]>.5);nn[ok]=n1[wi[ok]]
PS=8000.
add('sp',np.c_[np.round(SV['p'][fi]*PS),SV['s'][fi]],'int16');add('sn',np.c_[np.round(nn*127),SV['ty'][fi]*60],'int8')
add('su',np.round(SV['uv'][fi]*65535),'uint16');add('sb',np.c_[SV['ba'][fi],SV['bb'][fi]],'uint16');add('si_',np.c_[np.round(SV['ins'][fi]*127),SV['ty'][fi]*0],'int8');add('idx',I,'uint32')
S2={}
add('cent',D['cent'],'float32');add('area',D['sarea'],'float32')
# shard normals
N=np.zeros((len(D['cent']),3));m=SV['ty']==0;np.add.at(N,SV['s'][m],SV['n'][m]);N/=np.maximum(np.linalg.norm(N,axis=1,keepdims=True),1e-9);add('snrm',N,'float32')
for a in('bp','bc'):add(a,D[a],'uint16')
add('bm',D['bm'],'float32');add('bl',D['bl'],'float32');add('cpos',D['cpos'],'float32')
al=np.array(Image.open('albedo.png').resize((512,512)));uvc=np.zeros((len(N),2));cnt=np.zeros(len(N));np.add.at(uvc,SV['s'][m],SV['uv'][m]);np.add.at(cnt,SV['s'][m],1)
# shard colour from the vertex nearest to its centre
p0=SV['p'][m];s0=SV['s'][m];uv0=SV['uv'][m];d=((p0-D['cent'][s0])**2).sum(1);o=np.lexsort((d,s0));_,f=np.unique(s0[o],return_index=True);uc=uv0[o][f];ids=s0[o][f]
sc=np.zeros((len(N),3));sc[ids]=al[np.clip(((1-uc[:,1])*512).astype(int),0,511),np.clip((uc[:,0]*512).astype(int),0,511)];add('scol',sc,'uint8')
add('cp',np.c_[np.round(D['CV']*PS),D['cs']],'int16');add('cn',np.c_[np.round(D['CN']*127),D['cr']],'int8');add('ci',D['CF'],'uint16' if len(D['CV'])<65536 else 'uint32')
add('cin',D['cin'].astype(np.uint8),'uint8')
# film = the relaxed Blender cloth
Cl=pickle.load(open('cloth.pkl','rb'));xs,ys,keep,v=Cl['xs'],Cl['ys'],Cl['keep'],Cl['v'];X,Y=np.meshgrid(xs,ys);I_=np.full(X.shape,-1);I_[keep]=np.arange(keep.sum())
q=np.stack([I_[:-1,:-1],I_[:-1,1:],I_[1:,1:],I_[1:,:-1]],-1).reshape(-1,4);q=q[(q>=0).all(1)]
add('fp',np.round(v*7000),'int16');add('fg',np.clip(Cl['gap']*255,0,255),'uint8');add('fuv',np.c_[(X[keep]+3.15)/6.2,(Y[keep]+4.2)/8.45],'float32');add('fi',np.r_[q[:,[0,1,2]],q[:,[0,2,3]]],'uint16')

from scipy import ndimage as nd2
bh,bw,bx,by,bs=176,126,-3.2,-4.4,.05
bX,bY=np.meshgrid(bx+np.arange(bw)*bs,by+np.arange(bh)*bs)
IN=np.array(Image.open('film2.png'))[...,2]
full=np.load('dt.npy');bi=nd2.map_coordinates(full,[650-bY*100,bX*100+445],order=1,mode='constant',cval=-60)
add('bag',(bi-27)*10,'int16')
top=np.clip(D['top'],-2,2);add('top',top*8000,'int16')
hws=[]
for i,(kd,mt,v,t) in enumerate(hw):add(f'h{i}p',v*5000,'int16');add(f'h{i}i',t,'uint16');hws.append([kd,mt])
J=dict(ps=PS,h=D['h'],l0=D['l0'].tolist(),dim=D['dim'].tolist(),top=[*D['top'].shape,-3.0,-4.4,.05],bag_=[bh,bw,bx,by,bs],hw=hws,arrays=meta)
b=base64.b64encode(b''.join(buf)).decode();J['b64']=b;open('out/model.json','w').write(json.dumps(J));print('MB',len(b)/1e6)
a=np.array(Image.open('albedo.png')).astype(np.float32);ao=np.array(Image.open('ao.png').convert('L').resize((2048,2048),3)).astype(np.float32)/255
ao=np.where(ao<.02,1,ao)[...,None];Image.fromarray((a*(ao**(1.25-.6*np.clip((a.min(-1,keepdims=True)-120)/80,0,1)))).clip(0,255).astype(np.uint8)).save('out/albedo.jpg',quality=88)
Image.open('normal.png').save('out/normal.jpg',quality=90,subsampling=0);Image.open('rough.png').resize((1024,1024)).save('out/rough.jpg',quality=85)
for f in('film1','film2'):Image.open(f+'.png').save(f'out/{f}.jpg',quality=92,subsampling=0)
Image.open('shade.png').save('out/shade.jpg',quality=88,subsampling=0)
