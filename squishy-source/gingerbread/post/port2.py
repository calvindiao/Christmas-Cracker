"""Merges the bag and material changes into the app.js of the feel work (third round, already including parts/feel/mkport.py): port2.py <feel app.js> <material app.js> <output>"""
import sys
s=open(sys.argv[1]).read();hm=open(sys.argv[2]).read()
assert 'U.tCovG' in s,'this app.js has no U.tCovG (added on 2026-12-23), merge it with parts/feel/web/app.js first'
def R(a,b,n=1):
    global s
    assert a in s,('missing',a[:110]); s=s.replace(a,b,n) if n else s.replace(a,b)
def cut(a,b,new=''):
    global s
    i=s.index(a);j=s.index(b,i);s=s[:i]+new+s[j:]
R("import { createAudio } from './audio.js';","import { createAudio } from './audio.js';\nimport { createFilm, SKIN, TOP, MIX, EDGE, uE, edgeAt } from './film.js';")
# Lights, table and baked shadow
i=hm.index("{ // A table by a window in daylight");j=hm.index("// ---------------------------------------------------------------- Textures for changing data");cut("{ // A table by a window in daylight","// ---------------------------------------------------------------- Textures for changing data",hm[i:j])
R("color: '#ddd6cb', map: t","color: '#d9dadb', map: t")
R("tF1, tF2] = await","tF1, tF2, tShade] = await");R("tex('film2.jpg')]);","tex('film2.jpg'), tex('shade.jpg', 1)]);")
# The old folds and bag
R(", uBack: { value: 0 }, tFold: { value: null } };"," };")
cut("// ---------------------------------------------------------------- Folds:","// ---------------------------------------------------------------- Cracks:","const foldCam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1); // For drawing all kinds of flat textures\n")
cut("clearFolds();\nconst FOLD","const F = v =>","function clearCracks() { gl.setRenderTarget(crackRT); gl.setClearColor(0xffffff, 1); gl.clear(); gl.setRenderTarget(null); } clearCracks();\n\n")
cut("// ---------------------------------------------------------------- Clear bag:","// ---------------------------------------------------------------- Stitching, eyelet","// ---------------------------------------------------------------- Clear bag: see film.js\nconst film = createFilm({ gl, toy, sim, M, tF1, tF2, U, mobile, NOISE });\n")
R("clearFolds();","clearCracks(); upload(); film.reset();");R("stampFolds(dt);","film.stamp();")
R("upload(); drawCover(); gl.render(scene, cam);","upload(); drawCover(); film.update(sim.busy || ptr.size || U.uCr.value > .01); gl.render(scene, cam);")
R("draw(); bar.style.width","upload(); film.reset(); draw(); bar.style.width")
R("window.__toy = { toy,","window.__toy = { THREE, gl, film, pre: () => { upload(); film.update(true); }, up: () => upload(), toy,")
# The fragment shader must know its position inside the bag
R("'#include <common>\\n' + head)","'#include <common>\\nvarying vec3 vTP;\\n' + EDGE + head + RIM)");R("'vec3 transformed=gP;')","'vec3 transformed=gP; transformed.z=rimZ(transformed); vTP=transformed; transformed=warpE(transformed,0.);')");R("vec3 transformed,dN; ${xf}(transformed,dN);","vec3 transformed,dN; ${xf}(transformed,dN); transformed.z=rimZ(transformed); vTP=transformed; transformed=warpE(transformed,0.);")
R("function patch(mat, head","const RIM = `float rimZ(vec3 p){ float i=max(0.,bagI(p.xy)),c=-.42+.02+i*(1.2+3.*i),f=-.42-.04-1.9*i,k=.10,h=clamp(.5+.5*(c-p.z)/k,0.,1.),z=mix(c,p.z,h)-k*h*(1.-h); return p.z<-20.?p.z:max(z,f); }\\n`; // Thinner towards the stitching, where top and bottom meet at its height\nfunction patch(mat, head")
# The edge of the bag follows the finger: contents, stitching, hole and crumbs use the same deformation
R("Object.assign(s.uniforms, U, uni);","Object.assign(s.uniforms, U, uni, { uE });")
R("  M.hw.forEach(([kind, mt], i) => {","  for (const k of ['thread', 'eye']) { if (k === 'eye') mats.eye = mats.steel.clone(); mats[k].transparent = true; mats[k].onBeforeCompile = s => { s.uniforms.uE = uE; s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\\n' + EDGE).replace('#include <begin_vertex>', `vec3 transformed=warpE(position,${k === 'eye' ? '0.' : '1.'});`); }; mats[k].customProgramCacheKey = () => k; }\n  M.hw.forEach(([kind, mt], i) => { if (kind === 'fix' && mt === 'steel') mt = 'eye';")
R("if (topArr[o + 3] > .5) z = topArr[o] + .035; }","if (topArr[o + 3] > .5) z = topArr[o] + .016; const kn = topArr[o + 3], go = i % 8 < 5 ? .10 : 1; if (kn > .45) { c.k += ((go < 1 ? go : .8) - c.k) * .02; if (c.k < .97 && c.n < 8 && 1 - c.k > c.n * .11) { c.n++; crumb.getColorAt(i, col); col.lerp(TINT, .16); crumb.setColorAt(i, col); crumb.instanceColor.needsUpdate = true; } } }")
R("O.position.set(X, Y, z);","{ const q = Math.max(0, sim.inset(X, Y)); z = Math.min(z, -.40 + q * (1.2 + 3 * q)); } O.position.set(...edgeAt(X, Y), z);")
R("O.scale.set(c.s, c.s, c.s * .5);","O.scale.set(c.s * c.k, c.s * c.k * (.7 + (i % 5) * .12), c.s * c.k * .30);")
R("c.e.set(Math.random() * .8, Math.random() * .8, Math.random() * 6);","c.e.set(Math.random() * .3, Math.random() * .3, Math.random() * 6); c.k = 1; c.n = 0;")
R("const O = new THREE.Object3D(), col = new THREE.Color();","const O = new THREE.Object3D(), col = new THREE.Color(), TINT = new THREE.Color().setRGB(.93, .74, .45, THREE.SRGBColorSpace);")
R("THREE.SRGBColorSpace); crumb.setColorAt(i, col);","THREE.SRGBColorSpace); col.lerp(TINT, .18 + Math.random() * .22); crumb.setColorAt(i, col);")
R("swing.rotation.set(0, 0, sw.a * .10);","swing.rotation.set(0, 0, sw.a * .10); swing.position.set(...edgeAt(piv[0], piv[1]), 0);")
# Marbling: two colour values travel with the clay. With smearing alone, a few strokes turn everything into one colour. Here each step compares with the average around it, making the brighter parts brighter and the darker parts darker,
# and streaks too fine to see merge into wider ones, so contrast remains. The longer the stirring (uAge, seconds measured by movement), the weaker this gets, and it evens out only after two or three minutes. mixM2 in film.js turns it into rings of colour
R("dye = [0, 1].map(() => new THREE.WebGLRenderTarget(252, 352, { type: THREE.HalfFloatType, format: THREE.RGBAFormat, depthBuffer: false, minFilter: THREE.LinearFilter,","dye = [0, 1].map(() => new THREE.WebGLRenderTarget(378, 528, { type: THREE.HalfFloatType, format: THREE.RGBAFormat, depthBuffer: false, generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter,")
R("uI: { value: 1 } }, dyeScene","uI: { value: 1 }, uAge: { value: 0 } }, dyeScene")
R("dyeU.uI.value = 1; }","dyeU.uI.value = 1; dyeU.uAge.value = U_age.value = 0; }")
R("let any = 0; for (let i = 0; i < F.length; i++) {","let any = 0, sum = 0; for (let i = 0; i < F.length; i++) { sum += Math.abs(F[i]);")
R("if (!any) return; tFlow","if (!any) return; dyeU.uAge.value = U_age.value += sum / F.length / .18; tFlow")
R("function drawDye() {","const U_age = { value: 0 };\nfunction drawDye() {")
R("U.tDye = { value: dye[0].texture };","U.tDye = { value: dye[0].texture }; U.uAge = U_age;")
R("uniform float uI;` + NOISE","uniform float uI,uAge;` + NOISE")
cut("void main(){ const vec2 S=vec2(6.3,8.8),N=vec2(${HX}.,${HY}.),R=vec2(252.,352.);","}` })));","""vec4 T(vec2 p){ return textureLod(d,p,0.); }
    void main(){ const vec2 S=vec2(6.3,8.8),N=vec2(${HX}.,${HY}.),R=vec2(378.,528.); if(uI>.5){ vec2 r=vec2(-3.2,-4.4)+u*S; float z=texture2D(z0,u).a; vec3 q=vec3(r,z); vec3 e=vec3(dot(r,vec2(1.35,.62))+.7*n3(q*.9+5.),dot(r,vec2(-.26,.56)),z); /* Stretched from the start, like two lumps of clay kneaded a few times */ gl_FragColor=vec4(r,clamp(.5+(n3(e*2.1+3.+1.1*n3(q*1.2+9.))-.5)*1.7+(n3(e*5.46+17.)-.5)*.35,0.,1.),n3(e*1.7+40.)); return; }
    vec2 fc=(u*(N-1.)+.5)/N,fe=.6/N,v=.25*(texture2D(f,fc+fe).rg+texture2D(f,fc-fe).rg+texture2D(f,fc+vec2(fe.x,-fe.y)).rg+texture2D(f,fc+vec2(-fe.x,fe.y)).rg); if(dot(v,v)<1e-7){ gl_FragColor=texelFetch(d,ivec2(gl_FragCoord.xy),0); return; }
    vec2 g=(u-v/S)*R-.5,i=floor(g),t=g-i,t2=t*t,t3=t2*t,w0=-.5*t3+t2-.5*t,w1=1.5*t3-2.5*t2+1.,w2=-1.5*t3+2.*t2+.5*t,w3=.5*t3-.5*t2,w=w1+w2,a=(i-.5)/R,b=(i+.5+w2/w)/R,c=(i+2.5)/R; // Catmull-Rom: stirring back and forth does not blur it away
    vec4 o=(T(b)*w.x*w.y+T(vec2(a.x,b.y))*w0.x*w.y+T(vec2(c.x,b.y))*w3.x*w.y+T(vec2(b.x,a.y))*w.x*w0.y+T(vec2(b.x,c.y))*w.x*w3.y)/(w.x*w.y+w0.x*w.y+w3.x*w.y+w.x*w0.y+w.x*w3.y);
    float sp=min(length(v),.12); vec2 x=vec2(-3.2,-4.4)+u*S,c0=u-v/S,dir=normalize(v)/S,m=o.ba; m=mix(m,.25*(T(c0+dir*.09).ba+T(c0-dir*.09).ba+T(c0+dir*.045).ba+T(c0-dir*.045).ba),min(.45,sp*8.)); // Smears along the flow
    float young=1.-smoothstep(40.,205.,uAge),W=mix(.08,.28,smoothstep(.25,.75,n3(vec3(x*1.1+3.,2.)))); vec2 n=vec2(-v.y,v.x)/max(length(v),1e-5)/S,av=.25*(textureLod(d,c0+n*W,1.585).ba+textureLod(d,c0-n*W,1.585).ba+textureLod(d,c0+n*W*.5,1.085).ba+textureLod(d,c0-n*W*.5,1.085).ba),dv=m-av; m+=dv*vec2(1.,.5)*min(.35,sp*4.)*mix(.2,1.,young)*(1.-smoothstep(vec2(.10,.10),vec2(.34,.30),abs(dv)))*(.1+3.6*m*(1.-m)); // Contrast is restored only across the flow, which gives drawn streaks instead of patches. W: streaks vary in width from place to place
    gl_FragColor=vec4(o.rg,clamp(m,0.,1.)); """)
