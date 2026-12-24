import * as THREE from 'three';
import { createSim } from './sim.js';
import { createAudio } from './audio.js';
import { skyGLSL, KEY, ownLight, halves } from '../card/lite.js';
import { createFilm, SKIN, TOP, MIX, RESTMIX, EDGE, uE, edgeAt } from './film.js';

// 轻装画法用到的参数（袜子和雪人的在各自的 toy.js 里）
const V1 = v => Number(v).toFixed(5), V3 = c => `vec3(${c.map(V1).join(',')})`, W = (r, g, b) => V3([r, g, b]), EDG = (k, r, g, b) => W(r, g, b), TOY = { shell: { coat: .46, coatRough: .36, glow: [.035, .16] } };
const $ = id => document.getElementById(id), canvas = $('c'), bar = document.querySelector('#bar i');
const LITE = !!window.__lite; // 贺卡里的轻装画法，见 card/lite.js；单独玩的页面还是全套
const mobile = matchMedia('(pointer:coarse)').matches, calm = matchMedia('(prefers-reduced-motion:reduce)').matches;

// ---------------------------------------------------------------- 载入 Blender 导出的模型
async function loadModel() {
  const r = await fetch('model.json'), rd = r.body.getReader(), parts = []; let n = 0;
  for (;;) { const { done, value } = await rd.read(); if (done) break; parts.push(value); n += value.length; bar.style.width = Math.min(96, n / MODEL_BYTES * 100) + '%'; }
  const J = JSON.parse(await new Blob(parts).text()), s = atob(J.b64), u = new Uint8Array(s.length); for (let i = 0; i < s.length; i++) u[i] = s.charCodeAt(i);
  const T = { int16: Int16Array, int8: Int8Array, uint8: Uint8Array, uint16: Uint16Array, uint32: Uint32Array, float32: Float32Array }, M = { h: J.h, l0: J.l0, dim: J.dim, top_: J.top, bag_: J.bag_, hw: J.hw, ps: J.ps, thin: J.thin };
  for (const k in J.arrays) { const a = J.arrays[k]; M[k] = new T[a.t](u.buffer, a.o, a.n); } return M;
}
const MODEL_BYTES = 14e6;
const tl = new THREE.TextureLoader(), tex = (f, srgb) => fetch(f).then(r => { if (!r.ok) throw new Error(f + ' ' + r.status); return r.blob(); }).then(b => tl.loadAsync(URL.createObjectURL(b))).then(t => { t.anisotropy = LITE ? 1 : 4; if (srgb) t.colorSpace = THREE.SRGBColorSpace; return t; });
const [M, tAlb, tNor, tRou, tF1, tF2, tShade] = await Promise.all([loadModel(), tex('albedo.jpg', 1), tex('normal.jpg'), tex('rough.jpg'), tex('film1.jpg'), tex('film2.jpg'), tex('shade.jpg', 1)]);
const sim = createSim(M), audio = createAudio(); sim.lite = LITE; const NS = sim.NS, PS = M.ps;

