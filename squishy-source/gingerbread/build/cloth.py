"""Real film drape: Blender cloth pulled tight over the body, with slack so that it buckles into folds."""
import bpy,numpy as np,pickle,time,sys
from PIL import Image
from scipy import ndimage as ndi
D=pickle.load(open('geo.pkl','rb'));Fm=pickle.load(open('film.pkl','rb'))
bpy.ops.wm.read_factory_settings(use_empty=True);sc=bpy.context.scene
def obj(n,V,F):
    me=bpy.data.meshes.new(n);me.from_pydata(np.asarray(V,float).tolist(),[],np.asarray(F).tolist());me.update();o=bpy.data.objects.new(n,me);sc.collection.objects.link(o);return o
top=D['top'];hx,hy=D['hx'],D['hy']
body=obj('body',D['V'],D['F']);bpy.context.view_layer.objects.active=body
m=body.modifiers.new('d','DECIMATE');m.ratio=.3
g=.042;xs=np.arange(-3.15,3.05,g);ys=np.arange(-4.2,4.25,g);X,Y=np.meshgrid(xs,ys)
z=ndi.map_coordinates(Fm['z'],[(Y+4.2)/.0625,(X+3.15)/.0625],order=1,mode='nearest')+.05
inn=np.array(Image.open('film2.png'))[...,2]/255*60
ins=ndi.map_coordinates(inn.astype(float),[(4.25-Y)/8.45*1400,(X+3.15)/6.2*1024],order=1,mode='nearest')
keep=ndi.map_coordinates(np.load('dt.npy'),[650-Y*100,X*100+445],order=1,mode='nearest')>-9;I=np.full(X.shape,-1);I[keep]=np.arange(keep.sum())
q=np.stack([I[:-1,:-1],I[:-1,1:],I[1:,1:],I[1:,:-1]],-1).reshape(-1,4);q=q[(q>=0).all(1)]
r=np.random.default_rng(4);P=np.c_[X[keep],Y[keep],z[keep]+r.normal(0,.004,keep.sum())]
film=obj('film',P,q);pin=np.where(ins[keep]<26)[0];vg=film.vertex_groups.new(name='pin');vg.add(pin.tolist(),1.0,'REPLACE')
body.modifiers.new('c','COLLISION');body.collision.thickness_outer=.02;body.collision.cloth_friction=6
bpy.ops.mesh.primitive_plane_add(size=20,location=(0,0,-.55));fl=bpy.context.object;fl.modifiers.new('c','COLLISION');fl.collision.thickness_outer=.02
c=film.modifiers.new('cloth','CLOTH');s=c.settings;s.quality=5;s.mass=.3;s.tension_stiffness=60;s.compression_stiffness=60;s.shear_stiffness=25;s.bending_stiffness=.03;s.air_damping=2;s.vertex_group_mass='pin';s.shrink_min=-.045
c.collision_settings.collision_quality=2;c.collision_settings.distance_min=.015
sc.gravity=(0,0,-45);N=int(sys.argv[1]) if len(sys.argv)>1 else 45;sc.frame_start=1;sc.frame_end=N;c.point_cache.frame_end=N
t=time.time()
for f in range(1,N+1): sc.frame_set(f)
dg=bpy.context.evaluated_depsgraph_get();me=film.evaluated_get(dg).to_mesh();v=np.zeros(len(me.vertices)*3,np.float32);me.vertices.foreach_get('co',v);v=v.reshape(-1,3)
print('cloth',len(v),'s',round(time.time()-t),'z',v[:,2].min(),v[:,2].max(),'disp',np.abs(v[:,:2]-P[:,:2]).max())
pickle.dump(dict(xs=xs,ys=ys,keep=keep,v=v,ins=ins),open('cloth.pkl','wb'))
# quick shaded look
Z=np.full(X.shape,np.nan);Z[keep]=v[:,2];Zf=np.where(np.isnan(Z),-.42,Z);gy,gx=np.gradient(Zf,g);n=np.stack([-gx,-gy,np.ones_like(gx)],-1);n/=np.linalg.norm(n,axis=-1,keepdims=True)
L=np.array([-.5,.6,.62]);L/=np.linalg.norm(L);sh=np.clip((n@L),0,1);im=(255*sh)[::-1].astype(np.uint8);Image.fromarray(im).resize((im.shape[1]*5,im.shape[0]*5),3).save('cloth.png')