# Colour of the clay and of the layer smeared on the pieces
R("const SHELL = LAT","""// Colour of the clay and of the layer smeared on the pieces. Shell and clay use the same function so they match where they meet
const SMEAR = `
float smearF(vec3 r,float w){ return w*.56-n3(vec3(r.xy*1.55,1.7))*.62-n3(vec3(r.xy*4.1,5.2))*.30-n3(vec3(r.xy*13.,8.))*.08; }
float smearS(vec3 r,float w){ return smoothstep(-.09,.03,smearF(r,w)); }
// Three colours: ivory, pale yellow and large areas of peach
vec3 clayC(vec3 r,vec2 xy,float kn){ vec2 m=clayM(r,xy,kn); return mix(mix(vec3(1.,.93,.75),vec3(1.,.73,.28),m.x),vec3(.98,.62,.33),m.y); }
// Light and dark on the clay. l is the light received (about .9 when flat). In the reference its dark parts are deep and orange and only the light parts are creamy, so the contrast is strong
vec3 clayT(float l,float pit){ float q=clamp(l/.90,0.,1.32); return vec3(.400,.275,.170)+pit*vec3(.02,.02,.015)+vec3(.345,.390,.430)*pow(vec3(q),mix(vec3(1.0,1.20,1.45),vec3(.85,1.0,1.15),pit)); }
`;
const SHELL = LAT""")
# Broken edge: width and colour change along the way, so it does not look like an even outline
R("float k=1.-smoothstep(.0,.05,rim)","float k=(1.-smoothstep(.0,.012+.030*n3(vec3(vRest.xy*3.7,4.)),rim))*(1.-sm)");R("vec3 o=(viewMatrix*vec4(-gr,0.,0.)).xyz;","vec3 o=(viewMatrix*vec4(-gr,0.,0.)).xyz; float fc=clamp(.10-dot(o.xy,normalize(vNormal).xy)*2.6,0.,1.); cutf=(1.-smoothstep(.003+.030*fc*(.5+ev),.007+.036*fc*(.5+ev),rim))*(.25+.75*fc)*(1.-sm);");R("normal=normalize(normal+o*k*1.15); clearcoatNormal=normalize(clearcoatNormal+o*k*1.0);","normal=normalize(normal+o*k*.8); clearcoatNormal=normalize(clearcoatNormal+o*k*.6);")
R("cutf=1.-smoothstep(.012,.020,rim);","ev=n3(vec3(vRest.xy*3.1,7.)),cutf=0.;")
# Wax shell
R("normalScale: new THREE.Vector2(.85, .85), roughnessMap: tRou, roughness: 1, clearcoat: .50, clearcoatRoughness: .22","normalScale: new THREE.Vector2(.62, .62), roughnessMap: tRou, roughness: .92, clearcoat: .46, clearcoatRoughness: .36")
R("flat varying float vP;\\n' + NOISE + CRACK)","flat varying float vP; varying vec3 vTP;\\n' + NOISE + CRACK + SKIN + TOP + MIX + SMEAR + EDGE)")
R("diffuseColor.rgb*=mix(vec3(1.),vec3(.62,.52,.44),smoothstep(.03,.75,-vD));`)","vec4 sk=skinS(vTP.xy); sk.b=smW(sk.b,rim); float sf=smearF(vRest,sk.b),sm=smearS(vRest,sk.b)*.85; { float a=clamp(.5-(sf-.02)/max(fwidth(sf),1e-4),0.,1.); if(a<=0.) discard; diffuseColor.a*=a; }`)")
R("float rim=9.; if(bagF(vXY)<.02) discard;","float rim=9.; if(bagF(vXY)<.02||bagF(warpE(vec3(vXY,0.),0.).xy)<.02) discard; { vec3 a=dFdx(vTP),b=dFdy(vTP),p=dFdx(vRest),q=dFdy(vRest); float st=max(dot(a,a)/max(dot(p,p),1e-10),dot(b,b)/max(dot(q,q),1e-10)); if(vP<0.&&topS(vTP.xy).a>.5) discard; if((vP<0.||vTy>.9)&&st>mix(6.,2.8,smoothstep(.1,.35,topS(vTP.xy).a))) discard; } // Stretched shell cells are not drawn: wax is brittle and would have snapped long ago\\n       ")
R("roughnessFactor=mix(roughnessFactor,.82,wall);')","""roughnessFactor=mix(max(roughnessFactor,.40),.82,wall);')
      // Translucent wax: thin edges and shaded sides let some warmth through, never dead black
      .replace('#include <emissivemap_fragment>', `{ float rv=1.-abs(dot(normalize(vNormal),normalize(vViewPosition))); vec3 w=pow(diffuseColor.rgb,vec3(.8))*vec3(1.05,.95,.85); totalEmissiveRadiance+=w*(.035+.16*rv*rv)*(1.-.4*wall)*mix(1.,.45,smoothstep(.1,.9,-vD)); }`)""")
