"""Stitching, eyelet, steel ring, cream star clip (with its small wire), swivel and cream bell. Modelled in Blender, coordinates measured from the reference picture. Writes hw.pkl (for pack) and bag_hardware.blend"""
import bpy,numpy as np,pickle
from math import *
from mathutils import Matrix,Vector
bpy.ops.wm.read_factory_settings(use_empty=True);sc=bpy.context.scene
U=lambda x,y,z=0:np.array([(300+x/4-432)/112,(670-90-y/4)/112,z]) # Pixels of the charm area of the reference picture enlarged 4 times
S=lambda r:r/4/112
def mat(name,col,ro=.4,me=0,tr=0,coat=0):
    m=bpy.data.materials.new(name);m.use_nodes=True;b=m.node_tree.nodes['Principled BSDF'];b.inputs['Base Color'].default_value=(*[c**2.2 for c in col],1);b.inputs['Roughness'].default_value=ro;b.inputs['Metallic'].default_value=me;b.inputs['Transmission Weight'].default_value=tr;b.inputs['Coat Weight'].default_value=coat;return m
M=dict(thread=mat('thread',(.78,.08,.12),.6),steel=mat('steel',(.74,.72,.70),.2,1),cream=mat('cream',(.93,.91,.85),.3,0,0,1),cream_star=mat('cream_star',(.96,.95,.90),.18,0,.15,1),dark=mat('dark',(.05,.05,.05),.8))
hw=[]
def obj(kind,name,V,F,m):
    me=bpy.data.meshes.new(name);me.from_pydata([tuple(map(float,v)) for v in V],[],[tuple(map(int,f)) for f in F]);me.update();me.shade_smooth();o=bpy.data.objects.new(name,me);sc.collection.objects.link(o);me.materials.append(M[m]);hw.append((kind,o));return o
def sweep(pts,r,cyc,n=14,up=(0,0,1),flat=1.,sq=2.,caps=True):
    """Sweeps a tube along a curve. flat: flattened front to back. sq: squarer section"""
    P=np.asarray(pts,float);N=len(P);r=np.broadcast_to(np.asarray(r,float),(N,));T=(np.roll(P,-1,0)-np.roll(P,1,0)) if cyc else np.gradient(P,axis=0);T/=np.linalg.norm(T,axis=1,keepdims=True)
    A=np.zeros_like(P);u=np.array(up,float)
    if abs(T[0]@u)>.95:u=np.array([1.,0,0])
    a=u-T[0]*(u@T[0]);a/=np.linalg.norm(a)
    for i in range(N): a=a-T[i]*(a@T[i]);a/=np.linalg.norm(a);A[i]=a
    if cyc and up==(0,0,1) and abs(T[:,2]).max()<.9: A=np.array([u-t*(u@t) for t in T]);A/=np.linalg.norm(A,axis=1,keepdims=True)
    B=np.cross(T,A);t=np.arange(n)/n*2*pi;c,s=np.cos(t),np.sin(t);ca=np.sign(c)*np.abs(c)**(2/sq);sa=np.sign(s)*np.abs(s)**(2/sq)
    V=(P[:,None]+r[:,None,None]*(flat*ca[None,:,None]*A[:,None]+sa[None,:,None]*B[:,None])).reshape(-1,3);F=[]
    for i in range(N if cyc else N-1):
        j=(i+1)%N
        for k in range(n): l=(k+1)%n;F.append((i*n+k,i*n+l,j*n+l,j*n+k))
    if not cyc and caps:
        b=len(V);ex=[];
        for e,(i,sg) in enumerate(((0,-1),(N-1,1))):
            # Round end
            base=i*n;prev=base;m=4
            for q in range(1,m):
                f=q/m*pi/2;ring=P[i]+sg*T[i]*r[i]*sin(f)*flat+r[i]*cos(f)*(flat*ca[:,None]*A[i]+sa[:,None]*B[i]);st=len(V)+sum(len(x) for x in ex);ex.append(ring)
                for k in range(n): l=(k+1)%n;q4=(prev+k,prev+l,st+l,st+k);F.append(q4 if sg>0 else q4[::-1])
                prev=st
            st=len(V)+sum(len(x) for x in ex);ex.append((P[i]+sg*T[i]*r[i]*flat)[None])
            for k in range(n): l=(k+1)%n;q3=(prev+k,prev+l,st);F.append(q3 if sg>0 else q3[::-1])
        V=np.concatenate([V]+ex)
    return V,F
