"""Colour coming off the pieces + how fast it mixes, patched straight into the merged app.js and film.js: pigment.py <app.js> <film.js> <output folder>
Wherever shell is crushed, its colour there (red, white icing, caramel) drops into the clay and moves with the same flow. The fourth channel records how much this clay was stirred, which decides how fast it mixes"""
import sys
s=open(sys.argv[1]).read(); f=open(sys.argv[2]).read()
def R(a,b,n=1):
    global s
    assert s.count(a)==n,(s.count(a),a[:120]); s=s.replace(a,b)
def F(a,b,n=1):
    global f
    assert f.count(a)==n,(f.count(a),a[:120]); f=f.replace(a,b)
AGE0,AGE1='12.','35.'
# 1. Cover map: b = red, a = white, r-b-a = caramel (b and a were unused)
R("SHELL + 'varying float vUp; varying vec2 vQ; void main(){","SHELL + 'varying float vUp; varying vec2 vQ,vU; void main(){ vU=uv;")
R("uniforms: { ...U, ...front[k] }, side: THREE.DoubleSide, vertexShader: SHELL + 'varying float vUp;","uniforms: { ...U, ...front[k], tAl: { value: tAlb } }, side: THREE.DoubleSide, vertexShader: SHELL + 'varying float vUp;")
R("'varying float vUp; varying vec2 vQ; void main(){ if(rimD","'uniform sampler2D tAl; varying float vUp; varying vec2 vQ,vU; void main(){ if(rimD")
R("gl_FragColor=vec4(1.,smoothstep(-.05,.01,vUp),1.,1.); }'","vec3 k=textureLod(tAl,vU,2.).rgb; float g=k.g/max(k.r,.02),wh=smoothstep(.42,.70,k.b/max(k.r,.02))*smoothstep(.10,.30,k.r),rd=(1.-smoothstep(.14,.27,g))*smoothstep(.06,.18,k.r)*(1.-wh); gl_FragColor=vec4(1.,smoothstep(-.05,.01,vUp),rd,wh); }'")
# 2. Colour that has come off: r red, g caramel, b white, a how much it was stirred
R("const U_age = { value: 0 };","""const U_age = { value: 0 };
let pig = [0, 1].map(() => new THREE.WebGLRenderTarget(378, 528, { type: THREE.HalfFloatType, format: THREE.RGBAFormat, depthBuffer: false, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter })); const pigU = { p: { value: null }, d: dyeU.d, f: { value: tFlow }, c: { value: null }, uI: dyeU.uI }, pigScene = new THREE.Scene(); dyeU.p = pigU.p;
pigScene.add(new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.ShaderMaterial({ uniforms: pigU, depthTest: false, depthWrite: false, vertexShader: 'varying vec2 u; void main(){ u=uv; gl_Position=vec4(position.xy,0.,1.); }',
  fragmentShader: `varying vec2 u; uniform highp sampler2D p,d,f; uniform sampler2D c; uniform float uI;` + NOISE + ` vec4 T(vec2 q){ return textureLod(p,q,0.); }
    void main(){ const vec2 S=vec2(6.3,8.8),N=vec2(${HX}.,${HY}.),R=vec2(378.,528.); if(uI>.5){ gl_FragColor=vec4(0.); return; }
    vec2 fc=(u*(N-1.)+.5)/N,fe=.6/N,v=.25*(texture2D(f,fc+fe).rg+texture2D(f,fc-fe).rg+texture2D(f,fc+vec2(fe.x,-fe.y)).rg+texture2D(f,fc+vec2(-fe.x,fe.y)).rg); if(dot(v,v)<1e-7){ gl_FragColor=texelFetch(p,ivec2(gl_FragCoord.xy),0); return; }
    vec2 g=(u-v/S)*R-.5,i=floor(g),t=g-i,t2=t*t,t3=t2*t,w0=-.5*t3+t2-.5*t,w1=1.5*t3-2.5*t2+1.,w2=-1.5*t3+2.*t2+.5*t,w3=.5*t3-.5*t2,w=w1+w2,a=(i-.5)/R,b=(i+.5+w2/w)/R,e=(i+2.5)/R;
    vec4 o=(T(b)*w.x*w.y+T(vec2(a.x,b.y))*w0.x*w.y+T(vec2(e.x,b.y))*w3.x*w.y+T(vec2(b.x,a.y))*w.x*w0.y+T(vec2(b.x,e.y))*w.x*w3.y)/(w.x*w.y+w0.x*w.y+w3.x*w.y+w.x*w0.y+w.x*w3.y); o=max(o,0.);
    float sp=length(v),s1=min(sp,.12); vec2 x=vec2(-3.2,-4.4)+u*S,c0=u-v/S,dir=normalize(v)/S,n=vec2(-v.y,v.x)/max(sp,1e-5)/S;
    o=mix(o,.25*(T(c0+dir*.10)+T(c0-dir*.10)+T(c0+dir*.05)+T(c0-dir*.05)),min(.30,s1*6.)); // Pulls into streaks along the flow
    float yg=1.-smoothstep(AGE0,AGE1,o.a); vec3 dv=o.rgb-.25*(T(c0+n*.09)+T(c0-n*.09)+T(c0+n*.045)+T(c0-n*.045)).rgb; o.rgb+=dv*min(.30,s1*4.6)*mix(.2,1.,yg)*(1.-smoothstep(.10,.34,abs(dv)))*(.1+3.6*o.rgb*(1.-o.rgb)); // Keeps the contrast across the flow
    vec2 cu=(x+vec2(3.15,4.2))/vec2(6.2,8.45); vec4 k=textureLod(c,cu,1.5),k2=textureLod(c,cu-dir*S/vec2(6.2,8.45)*.10,2.5); k=max(k,k2*.8); vec3 src=vec3(k.b,max(0.,k.r-k.b-k.a),k.a); // Which shell colour presses here now, with a short tail behind it
    vec2 r0=textureLod(d,c0,0.).rg; float gr=n3(vec3(r0*6.5,3.))*.62+n3(vec3(r0*16.,6.))*.38; // Colour comes off in grains and streaks, never as one even patch
    vec3 am=src*vec3(smoothstep(.55,.67,gr),smoothstep(.58,.70,gr),smoothstep(.54,.66,gr))*vec3(1.,.8,.7)*(1.-exp(-s1*5.5))*smoothstep(.001,.012,sp)*mix(.04,1.,exp(-o.a/3.5)); o.rgb+=am*(1.-o.rgb);
    o.a+=sp*1.8; gl_FragColor=vec4(clamp(o.rgb,0.,1.),min(o.a,400.)); }` })));""".replace('AGE0',AGE0).replace('AGE1',AGE1))