R("float pit=smoothstep(.12,.95,-vD); diffuseColor.rgb*=mix(vec3(1.),vec3(.58,.45,.34),pit)*(1.+.16*clamp(vD,0.,1.)); material_cc*=1.-.75*pit;\n","float pit=smoothstep(.04,.72,-vD); diffuseColor.rgb*=mix(vec3(1.),vec3(.76,.60,.46),pit)*(1.+.16*clamp(vD,0.,1.)); material_cc*=(1.-.75*pit)*(1.-sm)*(1.-.5*sk.b);\n        diffuseColor.rgb*=mix(vec3(1.),vec3(.90,.83,.73),sk.b); // Sugar icing inside the clay picks up its warm tone\n")
R("        #include <lights_physical_fragment>\n        material.clearcoat*=material_cc;`);","""        // Kneaded pieces are covered with a layer of clay
        diffuseColor.rgb=mix(diffuseColor.rgb,clayC(vRest,vTP.xy,sk.b)*mix(vec3(1.),vec3(.92,.78,.58),pit),sm*.93); roughnessFactor=mix(roughnessFactor,.8,sm); normal=normalize(mix(normal,normalize((viewMatrix*vec4(-sk.rg*1.3,1.,0.)).xyz),sm*.88));
        #include <lights_physical_fragment>
        { float fz=abs(dot(normalize(vNormal),normalize(vViewPosition))),so=mix(.18,1.,smoothstep(.12,.62,fz)); material.clearcoat*=material_cc*so; material.specularF90*=so; }`)
      .replace('#include <aomap_fragment>', `{ float l=dot((reflectedLight.directDiffuse+reflectedLight.indirectDiffuse)/max(material.diffuseColor,vec3(.02)),vec3(.3333)),d=1.-smoothstep(.12,.70,l); vec3 k=mix(vec3(1.),vec3(1.08,.93,.70),d); reflectedLight.directDiffuse*=k; reflectedLight.indirectDiffuse=reflectedLight.indirectDiffuse*k+material.diffuseColor*vec3(.13,.095,.055)*d*smoothstep(.05,.5,-vD); } // The clay around bounces warm light into the dent, so icing in shade does not turn grey
      if(sm>.01){ vec3 T=reflectedLight.directDiffuse+reflectedLight.indirectDiffuse; float l=dot(T/max(material.diffuseColor,vec3(.02)),vec3(.3333)); vec3 c=clayC(vRest,vTP.xy,sk.b)*mix(vec3(1.),vec3(1.,.90,.75),smoothstep(.12,.95,-vD))*clayT(l,0.); reflectedLight.directDiffuse=mix(reflectedLight.directDiffuse,c,sm); reflectedLight.indirectDiffuse*=1.-sm; reflectedLight.directSpecular*=1.-sm; reflectedLight.indirectSpecular*=1.-sm; totalEmissiveRadiance*=1.-sm; }`);""")
