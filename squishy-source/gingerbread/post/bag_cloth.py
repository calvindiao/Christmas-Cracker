"""A thicker clear bag: cloth simulation in Blender. Sewn shut all around, with spare film and a little air inside. Its own stiffness makes large straight folds."""
import bpy,numpy as np,time,sys
from PIL import Image
from scipy import ndimage as ndi
out,g,N,slack,bend,press,seed=sys.argv[1],float(sys.argv[2]),int(sys.argv[3]),float(sys.argv[4]),float(sys.argv[5]),float(sys.argv[6]),int(sys.argv[7])
top=np.load('top.npy');inn=np.asarray(Image.open('web/film2.jpg')).astype(float)[...,2]/255*60;mk=np.asarray(Image.open('web/film1.jpg')).astype(float)[...,2]/255
bpy.ops.wm.read_factory_settings(use_empty=True);sc=bpy.context.scene
def obj(n,V,F):
    me=bpy.data.meshes.new(n);me.vertices.add(len(V));me.vertices.foreach_set('co',np.asarray(V,np.float32).ravel());me.loops.add(F.size);me.loops.foreach_set('vertex_index',F.ravel());me.polygons.add(len(F));me.polygons.foreach_set('loop_start',np.arange(len(F))*F.shape[1]);me.update(calc_edges=True);o=bpy.data.objects.new(n,me);sc.collection.objects.link(o);return o
def grid(ny,nx): i=np.arange(ny*nx).reshape(ny,nx);return np.stack([i[:-1,:-1],i[:-1,1:],i[1:,1:],i[1:,:-1]],-1).reshape(-1,4)
T=np.where(top<-1,-.55,top);T=ndi.grey_dilation(T,3)*.5+T*.5;by,bx=np.mgrid[:176,:120];body=obj('body',np.c_[(bx*.05-3).ravel(),(by*.05-4.4).ravel(),T.ravel()],grid(176,120))
xs=np.arange(-3.15,3.05,g);ys=np.arange(-4.2,4.25,g);X,Y=np.meshgrid(xs,ys)
s=lambda a:ndi.map_coordinates(a,[(4.25-Y)/8.45*1400,(X+3.15)/6.2*1024],order=1,mode='nearest')
ins=s(inn);keep=s(mk)>.3;I=np.full(X.shape,-1);I[keep]=np.arange(keep.sum());q=np.stack([I[:-1,:-1],I[:-1,1:],I[1:,1:],I[1:,:-1]],-1).reshape(-1,4);q=q[(q>=0).all(1)]
H=ndi.map_coordinates(T,[(Y+4.4)/.05,(X+3)/.05],order=1,mode='nearest');z=np.where(ins<26,-.42,0.);
z0=np.where(ins<26,-.42,np.maximum(H+.12,-.42+.9*np.clip((ins-26)/34,0,1)**.6))
for i in range(int(60*(.04/g)**2)): a=(np.roll(z0,1,0)+np.roll(z0,-1,0)+np.roll(z0,1,1)+np.roll(z0,-1,1))/4; z0=np.where(ins<26,-.42,np.maximum(a,H+.08))
r=np.random.default_rng(seed);nz=ndi.gaussian_filter(r.normal(0,1,X.shape),.12/g);nz*=.02/nz.std()
film=obj('film',np.c_[X[keep],Y[keep],(z0+nz*(ins>=26))[keep]],q);pin=np.where(ins[keep]<26)[0];vg=film.vertex_groups.new(name='pin');vg.add(pin.tolist(),1.0,'REPLACE')
body.modifiers.new('c','COLLISION');body.collision.thickness_outer=.02;body.collision.cloth_friction=3
c=film.modifiers.new('cloth','CLOTH');S=c.settings;S.quality=5;S.mass=.3;S.tension_stiffness=80;S.compression_stiffness=80;S.shear_stiffness=40;S.bending_model='ANGULAR';S.bending_stiffness=bend;S.bending_damping=.5;S.air_damping=3;S.vertex_group_mass='pin';S.shrink_min=-slack
S.use_pressure=press>0;S.uniform_pressure_force=press
c.collision_settings.collision_quality=2;c.collision_settings.distance_min=.012
sc.gravity=(0,0,-6);sc.frame_start=1;sc.frame_end=N;c.point_cache.frame_end=N;t=time.time()
for f in range(1,N+1): sc.frame_set(f)
dg=bpy.context.evaluated_depsgraph_get();me=film.evaluated_get(dg).to_mesh();v=np.zeros(len(me.vertices)*3,np.float32);me.vertices.foreach_get('co',v);v=v.reshape(-1,3)
print(out,'n',len(v),'s',round(time.time()-t),'z',v[:,2].min(),v[:,2].max(),'dxy',np.abs(v[:,0]-X[keep]).max())
Z=np.full(X.shape,-.42,np.float32);Z[keep]=v[:,2];np.savez(out+'.npz',Z=Z,keep=keep,ins=ins,vx=v[:,0],vy=v[:,1],g=g)
gy,gx=np.gradient(Z,g);n=np.stack([-gx,-gy,np.ones_like(gx)],-1);n/=np.linalg.norm(n,axis=-1,keepdims=True)
L=np.array([-.72,.64,.56]);L/=np.linalg.norm(L);R=2*n[...,2:3]*n-np.array([0,0,1]);sp=np.exp(-(1-np.clip(R@L,0,1))*30);im=(np.clip(.25+.35*(n@L)+.9*sp,0,1)*255)[::-1].astype(np.uint8);Image.fromarray(im).resize((620,845),3).save(out+'.png')
