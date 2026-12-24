"""Blender: bakes AO, saves the .blend (body, pieces, soft core, bag film, charms) and renders one still. python bl.py [render]"""
import bpy,numpy as np,pickle,sys,os
from mathutils import Vector
from geo import UX0,UY0,USC
D=pickle.load(open('geo.pkl','rb'));W0=os.getcwd()
bpy.ops.wm.read_factory_settings(use_empty=True);sc=bpy.context.scene;sc.render.engine='CYCLES';sc.cycles.device='CPU'
def mat(name,col,ro=.4,me=0,tr=0,coat=0):
    m=bpy.data.materials.new(name);m.use_nodes=True;b=m.node_tree.nodes['Principled BSDF'];b.inputs['Base Color'].default_value=(*[c**2.2 for c in col],1);b.inputs['Roughness'].default_value=ro;b.inputs['Metallic'].default_value=me;b.inputs['Transmission Weight'].default_value=tr;b.inputs['Coat Weight'].default_value=coat;return m
def obj(name,V,F,m,smooth=True):
    me=bpy.data.meshes.new(name);V=np.asarray(V,np.float32);F=np.asarray(F,np.int32);me.vertices.add(len(V));me.vertices.foreach_set('co',V.ravel());me.loops.add(F.size);me.loops.foreach_set('vertex_index',F.ravel());me.polygons.add(len(F));me.polygons.foreach_set('loop_start',np.arange(len(F))*F.shape[1]);me.update(calc_edges=True)
    if smooth: me.shade_smooth()
    o=bpy.data.objects.new(name,me);sc.collection.objects.link(o);me.materials.append(m);return o
def gm(name):
    m=mat(name,(1,1,1),.5,0,0,.25);nt=m.node_tree;b=nt.nodes['Principled BSDF']
    def t(f,cs):
        n=nt.nodes.new('ShaderNodeTexImage');n.image=bpy.data.images.load(W0+'/'+f);n.image.colorspace_settings.name=cs;return n
    nt.links.new(t('albedo.png','sRGB').outputs[0],b.inputs['Base Color']);nt.links.new(t('rough.png','Non-Color').outputs[0],b.inputs['Roughness'])
    nm=nt.nodes.new('ShaderNodeNormalMap');nt.links.new(t('normal.png','Non-Color').outputs[0],nm.inputs[1]);nt.links.new(nm.outputs[0],b.inputs['Normal']);return m
skin=gm('snowman_skin');V,F,bk=D['V'],D['F'],D['back'];body=obj('snowman',V,F,skin)
X0,Y0,SC=UX0,UY0,USC;uv=body.data.uv_layers.new(name='UVMap');co=V[F.ravel()];B=np.repeat(bk,3)
u=np.where(B,1364+(co[:,0]-X0)*SC*.5,(co[:,0]-X0)*SC)/2048;v=np.where(B,4+(co[:,1]-Y0)*SC*.5,(co[:,1]-Y0)*SC)/2048
uv.data.foreach_set('uv',np.c_[u,v].ravel().astype(np.float32))
w=bpy.data.worlds.new('w');sc.world=w;w.use_nodes=True;w.node_tree.nodes['Background'].inputs[0].default_value=(1,1,1,1)
img=bpy.data.images.new('ao',1024,1024,float_buffer=False);img.colorspace_settings.name='Non-Color'
n=skin.node_tree.nodes.new('ShaderNodeTexImage');n.image=img;skin.node_tree.nodes.active=n
w.light_settings.distance=1.0;sc.cycles.samples=40;body.select_set(True);bpy.context.view_layer.objects.active=body
bpy.ops.object.bake(type='AO',margin=8);img.filepath_raw=W0+'/ao.png';img.file_format='PNG';img.save();print('AO baked')
if len(sys.argv)<2: sys.exit()
with bpy.data.libraries.load(W0+'/bag/bag_hardware.blend') as (a,b): b.objects=list(a.objects)
for o in b.objects:
    if o is not None and o.type in('MESH','CURVE'): sc.collection.objects.link(o)
Bg=pickle.load(open('bag/bag_arrays.pkl','rb'))['arrays'];fp=Bg['fp'].reshape(-1,3)/7000
from scipy import ndimage as ndi
if not any('film' in o.name.lower() for o in sc.objects):
    # The web page computes the film live. This stores a static film resting loosely on the body
    top=np.where(D['top']<-5,-.55,D['top']);T=ndi.gaussian_filter(ndi.maximum_filter(top,7),2.5);z=ndi.map_coordinates(T,[(fp[:,1]+4.4)/.05,(fp[:,0]+3)/.05],order=1,mode='nearest')+.06
    from PIL import Image;I=np.asarray(Image.open('bag/film2.jpg'))[...,2]/255.;ins=ndi.map_coordinates(I,[(4.25-fp[:,1])/8.45*1400,(fp[:,0]+3.15)/6.2*1024],order=1,mode='nearest');k=np.clip((ins-.45)/.4,0,1);z=-.42+(np.maximum(z,-.2)+.42)*k**.6
    film=obj('pvc_film',np.c_[fp[:,:2],z],Bg['fi'].reshape(-1,3),mat('pvc',(1,1,1),.06,0,1));film.data.materials[0].node_tree.nodes['Principled BSDF'].inputs['IOR'].default_value=1.12
clay=obj('clay_core',D['CV'],D['CF'],mat('clay',(.95,.96,.98),.55));clay.hide_render=True
SV=D['SV'];sh=obj('shell_shards',SV['p'],D['SI'],mat('wax_shell',(.93,.92,.9),.5),False);sh.hide_render=True;sh.hide_set(True)
a=sh.data.attributes.new('shard_id','INT','POINT');a.data.foreach_set('value',SV['s'].astype(np.int32))
bpy.ops.mesh.primitive_plane_add(size=60,location=(0,0,-.82));bpy.context.object.data.materials.append(mat('table',(.88,.85,.80),.8))
w.node_tree.nodes['Background'].inputs[1].default_value=.35
for loc,s,e in(((-5,6,8),4,900),((6,2,7),3,300)):
    l=bpy.data.lights.new('key','AREA');l.size=s;l.energy=e;o=bpy.data.objects.new('key',l);sc.collection.objects.link(o);o.location=loc;o.rotation_euler=(-Vector(loc)).to_track_quat('-Z','Y').to_euler()
c=bpy.data.cameras.new('cam');c.lens=60;o=bpy.data.objects.new('cam',c);sc.collection.objects.link(o);o.location=(0,.2,21);o.rotation_euler=(-.03,0,0);sc.camera=o
sc.render.resolution_x,sc.render.resolution_y=720,900;sc.cycles.samples=24;sc.cycles.use_denoising=True;sc.view_settings.view_transform='AgX';sc.render.filepath=W0+'/still.png'
bpy.ops.file.pack_all();bpy.ops.wm.save_as_mainfile(filepath=W0+'/snowman_squishy.blend',compress=True);bpy.ops.render.render(write_still=True);print('rendered')
