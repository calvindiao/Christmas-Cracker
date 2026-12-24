import bpy,numpy as np,pickle,sys
from math import *
D=pickle.load(open('geo.pkl','rb'));Fm=pickle.load(open('film.pkl','rb'));st=np.load('stitch.npy')
bpy.ops.wm.read_factory_settings(use_empty=True);sc=bpy.context.scene;sc.render.engine='CYCLES';sc.cycles.device='CPU'
P=lambda x,y,z=0:((x-445)/100,(650-y)/100,z)
def mat(name,col,ro=.4,me=0,tr=0,coat=0):
    m=bpy.data.materials.new(name);m.use_nodes=True;b=m.node_tree.nodes['Principled BSDF'];b.inputs['Base Color'].default_value=(*[c**2.2 for c in col],1);b.inputs['Roughness'].default_value=ro;b.inputs['Metallic'].default_value=me;b.inputs['Transmission Weight'].default_value=tr;b.inputs['Coat Weight'].default_value=coat;return m
def obj(name,V,F,m,smooth=True):
    me=bpy.data.meshes.new(name);me.from_pydata([tuple(map(float,v)) for v in V],[],[tuple(map(int,f)) for f in F]);me.update()
    if smooth: me.shade_smooth()
    o=bpy.data.objects.new(name,me);sc.collection.objects.link(o);me.materials.append(m);return o
def curve(name,pts,r,m,cyc=True,res=3,bez=False):
    c=bpy.data.curves.new(name,'CURVE');c.dimensions='3D';c.bevel_depth=r;c.bevel_resolution=res;c.resolution_u=5
    s=c.splines.new('NURBS' if bez else 'POLY');s.points.add(len(pts)-1)
    for q,p in zip(s.points,pts): q.co=(*p,1)
    s.use_cyclic_u=cyc
    if bez:s.order_u=4
    o=bpy.data.objects.new(name,c);sc.collection.objects.link(o);c.materials.append(m);return o
SE=-.42
stm=mat('thread',(.80,.09,.12),.6);steel=mat('steel',(.80,.80,.80),.18,1);redp=mat('red_plastic',(.78,.03,.05),.12,0,0,1);star=mat('star_resin',(.86,.05,.03),.06,0,.6,1);dark=mat('dark',(.05,.01,.01),.7)
hw=[]
hw.append(('fix',curve('stitch',st[:-1],.0135,stm,True,1)))
bpy.ops.mesh.primitive_torus_add(location=P(245,327,SE+.05),major_radius=.185,minor_radius=.055,major_segments=40,minor_segments=12);g=bpy.context.object;g.name='grommet';g.data.materials.append(steel);hw.append(('fix',g))
# loop cord from the grommet to the ring (passes through the hole)
hw.append(('swing',curve('cord',[P(250,322,-.62),P(228,312,-.30),P(203,288,-.12),P(195,256,-.08),P(204,232,-.05),P(222,224,-.02),P(238,232,-.05),P(252,252,-.12),P(262,280,-.20),P(262,305,-.34),P(256,320,-.52)],.05,redp,True,4,True)))
def ring(n,c,r,t,rot,m,k='swing'):
    bpy.ops.mesh.primitive_torus_add(location=P(*c),rotation=rot,major_radius=r,minor_radius=t,major_segments=36,minor_segments=10);o=bpy.context.object;o.name=n;o.data.materials.append(m);hw.append((k,o));return o
ring('ring1',(240,243,.02),.20,.022,(.5,.35,0),steel);ring('ring2',(262,228,.05),.13,.02,(1.0,.3,.4),steel);ring('link',(214,212,.0),.12,.035,(.3,.9,.2),redp)
# star: rounded five-point tube
pts=[]
for i in range(10):
    a=pi/2-.18+i*pi/5;r=(.86,.52)[i%2]
    for da,f in((-.16,.97),(0,1.0),(.16,.97)): pts.append((P(141,177)[0]+r*f*cos(a+da),P(141,177)[1]+r*f*sin(a+da),0.02))
hw.append(('swing',curve('star',pts,.125,star,True,6,True)))
# bell with slit
bpy.ops.mesh.primitive_uv_sphere_add(location=P(288,209,.12),radius=.32,segments=40,ring_count=24);b=bpy.context.object;b.name='bell';b.data.materials.append(redp);hw.append(('swing',b))
c=np.array(P(288,209,.12));sl=[]
for t in np.linspace(-1,1,17):
    d=np.array([sin(t*.95),.42-.22*t*t+.1*t,cos(t*.95)*.9]);d/=np.linalg.norm(d);sl.append(tuple(c+d*.316))
hw.append(('swing',curve('bell_slit',sl,.022,dark,False,2)))
for t in(sl[0],sl[-1]):
    bpy.ops.mesh.primitive_uv_sphere_add(location=t,radius=.045,segments=14,ring_count=8);o=bpy.context.object;o.name='bell_hole';o.data.materials.append(dark);hw.append(('swing',o))
rm=[tuple(c+np.array([.325*cos(a),.03-.02*sin(a),.325*sin(a)])) for a in np.linspace(0,2*pi,40,False)]
hw.append(('swing',curve('bell_rim',rm,.018,redp,True,2)))
# ---- body with painted maps
def gm(name):
    m=mat(name,(1,1,1),.5,0,0,.25);nt=m.node_tree;b=nt.nodes['Principled BSDF']
    def t(f,cs):
        n=nt.nodes.new('ShaderNodeTexImage');n.image=bpy.data.images.load('/tmp/w/'+f);n.image.colorspace_settings.name=cs;return n
    nt.links.new(t('albedo.png','sRGB').outputs[0],b.inputs['Base Color']);nt.links.new(t('rough.png','Non-Color').outputs[0],b.inputs['Roughness'])
    nm=nt.nodes.new('ShaderNodeNormalMap');nt.links.new(t('normal.png','Non-Color').outputs[0],nm.inputs[1]);nt.links.new(nm.outputs[0],b.inputs['Normal']);return m