def fillet(pts,rad,cyc=False,step=.02):
    P=[np.array(p,float) for p in pts];n=len(P);o=[]
    for i in range(n):
        if not cyc and i in(0,n-1): o.append(P[i]);continue
        a,b,c=P[i-1],P[i],P[(i+1)%n];u=(a-b)/np.linalg.norm(a-b);v=(c-b)/np.linalg.norm(c-b);an=acos(np.clip(u@v,-1,1));d=min(rad[i]/tan(an/2),.46*np.linalg.norm(a-b),.46*np.linalg.norm(c-b));p,q=b+u*d,b+v*d
        for t in np.linspace(0,1,9): o.append((1-t)**2*p+2*t*(1-t)*(b*.86+.07*(p+q))+t*t*q)
    o=np.array(o);D=np.r_[o,o[:1]] if cyc else o;s=np.r_[0,np.cumsum(np.linalg.norm(np.diff(D,axis=0),axis=1))];m=int(s[-1]/step);u=np.linspace(0,s[-1],m,endpoint=not cyc);return np.stack([np.interp(u,s,D[:,k]) for k in range(3)],1)
def ring(c,rx,ry,m=56,tilt=None):
    t=np.arange(m)/m*2*pi;P=np.c_[rx*np.cos(t),ry*np.sin(t),0*t]
    if tilt is not None: P=P@np.array(tilt).T
    return P+c
def lathe(prof,c,ax,m=28): # prof: (position along the axis, radius)
    ax=np.array(ax,float);ax/=np.linalg.norm(ax);u=np.cross(ax,[0,0,1.]);u/=np.linalg.norm(u);w=np.cross(u,ax);t=np.arange(m)/m*2*pi;V=np.concatenate([c+ax*h+r*(np.cos(t)[:,None]*u+np.sin(t)[:,None]*w) for h,r in prof]);F=[(i*m+k,i*m+(k+1)%m,(i+1)*m+(k+1)%m,(i+1)*m+k) for i in range(len(prof)-1) for k in range(m)];return V,F
# ---- Fixed to the bag
st=np.load('stitch.npy');Vs=[];Fs=[];nv=0
for i in range(len(st)): # Each stitch is its own short piece of round thread: even thickness, both ends bending down into the film
    a,b=st[i],st[(i+1)%len(st)];tt=np.array([.02,.10,.5,.90,.98]);P=a+(b-a)*tt[:,None]+np.c_[0*tt,0*tt,[.004,.024,.030,.024,.004]]
    v,f=sweep(P,.0100,False,6,caps=False);Vs.append(np.asarray(v));Fs+=[tuple(int(q)+nv for q in g) for g in f];nv+=len(v)