// ---------------------------------------------------------------- 场景
const gl = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
const SHARP = LITE ? 1.5 : 2; let dpr = Math.min(devicePixelRatio || 1, SHARP); gl.setPixelRatio(dpr);
gl.toneMapping = THREE.NeutralToneMapping; gl.toneMappingExposure = 1.0; gl.shadowMap.enabled = true; gl.shadowMap.type = THREE.PCFShadowMap; gl.shadowMap.autoUpdate = false;
const scene = new THREE.Scene(), cam = new THREE.PerspectiveCamera(26, 1, 1, 80), toy = new THREE.Group(); scene.background = new THREE.Color('#d9d2c6'); scene.add(toy);
let envT, sky = '';
{ // 白天靠窗的桌子：左上一扇大窗，四周是浅色墙的漫反射
  const s = new THREE.Scene(), box = (w, h, p, c, i) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ color: new THREE.Color(c).multiplyScalar(i), side: 2 })); m.position.set(...p); m.lookAt(0, 0, 0); s.add(m); };
  s.background = new THREE.Color(.52, .51, .49); for (const [x, y] of [[-1.7, 1.9], [1.7, 1.9], [-1.7, -1.9], [1.7, -1.9]]) { const g = new THREE.Group(), m = new THREE.Mesh(new THREE.PlaneGeometry(3.1, 3.5), new THREE.MeshBasicMaterial({ color: new THREE.Color('#f4f8ff').multiplyScalar(9), side: 2 })); m.position.set(x, y, 0); g.add(m); g.position.set(-9, 8, 7); g.lookAt(0, 0, 0); s.add(g); }
  box(5, 12, [12, 0, 5], '#fff4e4', 1.0); box(24, 24, [0, 0, -9], '#cfc4b2', .7);
  const g = new THREE.PMREMGenerator(gl); envT = g.fromScene(s, .02).texture; if (LITE) sky = skyGLSL(s); else scene.environment = envT; scene.environmentIntensity = 1.0; // 轻装时只有金属扣和挂件照得到环境
}
const key = new THREE.SpotLight('#fff2e0', 2.0, 0, .6, .8, 0); key.position.set(-6, 7, 13.5); key.castShadow = true;
key.shadow.mapSize.setScalar(LITE ? 512 : mobile ? 1024 : 2048); key.shadow.focus = .44; key.shadow.camera.near = 9; key.shadow.camera.far = 24; key.shadow.bias = -.0004; key.shadow.normalBias = .012; key.shadow.radius = mobile ? 3 : 5; scene.add(key, key.target);
{ // 米白色桌面：窗光从左上斜着扫过来，很淡的窗格影；袋子的影子（柔和的主光影 + 接触影 + 薄膜褶子折出来的碎光）是离线算好的一张图，跟着袋子走
  const n = 512, c = document.createElement('canvas'); c.width = c.height = n; const x = c.getContext('2d'), d = x.createImageData(n, n); for (let i = 0; i < n * n; i++) { const v = 232 + Math.random() * 9; d.data.set([v, v, v, 255], i * 4); } x.putImageData(d, 0, 0);
  const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.setScalar(9); t.anisotropy = 4;
  const tm = new THREE.MeshStandardMaterial({ color: '#d9dadb', map: t, roughness: .8, envMapIntensity: .75 });
  const uSh = { value: new THREE.Vector3() };
  tm.onBeforeCompile = q => { q.uniforms.tSh = { value: tShade }; q.uniforms.uSh = uSh; q.vertexShader = q.vertexShader.replace('#include <common>', '#include <common>\nvarying vec2 vT;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvT=position.xy;');
    q.fragmentShader = q.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec2 vT; uniform sampler2D tSh; uniform vec3 uSh;').replace('#include <opaque_fragment>', 'outgoingLight*=pow(texture2D(tSh,clamp((vT-uSh.xy+vec2(6.,7.5))/vec2(12.,14.),0.,1.)).rgb/.2140,vec3(1.));\n#include <opaque_fragment>').replace('#include <map_fragment>', `#include <map_fragment>
      { vec2 w=vec2(vT.x*.80+vT.y*.60,-vT.x*.60+vT.y*.80); float e=.55,b=smoothstep(-3.6-e,-3.6+e,w.y)*(1.-smoothstep(3.9-e,3.9+e,w.y)); b*=1.-.55*(smoothstep(.62,.2,abs(w.y-.2))); diffuseColor.rgb*=mix(vec3(.875,.885,.91),vec3(1.06,1.045,1.015),b*(.75-.05*w.x))*(1.-.10*smoothstep(3.,13.,length(vT-vec2(-3.,4.)))); }`); };
  const m = new THREE.Mesh(new THREE.PlaneGeometry(60, 60), tm); m.position.z = -.845; scene.add(m);
m.onBeforeRender = () => uSh.value.copy(toy.position);
}

// ---------------------------------------------------------------- 动态数据贴图
const PM = sim.pose.n, pose = new Float32Array(PM * 3 * 4), tPose = new THREE.DataTexture(pose, PM, 3, THREE.RGBAFormat, THREE.FloatType), tCell = new THREE.DataTexture(sim.cellPl, NS, 1, THREE.RGBAFormat, THREE.FloatType); // 每片的姿态；每个微片压着哪几片
const SG = sim.grid, labF = new Float32Array(SG.GW * SG.GH), tLab = new THREE.DataTexture(labF, SG.GW, SG.GH, THREE.RedFormat, THREE.FloatType), wid8 = new Uint8Array(SG.WW * SG.WH * 4), tWide = new THREE.DataTexture(wid8, SG.WW, SG.WH, THREE.RGBAFormat, THREE.UnsignedByteType); tWide.minFilter = tWide.magFilter = THREE.LinearFilter;
const { NX, NY, H: LH, X0: LX, Y0: LY, TABLE: LZ, HX, HY } = sim.sheet, lat = new Uint16Array(NX * NY * 4), latF = new Float32Array(NX * NY * 4), tLat = new THREE.DataTexture(lat, NX, NY, THREE.RGBAFormat, THREE.HalfFloatType); tLat.minFilter = tLat.magFilter = THREE.LinearFilter;
// 软泥顶面的高度图（给袋子用）：先在 CPU 上算 64×89，再用显卡三次插值放大，坡度才是连续的
// 噪声查表：原来每个像素都要现算 8 个格点的哈希，泥揉开以后满屏都是，越捏越重。现在格点的值开头算好存进贴图，显卡采一次样就插好了，花纹和原来一样
const table = (Kind, N, dim, half, value) => { const chan = half ? 1 : 4, d = new (half ? Uint16Array : Uint8Array)(N ** dim * chan), v = [], at = i => i < N / 2 ? i : i - N; for (let i = 0, o = 0; o < d.length; i++) { value(v, at(i % N), at((i / N | 0) % N), at(i / N / N | 0)); for (let k = 0; k < chan; k++) d[o++] = half ? THREE.DataUtils.toHalfFloat(v[k]) : v[k] * 255 + .5; } const t = half ? new Kind(d, N, N) : new Kind(d, N, N, N); t.format = half ? THREE.RedFormat : THREE.RGBAFormat; t.type = half ? THREE.HalfFloatType : THREE.UnsignedByteType; t.minFilter = t.magFilter = THREE.LinearFilter; t.wrapS = t.wrapT = t.wrapR = THREE.RepeatWrapping; t.needsUpdate = true; return t; };
const fr = x => x - Math.floor(x), tN2 = { value: table(THREE.DataTexture, 256, 2, true, (v, x, y) => { v[0] = fr(Math.sin(x * 127.1 + y * 311.7) * 43758.5); }) };
const tN3 = { value: table(THREE.Data3DTexture, 64, 3, false, (v, x, y, z) => { let a = fr(x * .1031), b = fr(y * .1030), c = fr(z * .0973), q = a * (b + 33.33) + b * (a + 33.33) + c * (c + 33.33); a += q; b += q; c += q; v[0] = fr((a + b) * c); v[1] = fr(2 * a * b); v[2] = fr((a + b) * a); a = fr(x * .1031); b = fr(y * .1031); c = fr(z * .1031); q = a * (c + 31.32) + b * (b + 31.32) + c * (a + 31.32); v[3] = fr((a + b + 2 * q) * (c + q)); }) };
const CN2 = `uniform sampler2D tN2; float cn2(vec2 p){ vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f); return textureLod(tN2,(i+f+.5)/256.,0.).r; }`;
const [DW, DH] = LITE ? [252, 352] : [378, 528], [TW, TH] = LITE ? [189, 264] : [252, 352]; // 泥的颜色图、高度图有多细
const topRaw = new Uint16Array(HX * HY * 4), tRaw = new THREE.DataTexture(topRaw, HX, HY, THREE.RGBAFormat, THREE.HalfFloatType); tRaw.minFilter = tRaw.magFilter = THREE.LinearFilter;
const relU = { t: { value: tRaw }, dy: { value: null }, uRl: { value: 0 } }, topRT = new THREE.WebGLRenderTarget(TW, TH, { type: THREE.HalfFloatType, format: THREE.RGBAFormat, depthBuffer: false, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter }), topScene = new THREE.Scene(), topCam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
topScene.add(new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.ShaderMaterial({ uniforms: relU, depthTest: false, depthWrite: false, vertexShader: 'varying vec2 u; void main(){ u=uv; gl_Position=vec4(position.xy,0.,1.); }',
  fragmentShader: `varying vec2 u; uniform highp sampler2D t,dy; uniform float uRl; ${CN2}
    // 揉过的泥上一道道的棱：花纹长在泥上，跟着泥流拉长、卷起来，停手以后慢慢变平
    float ridge(){ float h=0.,w=0.; for(int i=-1;i<2;i++) for(int j=-1;j<2;j++){ ${LITE ? 'if(i*j!=0) continue; ' : ''}float k=exp(-float(i*i+j*j)*.5); h+=k*texture2D(dy,u+vec2(float(i),float(j))*1.3/vec2(${TW}.,${TH}.)).a; w+=k; } return (h/w-.5)*.34; }
    void main(){ const vec2 N=vec2(${HX}.,${HY}.); vec2 g=u*(N-1.),i=floor(g),f=g-i,f2=f*f,f3=f2*f,w0=(1.-3.*f+3.*f2-f3)/6.,w1=(4.-6.*f2+3.*f3)/6.,w3=f3/6.,g1=1.-w0-w1,g0=w0+w1,a=(i-1.+w1/g0+.5)/N,b=(i+1.+w3/g1+.5)/N; gl_FragColor=g0.x*g0.y*texture2D(t,a)+g1.x*g0.y*texture2D(t,vec2(b.x,a.y))+g0.x*g1.y*texture2D(t,vec2(a.x,b.y))+g1.x*g1.y*texture2D(t,b); float k=smoothstep(.45,.85,gl_FragColor.a)*smoothstep(.5,.9,gl_FragColor.g)*(1.-.8*gl_FragColor.b); if(k>0.) gl_FragColor.r+=k*(.45+.55*uRl)*ridge(); }` })));
// 缝线的距离场：显卡里最后再夹一次，任何顶点都越不过缝线
const [bagH, bagW, bagX, bagY, bagS] = M.bag_, bagD = new Uint16Array(bagW * bagH), tBag = new THREE.DataTexture(bagD, bagW, bagH, THREE.RedFormat, THREE.HalfFloatType); tBag.minFilter = tBag.magFilter = THREE.LinearFilter; for (let i = 0; i < bagD.length; i++) bagD[i] = THREE.DataUtils.toHalfFloat(M.bag[i] / 1000); tBag.needsUpdate = true;
// 从高度图算每一点被周围挡住多少光，除以没捏过时的值：R 天光 G 主光（左上方来）的软阴影 B 鼓起来的边。凹坑从正面看全靠它
const occT = () => new THREE.WebGLRenderTarget(126, 176, { type: THREE.HalfFloatType, depthBuffer: false, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter }), occRT = occT(), occ0 = occT(), occU = { t: { value: topRT.texture }, t0: { value: null }, uK: { value: 1 } }, occScene = new THREE.Scene(); let occNew = 1;
occScene.add(new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.ShaderMaterial({ uniforms: occU, depthTest: false, depthWrite: false, vertexShader: 'varying vec2 u; void main(){ u=uv; gl_Position=vec4(position.xy,0.,1.); }',
  fragmentShader: `varying vec2 u; uniform highp sampler2D t,t0; uniform float uK; void main(){ const vec2 S=vec2(6.3,8.8); vec4 c=texture2D(t,u); float z=c.r,sky=0.,sun=0.,sw=0.,m=0.,hl=0.;
    for(int i=0;i<12;i++){ float a=float(i)*.5236+.2; vec2 d=vec2(cos(a),sin(a)); float hz=0.; for(int j=0;j<5;j++){ float q=.09+float(j*j)*.028+float(j)*.075,h=texture2D(t,u+d*q/S).r; hz=max(hz,(h-z)/(q+.04)); if(j==2) hl+=h/12.; if(j==3) m+=h/12.; } sky+=1.-hz/sqrt(1.+hz*hz); float w=pow(max(0.,dot(d,vec2(-.651,.759))),3.); sw+=w; sun+=w*(1.-smoothstep(.10,1.05,hz)); }
    vec4 o=vec4(sky/12.,sun/sw,(z-m)*step(.2,c.g),z); if(uK>.5){ vec4 r=texture2D(t0,u); o=vec4(clamp(o.r/max(r.r,.25),0.,1.),clamp(o.g/max(r.g,.25),0.,1.),clamp((o.b-r.b)*3.5,0.,1.)*smoothstep(.02,.22,z-r.a),(hl-z)*1.7); o.rg*=1.-.16*smoothstep(.15,.9,c.b); } gl_FragColor=o; }` })));
const NOISE = `
uniform highp sampler3D tN3;
vec3 n33(vec3 p){vec3 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return textureLod(tN3,(i+f+.5)/64.,0.).rgb;}
float n3(vec3 p){vec3 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return textureLod(tN3,(i+f+.5)/64.,0.).a;}
`;
const flowH = new Uint16Array(HX * HY * 2), tFlow = new THREE.DataTexture(flowH, HX, HY, THREE.RGFormat, THREE.HalfFloatType); tFlow.minFilter = tFlow.magFilter = THREE.LinearFilter;
let dye = [0, 1].map(() => new THREE.WebGLRenderTarget(DW, DH, { type: THREE.HalfFloatType, format: THREE.RGBAFormat, depthBuffer: false, generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter, magFilter: THREE.LinearFilter })), topArr = null, epoch = -1; const dyeU = { tN3, d: { value: null }, z0: { value: occ0.texture }, f: { value: tFlow }, uI: { value: 1 }, uAge: { value: 0 } }, dyeScene = new THREE.Scene();
dyeScene.add(new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.ShaderMaterial({ uniforms: dyeU, depthTest: false, depthWrite: false, vertexShader: 'varying vec2 u; void main(){ u=uv; gl_Position=vec4(position.xy,0.,1.); }',
  fragmentShader: `varying vec2 u; uniform highp sampler2D d,f,z0,p; uniform float uI,uAge;` + NOISE + ` vec4 T(vec2 p){ return textureLod(d,p,0.); }
    void main(){ const vec2 S=vec2(6.3,8.8),N=vec2(${HX}.,${HY}.),R=vec2(${DW}.,${DH}.); if(uI>.5){ vec2 r=vec2(-3.2,-4.4)+u*S; float z=texture2D(z0,u).a; vec3 q=vec3(r,z); vec3 e=vec3(dot(r,vec2(1.35,.62))+.7*n3(q*.9+5.),dot(r,vec2(-.26,.56)),z); /* 一开始就是拉长的，像两坨泥随手揉过几下 */ gl_FragColor=vec4(r,clamp(.5+(n3(e*2.1+3.+1.1*n3(q*1.2+9.))-.5)*1.7+(n3(e*5.46+17.)-.5)*.35,0.,1.),n3(e*1.7+40.)); return; }
    vec2 fc=(u*(N-1.)+.5)/N,fe=.6/N,v=.25*(texture2D(f,fc+fe).rg+texture2D(f,fc-fe).rg+texture2D(f,fc+vec2(fe.x,-fe.y)).rg+texture2D(f,fc+vec2(-fe.x,fe.y)).rg); if(dot(v,v)<1e-7){ gl_FragColor=texelFetch(d,ivec2(gl_FragCoord.xy),0); return; }
    vec2 g=(u-v/S)*R-.5,i=floor(g),t=g-i,t2=t*t,t3=t2*t,w0=-.5*t3+t2-.5*t,w1=1.5*t3-2.5*t2+1.,w2=-1.5*t3+2.*t2+.5*t,w3=.5*t3-.5*t2,w=w1+w2,a=(i-.5)/R,b=(i+.5+w2/w)/R,c=(i+2.5)/R; // Catmull-Rom：来回搅也不会糊掉
    vec4 o=(T(b)*w.x*w.y+T(vec2(a.x,b.y))*w0.x*w.y+T(vec2(c.x,b.y))*w3.x*w.y+T(vec2(b.x,a.y))*w.x*w0.y+T(vec2(b.x,c.y))*w.x*w3.y)/(w.x*w.y+w0.x*w.y+w3.x*w.y+w.x*w0.y+w.x*w3.y);
    float sp=min(length(v),.12); vec2 x=vec2(-3.2,-4.4)+u*S,c0=u-v/S,dir=normalize(v)/S,m=o.ba; m=mix(m,.25*(T(c0+dir*.09).ba+T(c0-dir*.09).ba+T(c0+dir*.045).ba+T(c0-dir*.045).ba),min(.45,sp*8.)); // 顺着流抹开
    float young=1.-smoothstep(12.,35.,textureLod(p,c0,0.).a),W=mix(.08,.28,smoothstep(.25,.75,n3(vec3(x*1.1+3.,2.)))); vec2 n=vec2(-v.y,v.x)/max(length(v),1e-5)/S,av=.25*(textureLod(d,c0+n*W,1.585).ba+textureLod(d,c0-n*W,1.585).ba+textureLod(d,c0+n*W*.5,1.085).ba+textureLod(d,c0-n*W*.5,1.085).ba),dv=m-av; m+=dv*vec2(1.,.5)*min(.35,sp*4.)*mix(.2,1.,young)*(1.-smoothstep(vec2(.10,.10),vec2(.34,.30),abs(dv)))*(.1+3.6*m*(1.-m)); // 只横着流的方向补回对比，才是拉出来的条，不是一块块；W：各处条纹粗细不一样
    gl_FragColor=vec4(o.rg,clamp(m,0.,1.)); }` })));
const U_age = { value: 0 };
let pig = [0, 1].map(() => new THREE.WebGLRenderTarget(DW, DH, { type: THREE.HalfFloatType, format: THREE.RGBAFormat, depthBuffer: false, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter })); const pigU = { tN3, p: { value: null }, d: dyeU.d, f: { value: tFlow }, c: { value: null }, uI: dyeU.uI }, pigScene = new THREE.Scene(); dyeU.p = pigU.p;
pigScene.add(new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.ShaderMaterial({ uniforms: pigU, depthTest: false, depthWrite: false, vertexShader: 'varying vec2 u; void main(){ u=uv; gl_Position=vec4(position.xy,0.,1.); }',
  fragmentShader: `varying vec2 u; uniform highp sampler2D p,d,f; uniform sampler2D c; uniform float uI;` + NOISE + ` vec4 T(vec2 q){ return textureLod(p,q,0.); }
    void main(){ const vec2 S=vec2(6.3,8.8),N=vec2(${HX}.,${HY}.),R=vec2(${DW}.,${DH}.); if(uI>.5){ gl_FragColor=vec4(0.); return; }
    vec2 fc=(u*(N-1.)+.5)/N,fe=.6/N,v=.25*(texture2D(f,fc+fe).rg+texture2D(f,fc-fe).rg+texture2D(f,fc+vec2(fe.x,-fe.y)).rg+texture2D(f,fc+vec2(-fe.x,fe.y)).rg); if(dot(v,v)<1e-7){ gl_FragColor=texelFetch(p,ivec2(gl_FragCoord.xy),0); return; }
    vec2 g=(u-v/S)*R-.5,i=floor(g),t=g-i,t2=t*t,t3=t2*t,w0=-.5*t3+t2-.5*t,w1=1.5*t3-2.5*t2+1.,w2=-1.5*t3+2.*t2+.5*t,w3=.5*t3-.5*t2,w=w1+w2,a=(i-.5)/R,b=(i+.5+w2/w)/R,e=(i+2.5)/R;
    vec4 o=(T(b)*w.x*w.y+T(vec2(a.x,b.y))*w0.x*w.y+T(vec2(e.x,b.y))*w3.x*w.y+T(vec2(b.x,a.y))*w.x*w0.y+T(vec2(b.x,e.y))*w.x*w3.y)/(w.x*w.y+w0.x*w.y+w3.x*w.y+w.x*w0.y+w.x*w3.y); o=max(o,0.);
    float sp=length(v),s1=min(sp,.12); vec2 x=vec2(-3.2,-4.4)+u*S,c0=u-v/S,dir=normalize(v)/S,n=vec2(-v.y,v.x)/max(sp,1e-5)/S;
    o=mix(o,.25*(T(c0+dir*.10)+T(c0-dir*.10)+T(c0+dir*.05)+T(c0-dir*.05)),min(.30,s1*6.)); // 顺着流拉成条
    float yg=1.-smoothstep(12.,35.,o.a); vec3 dv=o.rgb-.25*(T(c0+n*.09)+T(c0-n*.09)+T(c0+n*.045)+T(c0-n*.045)).rgb; o.rgb+=dv*min(.30,s1*4.6)*mix(.2,1.,yg)*(1.-smoothstep(.10,.34,abs(dv)))*(.1+3.6*o.rgb*(1.-o.rgb)); // 横着流的方向保住对比
    vec2 cu=(x+vec2(3.15,4.2))/vec2(6.2,8.45); vec4 k=textureLod(c,cu,1.5),k2=textureLod(c,cu-dir*S/vec2(6.2,8.45)*.10,2.5); k=max(k,k2*.8); vec3 src=vec3(k.b,max(0.,k.r-k.b-k.a),k.a); // 这里现在压着哪种颜色的壳；往后拖出一点尾巴
    vec2 r0=textureLod(d,c0,0.).rg; float gr=n3(vec3(r0*6.5,3.))*.62+n3(vec3(r0*16.,6.))*.38; // 掉色是一粒一粒、一道一道的，不是一整片
    vec3 am=src*vec3(smoothstep(.55,.67,gr),smoothstep(.58,.70,gr),smoothstep(.54,.66,gr))*vec3(1.,.8,.7)*(1.-exp(-s1*5.5))*smoothstep(.001,.012,sp)*mix(.04,1.,exp(-o.a/3.5)); o.rgb+=am*(1.-o.rgb);
    o.a+=sp*1.8; gl_FragColor=vec4(clamp(o.rgb,0.,1.),min(o.a,400.)); }` })));
const flowA = new Float32Array(HX * HY * 2); let dyeOdd = 0, occOdd = 0;
function drawDye() { U.tDye.fresh = true; if (epoch !== sim.epoch) { epoch = sim.epoch; flowA.fill(0); dyeU.uI.value = 1; dyeU.uAge.value = U_age.value = 0; } else { const F = sim.flowM; let any = 0, sum = 0; for (let i = 0; i < F.length; i++) { const v = flowA[i] += F[i]; sum += v < 0 ? -v : v; if (v > 2e-4 || v < -2e-4) any = 1; } if (!any) return flowA.fill(0); if (LITE && (dyeOdd ^= 1)) return; halves(flowA, flowH); flowA.fill(0); /* 轻装时隔一帧流一次，流量先攒着 */ dyeU.uAge.value = U_age.value += sum / F.length / .18; tFlow.needsUpdate = true; dyeU.uI.value = 0; }
  dyeU.d.value = dye[0].texture; pigU.p.value = pig[0].texture; pigU.c.value = covRT.texture; gl.setRenderTarget(dye[1]); gl.render(dyeScene, topCam); gl.setRenderTarget(pig[1]); gl.render(pigScene, topCam); gl.setRenderTarget(null); dye.reverse(); pig.reverse(); U.tDye.value = dye[0].texture; U.tPig.value = pig[0].texture; }
function drawTop() { const m = topArr = sim.topMap(), first = occNew; if (!first) drawDye(); relU.dy.value = dye[0].texture; relU.uRl.value = sim.stir; halves(m, topRaw); tRaw.needsUpdate = true; gl.setRenderTarget(topRT); gl.render(topScene, topCam); if (occNew) { occNew = 0; occU.uK.value = 0; occU.t0.value = null; gl.setRenderTarget(occ0); gl.render(occScene, topCam); occU.uK.value = 1; occU.t0.value = occ0.texture; drawDye(); } else if (LITE && (occOdd ^= 1)) return gl.setRenderTarget(null); gl.setRenderTarget(occRT); gl.render(occScene, topCam); gl.setRenderTarget(null); }
const U = { tN2, tN3, tPose: { value: tPose }, tCell: { value: tCell }, tLab: { value: tLab }, tWide: { value: tWide }, tCov: { value: null }, tLat: { value: tLat }, tTop: { value: topRT.texture }, tBag: { value: tBag }, uJ: { value: new THREE.Vector2() }, uCr: { value: 0 }, tF1: { value: tF1 }, tF2: { value: tF2 } }; U.tOcc = { value: occRT.texture }; U.tOcc0 = { value: occ0.texture }; U.tDye = { value: dye[0].texture }; U.tPig = { value: pig[0].texture }; U.uAge = U_age;
const foldCam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1); // 画各种平面贴图用
// ---------------------------------------------------------------- 裂缝：每一段曲线画成距离场（取最小值累加），壳在像素级裁边，边缘永远是干净的弧
const crackRT = new THREE.WebGLRenderTarget(LITE ? 640 : mobile ? 768 : 1024, LITE ? 872 : mobile ? 1046 : 1396, { type: THREE.HalfFloatType, format: LITE ? THREE.RGFormat : THREE.RGBAFormat, depthBuffer: false, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter }); U.tCrack = { value: crackRT.texture };
const REACH = LITE ? '.22' : '.38'; // 一段裂缝的影响画多宽。缝最宽也就 0.15，轻装时少画两倍
const crackScene = new THREE.Scene(), CV = 1600, segA = new Float32Array(CV * 4), segB = new Float32Array(CV * 4), cGeo = new THREE.InstancedBufferGeometry(); cGeo.setAttribute('position', new THREE.BufferAttribute(new Float32Array([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0]), 3)); cGeo.setIndex([0, 1, 2, 0, 2, 3]); cGeo.setAttribute('aA', new THREE.InstancedBufferAttribute(segA, 4).setUsage(THREE.DynamicDrawUsage)); cGeo.setAttribute('aB', new THREE.InstancedBufferAttribute(segB, 4).setUsage(THREE.DynamicDrawUsage));
{ const m = new THREE.Mesh(cGeo, new THREE.ShaderMaterial({ depthTest: false, depthWrite: false, transparent: true, side: THREE.DoubleSide, blending: THREE.CustomBlending, blendEquation: THREE.MinEquation, blendSrc: THREE.OneFactor, blendDst: THREE.OneFactor,
  vertexShader: `attribute vec4 aA,aB; varying vec2 p; flat varying vec4 A,B; void main(){ A=aA; B=aB; vec2 d=normalize(aB.xy-aA.xy+vec2(1e-6,0.)); p=(position.x<0.?aA.xy:aB.xy)+d*position.x*${REACH}+vec2(-d.y,d.x)*position.y*${REACH}; gl_Position=vec4((p.x+3.15)/3.1-1.,(p.y+4.2)/4.225-1.,0.,1.); }`,
  fragmentShader: 'varying vec2 p; flat varying vec4 A,B; void main(){ vec2 e=B.xy-A.xy; float t=clamp(dot(p-A.xy,e)/max(dot(e,e),1e-8),0.,1.); vec2 q=mix(A.zw,B.zw,t); float d=length(p-A.xy-e*t); gl_FragColor=vec4(d+q.y,d+q.x,1.,1.); }' })); m.frustumCulled = false; crackScene.add(m); }
let labSeen = -1, wideSeen = -1, U_front, backM;
function drawCracks() { // 新裂出来的几段只画一次，结果留在贴图里
  const P = sim.segs, n = Math.min(P.length / 8, CV);
  if (n) { for (let i = 0; i < n; i++) for (let k = 0; k < 4; k++) { segA[i * 4 + k] = P[i * 8 + k]; segB[i * 4 + k] = P[i * 8 + 4 + k]; } P.splice(0, n * 8); cGeo.instanceCount = n; cGeo.attributes.aA.needsUpdate = cGeo.attributes.aB.needsUpdate = true; gl.setRenderTarget(crackRT); gl.autoClear = false; gl.render(crackScene, foldCam); gl.autoClear = true; gl.setRenderTarget(null); }
}
const CRUV = '((r+vec2(3.15,4.2))/vec2(6.2,8.45))';
// 离碎壳边缘还有多远（>0 在壳上，<0 露泥）。露泥的宽度不匀：有的地方只是一条线，有的地方张成一片
const BAGF = `uniform highp sampler2D tBag; float bagF(vec2 p){ return textureLod(tBag,((p-vec2(${bagX.toFixed(4)},${bagY.toFixed(4)}))/${bagS.toFixed(4)}+.5)/vec2(${bagW}.,${bagH}.),0.).r; }\n`; // 片元里最后再裁一次：缝线外面、扣眼里面不画
// 轻装画法的几张图。restN：只跟静止位置有关的花纹（R 断口的毛边 G 裂缝宽窄 B 糊泥的边 A 细颗粒）；restM：没揉过的泥的大理石纹；latRT：泥的位移先按三次样条放大，顶点里查一次就够
const flatV = 'varying vec2 u; void main(){ u=uv; gl_Position=vec4(position.xy,0.,1.); }', flatQ = new THREE.Mesh(new THREE.PlaneGeometry(2, 2)), flatS = new THREE.Scene(); flatS.add(flatQ); flatQ.frustumCulled = false;
function flat(mat, rt) { flatQ.material = mat; const a = gl.autoClear; gl.autoClear = false; gl.setRenderTarget(rt); gl.render(flatS, foldCam); gl.setRenderTarget(null); gl.autoClear = a; }
const small = (w, h, o) => new THREE.WebGLRenderTarget(w, h, { depthBuffer: false, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter, ...o }), LS = 3, LW = (NX - 1) * LS + 1, LHH = (NY - 1) * LS + 1, latRT = LITE && small(LW, LHH, { type: THREE.HalfFloatType }), restN = LITE && small(1024, 1396), restM = LITE && small(512, 698); if (LITE) { U.tLatU = { value: latRT.texture }; U.tRn = { value: restN.texture }; U.tRm = { value: restM.texture }; }
const latM = LITE && new THREE.ShaderMaterial({ uniforms: { t: U.tLat }, depthTest: false, depthWrite: false, vertexShader: flatV, fragmentShader: `varying vec2 u; uniform highp sampler2D t; void main(){ const vec2 N=vec2(${NX}.,${NY}.); vec2 g=(gl_FragCoord.xy-.5)/${LS}.,i=floor(g),f=g-i,f2=f*f,f3=f2*f,w0=(1.-3.*f+3.*f2-f3)/6.,w1=(4.-6.*f2+3.*f3)/6.,w3=f3/6.,g1=1.-w0-w1,g0=w0+w1,a=(i-1.+w1/g0+.5)/N,b=(i+1.+w3/g1+.5)/N; gl_FragColor=g0.x*g0.y*texture2D(t,a)+g1.x*g0.y*texture2D(t,vec2(b.x,a.y))+g0.x*g1.y*texture2D(t,vec2(a.x,b.y))+g1.x*g1.y*texture2D(t,b); }` });
function bakeRest() { const m = body => new THREE.ShaderMaterial({ uniforms: { tN2, tN3, z0: { value: occ0.texture } }, depthTest: false, depthWrite: false, blending: THREE.NoBlending, vertexShader: flatV, fragmentShader: `varying vec2 u; uniform highp sampler2D z0;${NOISE}${CN2} void main(){ vec2 r=u*vec2(6.2,8.45)-vec2(3.15,4.2); ${body} }` });
  flat(m('gl_FragColor=vec4(cn2(r*8.)*.62+cn2(r*21.)*.38,cn2(r*1.35+3.),n3(vec3(r*1.55,1.7))*.62+n3(vec3(r*4.1,5.2))*.30+n3(vec3(r*13.,8.))*.08,n3(vec3(r*46.,3.)));'), restN); flat(m(`vec3 q=vec3(r,textureLod(z0,(r+vec2(3.2,4.4))/vec2(6.3,8.8),0.).a); ${RESTMIX}`), restM); }
const SW_ = 'varying vec2 vXY; flat varying vec2 vS; varying float vKs; float smW(float b,float rim){ b*=vKs; return max(b*max(vS.x*.60,.95*(1.-smoothstep(.0,.05,rim))),vS.y*(1.15-.9*min(rim,.25))); }\n', TEAR = `(${V1(TOY.tear?.[0] ?? 1.62)}+.7*RN.g+.25*RN.r)`;
const CRACK = LITE ? BAGF + SW_ + `uniform sampler2D tCrack,tWide,tRn; uniform highp sampler2D tLab; vec4 RN=vec4(.5),CK=vec4(1.); float CW=0.;
float rimC(vec2 c){ return c.r>.5?c.r-.3:min(c.g-CW,c.r-.0062); }
float rimD(vec2 r){ vec2 u=${CRUV}; RN=textureLod(tRn,u,0.); CK=textureLod(tCrack,u,0.); if(CK.r>.5) return CK.r-.3; CW=min(textureLod(tWide,u,0.).r*.4*(.10+2.9*RN.g*RN.g),.36); return rimC(CK.rg)+(RN.r-.5)*(.010+min(CW,.12)*.75)*smoothstep(.0,.03,CK.r+CW*.5); }
vec2 rimG(vec2 r){ const float h=.010; const vec2 S=vec2(6.2,8.45); vec2 u=${CRUV},x=textureLod(tCrack,u+vec2(h,0.)/S,0.).rg,y=textureLod(tCrack,u+vec2(0.,h)/S,0.).rg; vec2 g=vec2(rimC(x),rimC(y))-rimC(CK.rg); return g/max(length(g),1e-4); } // 离开断口的方向
// 先算 rimD 再问归谁：两边共用查到的值
bool mine(vec2 r,float p){ if(CK.r<.045){ const float h=.010; const vec2 S=vec2(6.2,8.45); vec2 u=${CRUV},g=vec2(textureLod(tCrack,u+vec2(h,0.)/S,0.).r,textureLod(tCrack,u+vec2(0.,h)/S,0.).r)-CK.r; r+=g/max(length(g),1e-4)*(.045-CK.r); }
  ivec2 i=ivec2((r-vec2(${SG.GX.toFixed(4)},${SG.GY.toFixed(4)}))/${SG.GS.toFixed(4)}); return abs(texelFetch(tLab,clamp(i,ivec2(0),ivec2(${SG.GW - 1},${SG.GH - 1})),0).r-p)<.5; }
` : BAGF + `varying vec2 vXY; flat varying vec2 vS; varying float vKs; float smW(float b,float rim){ b*=vKs; /* 没揉开之前，碎壳是干净的 */ return max(b*max(vS.x*.60,.95*(1.-smoothstep(.0,.05,rim))),vS.y*(1.15-.9*min(rim,.25))); } // 这一点糊着多少软泥：小碎片整片，大片只有靠断口的一条边；正在往泥里沉的碎片从边上漫过来
 uniform sampler2D tCrack,tWide; uniform highp sampler2D tLab;
${CN2}
float rimD(vec2 r){ float wn=cn2(r*1.35+3.); vec2 u=${CRUV}; vec4 c=textureLod(tCrack,u,0.); if(c.r>.5) return c.r-.3; float w=min(textureLod(tWide,u,0.).r*.4*(.10+2.9*wn*wn),.36),j=cn2(r*8.)*.62+cn2(r*21.)*.38-.5; return min(c.g-w,c.r-.0062)+j*(.010+min(w,.12)*.75)*smoothstep(.0,.03,c.r+w*.5); }
// 这一点归哪一片：先沿离开裂纹的方向退一小步再查表，边界就和曲线一样顺滑
bool mine(vec2 r,float p){ vec2 u=${CRUV}; float d=textureLod(tCrack,u,0.).r; if(d<.045){ const vec2 S=vec2(6.2,8.45); const float h=.010; vec2 g=vec2(textureLod(tCrack,u+vec2(h,0.)/S,0.).r-textureLod(tCrack,u-vec2(h,0.)/S,0.).r,textureLod(tCrack,u+vec2(0.,h)/S,0.).r-textureLod(tCrack,u-vec2(0.,h)/S,0.).r); r+=g/max(length(g),1e-4)*(.045-d); }
  ivec2 i=ivec2((r-vec2(${SG.GX.toFixed(4)},${SG.GY.toFixed(4)}))/${SG.GS.toFixed(4)}); return abs(texelFetch(tLab,clamp(i,ivec2(0),ivec2(${SG.GW - 1},${SG.GH - 1})),0).r-p)<.5; }
`;
function clearCracks() { gl.setRenderTarget(crackRT); gl.setClearColor(0xffffff, 1); gl.clear(); gl.setRenderTarget(null); gl.setClearColor(0, 0); /* 清屏色要还回去：画布透明时会白闪一帧 */ } clearCracks();

const F = v => Number(v).toFixed(5);
const LAT = `
uniform highp sampler2D tLat; uniform highp sampler2D tTop; uniform highp sampler2D tOcc,tOcc0,tDye;
${LITE ? `uniform highp sampler2D tLatU; vec3 latD(vec3 p){ const vec2 N=vec2(${LW}.,${LHH}.); vec3 r=textureLod(tLatU,(clamp((p.xy-vec2(${F(LX)},${F(LY)}))/${F(LH / LS)},vec2(0.),N-1.)+.5)/N,0.).xyz; return vec3(r.xy,(p.z-(${F(LZ)}))*r.z); }` : `vec3 latD(vec3 p){ // 静止位置 p 的泥现在移动了多少：平面位移 + 厚度伸缩。三次 B 样条，4 次线性采样
  const vec2 N=vec2(${F(NX)},${F(NY)}); vec2 g=clamp((p.xy-vec2(${F(LX)},${F(LY)}))/${F(LH)},vec2(0.),N-1.),i=floor(g),f=g-i,f2=f*f,f3=f2*f,w0=(1.-3.*f+3.*f2-f3)/6.,w1=(4.-6.*f2+3.*f3)/6.,w3=f3/6.,g1=1.-w0-w1,g0=w0+w1,a=(i-1.+w1/g0+.5)/N,b=(i+1.+w3/g1+.5)/N;
  vec3 r=g0.x*g0.y*textureLod(tLat,a,0.).xyz+g1.x*g0.y*textureLod(tLat,vec2(b.x,a.y),0.).xyz+g0.x*g1.y*textureLod(tLat,vec2(a.x,b.y),0.).xyz+g1.x*g1.y*textureLod(tLat,b,0.).xyz; return vec3(r.xy,(p.z-(${F(LZ)}))*r.z); }`}
vec4 topS(vec2 xy){ return textureLod(tTop,(xy-vec2(-3.2,-4.4))/vec2(6.3,8.8),0.); } // 按现在的位置取：R 顶高 G 泥量 B 指压 A 揉过多少
float topZ(vec2 xy){ return topS(xy).r; }
uniform highp sampler2D tBag; float bagI(vec2 p){ return textureLod(tBag,((p-vec2(${F(bagX)},${F(bagY)}))/${F(bagS)}+.5)/vec2(${F(bagW)},${F(bagH)}),0.).r; }
// 离缝线不到 0.16 就被压扁，最近也留 0.06
float capZ(float z){ return z>1.?1.+.18*(1.-exp((1.-z)/.18)):z; } // 再高也不会顶破薄膜
vec2 keepIn(vec2 p){ for(int i=0;i<2;i++){ float d=bagI(p); if(d<.16){ const float e=.05; vec2 g=vec2(bagI(p+vec2(e,0.))-bagI(p-vec2(e,0.)),bagI(p+vec2(0.,e))-bagI(p-vec2(0.,e))); p+=g/max(length(g),1e-4)*(.06+.10*exp((d-.16)/.10)-d); if(i==0&&d>.02) break; } } return p; }
float latZ(vec2 p){ return latD(vec3(p,${F(LZ)}+1.)).z; }
// 凹陷：负的是少受的光，正的是鼓起来的边
float dentO(vec2 xy){ vec4 o=textureLod(tOcc,(xy-vec2(-3.2,-4.4))/vec2(6.3,8.8),0.); return o.b*.8-(1.-o.r*mix(1.,o.g,.75))*1.2; }
`;
// 软泥的颜色和糊在碎壳上的那一层：壳和软泥用同一个函数，两边才接得上
const SMEAR = `
${LITE ? 'float smearF(vec3 r,float w){ return w*.56-RN.b; }' : 'float smearF(vec3 r,float w){ return w*.56-n3(vec3(r.xy*1.55,1.7))*.62-n3(vec3(r.xy*4.1,5.2))*.30-n3(vec3(r.xy*13.,8.))*.08; }'}
float smearS(vec3 r,float w){ return smoothstep(-.09,.03,smearF(r,w)); }
// 三种颜色：象牙白、浅黄，再加一层大片的蜜桃橙
vec3 clayC(vec3 r,vec2 xy,float kn){ vec4 m=clayM(r,xy,kn); vec3 c=mix(mix(vec3(1.,.93,.75),vec3(1.,.73,.28),m.x),vec3(.98,.62,.33),m.y); c=mix(c,vec3(.80,.39,.13),m.w); c=mix(c,vec3(1.,.44,.42),smoothstep(0.,.50,m.z)); return mix(c,vec3(.84,.085,.075),smoothstep(.36,1.,m.z)*.92); } // 红的先化成粉再到正红，不经过棕色
// 软泥的明暗：l 是照到的光（平放约 .9）。视频里它暗部深、偏橙，亮部才是奶白，反差很大
vec3 clayT(float l,float pit){ float q=clamp(l/.90,0.,1.32); return vec3(.400,.275,.170)+pit*vec3(.02,.02,.015)+vec3(.345,.390,.430)*pow(vec3(q),mix(vec3(1.0,1.20,1.45),vec3(.85,1.0,1.15),pit)); }
`;
// 影子和覆盖图里，这一点的碎壳还在不在。先问便宜的：是不是这一片、在不在裂缝里；糊没糊进泥里最费，留到最后，而且糊得薄的不用问
const GONE = LITE ? `bool gone(vec2 q){ float d=rimD(vRest.xy); if(d<0.||vStr>${TEAR}||!mine(vRest.xy,vP)) return true; float w=smW(skinS(q).b,d); return w>.035&&smearF(vRest,w)>.02; }\n` : `bool gone(vec2 q){ if(!mine(vRest.xy,vP)) return true; float d=rimD(vRest.xy); if(d<0.||vStr>1.62&&vStr>1.62+.7*n3(vRest*3.1)+.25*n3(vRest*11.)) return true; float w=smW(skinS(q).b,d); return w>.035&&smearF(vRest,w)>.02; }\n`;
const SHELL = LAT + `
attribute float aS; attribute float aTy; uniform sampler2D tPose; uniform sampler2D tWide; uniform highp sampler2D tCell; uniform float uFront,uCopy; varying float vTy; varying float vE; varying float vWb; varying float vStr; varying vec3 vRest; varying float vD; flat varying float vP; flat varying vec2 vS; varying vec2 vXY; varying float vKs;
vec3 qr(vec4 q,vec3 v){ return v+2.*cross(q.xyz,cross(q.xyz,v)+q.w*v); }
void shellX(out vec3 P,out vec3 Nn){ vec3 r=position/${F(PS)}; vRest=r; vTy=0.; vE=0.; vWb=1.; vStr=0.; vP=-1.; vS=vec2(1.,0.); vKs=1.; vD=0.; Nn=normal; int s=int(aS+.5); vec4 a,q,c;
  if(uFront>.5){ vP=texelFetch(tCell,ivec2(s,0),0)[int(uCopy+.5)]; if(vP<.5){ P=vec3(0.,0.,-90.); return; } int p=int(vP+.5); a=texelFetch(tPose,ivec2(p,0),0); q=texelFetch(tPose,ivec2(p,1),0); c=texelFetch(tPose,ivec2(p,2),0); vS=vec2(1.-smoothstep(.10,.30,c.w),a.w); if(a.w>1.8){ P=vec3(0.,0.,-90.); return; } }
  vec3 d0=latD(r); P=r+d0; vD=dentO(P.xy)*smoothstep(-.3,.3,normal.z); if(uFront<.5){ P-=normal*.02; P.xy=keepIn(P.xy); vXY=P.xy; if(topS(P.xy).a>.6) P.z=${F(LZ)}-.3; return; }
  vec3 t=normalize(abs(normal.x)<.8?cross(normal,vec3(1.,0.,0.)):cross(normal,vec3(0.,1.,0.))),b=cross(normal,t); const float e=.07; vec3 T=t*e+latD(r+t*e)-d0,B=b*e+latD(r+b*e)-d0,N=normalize(cross(T,B)); vStr=max(length(T),length(B))/e; if(uFront>.5) vStr=mix(vStr,1.,1.-smoothstep(.6,1.5,c.w));
  // 碎片在面内是硬的，高低跟着泥走：既不会被拉花，也不会翘出袋子
  vec4 tP=topS(P.xy); float rig=1.-smoothstep(.5,1.6,c.w); /* 小片连侧面一起是硬的；大片的侧面贴着泥 */ vec3 D=normalize(mix(N,vec3(0.,0.,1.),max(rig,smoothstep(.50,.60,r.z))));
  vec3 dl=qr(q,r-c.xyz)+a.xyz-P; float h=dot(dl,D); vec3 tg=dl-D*h; tg*=mix(1.,mix(.42,1.,smoothstep(.30,.75,tP.a)),vS.x*uFront); tg*=mix(.6,1.,smoothstep(.2,.6,tP.a)); float L=length(tg),up=max(rig,max(smoothstep(.05,.6,N.z),smoothstep(.42,.56,r.z))); tg*=mix(.12,1.,up)*(L<.75?1.:(.75+.30*(1.-exp((.75-L)/.30)))/L);
  float kp=smoothstep(.35,.60,topS(a.xy).a); if(kp>0.){ vec2 ex=qr(q,vec3(1.,0.,0.)).xy,ey=qr(q,vec3(0.,1.,0.)).xy,w=vec2(ex.x+ey.y,ex.y-ey.x); w/=max(length(w),1e-4); vec2 o=r.xy-c.xy; tg=mix(tg,vec3(a.xy+vec2(o.x*w.x-o.y*w.y,o.x*w.y+o.y*w.x)-P.xy,0.),kp); h*=1.-kp; D=normalize(mix(D,vec3(0.,0.,1.),kp)); vStr=mix(vStr,1.,kp); }
  // 片的边伸出泥的轮廓就收回来，像薄片搭在边上弯下去；挪了位置以后高低跟着那里的泥
  float ga=tP.g,gb=topS(P.xy+tg.xy).g,lim=min(ga,.82); if(gb<lim) tg*=mix(1.,max((ga-lim)/max(ga-gb,1e-4),min(1.,.03/max(length(tg),1e-4))),1.-kp);
  vec2 pn=P.xy+tg.xy; float fz=max(kp,max(smoothstep(.25,.7,N.z),smoothstep(.55,.70,r.z))),fw=max(kp,smoothstep(.03,.14,length(tg.xy)))*fz; tg.z+=clamp(topZ(pn)-tP.r-tg.z,-.9,.9)*fz*smoothstep(.0,.06,length(tg.xy))+.025*fw;
  P+=tg+D*(clamp(h*.85,-.014,.10)-min(a.w,1.)*.03); P.xy=keepIn(P.xy); tP=topS(P.xy); { float kk=max(kp,smoothstep(.35,.7,tP.a)); if(kk>0.) P.z=mix(P.z,tP.r+clamp(r.z-textureLod(tOcc0,(r.xy-vec2(-3.2,-4.4))/vec2(6.3,8.8),0.).a,mix(-.10,-.25,smoothstep(.3,1.,c.w)),.12)+.065+clamp(h*.85,-.014,.10)-min(a.w,1.)*.03,kk); } P.z=capZ(P.z); vXY=P.xy; vKs=smoothstep(.55,.90,tP.a); if(fw>0.){ const float k=.06; N=normalize(mix(N,normalize(vec3(topZ(pn-vec2(k,0.))-topZ(pn+vec2(k,0.)),topZ(pn-vec2(0.,k))-topZ(pn+vec2(0.,k)),2.*k)),fw)); } { vec3 nq=qr(q,normal); if(kp>0.) nq.z=mix(nq.z,abs(nq.z),kp); Nn=normalize(N*mix(.8,1.3,fw)+nq*mix(1.2,.7,fw)); } }
`;
const RIM = `float rimZ(vec3 p){ float i=max(0.,bagI(p.xy)),c=-.42+.02+i*(1.2+3.*i),f=-.42-.04-1.9*i,k=.10,h=clamp(.5+.5*(c-p.z)/k,0.,1.),z=mix(c,p.z,h)-k*h*(1.-h); return p.z<-20.?p.z:max(z,f); }\n`; // 离缝线越近越薄，上下都收到缝线的高度
function patch(mat, head, xf, frag, dfrag, uni) {
  mat.onBeforeCompile = s => {
    Object.assign(s.uniforms, U, uni, { uE }); const depth = !s.vertexShader.includes('#include <beginnormal_vertex>\n\t#include <morphinstance_vertex>') && s.vertexShader.includes('vHighPrecisionZW');
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vTP;\n' + EDGE + head + RIM).replace('#include <begin_vertex>', depth ? `vec3 transformed,dN; ${xf}(transformed,dN); transformed.z=rimZ(transformed); vTP=transformed; transformed=warpE(transformed,0.);` : 'vec3 transformed=gP; transformed.z=rimZ(transformed); vTP=transformed; transformed=warpE(transformed,0.);');
    if (!depth) s.vertexShader = s.vertexShader.replace('#include <beginnormal_vertex>', `vec3 gP,objectNormal; ${xf}(gP,objectNormal);`);
    if (frag && !depth) frag(s); if (dfrag && depth) dfrag(s);
  }; mat.customProgramCacheKey = () => xf + mat.type + (uni ? uni.uFront.value : ''); return mat;
}
function mesh(geo, mat, depth, order = 0) { const m = new THREE.Mesh(geo, mat); m.frustumCulled = false; if (depth) { m.customDepthMaterial = depth; m.castShadow = m.receiveShadow = true; } m.renderOrder = order; toy.add(m); return m; }

const covRT = new THREE.WebGLRenderTarget(LITE ? 288 : mobile ? 384 : 512, LITE ? 392 : mobile ? 523 : 698, { generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter, magFilter: THREE.LinearFilter }), covScene = new THREE.Scene(); U.tCov.value = covRT.texture;
// 轻装时壳边在泥上的投影也在这里算好：G 影子有多深，BA 泥从壳边鼓起来的坡度
const COVA = `float sh=0.,ao=0.; const vec2 S=vec2(6.2,8.45); for(int i=0;i<7;i++){ float a=float(i)*2.39996,q=sqrt((float(i)+.5)/7.); vec2 o=q*vec2(cos(a),sin(a)); sh+=textureLod(t,u+((vec2(-.045,.050)+.036*o)*${V1(TOY.edge?.near ?? 1)})/S,0.).g/7.; ao+=textureLod(t,u+.075*o/S,1.).g/7.; } float c=gl_FragColor.r; gl_FragColor=vec4(c,clamp((sh*.95+ao*ao*.6)*${V1(TOY.edge?.press ?? 1)},0.,1.),vec2(dFdx(c),dFdy(c))*vec2(textureSize(t,0))/S);`;
// 覆盖图的平滑版：直接读第 3 级缩小图，插值的方格会印在软泥的光影上，所以先用三次 B 样条抹平
const covG = new THREE.WebGLRenderTarget(LITE ? covRT.width : covRT.width >> 1, LITE ? covRT.height : covRT.height >> 1, { type: THREE.HalfFloatType, depthBuffer: false, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter }), covGS = new THREE.Scene(); U.tCovG = { value: covG.texture };
covGS.add(new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.ShaderMaterial({ uniforms: { t: U.tCov }, depthTest: false, depthWrite: false, vertexShader: 'varying vec2 u; void main(){ u=uv; gl_Position=vec4(position.xy,0.,1.); }',
  fragmentShader: `varying vec2 u; uniform sampler2D t; void main(){ vec2 N=vec2(textureSize(t,3)),g=u*N-.5,i=floor(g),f=g-i,f2=f*f,f3=f2*f,w0=(1.-3.*f+3.*f2-f3)/6.,w1=(4.-6.*f2+3.*f3)/6.,w3=f3/6.,g1=1.-w0-w1,g0=w0+w1,a=(i-1.+w1/g0+.5)/N,b=(i+1.+w3/g1+.5)/N; gl_FragColor=vec4(g0.x*g0.y*textureLod(t,a,3.).r+g1.x*g0.y*textureLod(t,vec2(b.x,a.y),3.).r+g0.x*g1.y*textureLod(t,vec2(a.x,b.y),3.).r+g1.x*g1.y*textureLod(t,b,3.).r); ${LITE ? COVA : ''} }` })));
function drawCover() { gl.setRenderTarget(covRT); gl.setClearColor(0, 0); gl.clear(); gl.autoClear = false; gl.render(covScene, foldCam); gl.autoClear = true; gl.setRenderTarget(covG); gl.render(covGS, foldCam); gl.setRenderTarget(null); }
// ---------------------------------------------------------------- 脆壳
// 轻装的壳：样子照着下面全套的那份来，花纹查图，灯光用 lit()，断口的方向只多查两次
function shellLite(s) {
  s.fragmentShader = ownLight(s.fragmentShader).replace('#include <common>', '#include <common>\nvarying float vStr; varying vec3 vRest; varying float vD; flat varying float vP; varying vec3 vTP;\n' + CRACK + SKIN + TOP + MIX + SMEAR + EDGE).replace('void main() {', sky + KEY + 'void main() {')
    .replace('#include <map_fragment>', `if(bagF(warpE(vec3(vXY,0.),0.).xy)<.02) discard;
      #include <map_fragment>
      float rim=9.,cover=1.; vec4 tp=topS(vTP.xy); if(vP<0.){ if(tp.a>.5) discard; vec3 a=dFdx(vTP),b=dFdy(vTP),p=dFdx(vRest),q=dFdy(vRest); if(max(dot(a,a)/max(dot(p,p),1e-10),dot(b,b)/max(dot(q,q),1e-10))>mix(6.,2.8,smoothstep(.1,.35,tp.a))) discard; }
      float edge=rimD(vRest.xy); if(vP>0.){ rim=min(edge,(${TEAR}-vStr)*${V1(TOY.tear?.[1] ?? .10)}); float aw=max(fwidth(rim),1e-4); rim-=.3*aw; /* 缝两边各让出一小点，细缝才连得上 */ if(rim<-.5*aw||!mine(vRest.xy,vP)) discard; cover=clamp(rim/aw+.5,0.,1.); }
      float wall=gl_FrontFacing?0.:1.,coat=1.-wall,rough=.60; diffuseColor.rgb=mix(diffuseColor.rgb,(diffuseColor.rgb*.80+${EDG('wall', .165, .105, .055)})*(.72+.5*RN.a),wall);
      vec4 sk=skinS(vTP.xy); sk.b=smW(sk.b,rim); float sf=smearF(vRest,sk.b),sm=smoothstep(-.09,.03,sf)*${V1(TOY.smear ?? .85)}; { float a=clamp(.5-(sf-.02)/max(fwidth(sf),1e-4),0.,1.); if(a<=0.) discard; cover*=a; }`)
    .replace('#include <emissivemap_fragment>', `{ float rv=1.-abs(dot(normalize(vNormal),normalize(vViewPosition))); totalEmissiveRadiance+=pow(diffuseColor.rgb,vec3(.8))*${W(1.05, .95, .85)}*(${V1(TOY.shell.glow[0])}+${V1(TOY.shell.glow[1])}*rv*rv)*(1.-.4*wall)*mix(1.,${V1(TOY.shell.pitGlow ?? .45)},smoothstep(.1,.9,-vD)); }`)
    .replace('#include <normal_fragment_maps>', `if(wall<.5){\n#include <normal_fragment_maps>\n}else{ normal=normalize(normal+.4*vec3(RN.a-.5,RN.r-.5,0.)); }`)
    .replace('#include <lights_lambert_fragment>', `float pit=smoothstep(.04,.72,-vD); diffuseColor.rgb*=mix(vec3(1.),${EDG('shellPit', .76, .60, .46)},pit)*(1.+.16*clamp(vD,0.,1.)); coat*=(1.-.75*pit)*(1.-sm)*(1.-.5*sk.b); diffuseColor.rgb*=mix(vec3(1.),${W(.90, .83, .73)},sk.b);
      if(rim<.06){ vec2 g=rimG(vRest.xy); float k=(1.-smoothstep(.0,.012+.030*RN.g,rim))*(1.-sm),ev=RN.b; vec3 o=(viewMatrix*vec4(-g,0.,0.)).xyz; float fc=clamp(.10-dot(o.xy,normalize(vNormal).xy)*2.6,0.,1.),gq=RN.a,w1=((.008+.034*fc)*(.15+1.9*ev*ev+.25*ev)+.012*(gq-.5))*${V1(TOY.edge?.width ?? 1)},cutf=(1.-smoothstep(w1*.8,w1+.003,rim))*(.60+.40*fc)*(1.-sm);
        normal=normalize(normal+o*k*.8); diffuseColor.rgb=mix(diffuseColor.rgb,mix(diffuseColor.rgb*${V1(TOY.edge?.keep ?? .58)}+${EDG('cut', .33, .225, .125)},diffuseColor.rgb*.85+${W(.10, .07, .05)},smoothstep(.25,.55,diffuseColor.r-diffuseColor.g))*(.78+.44*gq),cutf*.9); coat*=1.-.7*cutf; }
      vec3 clc=sm>.002?clayC(vRest,vTP.xy,sk.b):vec3(0.); diffuseColor.rgb=mix(diffuseColor.rgb,clc*mix(vec3(1.),${W(.92, .78, .58)},pit),sm*.93); normal=normalize(mix(normal,normalize((viewMatrix*vec4(-sk.rg*1.3,1.,0.)).xyz),sm*.88));
      float fz=abs(dot(normalize(vNormal),normalize(vViewPosition))),so=mix(.18,1.,smoothstep(.12,.62,fz)); lit(normal,diffuseColor.rgb,rough,coat*${V1(TOY.shell.coat)},${V1(TOY.shell.coatRough)},so*(1.-sm),reflectedLight);`)
    .replace('#include <aomap_fragment>', `{ vec3 dc=max(diffuseColor.rgb,vec3(.02)); float l=dot((reflectedLight.directDiffuse+reflectedLight.indirectDiffuse)/dc,vec3(.3333)),d=1.-smoothstep(.12,.70,l); vec3 k=mix(vec3(1.),${W(1.08, .93, .70)},d); reflectedLight.directDiffuse*=k; reflectedLight.indirectDiffuse=reflectedLight.indirectDiffuse*k+diffuseColor.rgb*(${EDG('bounce', .13, .095, .055)}*d*smoothstep(.05,.5,-vD)+${W(.42, .34, .235)}*(1.-smoothstep(.10,.80,l))*smoothstep(.25,.7,tp.a));
      if(sm>.01){ l=dot((reflectedLight.directDiffuse+reflectedLight.indirectDiffuse)/dc,vec3(.3333)); reflectedLight.directDiffuse=mix(reflectedLight.directDiffuse,clc*mix(vec3(1.),${W(1., .90, .75)},smoothstep(.12,.95,-vD))*clayT(l,0.),sm); reflectedLight.indirectDiffuse*=1.-sm; totalEmissiveRadiance*=1.-sm; } reflectedLight.directDiffuse+=reflectedLight.directSpecular; } // 断口那半个像素压暗一点当过渡，不靠多重采样的透明度：那样边上会漏出网页的底色\n      { float e=mix(.58,1.,cover); reflectedLight.directDiffuse*=e; reflectedLight.indirectDiffuse*=e; totalEmissiveRadiance*=e; }`);
}
{
  const p = new THREE.InterleavedBuffer(M.sp, 4), n = new THREE.InterleavedBuffer(M.sn, 4), at = { position: new THREE.InterleavedBufferAttribute(p, 3, 0), aS: new THREE.InterleavedBufferAttribute(p, 1, 3), normal: new THREE.InterleavedBufferAttribute(n, 3, 0, true), aTy: new THREE.InterleavedBufferAttribute(n, 1, 3), uv: new THREE.BufferAttribute(M.su, 2, true) };
  const fi = [], bi = [], byCell = []; for (let i = 0; i < M.idx.length; i += 3) { const v = M.idx[i]; if (M.sn[v * 4 + 3] > 20) continue; const c = M.sp[v * 4 + 3]; (sim.front[c] ? byCell[c] ??= [] : bi).push(v, M.idx[i + 1], M.idx[i + 2]); }
  for (const L of byCell) if (L) for (const i of L) fi.push(i);
  const geo = (g, ix) => { for (const k in at) g.setAttribute(k, at[k]); g.setIndex(new THREE.BufferAttribute(new Uint32Array(ix), 1)); return g; }, gB = geo(new THREE.BufferGeometry(), bi), gF = [0, 1, 2, 3].map(k => { const g = geo(new THREE.BufferGeometry(), k ? fi.length : fi); g.index.setUsage(THREE.DynamicDrawUsage); if (k) g.setDrawRange(0, 0); return g; });
  // 一格壳最多分给 4 片，每片一份。只画真的被压着的格子：新裂到的接在后面，只传新的这几格（整份重传一次有两三兆，捏的时候一秒十来次，会一顿一顿）；沉进泥里看不见的片攒够三成再整理掉，一次只整理一份
  const inK = gF.map((_, k) => new Uint8Array(byCell.length).fill(k ? 0 : 1)), lenK = [fi.length, 0, 0, 0]; let born = 0, tidy = 0;
  U_front = () => {
    const P = sim.cellPl, sink = sim.pose.sink, all = born !== sim.epoch; if (all) { born = sim.epoch; for (const a of inK) a.fill(0); lenK.fill(0); } let swept = ++tidy < 8;
    for (let k = 0; k < 4; k++) {
      const g = gF[k], a = g.index.array, on = inK[k], was = lenK[k]; let n = was, dead = 0; const add = c => { on[c] = 1; a.set(byCell[c], n); n += byCell[c].length; }, shows = c => { const p = P[c * 4 + k]; return p && sink[p] <= 1.8; };
      for (let c = 0; c < byCell.length; c++) if (byCell[c]) { if (on[c]) { if (!shows(c)) dead += byCell[c].length; } else if (shows(c)) add(c); }
      let from = was; if (!swept && dead > n * .3) { swept = true; tidy = from = n = 0; on.fill(0); for (let c = 0; c < byCell.length; c++) if (byCell[c] && shows(c)) add(c); }
      g.setDrawRange(0, lenK[k] = n); if (n > from) { g.index.addUpdateRange(from, n - from); g.index.needsUpdate = true; }
    }
  };
  const m = LITE ? new THREE.MeshLambertMaterial({ map: tAlb, normalMap: tNor, normalScale: new THREE.Vector2(.62, .62), side: THREE.DoubleSide }) : new THREE.MeshPhysicalMaterial({ map: tAlb, normalMap: tNor, normalScale: new THREE.Vector2(.62, .62), roughnessMap: tRou, roughness: .92, clearcoat: .46, clearcoatRoughness: .36, side: THREE.DoubleSide });
  const front = [0, 1, 2, 3].map(k => ({ uFront: { value: 1 }, uCopy: { value: k } })), back = { uFront: { value: 0 }, uCopy: { value: 0 } }, look = LITE ? shellLite : s => {
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying float vTy; varying float vE; varying float vWb; varying float vStr; varying vec3 vRest; varying float vD; flat varying float vP; varying vec3 vTP;\n' + NOISE + CRACK + SKIN + TOP + MIX + SMEAR + EDGE)
      .replace('#include <map_fragment>', `#include <map_fragment>
        float rim=9.; if(bagF(vXY)<.02||bagF(warpE(vec3(vXY,0.),0.).xy)<.02) discard; { vec3 a=dFdx(vTP),b=dFdy(vTP),p=dFdx(vRest),q=dFdy(vRest); float st=max(dot(a,a)/max(dot(p,p),1e-10),dot(b,b)/max(dot(q,q),1e-10)); if(vP<0.&&topS(vTP.xy).a>.5) discard; if((vP<0.||vTy>.9)&&st>mix(6.,2.8,smoothstep(.1,.35,topS(vTP.xy).a))) discard; } // 被拉长的壳格不画：蜡是脆的，早断了\n        if(vP>0.){ rim=min(rimD(vRest.xy),(1.62+.7*n3(vRest*3.1)+.25*n3(vRest*11.)-vStr)*.10); float aw=max(fwidth(rim),1e-4); if(rim<-.5*aw||!mine(vRest.xy,vP)) discard; diffuseColor.a=clamp(rim/aw+.5,0.,1.); } float wall=max(step(1.,vTy),gl_FrontFacing?0.:1.), gr=n3(vRest*46.)*.6+n3(vRest*110.)*.4;
        diffuseColor.rgb=mix(diffuseColor.rgb,(diffuseColor.rgb*.80+vec3(.165,.105,.055))*(.72+.5*gr),wall);
        diffuseColor.rgb=mix(diffuseColor.rgb,diffuseColor.rgb*.8+vec3(.22,.17,.11),.62*pow(clamp(vE,0.,1.),4.)*(1.-wall)); vec4 sk=skinS(vTP.xy); sk.b=smW(sk.b,rim); float sf=smearF(vRest,sk.b),sm=smoothstep(-.09,.03,sf)*.85; { float a=clamp(.5-(sf-.02)/max(fwidth(sf),1e-4),0.,1.); if(a<=0.) discard; diffuseColor.a*=a; }`)
      .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\nroughnessFactor=mix(max(roughnessFactor,.40),.82,wall);')
      // 蜡壳半透：薄边和背光处透出一点暖色，不会死黑
      .replace('#include <emissivemap_fragment>', `{ float rv=1.-abs(dot(normalize(vNormal),normalize(vViewPosition))); vec3 w=pow(diffuseColor.rgb,vec3(.8))*vec3(1.05,.95,.85); totalEmissiveRadiance+=w*(.035+.16*rv*rv)*(1.-.4*wall)*mix(1.,.45,smoothstep(.1,.9,-vD)); }`)
      .replace('#include <normal_fragment_maps>', `if(wall<.5){\n#include <normal_fragment_maps>\n}else{ normal=normalize(normal+.55*(n33(vRest*60.)-.5)); }`)
      .replace('#include <clearcoat_normal_fragment_maps>', '#include <clearcoat_normal_fragment_maps>\n material_cc=1.-wall;').replace('void main() {', 'float material_cc=1.;\nvoid main() {')
      .replace('#include <lights_physical_fragment>', `
        // 断口：蜡壳有厚度，边缘是一道圆钝的坡，断面颜色更浅、更哑
        float pit=smoothstep(.04,.72,-vD); diffuseColor.rgb*=mix(vec3(1.),vec3(.76,.60,.46),pit)*(1.+.16*clamp(vD,0.,1.)); material_cc*=(1.-.75*pit)*(1.-sm)*(1.-.5*sk.b);
        diffuseColor.rgb*=mix(vec3(1.),vec3(.90,.83,.73),sk.b); // 混在泥里的白糖霜会映上泥的暖色
        if(rim<.06){ const float h=.007; vec2 r=vRest.xy,gr=vec2(rimD(r+vec2(h,0.))-rimD(r-vec2(h,0.)),rimD(r+vec2(0.,h))-rimD(r-vec2(0.,h))); gr/=max(length(gr),1e-4); float k=(1.-smoothstep(.0,.012+.030*n3(vec3(vRest.xy*3.7,4.)),rim))*(1.-sm),ev=n3(vec3(vRest.xy*3.1,7.)),cutf=0.; vec3 o=(viewMatrix*vec4(-gr,0.,0.)).xyz; float fc=clamp(.10-dot(o.xy,normalize(vNormal).xy)*2.6,0.,1.); float gq=n3(vRest*60.),w1=(.008+.034*fc)*(.15+1.9*ev*ev+.25*ev)+.012*(gq-.5); cutf=(1.-smoothstep(w1*.8,w1+.003,rim))*(.60+.40*fc)*(1.-sm);
          normal=normalize(normal+o*k*.8); clearcoatNormal=normalize(clearcoatNormal+o*k*.6); diffuseColor.rgb=mix(diffuseColor.rgb,mix(diffuseColor.rgb*.58+vec3(.33,.225,.125),diffuseColor.rgb*.85+vec3(.10,.07,.05),smoothstep(.25,.55,diffuseColor.r-diffuseColor.g))*(.78+.44*gq),cutf*.9); roughnessFactor=mix(roughnessFactor,.62,cutf); material_cc*=1.-.7*cutf; }
        // 被揉过的碎壳上糊着一层软泥
        vec3 clc=sm>.002?clayC(vRest,vTP.xy,sk.b):vec3(0.); diffuseColor.rgb=mix(diffuseColor.rgb,clc*mix(vec3(1.),vec3(.92,.78,.58),pit),sm*.93); roughnessFactor=mix(roughnessFactor,.8,sm); normal=normalize(mix(normal,normalize((viewMatrix*vec4(-sk.rg*1.3,1.,0.)).xyz),sm*.88));
        #include <lights_physical_fragment>
        { float fz=abs(dot(normalize(vNormal),normalize(vViewPosition))),so=mix(.18,1.,smoothstep(.12,.62,fz)); material.clearcoat*=material_cc*so; material.specularF90*=so; }`)
      .replace('#include <aomap_fragment>', `{ float l=dot((reflectedLight.directDiffuse+reflectedLight.indirectDiffuse)/max(material.diffuseColor,vec3(.02)),vec3(.3333)),d=1.-smoothstep(.12,.70,l); vec3 k=mix(vec3(1.),vec3(1.08,.93,.70),d); reflectedLight.directDiffuse*=k; reflectedLight.indirectDiffuse=reflectedLight.indirectDiffuse*k+material.diffuseColor*(vec3(.13,.095,.055)*d*smoothstep(.05,.5,-vD)+vec3(.42,.34,.235)*(1.-smoothstep(.10,.80,l))*smoothstep(.25,.7,topS(vTP.xy).a)); } // 四周的泥把暖光弹进坑里，白糖霜的暗处不发灰
      if(sm>.01){ vec3 T=reflectedLight.directDiffuse+reflectedLight.indirectDiffuse; float l=dot(T/max(material.diffuseColor,vec3(.02)),vec3(.3333)); vec3 c=clc*mix(vec3(1.),vec3(1.,.90,.75),smoothstep(.12,.95,-vD))*clayT(l,0.); reflectedLight.directDiffuse=mix(reflectedLight.directDiffuse,c,sm); reflectedLight.indirectDiffuse*=1.-sm; reflectedLight.directSpecular*=1.-sm; reflectedLight.indirectSpecular*=1.-sm; totalEmissiveRadiance*=1.-sm; }`);
  };
  const depthCut = s => { s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vRest; varying float vStr; flat varying float vP; varying vec3 vTP;\n' + CRACK + NOISE + SKIN + MIX + SMEAR + GONE).replace('void main() {', 'void main() { if(vP>0.&&gone(vTP.xy)) discard;'); };
  m.alphaToCoverage = !LITE; if (!LITE) Object.assign(m, { blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.ZeroFactor, blendSrcAlpha: THREE.OneFactor, blendDstAlpha: THREE.OneFactor }); /* 透明度只加不减，碎片边上才不会透出网页底色 */ const mk = u => patch(m.clone(), SHELL, 'shellX', look, null, u), dm = u => patch(new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking, side: THREE.DoubleSide }), SHELL, 'shellX', null, depthCut, u);
  gF.forEach((g, k) => mesh(g, mk(front[k]), dm(front[k]))); const mb = mk(back), db = dm(back); mb.side = db.side = THREE.FrontSide; mb.alphaToCoverage = false; backM = mesh(gB, mb, db, 1); // 背壳几乎全被泥挡着，放到最后画，挡住的不用算颜色。背壳的内侧不画：正面掏空以后不会露出一块悬空的壳
  // 碎壳的正投影覆盖图：软泥用它知道哪里被壳盖着，好在壳边投影、鼓包
  gF.forEach((g, k) => { const cm = new THREE.Mesh(g, new THREE.ShaderMaterial({ uniforms: { ...U, ...front[k], tAl: { value: tAlb } }, side: THREE.DoubleSide, vertexShader: SHELL + 'varying float vUp; varying vec2 vQ,vU; void main(){ vU=uv; vec3 P,N; shellX(P,N); vUp=P.z-topS(P.xy).r; vQ=P.xy; gl_Position=vec4((P.x+3.15)/3.1-1.,(P.y+4.2)/4.225-1.,-P.z*.2,1.); }', fragmentShader: 'varying vec3 vRest; varying float vStr; flat varying float vP;\n' + CRACK + NOISE + SKIN + MIX + SMEAR + GONE + 'uniform sampler2D tAl; varying float vUp; varying vec2 vQ,vU; void main(){ if(gone(vQ)) discard; vec3 k=textureLod(tAl,vU,2.).rgb; float g=k.g/max(k.r,.02),wh=smoothstep(.42,.70,k.b/max(k.r,.02))*smoothstep(.10,.30,k.r),rd=(1.-smoothstep(.14,.27,g))*smoothstep(.06,.18,k.r)*(1.-wh); gl_FragColor=vec4(1.,smoothstep(-.05,.01,vUp),rd,wh); }' })); cm.frustumCulled = false; covScene.add(cm); });
}
// ---------------------------------------------------------------- 软芯
// 轻装的泥：低洼和壳边的影子都在小图上算好了，这里各查一次
function clayLite(s) {
  s.fragmentShader = ownLight(s.fragmentShader).replace('#include <common>', '#include <common>\nvarying vec3 vRest; varying float vK; varying float vD; varying float vH; varying vec2 vXY; varying vec3 vTP; uniform sampler2D tCovG,tRn; vec4 RN=vec4(.5);\n' + BAGF + SKIN + TOP + MIX + SMEAR + EDGE).replace('void main() {', sky + KEY + 'void main() { vec4 tp=topS(vTP.xy); if(vK>1.5&&(tp.g<.52||tp.a<.10)||bagF(warpE(vTP,0.).xy)<.03) discard;')
    .replace('#include <map_fragment>', `vec4 sk=skinS(vTP.xy); RN=textureLod(tRn,((vK>1.5?vTP.xy:vRest.xy)+vec2(3.15,4.2))/vec2(6.2,8.45),0.); float wt=sk.b,sm=smearS(vRest,wt),cv=clamp(-sk.a,-1.,1.5),pit=smoothstep(.04,.72,-vD)*(.80+.20*smoothstep(0.,.25,tp.b)),kn=tp.a;
      diffuseColor.rgb=clayC(vRest,vTP.xy,kn)*(.96+.07*RN.g); vec2 eg=vec2(0.); float ek=(1.-smoothstep(.50,.92,tp.g))*step(1.5,vK); if(ek>0.){ eg=vec2(topS(vTP.xy+vec2(.07,0.)).g-topS(vTP.xy-vec2(.07,0.)).g,topS(vTP.xy+vec2(0.,.07)).g-topS(vTP.xy-vec2(0.,.07)).g)/.14; eg*=ek/max(1.,length(eg)*.35); diffuseColor.rgb*=mix(vec3(1.),${W(.86, .72, .54)},ek*.8); }
      diffuseColor.rgb*=mix(vec3(1.),${W(.97, .88, .76)},clamp(vH,0.,1.))*mix(vec3(1.),${EDG('pit', .80, .58, .34)},pit)*(1.+.20*clamp(vD,0.,1.))*mix(vec3(1.),${W(.86, .66, .42)},wt*.8*smoothstep(.12,1.5,cv));`)
    .replace('#include <normal_fragment_maps>', 'vec4 cg=textureLod(tCovG,(vXY+vec2(3.15,4.2))/vec2(6.2,8.45),0.); normal=normalize(normal+(viewMatrix*vec4(-sk.rg*wt*1.35-eg*.55+cg.ba*.12*(1.-.7*sm)+(1.-.6*wt)*(mix(.24,.14,kn)*(RN.gb-.5)+.10*(RN.r-.5)),0.,0.)).xyz);')
    .replace('#include <lights_lambert_fragment>', `diffuseColor.rgb*=mix(vec3(1.),${EDG('shadow', .56, .38, .22)},cg.g*(1.-.8*sm)); lit(normal,diffuseColor.rgb,mix(.62,.9,wt),0.,1.,1.,reflectedLight);`)
    .replace('#include <aomap_fragment>', '{ float l=dot((reflectedLight.directDiffuse+reflectedLight.indirectDiffuse)/max(diffuseColor.rgb,vec3(.02)),vec3(.3333)); reflectedLight.directDiffuse=diffuseColor.rgb*clayT(l,pit)+reflectedLight.directSpecular; reflectedLight.indirectDiffuse=vec3(0.); }');
}
{
  const GN = LITE ? 85 : 127, GM = LITE ? 119 : 177, GG = LITE ? .075 : .05, c0 = M.cp.length / 4, cat = (A, n) => { const B = new A.constructor(A.length + n); B.set(A); return B; }, cp = cat(M.cp, GN * GM * 4), cn = cat(M.cn, GN * GM * 4), ci = new Uint32Array(M.ci.length + (GN - 1) * (GM - 1) * 6); // 前面一截是补缝用的泥面，先画它：揉开的地方它在最上面，底下被挡住的就不用再算一遍颜色
  let q = 0; for (let j = 0; j < GM; j++) for (let i = 0; i < GN; i++) { const v = c0 + j * GN + i; cp.set([(-3.2 + i * GG) * M.ps, (-4.4 + j * GG) * M.ps, 0, 0], v * 4); cn.set([0, 0, 127, 3], v * 4); const X = -3.2 + i * GG, Y = -4.4 + j * GG; if (i < GN - 1 && j < GM - 1 && Math.min(sim.inset(X, Y), sim.inset(X + GG, Y), sim.inset(X, Y + GG), sim.inset(X + GG, Y + GG)) > -.12) { ci.set([v, v + 1, v + GN, v + 1, v + GN + 1, v + GN], q); q += 6; } }
  ci.set(M.ci, q); const g = new THREE.BufferGeometry(), p = new THREE.InterleavedBuffer(cp, 4), n = new THREE.InterleavedBuffer(cn, 4);
  g.setAttribute('position', new THREE.InterleavedBufferAttribute(p, 3, 0)); g.setAttribute('aS', new THREE.InterleavedBufferAttribute(p, 1, 3)); g.setAttribute('normal', new THREE.InterleavedBufferAttribute(n, 3, 0, true)); g.setAttribute('aC', new THREE.InterleavedBufferAttribute(n, 1, 3)); g.setIndex(new THREE.BufferAttribute(ci, 1));
  const CORE = LAT + NOISE + `attribute float aS; attribute float aC; uniform sampler2D tCov; uniform sampler2D tWide; varying vec3 vCol; varying vec3 vRest; varying float vK; varying float vD; varying vec2 vXY; ${LITE ? 'varying float vH;' : ''}
  void coreX(out vec3 P,out vec3 Nn){ vec3 r=position/${F(PS)}; vRest=r;
    if(aC>2.5){ P=vec3(keepIn(r.xy),0.); const float e=.08; vec4 s=topS(P.xy); /* 边上的顶点挪到泥的轮廓线上，边才是圆顺的 */ for(int k=0;k<4;k++) if(s.g<.62){ vec2 g=vec2(topS(P.xy+vec2(e,0.)).g-topS(P.xy-vec2(e,0.)).g,topS(P.xy+vec2(0.,e)).g-topS(P.xy-vec2(0.,e)).g)/(2.*e); vec2 m=g*(.50-s.g)/max(dot(g,g),.35); if(s.g<.5||k>0){ P.xy+=m*min(1.,.07/max(length(m),1e-4)); s=topS(P.xy); } } Nn=normalize(vec3(topZ(P.xy-vec2(e,0.))-topZ(P.xy+vec2(e,0.)),topZ(P.xy-vec2(0.,e))-topZ(P.xy+vec2(0.,e)),2.*e)); P.z=s.g<.12||s.a<.03?${F(LZ)}-.3:capZ(mix(${F(LZ)}-.02,max(s.r-.045-.22*(1.-smoothstep(.35,.7,s.a)),${F(LZ)}+.015)+.075*smoothstep(.35,.7,s.a),sqrt(smoothstep(.46,.80,s.g))*smoothstep(.08,.28,s.a))); vXY=P.xy; vK=2.; vD=dentO(P.xy); ${LITE ? 'vH=textureLod(tOcc,(P.xy-vec2(-3.2,-4.4))/vec2(6.3,8.8),0.).a;' : ''} vRest.xy=textureLod(tDye,(P.xy-vec2(-3.2,-4.4))/vec2(6.3,8.8),0.).rg; vRest.z=textureLod(tOcc0,(vRest.xy-vec2(-3.2,-4.4))/vec2(6.3,8.8),0.).a; ${LITE ? '' : `vCol=mix(vec3(.94,.62,.22),vec3(.99,.92,.74),smoothstep(.30,.72,n3(vRest*1.25+3.+1.2*n3(vRest*1.7+9.))*.85+n3(vRest*5.)*.15)); vCol=mix(vCol,vec3(.93,.66,.56),.8*smoothstep(2.15,2.5,vRest.y+.4*clamp(-vRest.x-.7,0.,1.)));`} return; }
    vec3 t=normalize(abs(normal.x)<.8?cross(normal,vec3(1.,0.,0.)):cross(normal,vec3(0.,1.,0.))),b=cross(normal,t); const float e=.07; vec3 d0=latD(r);
    vec3 T=t*e+latD(r+t*e)-d0,B=b*e+latD(r+b*e)-d0; Nn=normalize(cross(T,B)); P=r+d0; vD=dentO(P.xy)*smoothstep(-.3,.3,normal.z); ${LITE ? 'vH=textureLod(tOcc,(P.xy-vec2(-3.2,-4.4))/vec2(6.3,8.8),0.).a;' : ''}
    // 壳盖着的地方泥在壳下面；露出来的地方泥鼓到和壳一样高，缝越宽鼓得越饱满
    vec2 cu=(P.xy+vec2(3.15,4.2))/vec2(6.2,8.45); float c1=textureLod(tCov,cu,3.2).r,c2=textureLod(tCov,cu,4.5).r,sd=smoothstep(-.25,.2,normal.z); float o=mix(1.,(1.-smoothstep(.12,.80,c1)),sd); vK=1.; float cw=smoothstep(.02,.22,textureLod(tWide,(r.xy+vec2(3.15,4.2))/vec2(6.2,8.45),0.).g+topS(P.xy).a*.5); /* 只是点裂的地方，泥缩在缝底；真的捏碎了才鼓出来 */ float pt=smoothstep(.03,.35,-vD); cw*=1.-pt; P+=Nn*(mix(-.022-.10*smoothstep(.04,.25,length(d0.xy)),mix(-.055,-.030,cw),o)-.06*pt+cw*o*smoothstep(.45,.95,1.-c2)*(.085*sd+.060*smoothstep(.2,.8,normal.z))); float kn=topS(P.xy).a; P.xy+=Nn.xy*(1.-smoothstep(.1,.75,abs(Nn.z)))*.085*kn; P.xy=keepIn(P.xy); P.z=capZ(P.z); if(normal.z>0.) P.z=max(P.z,${F(LZ)}+.02); /* 压到底也不穿过桌面 */ { vec4 s=topS(P.xy); if(s.a>.72) P.z=${F(LZ)}-.3; else P.z=min(P.z,mix(P.z,s.r-.10,smoothstep(.35,.7,s.a))); } vXY=P.xy;
    ${LITE ? '' : `float m=smoothstep(.30,.72,n3(r*1.25+3.+1.2*n3(r*1.7+9.))*.85+n3(r*5.)*.15); vCol=aC<.5?mix(vec3(.94,.62,.22),vec3(.99,.92,.74),m):aC<1.5?mix(vec3(.78,.20,.19),vec3(.88,.50,.42),m):mix(vec3(.92,.86,.76),vec3(.88,.74,.56),m);`} }`;
  const m = LITE ? new THREE.MeshLambertMaterial({ color: '#fff' }) : new THREE.MeshStandardMaterial({ color: '#fff', roughness: .62 }); // 软泥本身是哑光的，亮光来自压在上面的薄膜
  patch(m, CORE, 'coreX', s => {
    s.vertexShader = s.vertexShader.replace('#include <project_vertex>', '#include <project_vertex>\n{ vec4 b=projectionMatrix*(mvPosition-vec4(0.,0.,.035,0.)); gl_Position.z=b.z/b.w*gl_Position.w; } // 泥面在深度上让一点，不从蝴蝶结、糖霜的接缝里露出来'); if (LITE) return clayLite(s);
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vCol; varying vec3 vRest; varying float vK; varying float vD; varying vec2 vXY; varying vec3 vTP; uniform sampler2D tCov,tCovG;\n' + BAGF + NOISE + SKIN + TOP + MIX + SMEAR + EDGE)
      .replace('void main() {', 'void main() { if(vK>1.5&&(topS(vTP.xy).g<.52||topS(vTP.xy).a<.10)||bagF(vTP.xy)<.03||bagF(warpE(vTP,0.).xy)<.02) discard;') // 补缝的泥面沿着泥的轮廓裁齐
      .replace('#include <map_fragment>', `vec4 sk=skinS(vTP.xy); float wt=sk.b,sm=smearS(vRest,wt),cv=clamp(-sk.a,-1.,1.5),pit=smoothstep(.04,.72,-vD);
        vec4 tp=topS(vTP.xy); float kn=tp.a; diffuseColor.rgb=clayC(vRest,vTP.xy,kn)*(.96+.07*n3(vec3(vTP.xy*5.,1.))); pit*=.80+.20*smoothstep(0.,.25,tp.b);
        // 低洼处少受光；揉过的泥自己叠自己，叠缝是一道细而深的暖色线，跟着泥流走
        float hol=clamp((.25*(topS(vTP.xy+vec2(.3,0.)).r+topS(vTP.xy-vec2(.3,0.)).r+topS(vTP.xy+vec2(0.,.3)).r+topS(vTP.xy-vec2(0.,.3)).r)-tp.r)*1.7,-.5,1.);
        vec3 cp=vRest*vec3(1.05,1.05,1.05)+.35*n3(vRest*2.1+5.); float cn=1.,cr=0.; vec3 cg=vec3(0.); if(kn>.25&&vK<1.5){ cn=n3(cp+21.)-.5; cg=vec3(n3(cp+vec3(.06,0.,0.)+21.),n3(cp+vec3(0.,.06,0.)+21.),n3(cp+vec3(0.,0.,.06)+21.))-.5-cn; cr=(1.-smoothstep(.0,.030,abs(cn)))*smoothstep(.45,.62,n3(vRest*1.9+31.))*smoothstep(.25,.8,kn); } vec3 nq=vK>1.5?vec3(vTP.xy,1.):vRest;
        vec2 eg=vec2(topS(vTP.xy+vec2(.07,0.)).g-topS(vTP.xy-vec2(.07,0.)).g,topS(vTP.xy+vec2(0.,.07)).g-topS(vTP.xy-vec2(0.,.07)).g)/.14; float ek=(1.-smoothstep(.50,.92,tp.g))*step(1.5,vK); eg*=ek/max(1.,length(eg)*.35); diffuseColor.rgb*=mix(vec3(1.),vec3(.86,.72,.54),ek*.8); diffuseColor.rgb*=mix(vec3(1.),vec3(.97,.88,.76),clamp(hol,0.,1.))*mix(vec3(1.),vec3(.72,.56,.40),cr*.75);
        diffuseColor.rgb*=mix(vec3(1.),vec3(.80,.58,.34),pit)*(1.+.20*clamp(vD,0.,1.))*mix(vec3(1.),vec3(.86,.66,.42),wt*.8*smoothstep(.12,1.5,cv));`)
      .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\nroughnessFactor=mix(roughnessFactor,.9,wt);')
      .replace('#include <normal_fragment_maps>', 'normal=normalize(normal+(viewMatrix*vec4(-sk.rg*wt*1.35-eg*.55,0.,0.)).xyz+(cr>0.||abs(cn)<.10?(viewMatrix*vec4(cg*sign(cn)*(1.-smoothstep(0.,.10,abs(cn)))*6.*smoothstep(.45,.62,n3(vRest*1.9+31.)),0.)).xyz*smoothstep(.25,.8,kn)*step(vK,1.5):vec3(0.))+kn*.14*(n33(nq*1.5+40.)-.5)+(1.-.6*wt)*(mix(.20,.10,kn)*(n33(nq*2.6)-.5)+.085*(n33(nq*8.)-.5)));')
      .replace('#include <lights_physical_fragment>', `{ // 壳边在泥上压出的接触阴影；泥从壳边圆鼓鼓地隆起来
          vec2 cu=(vXY+vec2(3.15,4.2))/vec2(6.2,8.45); const vec2 S=vec2(6.2,8.45); const float h=.03;
          vec2 g3=vec2(textureLod(tCovG,cu+vec2(h,0.)/S,0.).r-textureLod(tCovG,cu-vec2(h,0.)/S,0.).r,textureLod(tCovG,cu+vec2(0.,h)/S,0.).r-textureLod(tCovG,cu-vec2(0.,h)/S,0.).r)/(2.*h);
          float ao=0.,sh=0.; for(int i=0;i<7;i++){ float t=float(i)*2.39996,q=sqrt((float(i)+.5)/7.); vec2 o=q*vec2(cos(t),sin(t)); sh+=textureLod(tCov,cu+(vec2(-.045,.050)+.036*o)/S,.5).g/7.; ao+=textureLod(tCov,cu+.075*o/S,1.5).g/7.; } // 只算露在泥上面的壳；不读粗的缩小图，它的方格会印在泥上
          diffuseColor.rgb*=mix(vec3(1.),vec3(.56,.38,.22),clamp(sh*.95+ao*ao*.6,0.,1.)*(1.-.8*sm));
          normal=normalize(normal+(viewMatrix*vec4(g3*.12*(1.-.7*sm),0.,0.)).xyz); }
        #include <lights_physical_fragment>`)
      .replace('#include <aomap_fragment>', `{ // 光会渗进软泥里：暗处不发灰，变成更饱和的暖色
        vec3 T=reflectedLight.directDiffuse+reflectedLight.indirectDiffuse; float l=dot(T/max(diffuseColor.rgb,vec3(.02)),vec3(.3333)); reflectedLight.directDiffuse=diffuseColor.rgb*clayT(l,pit); reflectedLight.indirectDiffuse=vec3(0.); }`);
  });
  mesh(g, m, patch(new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking }), CORE, 'coreX')).userData.clay = true;
}
// ---------------------------------------------------------------- 透明袋：见 film.js
const film = createFilm({ gl, toy, sim, M, tF1, tF2, U, mobile, NOISE, lite: LITE });
// ---------------------------------------------------------------- 缝线、鸡眼扣、星星、铃铛
const fat = { value: .009 / dpr }; // 清晰度越低缝线画得越粗，不然比一个像素还细，会断成一串点
const swing = new THREE.Group(), piv = [-2.0, 3.23]; swing.position.set(piv[0], piv[1], 0); toy.add(swing);
{
  const mats = {
    thread: new THREE.MeshStandardMaterial({ color: '#c4141f', roughness: .65 }), steel: new THREE.MeshStandardMaterial({ color: '#d5d5d8', metalness: 1, roughness: .2, envMapIntensity: 1.6 }),
    red_plastic: new THREE.MeshPhysicalMaterial({ color: '#c20a12', roughness: .28, clearcoat: 1, clearcoatRoughness: .05, envMapIntensity: 1.3 }), dark: new THREE.MeshStandardMaterial({ color: '#1c0506', roughness: .8 }),
    star_resin: new THREE.MeshPhysicalMaterial({ color: '#e01410', roughness: .12, clearcoat: 1, clearcoatRoughness: .03, transparent: true, opacity: .86, emissive: '#7a0803', emissiveIntensity: .55, envMapIntensity: 1.5 }) };
  for (const k in mats) { mats[k].transparent = true; if (LITE) { mats[k].envMap = envT; mats[k].envMapIntensity = 1; } }
  for (const k of ['thread', 'eye']) { if (k === 'eye') mats.eye = mats.steel.clone(); mats[k].transparent = true; mats[k].onBeforeCompile = s => { s.uniforms.uE = uE; s.uniforms.uFat = fat; s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nuniform float uFat;\n' + EDGE).replace('#include <begin_vertex>', `vec3 transformed=warpE(position${k === 'eye' ? '' : '+normal*(.0045*sin(position.x*5.3+position.y*7.9)+.003*sin(position.x*23.-position.y*17.))' + (LITE ? '+normal*uFat' : '')},${k === 'eye' ? '0.' : '1.'});${k === 'eye' ? '' : 'vTh=position;'}`); if (k === 'thread') { s.vertexShader = 'varying vec3 vTh;\n' + s.vertexShader; s.fragmentShader = 'varying vec3 vTh;\n' + s.fragmentShader.replace('#include <map_fragment>', `#include <map_fragment>
{ float a=vTh.x*150.+vTh.y*62.+vTh.z*90.,aa=1.-smoothstep(1.2,3.,fwidth(a)),tw=sin(a)*aa,st=sin(vTh.x*4.1+1.7*sin(vTh.y*3.3))*sin(vTh.y*5.2+1.1*sin(vTh.x*2.7)); diffuseColor.rgb*=(.92+.26*tw)*(.92+.20*st); }`); } }; mats[k].customProgramCacheKey = () => k; }
  M.hw.forEach(([kind, mt], i) => { if (kind === 'fix' && mt === 'steel') mt = 'eye';
    const g = new THREE.BufferGeometry(), v = new Float32Array(M[`h${i}p`].length); for (let j = 0; j < v.length; j++) v[j] = M[`h${i}p`][j] / 5000 - (kind === 'swing' && j % 3 < 2 ? piv[j % 3] : 0);
    g.setAttribute('position', new THREE.BufferAttribute(v, 3)); g.setIndex(new THREE.BufferAttribute(M[`h${i}i`], 1)); g.computeVertexNormals(); const m = new THREE.Mesh(g, mats[mt]); m.castShadow = m.receiveShadow = true; m.renderOrder = 7; (kind === 'swing' ? swing : toy).add(m);
  });
}
// ---------------------------------------------------------------- 碎渣
const NC = 420, crumb = (() => { const g = new THREE.IcosahedronGeometry(1, 0), p = g.attributes.position; for (let i = 0; i < p.count; i++) { const h = Math.abs(Math.sin(p.getX(i) * 12.9 + p.getY(i) * 78.2 + p.getZ(i) * 37.7) * 43758.5) % 1; p.setXYZ(i, p.getX(i) * (.6 + h * .7), p.getY(i) * (.6 + h * .6), p.getZ(i) * (.35 + h * .4)); } g.computeVertexNormals(); const m = new THREE.InstancedMesh(g, new THREE.MeshStandardMaterial({ roughness: .8, envMap: LITE ? envT : null }), NC); m.frustumCulled = false; m.castShadow = m.receiveShadow = true; m.instanceMatrix.setUsage(THREE.DynamicDrawUsage); toy.add(m); return m; })();
const cr = Array.from({ length: NC }, () => ({ on: 0, p: [0, 0, 0], v: [0, 0, 0], a: [0, 0, 0], e: new THREE.Euler(), s: 0 })); let ci = 0; const O = new THREE.Object3D(), col = new THREE.Color(), TINT = new THREE.Color().setRGB(.93, .74, .45, THREE.SRGBColorSpace);
function spawn(b) { // 碎渣直接粘在黏土上，被袋子压着，不会飞出去
  const x = b.x + (Math.random() - .5) * .22, y = b.y + (Math.random() - .5) * .22; { let near = 0; for (const f of sim.fingers.values()) near = Math.max(near, 1 - Math.hypot(b.x - f.x, b.y - f.y) / 1.4); if (Math.random() > .12 + near * 1.4) return; } if (b.z < -.1 || sim.inset(x, y) < .2) return; let q = [x, y, b.z], d; for (let i = 0; i < 4; i++) { d = sim.sample(...q); q = [x - d[0], y - d[1], b.z - d[2]]; } d = sim.sample(...q); if (Math.hypot(q[0] + d[0] - x, q[1] + d[1] - y) > .08 || sim.topRest(q[0], q[1]) < .3) return; q[2] -= .012; const i = ci++ % NC, c = cr[i]; c.on = 2; c.a = q; c.e.set(Math.random() * .3, Math.random() * .3, Math.random() * 6); c.k = 1; c.n = 0; c.s = .008 + Math.random() ** 3 * .036;
  col.setRGB(M.scol[b.s * 3] / 255, M.scol[b.s * 3 + 1] / 255, M.scol[b.s * 3 + 2] / 255, THREE.SRGBColorSpace); col.lerp(TINT, .18 + Math.random() * .22); crumb.setColorAt(i, col); crumb.instanceColor.needsUpdate = true;
}
function crumbs() { cr.forEach((c, i) => { if (!c.on) O.scale.setScalar(0); else { const d = sim.sample(...c.a); let X = c.a[0] + d[0], Y = c.a[1] + d[1]; for (let k = 0; k < 4; k++) { const q = sim.inset(X, Y); if (q > .069) break; const e = .06, gx = sim.inset(X + e, Y) - sim.inset(X - e, Y), gy = sim.inset(X, Y + e) - sim.inset(X, Y - e), l = Math.hypot(gx, gy) || 1; X += gx / l * (.07 - q); Y += gy / l * (.07 - q); } let z = c.a[2] + d[2]; if (topArr) { const o = (Math.max(0, Math.min(HY - 1, Math.round((Y + 4.4) / .1))) * HX + Math.max(0, Math.min(HX - 1, Math.round((X + 3.2) / .1)))) * 4; if (topArr[o + 3] > .5) z = topArr[o] + .016; const kn = topArr[o + 3], go = i % 8 < 5 ? .10 : 1; if (kn > .45) { c.k += ((go < 1 ? go : .8) - c.k) * .02; if (c.k < .97 && c.n < 8 && 1 - c.k > c.n * .11) { c.n++; crumb.getColorAt(i, col); col.lerp(TINT, .16); crumb.setColorAt(i, col); crumb.instanceColor.needsUpdate = true; } } } { const q = Math.max(0, sim.inset(X, Y)); z = Math.min(z, -.40 + q * (1.2 + 3 * q)); } O.position.set(...edgeAt(X, Y), z); O.rotation.copy(c.e); O.scale.set(c.s * c.k, c.s * c.k * (.7 + (i % 5) * .12), c.s * c.k * .30); } O.updateMatrix(); crumb.setMatrixAt(i, O.matrix); }); crumb.instanceMatrix.needsUpdate = true; }

// ---------------------------------------------------------------- 交互
const ray = new THREE.Raycaster(), v2 = new THREE.Vector2(), plane = new THREE.Plane(new THREE.Vector3(0, 0, 1), -.5), hit = new THREE.Vector3(), inv = new THREE.Matrix4();
const orb = { x: 0, y: 0, tx: 0, ty: 0 }, ptr = new Map(), sw = { a: 0, v: 0 }, box = { x: 0, y: 0, w: 1, h: 1 }; let slide = 0, slideTo = 0, swapping = '', stage = 0, squeezeIds = [], sq = 0, squeezeT = 0, squeezeEnd = 0, queued = 0, touchy = mobile, clock = 0, todo = [];
const later = (s, fn) => todo.push([clock + s, fn]); // 按物理时间排队，不用 setTimeout：掉帧时动作也不会走样
function pick(e) { v2.set((e.clientX - box.x) / box.w * 2 - 1, 1 - (e.clientY - box.y) / box.h * 2); ray.setFromCamera(v2, cam); if (!ray.ray.intersectPlane(plane, hit)) return null; toy.updateMatrixWorld(); inv.copy(toy.matrixWorld).invert(); hit.applyMatrix4(inv); return [hit.x, hit.y]; }
const hint = $('hint'), say = t => { if (t) hint.textContent = t; hint.style.opacity = t ? 1 : 0; };
// 震动：只在用手指玩的时候震，崩断最重，碎裂细碎
let vib = 0; const buzz = (p, gap) => { const t = performance.now(); if (!touchy || !navigator.vibrate || t < vib) return; vib = t + gap; try { navigator.vibrate(p); } catch (e) { } };
function pressAt(id, s, p, t) { s.k = 'press'; s.t = t; s.m = 0; sim.press(id, ...p, { r: s.touch ? .54 : .50 }); U.uCr.value = Math.min(1, U.uCr.value + .3); canvas.style.cursor = 'grabbing'; }
canvas.addEventListener('pointerdown', e => {
  if (e.pointerType === 'mouse' && e.button !== 0) return; touchy = e.pointerType !== 'mouse'; audio.start(); try { canvas.setPointerCapture(e.pointerId); } catch (_) { }
  if (ptr.has(e.pointerId)) drop(e.pointerId); const s = { k: 'wait', touch: touchy, x: e.clientX, y: e.clientY, m: 0, t: 0 }, p = pick(e); if (!p) return;
  if (swapping) { ptr.set(e.pointerId, s); return; } // 新的一只还没落稳就按上来了：等它到位马上接着按，不丢
  if (Math.hypot(p[0] + 1.57, p[1] - 4.41) < .5 || Math.hypot(p[0] + 3.04, p[1] - 4.73) < 1) { sw.v += (Math.random() < .5 ? -1 : 1) * 3; audio.play('bell', .32, -1); buzz(6, 60); s.k = 'bell'; }
  else if (Math.abs(p[0]) < 2.9 && Math.abs(p[1]) < 4) { let n = 0; for (const q of ptr.values()) if (q.k === 'press') n++; if (n >= 5) return; pressAt(e.pointerId, s, p, e.timeStamp); }
  else s.k = 'orbit'; ptr.set(e.pointerId, s);
});
canvas.addEventListener('pointermove', e => {
  const s = ptr.get(e.pointerId); if (!s) return; if (e.pointerType === 'mouse' && !(e.buttons & 1)) return up(e); // 在窗口外面松的手
  const dx = e.clientX - s.x, dy = e.clientY - s.y; s.x = e.clientX; s.y = e.clientY; s.m += Math.hypot(dx, dy);
  if (s.k === 'press') { const p = pick(e); if (p) sim.move(e.pointerId, ...p); if (dx * dx + dy * dy > 4) U.uCr.value = Math.min(1, U.uCr.value + .05); }
  else if (s.k === 'orbit') { orb.tx = Math.max(-.6, Math.min(.6, orb.tx + dx * .004)); orb.ty = Math.max(-.55, Math.min(.45, orb.ty + dy * .004)); }
});
function drop(id) { const s = ptr.get(id); ptr.delete(id); if (!ptr.size) canvas.style.cursor = ''; return s && s.k === 'press' ? [s, sim.release(id)] : null; }
function up(e) {
  audio.start(); const r = drop(e.pointerId); if (!r) return; const [s, f] = r;
  // 轻轻一碰：壳还没垮（f.full）就抬手了，手也没怎么动。「嗒」在指尖碰实的那一刻就响了，这里只管提示
  if (e.type !== 'pointercancel' && f && !f.full && s.m < (s.touch ? 14 : 8) && stage === 0) { stage = 1; say('现在按住，慢慢捏下去'); }
}
for (const t of ['pointerup', 'pointercancel', 'lostpointercapture']) canvas.addEventListener(t, up); canvas.addEventListener('contextmenu', e => e.preventDefault());
for (const t of ['touchstart', 'touchmove', 'gesturestart', 'dblclick']) document.addEventListener(t, e => { if (e.target === canvas) e.preventDefault(); }, { passive: false });
for (const t of ['touchend', 'click', 'keydown']) document.addEventListener(t, () => audio.start(), { passive: true, capture: true }); // 手机上只有抬手、点击才算「允许出声」

// 整只捏：四根手指一起往中间收，专挑还硬着的地方下手，大约四五下捏透
const SPOT = [[-.8, -.2], [.8, -.2], [-.85, -1.9], [.85, -1.9], [-.45, 1.6], [.45, 1.5], [0, -.9], [-1.6, -.1], [1.6, -.1], [0, 2.4], [0, .35], [-.9, -2.6], [.9, -2.6], [0, 1.0]];
function grab() {
  audio.start(); if (swapping) { queued = 1; return; } if (squeezeIds.length) letLoose(); const again = squeezeT && clock - squeezeT < .7; if (again) audio.duck(); squeezeEnd = 0; // 上一把还没松就又按了：松开重来，一下都不丢
  const id = ++sq, s = []; squeezeT = clock;
  for (const [p] of SPOT.map(p => p.map(v => v + (Math.random() - .5) * .45)).map(p => [p, (sim.tap(...p) || 0) + Math.random() * .22]).sort((a, b) => b[1] - a[1])) if (s.length < 4 && s.every(q => Math.hypot(q[0] - p[0], q[1] - p[1]) > .95)) s.push(p);
  s.forEach(([x, y], i) => { const k = `g${id}_${i}`; squeezeIds.push(k); later((again ? .04 : 0) + i * (again ? .012 : .055) * (.5 + Math.random()), () => { if (!squeezeIds.includes(k)) return; sim.press(k, x, y, { r: .58, max: .80, rate: .8 + Math.random() * .5, firm: true }); later(.26, () => sim.move(k, x * .62, y * .70 - .05)); }); });
  audio.play('film', .20); U.uCr.value = 1; if (stage < 2) { stage = 2; say(''); }
}
const letLoose = () => { squeezeEnd = 0; squeezeIds.forEach(k => sim.release(k)); squeezeIds = []; };
function ungrab() { if (queued) queued = 2; if (squeezeIds.length) squeezeEnd = Math.max(clock, squeezeT + .72); } // 就算只点一下按钮，也完整捏一把
const all = $('all'); let kb = 0; all.addEventListener('pointerdown', e => { if (e.button) return; touchy = e.pointerType !== 'mouse'; try { all.setPointerCapture(e.pointerId); } catch (_) { } grab(); }); for (const t of ['pointerup', 'pointercancel', 'lostpointercapture']) all.addEventListener(t, () => { audio.start(); ungrab(); });
all.addEventListener('contextmenu', e => e.preventDefault()); all.addEventListener('click', e => { if (e.detail === 0 && performance.now() - kb > 400) { grab(); ungrab(); } }); // 读屏软件只会发 click
const typing = e => e.ctrlKey || e.metaKey || e.altKey, squeezeKey = e => (e.code === 'Space' && !['snd', 'new', 'go'].includes(document.activeElement.id)) || (e.key === 'Enter' && [all, canvas, document.body].includes(document.activeElement));
addEventListener('keydown', e => { if (typing(e) || gated()) return; if (squeezeKey(e)) { e.preventDefault(); kb = performance.now(); touchy = false; if (!e.repeat) grab(); } else if (e.repeat) return; else if (e.key === 'r' || e.key === 'R') renew(); else if (e.key === 'm' || e.key === 'M') $('snd').click(); });
addEventListener('keyup', e => { if (e.code === 'Space' || e.key === 'Enter') { if (squeezeIds.length) { kb = performance.now(); e.preventDefault(); } ungrab(); } });
const letGo = () => { queued = 0; letLoose(); for (const id of [...ptr.keys()]) drop(id); };
addEventListener('blur', letGo); addEventListener('pagehide', letGo);
document.addEventListener('visibilitychange', () => { if (document.hidden) letGo(); audio.pause(document.hidden); last = 0; dirty = true; if (!document.hidden && touchy && audio.on) setTimeout(() => { if (!document.hidden && !audio.running) gate('点一下继续'); }, 450); });
const button = (id, fn) => { const b = $(id); let pid = null, did = false; b.addEventListener('pointerdown', e => { if (!e.button) { pid = e.pointerId; did = false; } }); b.addEventListener('pointerup', e => { if (e.pointerId !== pid) return; pid = null; const r = b.getBoundingClientRect(); if (e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom) return; did = true; fn(); }); b.addEventListener('click', e => { if (e.detail && did) { did = false; return; } fn(); }); };
button('snd', () => { audio.start(); audio.on = !audio.on; $('snd').textContent = audio.on ? '声音开' : '声音关'; $('snd').setAttribute('aria-pressed', audio.on); if (audio.on) audio.whenRunning(() => audio.tap(1, 0)); });
// 换一只：旧的滑出去，新的滑进来。由画面循环推进，卡顿时也不会穿帮
function fresh() { sim.reset(); audio.reset(); clearCracks(); upload(); film.reset(); cr.forEach(c => c.on = 0); dirty = true; stage = 1; document.body.classList.remove('done'); say('按住，慢慢捏下去'); }
function renew() { if (swapping) return; audio.start(); letLoose(); for (const [id, s] of ptr) if (s.k === 'press') { sim.release(id); s.k = 'wait'; } audio.play('film', .3); if (calm) { fresh(); return landed(); } swapping = 'out'; slideTo = offX + 2; }
function landed() { swapping = ''; if (queued) { const q = queued; queued = 0; grab(); if (q > 1) ungrab(); } audio.play('film', .16); audio.play('pat', .3); audio.play('bell', .14, -1); buzz(8, 60); sw.v += 2.4; for (const [id, s] of ptr) if (s.k === 'wait') { const p = pick({ clientX: s.x, clientY: s.y }); if (p && Math.abs(p[0]) < 2.9 && Math.abs(p[1]) < 4) pressAt(id, s, p, -1e9); else s.k = 'orbit'; } }
button('new', renew);
document.addEventListener('click', e => { const b = e.detail && e.target.closest('button'); if (b) b.blur(); }); // 鼠标点过的按钮不留焦点，不然接着按空格会再点它一次
// 手机浏览器要先点一下才许出声：用载入页当开始按钮，保证第一声崩断一定听得到
const load = $('load'), go = $('go'), gated = () => load.isConnected && load.classList.contains('ready');
function gate(t) { if (!load.isConnected) document.body.append(load); go.textContent = t; go.hidden = false; load.classList.add('ready'); load.style.opacity = 1; load.style.pointerEvents = 'auto'; hint.hidden = true; }
function enter() { load.classList.remove('ready'); load.style.opacity = 0; load.style.pointerEvents = 'none'; hint.hidden = false; go.blur(); setTimeout(() => { if (!load.classList.contains('ready')) load.remove(); }, 650); }
load.addEventListener('click', () => { if (!gated()) return; enter(); audio.start(); audio.whenRunning(() => { audio.play('film', .22); audio.play('pat', .3, 0, 1, .03); audio.play('bell', .12, -1, 1, .05); }); poke(0, 0, .5); sw.v += 2; dirty = true; });

// ---------------------------------------------------------------- 循环
const mot = { x: 0, y: 0, z: 0, rx: 0, ry: 0, rz: 0, zoom: 0 }, vel = { x: 0, y: 0, z: 0, rx: 0, ry: 0, rz: 0, zoom: 0 }; let dirty = true, pctShown = -1, offX = 16, FULL = .38 /* 断到这个比例就算捏透 */, hitT = 0, fillT = 0;
const spring = (k, to, w, z, dt) => { for (let n = dt > .02 ? 2 : 1, h = dt / n; n--;) { vel[k] += ((to - mot[k]) * w * w - vel[k] * 2 * z * w) * h; mot[k] += vel[k] * h; } }; // 锁 30 帧时一步是 1/30 秒，硬的弹簧这么走会越弹越大，整只飞出画面，所以拆成两小步
// 崩断的一瞬：整袋往下一挫、朝手指那边一歪、镜头轻轻一顶，十分之一秒就收住
const lay = { x: 0, y: 0, z: 0 }; // 袋子被拖到哪里就停在哪里
function poke(x, y, I) { if (calm) return; const t = performance.now(), k = t - hitT < 110 ? .35 : 1; hitT = t; if (sim.fingers.size) return; vel.z -= 4.2 * I * k; vel.rx -= Math.max(-2, Math.min(2, y)) * .75 * I * k; vel.ry += Math.max(-2, Math.min(2, x)) * .95 * I * k; vel.rz += (Math.random() - .5) * .6 * I * k; } // 有手指按着的时候整只不动：硬壳不会一沉一弹
function upload() {
  const { disp } = sim;
  const Q = sim.pose; for (let p = 1; p < Q.top; p++) { const o = p * 4, i = p * 3, q = (PM + p) * 4, c = (PM * 2 + p) * 4; pose[o] = Q.p[i]; pose[o + 1] = Q.p[i + 1]; pose[o + 2] = Q.p[i + 2]; pose[o + 3] = Q.sink[p]; pose[q] = Q.q[o]; pose[q + 1] = Q.q[o + 1]; pose[q + 2] = Q.q[o + 2]; pose[q + 3] = Q.q[o + 3]; pose[c] = Q.r[i]; pose[c + 1] = Q.r[i + 1]; pose[c + 2] = Q.r[i + 2]; pose[c + 3] = Q.area[p]; }
  if (labSeen !== sim.labVer) { labSeen = sim.labVer; labF.set(sim.label); U_front(); tLab.needsUpdate = tCell.needsUpdate = true; }
  if (wideSeen !== sim.wideVer) { wideSeen = sim.wideVer; for (let i = 0, a = sim.wide, b = sim.crush; i < a.length; i++) { wid8[i * 4] = Math.min(255, a[i] * 637.5); wid8[i * 4 + 1] = b[i] * 255; } tWide.needsUpdate = true; }
  drawTop(); for (let n = 0, m = 0; n < lat.length; n += 4, m += 3) { latF[n] = disp[m]; latF[n + 1] = disp[m + 1]; latF[n + 2] = disp[m + 2]; } halves(latF, lat);
  tPose.needsUpdate = tLat.needsUpdate = true; if (LITE) flat(latM, latRT);
}
function resize() { const bb = canvas.getBoundingClientRect(), w = Math.max(1, Math.round(bb.width)), h = Math.max(1, Math.round(bb.height)), a = w / h; if (box.w > 1 && Math.abs(w - box.w) > 40) letGo(); box.x = bb.left; box.y = bb.top; box.w = w; box.h = h; gl.setSize(w, h, false); cam.aspect = a; const T = Math.tan(cam.fov * Math.PI / 360), pad = h <= 480 && a > 1 ? .02 : Math.min(.2, 120 / h); // 手机横过来时按钮挪到右侧，整个高度留给袋子
  cam.userData.d = Math.max(10.0 / (2 * T * (1 - pad)), 7.5 / (2 * T * a)); cam.userData.x = a < .8 ? -.45 : -.15; cam.userData.y = .72 - 10 * pad * .42; cam.updateProjectionMatrix(); offX = T * cam.userData.d * a + 4.5; dirty = true; }
addEventListener('resize', resize); addEventListener('orientationchange', () => { letGo(); setTimeout(resize, 250); }); if (window.ResizeObserver) new ResizeObserver(() => { if (canvas.clientWidth !== box.w || canvas.clientHeight !== box.h) resize(); }).observe(canvas); resize(); canvas.addEventListener('webglcontextlost', e => e.preventDefault()); canvas.addEventListener('webglcontextrestored', () => { dirty = true; idle = 0; });
function tick(dt) {
  clock += dt; if (todo.length) { const q = todo; todo = []; for (const e of q) e[0] <= clock ? e[1]() : todo.push(e); } if (squeezeEnd && clock >= squeezeEnd) letLoose();
  const ev = sim.step(dt), hit = audio.frame(ev, dt, sim.fingers); // hit：这一步最响的一颗，震动跟着它走，听到多重就震多重
  if (ev.breaks.length) { dirty = true; for (const b of ev.breaks) if (Math.random() < .5) spawn(b); U.uCr.value = Math.min(1, U.uCr.value + ev.breaks.length * .02); if (!(ev.snap > .3)) { if (ev.breaks.length > 11) poke(ev.breaks[0].x, ev.breaks[0].y, .16); } sw.v += (Math.random() - .5) * Math.min(1.2, ev.breaks.length * .08); }
  if (ev.snap > .3) { let y = 0; for (const f of sim.fingers.values()) if (Math.abs(f.x - ev.sx) < .02) y = f.y; poke(ev.sx || 0, y, ev.snap); buzz(ev.snap > .6 ? [26, 30, 9] : 15, 110); } else if (hit > .3) buzz(Math.round(4 + 12 * hit), 55);
  for (const f of sim.fingers.values()) { if (f.open && !f.full && !f.pk) { f.pk = 1; poke(f.x, f.y, .22); } if (f.full && f.on && !f.up && f.t >= .145 && f.depth > .1 && stage < 2) { stage = 2; say(''); } } // 真的捏下去了，提示才收起来；轻点不算
  if (stage === 2 && sim.progress >= FULL * .5) { stage = 3; say('大片都碎开了，接着揉，越揉越细'); }
  if (stage === 3 && (fillT -= dt) < 0) { fillT = .4; if (sim.progress >= FULL * .995 && sim.fill() > .9) { stage = 4; document.body.classList.add('done'); say('揉透了，再来一只新的吧'); } }
  const j = U.uJ.value; if (sim.fingers.size) { j.x += dt * ev.squish * .4; j.y += dt * ev.squish * .27; } U.uCr.value *= Math.exp(-dt * 1.8);
  sw.v += (-sw.a * 60 - sw.v * 3.2) * dt; sw.a += sw.v * dt; if (calm) sw.a = 0; swing.rotation.set(0, 0, sw.a * .10); swing.position.set(...edgeAt(piv[0], piv[1]), 0);
  // 拖着走时袋子在桌上跟着挪、跟着转一点，松手就停在那里
  let tx = 0, ty = 0, ox = 0, oy = 0, oz = 0, held = 0; for (const f of sim.fingers.values()) { tx += f.x * f.p; ty += f.y * f.p; if (f.sx === undefined) { f.sx = f.x; f.sy = f.y; } const dx = f.x - f.sx, dy = f.y - f.sy, q = [dx * .15, dy * .15, (f.sx * dy - f.sy * dx) * .016]; if (f.up) { if (!f.lay) { f.lay = 1; lay.x += q[0]; lay.y += q[1]; lay.z += q[2]; } continue; } held = 1; ox += q[0]; oy += q[1]; oz += q[2]; } if (held) { const e = Math.exp(-dt * .5); lay.x *= e; lay.y *= e; lay.z *= e; } ox += lay.x; oy += lay.y; oz += lay.z;
  const lim = (v, m) => m * Math.tanh(v / m), W = 15, bvx = vel.x; spring('x', lim(ox, .5), W, 1, dt); spring('y', lim(oy, .5), W, 1, dt); spring('rz', lim(oz, .07), W, 1, dt); spring('rx', 0, 22, 1, dt); spring('ry', 0, 22, 1, dt); spring('z', 0, 26, 1, dt); spring('zoom', 0, 20, 1, dt); if (!calm) sw.v -= (vel.x - bvx) * 1.4;
  slide += (slideTo - slide) * (1 - Math.exp(-dt * 9)); if (swapping === 'out' && slide > offX) { fresh(); lay.x = lay.y = lay.z = 0; slide = -offX; slideTo = 0; swapping = 'in'; } else if (swapping === 'in' && slide > -.18) landed();
  toy.position.set(slide + mot.x, mot.y, mot.z); toy.rotation.set(mot.rx, mot.ry, mot.rz);
  const o = 1 - Math.exp(-dt * 9); orb.x += (orb.tx - orb.x) * o; orb.y += (orb.ty - orb.y) * o; film.stamp(dt > .02 ? 2 : 1); if (!LITE) { crumbs(); drawCracks(); }
}
function draw(turn = 0) { // turn：1 这一帧只更新影子，2 只更新壳的覆盖图，3 都不更新，0 两样都更新
  const d = cam.userData.d * (1 - mot.zoom), y = cam.userData.y, a = -orb.x, b = -.10 + orb.y; cam.position.set(Math.sin(a) * Math.cos(b) * d + cam.userData.x, y + Math.sin(b) * d, Math.cos(a) * Math.cos(b) * d); cam.lookAt(cam.userData.x, y, 0); if (LITE) { crumbs(); drawCracks(); } upload(); if (turn === 0 || turn === 2) drawCover(); gl.shadowMap.needsUpdate = turn < 2; film.update(sim.busy || ptr.size || U.uCr.value > .01); gl.render(scene, cam);
  const p = Math.min(100, Math.round(sim.progress / FULL * 100)); if (p !== pctShown) { pctShown = p; $('pct').textContent = p >= 100 ? '捏透了 100%' : `已捏碎 ${p}%`; }
}
// 清晰度：平时用屏幕的最高密度。连续跟不上时，只在动的时候降到 3/4（不低于 1 倍），一停手就回到最清楚。降了也没变快，就不再降
const sharp = () => Math.min(devicePixelRatio || 1, SHARP), Q = { low: false, lock: false, ms: 16, was: 0, n: 0, odd: 0 };
function setDpr(v) { if (Math.abs(v - dpr) < .01) return; dpr = v; gl.setPixelRatio(v); fat.value = .009 / v; resize(); }
function softer(dt, moving) {
  Q.ms += (dt * 1000 - Q.ms) * .05; if (slow > .6 && !Q.low && !Q.lock) { Q.low = true; Q.was = Q.ms; Q.n = 0; slow = 0; }
  if (Q.low && moving && ++Q.n === 90 && Q.ms > Q.was * .9 && !Q.lock) { Q.lock = true; Q.low = false; }
  setDpr(Q.low && moving ? Math.max(1, sharp() * .75) : idle > 40 || !Q.low ? sharp() : dpr); // 真的停下来了再换回最清楚：换一次要重建画布，抬一下手就换来换去反而卡
}
// 轻装时的清晰度分四档。载入时先画两帧量一量这台手机，挑好开始的一档；捏的时候还是不够快就再往下降，只降不升。降到底还不行，就锁 30 帧
const LV = [1.5, 1.25, 1, .85], G = { lv: 0, from: 0, n: 0, was: 0, end: false }, dprAt = l => Math.min(devicePixelRatio || 1, LV[l]);
function lower() { const was = dprAt(G.lv); while (G.lv < 3 && dprAt(G.lv) === was) G.lv++; if (dprAt(G.lv) === was) G.end = true; G.was = Q.ms; G.n = 0; }
function govern(dt, moving) {
  if (moving) setDpr(dprAt(G.lv)); else if (idle > 45) setDpr(dprAt(0)); // 停着不动的时候画最清楚的一张
  if (!moving || performance.now() - t0 < 2500) { G.n = 0; return; }
  Q.ms += (Math.min(66, dt * 1000) - Q.ms) * .06; if (++G.n < 45 || half || Q.ms < 21) return;
  if (G.was && Q.ms > G.was * .92) { G.end = true; if (G.lv > G.from) G.lv--; } /* 降了清晰度也没变快：卡在别处（比如省电模式只给 30 帧），升回去，别白白糊了 */
  if (G.end) half = true; else lower();
}
function probe() { // 画两帧，等显卡真的画完，看要多久
  const c = gl.getContext(), px = new Uint8Array(4), go = () => { const t = performance.now(); draw(); c.readPixels(0, 0, 1, 1, c.RGBA, c.UNSIGNED_BYTE, px); return performance.now() - t; }; go(); const ms = window.__ms ?? Math.min(go(), go());
  for (const lim of [14, 21, 30]) if (ms > lim && !G.end) lower(); if (ms > 45) half = true; G.was = 0; G.from = G.lv; setDpr(dprAt(G.lv));
}
const t0 = performance.now(); let last = 0, acc = 0, slow = 0, idle = 0, manual = false, cost = 4, half = false; // half：这台手机跟不上每秒 60 帧，稳稳地走 30 帧，物理也改成 1/30 秒一步，手感不变，省一半
// 物理永远按真实时间走 1/60 秒一步；画面慢了先降清晰度，手感不变。只有物理本身算不过来才用精简模式
function loop(t) {
  if (manual) return; requestAnimationFrame(loop); const dt = last ? Math.min(.066, Math.max(0, (t - last) / 1000)) : .0167; last = t; acc += dt; if (LITE && cost > 7) half = true; const S = half ? 1 / 30 : 1 / 60, cap = half ? 2 : cost < 11 ? 4 : cost < 20 ? 2 : 1; let n = 0;
  if (acc > S - .002) { const q = performance.now(); while (acc > S - .002 && n < cap) { tick(S); acc -= S; n++; } if (sim.fingers.size) cost += ((performance.now() - q) / n - cost) * .06; if (n === cap) acc = Math.min(acc, S); }
  const moving = sim.busy || ptr.size || dirty || swapping || squeezeIds.length || Math.abs(sw.v) > .01 || Math.abs(slide - slideTo) > .001 || Math.abs(orb.x - orb.tx) + Math.abs(orb.y - orb.ty) > .0005 || Math.abs(vel.x) + Math.abs(vel.y) + Math.abs(vel.z) + Math.abs(vel.rx) + Math.abs(vel.ry) + Math.abs(vel.rz) > .002 || U.uCr.value > .01; idle = moving ? 0 : idle + 1;
  if (idle < 60 && (n || dirty)) { // 高刷屏上物理没动就不重画，省电
    slow = slow * .95 + (dt > .026 ? .05 : 0); if (performance.now() - t0 < 2500 || document.hidden) slow = 0; LITE ? govern(dt, moving) : softer(dt, moving);
    dirty = false; draw(!moving ? 0 : LITE ? (half ? [1, 2, 3, 2] : [1, 3, 2, 3])[Q.odd = Q.odd + 1 & 3] : 1 + (Q.odd ^= 1)); if (LITE && idle > 45) idle = 60; /* 最清楚的那张画一次就够 */ } // 在动的时候影子和覆盖图轮流更新，差一帧看不出来；一停手两样都补齐
}
upload(); if (LITE) bakeRest(); film.reset(); draw(); if (LITE) probe(); bar.style.width = '100%'; await audio.loaded; audio.prime(); if (navigator.userActivation && navigator.userActivation.hasBeenActive) audio.start(); if (matchMedia('(any-pointer: coarse)').matches && !audio.running) await new Promise(r => setTimeout(r, 250)); if (matchMedia('(any-pointer: coarse)').matches && !audio.running && audio.ctx) gate('点一下，开始捏'); else enter(); requestAnimationFrame(loop);
toy.add(backM); window.__toy = { THREE, gl, film, pre: () => { upload(); film.update(true); }, up: () => upload(), toy, cam, sim, tick, draw, upload, audio, U, orb, stop() { manual = true; }, grab, ungrab: letLoose, renew, cover: drawCover, pigment: () => pig[0], mot, get cost() { return cost; }, get dpr() { return dpr; }, get half() { return half; }, set half(v) { half = v; }, level: G, pick(l) { G.lv = l; setDpr(dprAt(l)); }, get stage() { return stage; }, ptr, dead: () => { idle = 0; } };