R("gl.setRenderTarget(dye[1]); gl.render(dyeScene, topCam); gl.setRenderTarget(null); dye.reverse(); U.tDye.value = dye[0].texture; }","pigU.p.value = pig[0].texture; pigU.c.value = covRT.texture; gl.setRenderTarget(dye[1]); gl.render(dyeScene, topCam); gl.setRenderTarget(pig[1]); gl.render(pigScene, topCam); gl.setRenderTarget(null); dye.reverse(); pig.reverse(); U.tDye.value = dye[0].texture; U.tPig.value = pig[0].texture; }")
R("U.tDye = { value: dye[0].texture };","U.tDye = { value: dye[0].texture }; U.tPig = { value: pig[0].texture };")
# 3. How fast it mixes depends on how much this lump itself was stirred
R("uniform highp sampler2D d,f,z0; uniform float uI,uAge;","uniform highp sampler2D d,f,z0,p; uniform float uI,uAge;")
R("float young=1.-smoothstep(40.,205.,uAge)","float young=1.-smoothstep(%s,%s,textureLod(p,c0,0.).a)"%(AGE0,AGE1))
# 4. Colour of the clay
R("vec3 clayC(vec3 r,vec2 xy,float kn){ vec2 m=clayM(r,xy,kn); return mix(mix(vec3(1.,.93,.75),vec3(1.,.73,.28),m.x),vec3(.98,.62,.33),m.y); }",
"vec3 clayC(vec3 r,vec2 xy,float kn){ vec4 m=clayM(r,xy,kn); vec3 c=mix(mix(vec3(1.,.93,.75),vec3(1.,.73,.28),m.x),vec3(.98,.62,.33),m.y); c=mix(c,vec3(.80,.39,.13),m.w); c=mix(c,vec3(1.,.44,.42),smoothstep(0.,.50,m.z)); return mix(c,vec3(.84,.085,.075),smoothstep(.36,1.,m.z)*.92); } // Red turns pink first and then full red, without passing through brown")
R("renew, mot,","renew, cover: drawCover, pigment: () => pig[0], mot,")
F("mixM2 = pass({ tDye: U.tDye, uAge: U.uAge }, `varying vec2 u; uniform sampler2D tDye;","mixM2 = pass({ tDye: U.tDye, tPig: U.tPig, uAge: U.uAge }, `varying vec2 u; uniform sampler2D tDye,tPig;")
F("k=1.-.65*smoothstep(80.,190.,uAge); gl_FragColor=vec4(mix(.40,g,k),mix(.10,o,k),0.,1.); }","""P=vec4(0.); w=0.; for(int i=-1;i<2;i++) for(int j=-1;j<2;j++){ float q=exp(-float(i*i+j*j)*.7); P+=q*textureLod(tPig,u+vec2(float(i),float(j))/R,0.); w+=q; } P/=w; float k=1.-.62*smoothstep(15.,33.,P.a),fa=1.4*smoothstep(3.,11.,P.a),fr=(f1*.8+f2)*fa,red=clamp(P.r*(.30+.80*smoothstep(.05,.34,P.r+fr*.35)+fr*.5)*mix(.85,1.,k),0.,1.),car=clamp(P.g*(1.+fr*1.2),0.,1.)*(1.-P.r)*mix(.45,1.,k),wh=P.b*(1.-P.r); /* Colour that has come off */
    g=mix(.36,g,k)*(1.-.85*wh)*(1.-.6*smoothstep(.02,.25,P.r)); o=mix(.08,o,k)*(1.-wh); gl_FragColor=vec4(g,o,red,car*.75*(1.-.5*wh)); }""")