V=np.concatenate(Vs);F=Fs;obj('fix','stitch',V,F,'thread')
E=np.array([0,2.536,-.36]);t=np.arange(44)/44*2*pi
V,F=sweep(np.c_[.176*np.cos(t),.176*np.sin(t),0*t]+E,.05,True,14,flat=.8);obj('fix','grommet',V,F,'steel')
# ---- Parts that swing: the steel ring through the eyelet
rc=U(516,1022);ry=S(285/2-13);c=np.array([rc[0],rc[1],-.20]);a=radians(66)
Rm=np.array(Matrix.Rotation(a,3,'Y'))@np.array(Matrix.Rotation(radians(-6),3,'Z'));rz=np.array(Matrix.Rotation(radians(7),3,'Z'))
V,F=sweep(ring(c,.285,ry,64,rz@Rm),.036,True,12);obj('swing','ring',V,F,'steel')
# ---- Swivel: ring + sleeve, axle and rivet on top
sc_=U(535,832);z0=-.02
t=np.arange(64)/64*2*pi;V,F=sweep(np.c_[S(107)*np.cos(t),S(106)*np.sin(t),0*t]+[sc_[0],sc_[1],z0],.040,True,14,flat=.95);obj('swing','swivel_ring',V,F,'cream')
ax=U(500,600)-U(530,800);ax=np.array([ax[0],ax[1],0]);cb=U(522,752,z0)
def cyl(name,c,prof): V,F=lathe(prof,c,ax);obj('swing',name,V,F,'cream')
R=S(76);h=S(38);cyl('collar',cb,[(-h,0),(-h,R*.86),(-h*.8,R*.97),(-h*.4,R),(h*.4,R),(h*.8,R*.97),(h,R*.86),(h,0)])
R=S(43);h=S(26);cyl('rivet',U(533,812,z0),[(-h,0),(-h,R*.8),(-h*.7,R),(h,R),(h,0)])
R=S(54);h=S(24);cyl('flange',U(513,695,z0),[(-h,0),(-h,R*.88),(-h*.6,R),(h*.6,R),(h,R*.88),(h,0)])
R=S(26);h=S(48);cyl('stem',U(502,640,z0),[(-h,R*1.15),(0,R),(h,R)])
# ---- Star clip
pts=[U(712,402,.02),U(800,262,.02),U(584,266,.02),U(440,72,.02),U(362,298,.02),U(112,362,.02),U(302,520,.02),U(292,752,.02),U(498,598,.02),U(722,676,.02),U(700,588,.02)]
rad=[0,.20,.10,.17,.10,.19,.12,.19,.13,.15,0]
P=fillet(pts,rad);V,F=sweep(P,S(42),False,18,flat=.9,sq=2.35);obj('swing','star',V,F,'cream_star')
g=np.array([U(712,392,.09),U(708,404,.105),U(700,480,.105),U(690,560,.105),U(686,574,.09)]);V,F=sweep(fillet(g,[0,.03,.4,.03,0],step=.012),.0215,False,10);obj('swing','gate',V,F,'steel')
# ---- Small links and bell
c=U(652,804,-.01);T=np.array(Matrix.Rotation(radians(28),3,'Z'))@np.array(Matrix.Rotation(radians(48),3,'X'));V,F=sweep(ring(c,S(56),S(56),40,T),.026,True,10);obj('swing','link',V,F,'cream')
bc=U(856,806,.10);r=S(131);ax=np.array([-.05,1.,.0]);ax/=np.linalg.norm(ax)
c=U(706,792,.06);T=np.array(Matrix.Rotation(radians(62),3,'X'));V,F=sweep(ring(c,S(38),S(30),32,T),.024,True,10);obj('swing','bell_loop',V,F,'cream')
V,F=lathe([(S(-4),S(30)),(S(16),S(32)),(S(40),S(50))],U(712,795,.08),U(856,806,0)-U(712,795,0));obj('swing','bell_neck',V,F,'cream')
bpy.ops.mesh.primitive_uv_sphere_add(location=bc,radius=r,segments=56,ring_count=36);b=bpy.context.object;b.name='bell';b.data.materials.append(M['cream']);b.data.shade_smooth();hw.append(('swing',b))
# Seam of the two halves: one upright ridge around, a little to the left at the front
n=np.array([.98,.05,.20]);n/=np.linalg.norm(n);u=np.array([-.05,1,0]);u-=n*(n@u);u/=np.linalg.norm(u);w=np.cross(n,u);off=-.12
t=np.arange(72)/72*2*pi;k=sqrt(1-off*off);P=np.array([bc+n*off*r+r*k*1.006*(cos(x)*u+sin(x)*w) for x in t]);V,F=sweep(P,.018,True,8);obj('swing','bell_seam',V,F,'cream')
for s in(1,-1):
    p=bc+n*off*r+r*k*1.03*s*u;V,F=lathe([(-.03,.045),(.0,.04),(.018,.025),(.024,0)],p,s*u,16);obj('swing','bell_nub',V,F,'cream')