# alphaToCoverage writes alpha below 1 into the canvas, and the page background shows at the edges of pieces as bright or dark dots. Alpha now only adds up and never goes down
R("m.alphaToCoverage = true;","m.alphaToCoverage = true; Object.assign(m, { blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.ZeroFactor, blendSrcAlpha: THREE.OneFactor, blendDstAlpha: THREE.OneFactor }); /* Alpha only adds up and never goes down, so the page background does not show at the edges of pieces */")
# G of the cover map: whether this shell lies above the clay. Pieces buried in clay should not cast a shadow on it
R("vertexShader: SHELL + 'void main(){ vec3 P,N; shellX(P,N); ","vertexShader: SHELL + 'varying float vUp; varying vec2 vQ; void main(){ vec3 P,N; shellX(P,N); vUp=P.z-topS(P.xy).r; vQ=P.xy; ")
R("CRACK + 'void main(){ if(rimD(vRest.xy)<0.||!mine(vRest.xy,vP)) discard; gl_FragColor=vec4(1.); }'","CRACK + NOISE + SKIN + MIX + SMEAR + 'varying float vUp; varying vec2 vQ; void main(){ if(rimD(vRest.xy)<0.||!mine(vRest.xy,vP)||smearF(vRest,smW(skinS(vQ).b,rimD(vRest.xy)))>.02) discard; gl_FragColor=vec4(1.,smoothstep(-.05,.01,vUp),1.,1.); }'")
# The same for the shadow: none where it is covered with clay
R("varying vec3 vRest; flat varying float vP;\\n' + CRACK).replace('void main() {', 'void main() { if(vP>0.&&(rimD(vRest.xy)<0.||!mine(vRest.xy,vP))) discard;');","varying vec3 vRest; flat varying float vP; varying vec3 vTP;\\n' + CRACK + NOISE + SKIN + MIX + SMEAR).replace('void main() {', 'void main() { if(vP>0.&&(rimD(vRest.xy)<0.||!mine(vRest.xy,vP)||smearF(vRest,smW(skinS(vTP.xy).b,rimD(vRest.xy)))>.02)) discard;');")
# Clay
i=s.index("  const m = new THREE.MeshPhysicalMaterial({ color: '#fff'");j=s.index("  mesh(g, m, patch(new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking }), CORE, 'coreX'))",i)
s=s[:i]+r"""  const m = new THREE.MeshStandardMaterial({ color: '#fff', roughness: .62 }); // The clay itself is matte. The shine comes from the film pressed onto it
  patch(m, CORE, 'coreX', s => {
    s.vertexShader = s.vertexShader.replace('#include <project_vertex>', '#include <project_vertex>\n{ vec4 b=projectionMatrix*(mvPosition-vec4(0.,0.,.035,0.)); gl_Position.z=b.z/b.w*gl_Position.w; } // Moves the clay back slightly in depth so it does not show through the seams of the bow and the icing');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vCol; varying vec3 vRest; varying float vK; varying float vD; varying vec2 vXY; varying vec3 vTP; uniform sampler2D tCov,tCovG;\n' + BAGF + NOISE + SKIN + TOP + MIX + SMEAR + EDGE)
      .replace('void main() {', 'void main() { if(vK>1.5&&(topS(vTP.xy).g<.52||topS(vTP.xy).a<.10)||bagF(vTP.xy)<.03||bagF(warpE(vTP,0.).xy)<.02) discard;') // Trims the filling surface along the outline of the clay
      .replace('#include <map_fragment>', `vec4 sk=skinS(vTP.xy); float wt=sk.b,sm=smearS(vRest,wt),cv=clamp(-sk.a,-1.,1.5),pit=smoothstep(.04,.72,-vD);
        vec4 tp=topS(vTP.xy); float kn=tp.a; diffuseColor.rgb=clayC(vRest,vTP.xy,kn)*(.96+.07*n3(vec3(vTP.xy*5.,1.))); pit*=.80+.20*smoothstep(0.,.25,tp.b);
        // Hollows get less light. Kneaded clay folds over itself, and each fold is a thin, deep, warm line that flows with the clay
        float hol=clamp((.25*(topS(vTP.xy+vec2(.3,0.)).r+topS(vTP.xy-vec2(.3,0.)).r+topS(vTP.xy+vec2(0.,.3)).r+topS(vTP.xy-vec2(0.,.3)).r)-tp.r)*1.7,-.5,1.);
        vec3 cp=vRest*vec3(1.05,1.05,1.05)+.35*n3(vRest*2.1+5.); float cn=n3(cp+21.)-.5; vec3 cg=vec3(n3(cp+vec3(.06,0.,0.)+21.),n3(cp+vec3(0.,.06,0.)+21.),n3(cp+vec3(0.,0.,.06)+21.))-.5-cn; float cr=(1.-smoothstep(.0,.030,abs(cn)))*smoothstep(.45,.62,n3(vRest*1.9+31.))*smoothstep(.25,.8,kn)*step(vK,1.5); vec3 nq=vK>1.5?vec3(vTP.xy,1.):vRest;
        diffuseColor.rgb*=mix(vec3(1.),vec3(.90,.74,.52),clamp(hol,0.,1.))*mix(vec3(1.),vec3(.72,.56,.40),cr*.75);
        diffuseColor.rgb*=mix(vec3(1.),vec3(.80,.58,.34),pit)*(1.+.20*clamp(vD,0.,1.))*mix(vec3(1.),vec3(.86,.66,.42),wt*.8*smoothstep(.12,1.5,cv));`)
      .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\nroughnessFactor=mix(roughnessFactor,.9,wt);')
      .replace('#include <normal_fragment_maps>', 'normal=normalize(normal+(viewMatrix*vec4(-sk.rg*wt*1.35,0.,0.)).xyz+(viewMatrix*vec4(cg*sign(cn)*(1.-smoothstep(0.,.10,abs(cn)))*6.*smoothstep(.45,.62,n3(vRest*1.9+31.)),0.)).xyz*smoothstep(.25,.8,kn)*step(vK,1.5)+kn*.14*(vec3(n3(nq*1.5+40.),n3(nq*1.5+50.),n3(nq*1.5+60.))-.5)+(1.-.6*wt)*(mix(.20,.10,kn)*(vec3(n3(nq*2.6),n3(nq*2.6+9.),n3(nq*2.6+17.))-.5)+.05*(vec3(n3(nq*8.),n3(nq*8.+9.),n3(nq*8.+17.))-.5)));')
      .replace('#include <lights_physical_fragment>', `{ // Contact shadow of the shell edge on the clay, which swells up round next to it
          vec2 cu=(vXY+vec2(3.15,4.2))/vec2(6.2,8.45); const vec2 S=vec2(6.2,8.45); const float h=.03;
          vec2 g3=vec2(textureLod(tCovG,cu+vec2(h,0.)/S,0.).r-textureLod(tCovG,cu-vec2(h,0.)/S,0.).r,textureLod(tCovG,cu+vec2(0.,h)/S,0.).r-textureLod(tCovG,cu-vec2(0.,h)/S,0.).r)/(2.*h);
          float ao=0.,sh=0.; for(int i=0;i<7;i++){ float t=float(i)*2.39996,q=sqrt((float(i)+.5)/7.); vec2 o=q*vec2(cos(t),sin(t)); sh+=textureLod(tCov,cu+(vec2(-.034,.034)+.030*o)/S,.5).g/7.; ao+=textureLod(tCov,cu+.075*o/S,1.5).g/7.; } // Counts only shell lying above the clay. Does not read coarse mips, whose grid would print onto the clay
          diffuseColor.rgb*=mix(vec3(1.),vec3(.56,.38,.22),clamp(sh*.72+ao*ao*.5,0.,1.)*(1.-.8*sm));
          normal=normalize(normal+(viewMatrix*vec4(g3*.42*(1.-.7*sm),0.,0.)).xyz); }
        #include <lights_physical_fragment>`)
      .replace('#include <aomap_fragment>', `{ // Light seeps into the clay: dark areas do not turn grey but a more saturated warm colour
        vec3 T=reflectedLight.directDiffuse+reflectedLight.indirectDiffuse; float l=dot(T/max(diffuseColor.rgb,vec3(.02)),vec3(.3333)); reflectedLight.directDiffuse=diffuseColor.rgb*clayT(l,pit); reflectedLight.indirectDiffuse=vec3(0.); }`);
  });
"""+s[j:]
# Pieces seen up close (fourth round, second version): broken edges have thickness, clay sits in the gaps, edges cast shadows
R("cutf=(1.-smoothstep(.003+.030*fc*(.5+ev),.007+.036*fc*(.5+ev),rim))*(.25+.75*fc)*(1.-sm);","float gq=n3(vRest*60.),w1=(.008+.034*fc)*(.15+1.9*ev*ev+.25*ev)+.012*(gq-.5); cutf=(1.-smoothstep(w1*.8,w1+.003,rim))*(.60+.40*fc)*(1.-sm);")
R("diffuseColor.rgb=mix(diffuseColor.rgb,diffuseColor.rgb*.72+vec3(.20,.135,.07),cutf*.8);","diffuseColor.rgb=mix(diffuseColor.rgb,mix(diffuseColor.rgb*.58+vec3(.33,.225,.125),diffuseColor.rgb*.85+vec3(.10,.07,.05),smoothstep(.25,.55,diffuseColor.r-diffuseColor.g))*(.78+.44*gq),cutf*.9);")
R("vec2(-.034,.034)+.030*o","vec2(-.045,.050)+.036*o");R("clamp(sh*.72+ao*ao*.5,0.,1.)","clamp(sh*.95+ao*ao*.6,0.,1.)");R("g3*.42*","g3*.12*")
R("mix(-.042,.028,cw),o)-.06*pt+cw*o*(1.-c2)*(.055*sd+.040*smoothstep(.2,.8,normal.z))","mix(-.055,-.030,cw),o)-.06*pt+cw*o*smoothstep(.45,.95,1.-c2)*(.085*sd+.060*smoothstep(.2,.8,normal.z))")
# The outer edge of the clay is round, not like cut paper
R("diffuseColor.rgb*=mix(vec3(1.),vec3(.90,.74,.52),clamp(hol,0.,1.))","vec2 eg=vec2(topS(vTP.xy+vec2(.07,0.)).g-topS(vTP.xy-vec2(.07,0.)).g,topS(vTP.xy+vec2(0.,.07)).g-topS(vTP.xy-vec2(0.,.07)).g)/.14; float ek=(1.-smoothstep(.50,.92,tp.g))*step(1.5,vK); eg*=ek/max(1.,length(eg)*.35); diffuseColor.rgb*=mix(vec3(1.),vec3(.86,.72,.54),ek*.8); diffuseColor.rgb*=mix(vec3(1.),vec3(.97,.88,.76),clamp(hol,0.,1.))")
R("normal=normalize(normal+(viewMatrix*vec4(-sk.rg*wt*1.35,0.,0.)).xyz+","normal=normalize(normal+(viewMatrix*vec4(-sk.rg*wt*1.35-eg*.55,0.,0.)).xyz+")
# Front shell that the clay has stretched beyond a limit: wax is brittle, so it has broken there and shows the clay. Blends smoothly with a stretch value per vertex, and its edge has thickness like any broken edge
R("varying float vWb; varying vec3 vRest; varying float vD; flat varying float vP; flat varying vec2 vS; varying vec2 vXY; varying float vKs;\nvec3 qr(","varying float vWb; varying float vStr; varying vec3 vRest; varying float vD; flat varying float vP; flat varying vec2 vS; varying vec2 vXY; varying float vKs;\nvec3 qr(")
R("vWb=1.; vP=-1.;","vWb=1.; vStr=0.; vP=-1.;")
R("N=normalize(cross(T,B));\n  // Pieces are rigid in the plane","N=normalize(cross(T,B)); vStr=max(length(T),length(B))/e; if(uFront>.5) vStr=mix(vStr,1.,1.-smoothstep(.6,1.5,c.w));\n  // Pieces are rigid in the plane")
R("varying float vWb; varying vec3 vRest; varying float vD; flat varying float vP; varying vec3 vTP;","varying float vWb; varying float vStr; varying vec3 vRest; varying float vD; flat varying float vP; varying vec3 vTP;")
R("rim=rimD(vRest.xy); float aw","rim=min(rimD(vRest.xy),(1.62+.7*n3(vRest*3.1)+.25*n3(vRest*11.)-vStr)*.10); float aw")
R("varying vec3 vRest; flat varying float vP; varying vec3 vTP;\\n' + CRACK + NOISE","varying vec3 vRest; varying float vStr; flat varying float vP; varying vec3 vTP;\\n' + CRACK + NOISE")
R("if(vP>0.&&(rimD(vRest.xy)<0.||","if(vP>0.&&(rimD(vRest.xy)<0.||vStr>1.62+.7*n3(vRest*3.1)+.25*n3(vRest*11.)||")
R("fragmentShader: 'varying vec3 vRest; flat varying float vP;\\n' + CRACK","fragmentShader: 'varying vec3 vRest; varying float vStr; flat varying float vP;\\n' + CRACK")
R("void main(){ if(rimD(vRest.xy)<0.||!mine","void main(){ if(rimD(vRest.xy)<0.||vStr>1.62+.7*n3(vRest*3.1)+.25*n3(vRest*11.)||!mine")
# Stitching: twisted thread, each stitch slightly different in tension and shade
R("vec3 transformed=warpE(position,${k === 'eye' ? '0.' : '1.'});`); };","vec3 transformed=warpE(position${k === 'eye' ? '' : '+normal*(.0045*sin(position.x*5.3+position.y*7.9)+.003*sin(position.x*23.-position.y*17.))'},${k === 'eye' ? '0.' : '1.'});${k === 'eye' ? '' : 'vTh=position;'}`); if (k === 'thread') { s.vertexShader = 'varying vec3 vTh;\\n' + s.vertexShader; s.fragmentShader = 'varying vec3 vTh;\\n' + s.fragmentShader.replace('#include <map_fragment>', `#include <map_fragment>\n{ float a=vTh.x*150.+vTh.y*62.+vTh.z*90.,aa=1.-smoothstep(1.2,3.,fwidth(a)),tw=sin(a)*aa,st=sin(vTh.x*4.1+1.7*sin(vTh.y*3.3))*sin(vTh.y*5.2+1.1*sin(vTh.x*2.7)); diffuseColor.rgb*=(.92+.26*tw)*(.92+.20*st); }`); } };")
# Pieces sunk in clay: the clay around bounces warm light, so the sides of white icing do not turn grey
R("+material.diffuseColor*vec3(.13,.095,.055)*d*smoothstep(.05,.5,-vD);","+material.diffuseColor*(vec3(.13,.095,.055)*d*smoothstep(.05,.5,-vD)+vec3(.42,.34,.235)*(1.-smoothstep(.10,.80,l))*smoothstep(.25,.7,topS(vTP.xy).a));")
# Saves GPU time: three noises in one call, no clay colour where nothing is smeared, no folds where nothing was kneaded
R("const NOISE = `\n","const NOISE = `\nvec3 h33(vec3 p){p=fract(p*vec3(.1031,.1030,.0973));p+=dot(p,p.yxz+33.33);return fract((p.xxy+p.yxx)*p.zyx);}\nvec3 n33(vec3 p){vec3 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(mix(h33(i),h33(i+vec3(1,0,0)),f.x),mix(h33(i+vec3(0,1,0)),h33(i+vec3(1,1,0)),f.x),f.y),mix(mix(h33(i+vec3(0,0,1)),h33(i+vec3(1,0,1)),f.x),mix(h33(i+vec3(0,1,1)),h33(i+vec3(1,1,1)),f.x),f.y),f.z);}\n")
R("vec3(n3(nq*1.5+40.),n3(nq*1.5+50.),n3(nq*1.5+60.))","n33(nq*1.5+40.)");R("vec3(n3(nq*2.6),n3(nq*2.6+9.),n3(nq*2.6+17.))","n33(nq*2.6)");R("vec3(n3(nq*8.),n3(nq*8.+9.),n3(nq*8.+17.))","n33(nq*8.)");R("+.05*(n33(nq*8.)","+.085*(n33(nq*8.)")
R("vec3(n3(vRest*60.),n3(vRest*60.+9.),n3(vRest*60.+17.))","n33(vRest*60.)")
R("float cn=n3(cp+21.)-.5; vec3 cg=vec3(","float cn=1.,cr=0.; vec3 cg=vec3(0.); if(kn>.25&&vK<1.5){ cn=n3(cp+21.)-.5; cg=vec3(")
R("-.5-cn; float cr=(1.-","-.5-cn; cr=(1.-");R("*smoothstep(.25,.8,kn)*step(vK,1.5); vec3 nq=","*smoothstep(.25,.8,kn); } vec3 nq=")
R("(viewMatrix*vec4(cg*sign(cn)*(1.-smoothstep(0.,.10,abs(cn)))*6.*smoothstep(.45,.62,n3(vRest*1.9+31.)),0.)).xyz*smoothstep(.25,.8,kn)*step(vK,1.5)","(cr>0.||abs(cn)<.10?(viewMatrix*vec4(cg*sign(cn)*(1.-smoothstep(0.,.10,abs(cn)))*6.*smoothstep(.45,.62,n3(vRest*1.9+31.)),0.)).xyz*smoothstep(.25,.8,kn)*step(vK,1.5):vec3(0.))")
R("diffuseColor.rgb=mix(diffuseColor.rgb,clayC(vRest,vTP.xy,sk.b)*mix(","vec3 clc=sm>.002?clayC(vRest,vTP.xy,sk.b):vec3(0.); diffuseColor.rgb=mix(diffuseColor.rgb,clc*mix(")
R("vec3 c=clayC(vRest,vTP.xy,sk.b)*mix(vec3(1.),vec3(1.,.90,.75)","vec3 c=clc*mix(vec3(1.),vec3(1.,.90,.75)")
for w in('foldS','stampFolds','clearFolds','FOLD','foldRT','tFold'): assert w not in s,w
open(sys.argv[3],'w').write(s)