skin=gm('gingerbread_skin');V,F,bk=D['V'],D['F'],D['back'];body=obj('gingerbread',V,F,skin)
X0,Y0,SC=-2.75,-3.35,1360/5.1
uv=body.data.uv_layers.new(name='UVMap');co=V[F.ravel()];B=np.repeat(bk,3)
u=np.where(B,1364+(co[:,0]-X0)*SC*.5,(co[:,0]-X0)*SC)/2048;v=np.where(B,4+(co[:,1]-Y0)*SC*.5,(co[:,1]-Y0)*SC)/2048
uv.data.foreach_set('uv',np.c_[u,v].ravel().astype(np.float32))
w=bpy.data.worlds.new('w');sc.world=w;w.use_nodes=True;w.node_tree.nodes['Background'].inputs[0].default_value=(1,1,1,1)
# AO bake
img=bpy.data.images.new('ao',1024,1024,float_buffer=False);img.colorspace_settings.name='Non-Color'
n=skin.node_tree.nodes.new('ShaderNodeTexImage');n.image=img;skin.node_tree.nodes.active=n
w.light_settings.distance=1.2;sc.cycles.samples=48
for o in sc.objects:o.select_set(False);o.hide_render=o is not body
body.select_set(True);bpy.context.view_layer.objects.active=body
bpy.ops.object.bake(type='AO',margin=8);img.filepath_raw='/tmp/w/ao.png';img.file_format='PNG';img.save();print('AO baked')
for o in sc.objects:o.hide_render=False
# export hardware to numpy
dg=bpy.context.evaluated_depsgraph_get();out=[]
for k,o in hw:
    e=o.evaluated_get(dg);me=e.to_mesh();me.transform(o.matrix_world);me.calc_loop_triangles()
    vv=np.zeros(len(me.vertices)*3,np.float32);me.vertices.foreach_get('co',vv);t=np.zeros(len(me.loop_triangles)*3,np.int32);me.loop_triangles.foreach_get('vertices',t)
    out.append((k,o.data.materials[0].name,vv.reshape(-1,3),t.reshape(-1,3)));print(o.name,len(vv)//3,len(t)//3);e.to_mesh_clear()
pickle.dump(out,open('hw.pkl','wb'))
# film, core, shards into the .blend
fx,fy,z=Fm['fx'],Fm['fy'],Fm['z'];ny,nx=z.shape;X,Y=np.meshgrid(fx,fy);mk=np.array(bpy.data.images.load('/tmp/w/film1.png').pixels[:],np.float32).reshape(1400,1024,4)[...,2]
ins=mk[np.clip(((Y+4.2)/8.45*1400).astype(int),0,1399),np.clip(((X+3.15)/6.2*1024).astype(int),0,1023)]>.5
I=np.arange(nx*ny).reshape(ny,nx);q=np.stack([I[:-1,:-1],I[:-1,1:],I[1:,1:],I[1:,:-1]],-1).reshape(-1,4);q=q[ins.ravel()[q].all(1)]
Cl=pickle.load(open('cloth.pkl','rb'));kp=Cl['keep'];I_=np.full(kp.shape,-1);I_[kp]=np.arange(kp.sum());q=np.stack([I_[:-1,:-1],I_[:-1,1:],I_[1:,1:],I_[1:,:-1]],-1).reshape(-1,4);q=q[(q>=0).all(1)]
film=obj('pvc_film',Cl['v'],q,mat('pvc',(1,1,1),.06,0,1))
film.data.materials[0].node_tree.nodes['Principled BSDF'].inputs['IOR'].default_value=1.15
clay=obj('clay_core',D['CV'],D['CF'],mat('clay',(.93,.76,.55),.55));clay.hide_render=True
SV=D['SV'];sh=obj('shell_shards',SV['p'],D['SI'],mat('wax_shell',(.72,.43,.17),.5),False);sh.hide_render=True;sh.hide_set(True)
a=sh.data.attributes.new('shard_id','INT','POINT');a.data.foreach_set('value',SV['s'].astype(np.int32))
# studio still
bpy.ops.mesh.primitive_plane_add(size=60,location=(0,0,-.82));bpy.context.object.data.materials.append(mat('table',(.88,.85,.80),.8))
w.node_tree.nodes['Background'].inputs[1].default_value=.35
for loc,s,e in(((-5,6,8),4,900),((6,2,7),3,300)):
    l=bpy.data.lights.new('key','AREA');l.size=s;l.energy=e;o=bpy.data.objects.new('key',l);sc.collection.objects.link(o);o.location=loc
    from mathutils import Vector;o.rotation_euler=(-Vector(loc)).to_track_quat('-Z','Y').to_euler()
c=bpy.data.cameras.new('cam');c.lens=60;o=bpy.data.objects.new('cam',c);sc.collection.objects.link(o);o.location=(-.1,-.85,24);o.rotation_euler=(.055,0,0);sc.camera=o
sc.render.resolution_x,sc.render.resolution_y=720,960;sc.cycles.samples=32;sc.cycles.use_denoising=True;sc.view_settings.view_transform='AgX'
sc.render.filepath='/tmp/w/still.png'
bpy.ops.file.pack_all();bpy.ops.wm.save_as_mainfile(filepath='/tmp/w/gingerbread_squishy.blend',compress=True)
bpy.ops.render.render(write_still=True);print('rendered')