# Round hole with a curved slit, pointing to the upper right
def onb(dx,dy,f=1.003): z=sqrt(max(0,1-dx*dx-dy*dy));return bc+r*f*np.array([dx,dy,z])
H0=((905-856)/131,(806-742)/131);sl=[onb(H0[0]+(.93-H0[0])*q,H0[1]+(.02-H0[1])*q+.13*sin(pi*q)) for q in np.linspace(0,1,26)]
V,F=sweep(np.array(sl),np.interp(np.linspace(0,1,26),[0,.2,.75,1],[.034,.024,.017,.008]),False,8);obj('swing','bell_slit',V,F,'dark')
hc=onb(*H0,.985);nn=(hc-bc)/np.linalg.norm(hc-bc);V,F=lathe([(-.01,.052),(.012,.050),(.017,.036),(.017,0)],hc,nn,18);obj('swing','bell_hole',V,F,'dark')
dg=bpy.context.evaluated_depsgraph_get();out=[];tot=0
for k,o in hw:
    e=o.evaluated_get(dg);me=e.to_mesh();me.transform(o.matrix_world);me.calc_loop_triangles();vv=np.zeros(len(me.vertices)*3,np.float32);me.vertices.foreach_get('co',vv);t=np.zeros(len(me.loop_triangles)*3,np.int32);me.loop_triangles.foreach_get('vertices',t);vv=vv.reshape(-1,3);t=t.reshape(-1,3)
    # Faces pointing outwards: consistent with the sign of the volume
    if k=='swing' or o.name=='grommet' or o.name=='stitch':
        q=vv-vv.mean(0);vol=np.einsum('ij,ij->i',q[t[:,0]],np.cross(q[t[:,1]],q[t[:,2]])).sum()
        if vol<0:t=t[:,::-1]
    out.append((k,o.data.materials[0].name,vv,t.copy(),o.name));tot+=len(t);e.to_mesh_clear();print(o.name,len(vv),len(t),vv.min(0).round(2),vv.max(0).round(2))
pickle.dump(out,open('hw.pkl','wb'));print('triangles',tot)
# Preview: same angle as the reference picture
w=bpy.data.worlds.new('w');sc.world=w;w.use_nodes=True;w.node_tree.nodes['Background'].inputs[0].default_value=(.9,.92,.95,1);w.node_tree.nodes['Background'].inputs[1].default_value=.6
l=bpy.data.lights.new('key','AREA');l.size=4;l.energy=900;o=bpy.data.objects.new('key',l);sc.collection.objects.link(o);o.location=(-5,8,8);o.rotation_euler=(Vector((0,3,0))-Vector((-5,8,8))).to_track_quat('-Z','Y').to_euler()
c=bpy.data.cameras.new('cam');c.type='ORTHO';c.ortho_scale=340/112;o=bpy.data.objects.new('cam',c);sc.collection.objects.link(o);q=U(520,680);o.location=(q[0],q[1],10);sc.camera=o
sc.render.engine='CYCLES';sc.cycles.device='CPU';sc.cycles.samples=12;sc.cycles.use_denoising=True;sc.render.resolution_x=1040;sc.render.resolution_y=1360;sc.render.resolution_percentage=50;sc.view_settings.view_transform='Standard'
bpy.ops.wm.save_as_mainfile(filepath='/tmp/w/bag/bag_hardware.blend',compress=True)
sc.render.filepath='/tmp/s/hwr.png';bpy.ops.render.render(write_still=True)
