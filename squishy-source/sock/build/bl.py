"""christmas_sock_squishy.blend: textured stocking, soft core, pieces, bag film and charms. Also bakes ambient occlusion to ao.png"""
import bpy,numpy as np,pickle,sys,os
from PIL import Image
W=os.getcwd();D=pickle.load(open('geo.pkl','rb'))
bpy.ops.wm.open_mainfile(filepath=W+'/bag/bag_hardware.blend');sc=bpy.context.scene
for o in list(sc.objects):
    if o.type in('LIGHT','CAMERA'): bpy.data.objects.remove(o)
def mat(name,col,ro=.4,tr=0,coat=0):
    m=bpy.data.materials.new(name);m.use_nodes=True;b=m.node_tree.nodes['Principled BSDF'];b.inputs['Base Color'].default_value=(*[c**2.2 for c in col],1);b.inputs['Roughness'].default_value=ro;b.inputs['Transmission Weight'].default_value=tr;b.inputs['Coat Weight'].default_value=coat;return m
def obj(name,V,F,m,smooth=True):
    V=np.asarray(V,np.float32);F=np.asarray(F,np.int32);k=F.shape[1];me=bpy.data.meshes.new(name);me.vertices.add(len(V));me.vertices.foreach_set('co',V.ravel());me.loops.add(F.size);me.loops.foreach_set('vertex_index',F.ravel());me.polygons.add(len(F));me.polygons.foreach_set('loop_start',np.arange(len(F))*k);me.update(calc_edges=True)
    if smooth: me.shade_smooth()
    o=bpy.data.objects.new(name,me);sc.collection.objects.link(o);me.materials.append(m);return o
def gm(name):
    m=mat(name,(1,1,1),.5,0,.25);nt=m.node_tree;b=nt.nodes['Principled BSDF']
    def t(f,cs): n=nt.nodes.new('ShaderNodeTexImage');n.image=bpy.data.images.load(W+'/'+f);n.image.colorspace_settings.name=cs;return n
    nt.links.new(t('albedo.png','sRGB').outputs[0],b.inputs['Base Color']);nt.links.new(t('rough.png','Non-Color').outputs[0],b.inputs['Roughness']);nm=nt.nodes.new('ShaderNodeNormalMap');nt.links.new(t('normal.png','Non-Color').outputs[0],nm.inputs[1]);nt.links.new(nm.outputs[0],b.inputs['Normal']);return m
skin=gm('sock_clay_skin');V,F,bk=D['V'],D['F'],D['back'];body=obj('christmas_sock',V,F,skin)
X0,Y0,WU=-2.1,-2.3,4.2;SF=1600/WU;SB=420/WU;uv=body.data.uv_layers.new(name='UVMap');co=V[F.ravel()];B=np.repeat(bk,3)
u=np.where(B,1616+(co[:,0]-X0)*SB,(co[:,0]-X0)*SF+4)/2048;v=np.where(B,8+(co[:,1]-Y0)*SB,(co[:,1]-Y0)*SF+440)/2048;uv.data.foreach_set('uv',np.c_[u,v].ravel().astype(np.float32))
w=sc.world;w.node_tree.nodes['Background'].inputs[0].default_value=(1,1,1,1);sc.render.engine='CYCLES';sc.cycles.device='CPU'
if 'ao' in sys.argv:
    img=bpy.data.images.new('ao',1024,1024);img.colorspace_settings.name='Non-Color';n=skin.node_tree.nodes.new('ShaderNodeTexImage');n.image=img;skin.node_tree.nodes.active=n;w.light_settings.distance=.9;sc.cycles.samples=40
    for o in sc.objects:o.select_set(False);o.hide_render=o is not body
    body.select_set(True);bpy.context.view_layer.objects.active=body;bpy.ops.object.bake(type='AO',margin=8);img.filepath_raw=W+'/ao.png';img.file_format='PNG';img.save();print('AO baked');sys.exit()
clay=obj('clay_core',D['CV'],D['CF'],mat('soft_clay',(.97,.92,.80),.55));clay.hide_render=True
SV=D['SV'];sh=obj('shell_shards',SV['p'],D['SI'],mat('wax_shell',(.72,.09,.12),.5),False);sh.hide_render=True;sh.hide_set(True);a=sh.data.attributes.new('shard_id','INT','POINT');a.data.foreach_set('value',SV['s'].astype(np.int32))
# Film: a thick sheet of soft plastic, sewn all around and resting on the stocking
from scipy import ndimage as ndi
mk=np.array(Image.open('bag/film1.png'))[...,2]/255.;inn=np.array(Image.open('bag/film2.png'))[...,2]/255.;g=.05;xs=np.arange(-3.1,3.1,g);ys=np.arange(-3.3,3.3,g);X,Y=np.meshgrid(xs,ys);at=lambda a:ndi.map_coordinates(a,[(4.25-Y)/8.45*1400,(X+3.15)/6.2*1024],order=1)
k=at(ndi.maximum_filter(mk,9))>.5;fix=at(inn)<.46;top=ndi.map_coordinates(ndi.maximum_filter(np.where(D['top']<-5,-.8,D['top']),3),[(Y+4.4)/.05,(X+3)/.05],order=1,mode='nearest')+.06;z=np.where(fix,-.42,np.maximum(top,-.42))
for _ in range(1500): q=(np.roll(z,1,0)+np.roll(z,-1,0)+np.roll(z,1,1)+np.roll(z,-1,1))/4+.0009;z=np.where(fix,-.42,np.maximum(q,top))
I=np.full(X.shape,-1);I[k]=np.arange(k.sum());q=np.stack([I[:-1,:-1],I[:-1,1:],I[1:,1:],I[1:,:-1]],-1).reshape(-1,4);q=q[(q>=0).all(1)]
pvc=mat('soft_pvc',(1,1,1),.05,1);pvc.node_tree.nodes['Principled BSDF'].inputs['IOR'].default_value=1.12;obj('bag_front',np.c_[X[k],Y[k],z[k]],q,pvc);obj('bag_back',np.c_[X[k],Y[k],np.where(fix,-.43,-.80)[k]],q[:,::-1],pvc)
from mathutils import Vector
w.node_tree.nodes['Background'].inputs[1].default_value=.55
bpy.ops.mesh.primitive_plane_add(size=60,location=(0,0,-.84));bpy.context.object.data.materials.append(mat('table',(.88,.86,.82),.8))
for loc,s,e in(((-6,7,10),4,1500),((7,2,8),4,350)):
    l=bpy.data.lights.new('key','AREA');l.size=s;l.energy=e;o=bpy.data.objects.new('key',l);sc.collection.objects.link(o);o.location=loc;o.rotation_euler=(-Vector(loc)).to_track_quat('-Z','Y').to_euler()
c=bpy.data.cameras.new('cam');c.lens=60;o=bpy.data.objects.new('cam',c);sc.collection.objects.link(o);o.location=(0,.2,21);o.rotation_euler=(.0,0,0);o.location.y=.9;sc.camera=o
sc.render.resolution_x,sc.render.resolution_y=864,1152;sc.render.resolution_percentage=100;sc.cycles.samples=40;sc.cycles.use_denoising=True;sc.view_settings.view_transform='AgX';sc.render.filepath=W+'/blender-render.png'
bpy.ops.file.pack_all();bpy.ops.wm.save_as_mainfile(filepath=W+'/christmas_sock_squishy.blend',compress=True)
if 'render' in sys.argv: bpy.ops.render.render(write_still=True)