F("*smoothstep(.12,.5,g),k=1.","*smoothstep(.12,.5,g); vec4 k=1.",0) if False else None
F("vec2 clayM(","vec4 clayM(")
F("vec2 a=vec2(0.),b=texture2D(tMix,","vec4 a=vec4(0.),b=texture2D(tMix,"); F(")).rg; if(kn>=.6) return b;",")); if(kn>=.6) return b;"); F("a=vec2(g,smoothstep(.54,.80,p1)*.75*smoothstep(.12,.5,g));","a=vec4(g,smoothstep(.54,.80,p1)*.75*smoothstep(.12,.5,g),0.,0.);")
# 5. Film: far from the finger it normally stays still, but when clay pushes up from below, the area around must follow smoothly, otherwise the edge shows as a hard line
F("if(uInit>.5){ gl_FragColor=vec4(seam,0.,0.,1.); return; }","if(uInit>.5){ gl_FragColor=vec4(seam,0.,0.,0.); return; }")
F("<.27){ gl_FragColor=vec4(seam,0.,0.,1.); return; }","<.27){ gl_FragColor=vec4(seam,0.,0.,0.); return; }")
F("float av=.25*(texelFetch(tM,clamp(c+ivec2(s,0),ivec2(0),m),0).r+texelFetch(tM,clamp(c-ivec2(s,0),ivec2(0),m),0).r+texelFetch(tM,clamp(c+ivec2(0,s),ivec2(0),m),0).r+texelFetch(tM,clamp(c-ivec2(0,s),ivec2(0),m),0).r);","vec4 nb=.25*(texelFetch(tM,clamp(c+ivec2(s,0),ivec2(0),m),0)+texelFetch(tM,clamp(c-ivec2(s,0),ivec2(0),m),0)+texelFetch(tM,clamp(c+ivec2(0,s),ivec2(0),m),0)+texelFetch(tM,clamp(c-ivec2(0,s),ivec2(0),m),0)); float av=nb.r,push=max(a.a*.985,nb.a*.992);")
F("/* The film moves only next to a finger */","/* The film moves only next to a finger and where clay is pushing up */ go=max(go,push);")
F(",.92*go); z=min(z,a.r+uUp);",",.92*go); z=min(z,a.r+uUp+.03*push); if(H>z+.001&&uUp<1.) push=1.;")
F("gl_FragColor=vec4(z,w,H,1.); }","gl_FragColor=vec4(z,w,H,push); }")
F("uR: { value: .2 }, uUp: { value: 9 } };","uR: { value: .2 }, uUp: { value: 9 }, uPh: { value: 0 } };"); F("uR,uUp;","uR,uUp,uPh;"); F("float av=nb.r,push=max(a.a*.985,nb.a*.992);","float av=nb.r,push=max(a.a*.985,nb.a*.992)*uPh;")
F("uM.uUp.value = on && mv","uM.uPh.value = on ? 1 : uM.uPh.value * Math.exp(-dt * 25); /* Stops right after release */ uM.uUp.value = on && mv")
f=f.replace("*smoothstep(.12,.5,g),P=vec4(0.);","*smoothstep(.12,.5,g); vec4 P=vec4(0.);")
open(sys.argv[3]+'/app.js','w').write(s); open(sys.argv[3]+'/film.js','w').write(f)
