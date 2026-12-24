// 透明袋：有自己硬度的一张厚膜，四周缝死、里面有点空气。平时松松地罩着；软泥被挤出来顶到膜上以后就粘住，和膜一起起皱。
import * as THREE from 'three';
import { TOY, W, V1 } from './toy.js';
export const X0 = -3.15, Y0 = -4.2, WX = 6.2, WY = 8.45; // 薄膜贴图覆盖的范围
const TX0 = -3.2, TY0 = -4.4, TWX = 6.3, TWY = 8.8;       // tTop 覆盖的范围：x -3.2..3.1, y -4.4..4.4
const F = v => Number(v).toFixed(5), SEAM = -.42, LITE = !!window.__lite; // 轻装画法，见 card/lite.js
const VS = 'varying vec2 u; void main(){ u=uv; gl_Position=vec4(position.xy,0.,1.); }';
export const TOP = `uniform sampler2D tTop; vec4 topS(vec2 xy){ return textureLod(tTop,(xy-vec2(${F(TX0)},${F(TY0)}))/vec2(${F(TWX)},${F(TWY)}),0.); }\n`;
// 薄膜和软泥共用的一张图：RG=总坡度 B=粘住的程度 A=凹凸（褶谷为负）
export const SKIN = `uniform sampler2D tSkin; vec4 skinS(vec2 xy){ return texture2D(tSkin,(xy-vec2(${F(X0)},${F(Y0)}))/vec2(${F(WX)},${F(WY)})); }\n`;

// 按下去时整只袋子朝手指收一点，封边起一点波。膜、缝线和里面的东西用同一个变形，所以里外关系不变，不会因此越过缝线
export const uE = { value: Array.from({ length: 6 }, () => new THREE.Vector4()) };
export const EDGE = `uniform vec4 uE[6]; vec3 warpE(vec3 p,float k){ vec3 o=p; for(int i=0;i<6;i++){ if(uE[i].z<=0.) continue; vec2 d=uE[i].xy-p.xy; float g=exp(-dot(d,d)/2.6); o.xy+=d*uE[i].z*g; o.z+=k*uE[i].z*g*.75*(sin(p.x*7.3+p.y*8.9+float(i)*2.)+.6*sin(p.x*13.1-p.y*11.7)); } return o; }\n`;
// 奶油色和黄色怎么混：静止位置算出来的花纹；揉过的泥用算好并抹匀的那张图，交界是顺滑的一道渐变，没有毛边
export const RESTMIX = `vec3 e=vec3(dot(q.xy,vec2(1.35,.62))+.7*n3(q*.9+5.),dot(q.xy,vec2(-.26,.56)),q.z); float p1=n3(e*1.7+40.),v=.5+(n3(e*2.1+3.+1.1*n3(q*1.2+9.))-.5)*1.7+(n3(e*5.46+17.)-.5)*.35+.62*(n3(vec3(q.x*2.9+q.y*1.2,q.y*1.6-q.x*.6,4.))-.5),c0=.52+(p1-.5)*.30,g=smoothstep(c0-.18,c0+.18,v)*.9; gl_FragColor=vec4(g,smoothstep(.54,.80,p1)*.75*smoothstep(.12,.5,g),0.,0.);`;
const atMix = `(xy-vec2(${F(TX0)},${F(TY0)}))/vec2(${F(TWX)},${F(TWY)})`;
export const MIX = LITE ? `uniform sampler2D tMix,tRm; vec4 clayM(vec3 r,vec2 xy,float kn){ vec4 b=textureLod(tMix,${atMix},0.); return kn>=.6?b:mix(textureLod(tRm,(r.xy+vec2(3.15,4.2))/vec2(6.2,8.45),0.),b,smoothstep(.15,.6,kn)); }\n` : `uniform sampler2D tMix; float clayN(vec3 r){ return n3(r*1.25+3.+1.2*n3(r*1.7+9.))*.88+n3(r*5.)*.12; }
// x：0 象牙白 1 金黄；y：桃橙。没揉过的泥是大片的浓淡，揉过的是大理石纹
vec4 clayM(vec3 r,vec2 xy,float kn){ vec4 a=vec4(0.),b=texture2D(tMix,(xy-vec2(${F(TX0)},${F(TY0)}))/vec2(${F(TWX)},${F(TWY)})); if(kn>=.6) return b;  vec3 e=vec3(dot(r.xy,vec2(1.35,.62))+.7*n3(r*.9+5.),dot(r.xy,vec2(-.26,.56)),r.z); float p1=n3(e*1.7+40.),v=.5+(n3(e*2.1+3.+1.1*n3(r*1.2+9.))-.5)*1.7+(n3(e*5.46+17.)-.5)*.35+.62*(n3(vec3(r.x*2.9+r.y*1.2,r.y*1.6-r.x*.6,4.))-.5),c0=.52+(p1-.5)*.30,g=smoothstep(c0-.18,c0+.18,v)*.9; a=vec4(g,smoothstep(.54,.80,p1)*.75*smoothstep(.12,.5,g),0.,0.); return mix(a,b,smoothstep(.15,.6,kn)); }\n`;
export const edgeAt = (x, y) => { let X = x, Y = y; for (const e of uE.value) { const a = e.x - x, b = e.y - y, g = e.z * Math.exp(-(a * a + b * b) / 2.6); X += a * g; Y += b * g; } return [X, Y]; };

export function createFilm({ gl, toy, sim, M, tF1, tF2, U, mobile, NOISE, lite }) {
  const NX = 160, NY = 218, FW = lite ? 384 : mobile ? 576 : 768, FH = Math.round(FW * WY / WX), flt = gl.extensions.has('EXT_color_buffer_float');
  const BG = M.bag_; // 高 宽 x0 y0 格距
  const rt = (w, h, o = {}) => new THREE.WebGLRenderTarget(w, h, { type: THREE.HalfFloatType, format: THREE.RGBAFormat, depthBuffer: false, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter, ...o });
  const cam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1), quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2)), qs = new THREE.Scene(); qs.add(quad); quad.frustumCulled = false;
  const pass = (uniforms, fragmentShader, o = {}) => new THREE.ShaderMaterial({ uniforms, vertexShader: VS, fragmentShader, depthTest: false, depthWrite: false, blending: THREE.NoBlending, ...o });
  function run(mat, target) { quad.material = mat; const ac = gl.autoClear; gl.autoClear = false; gl.setRenderTarget(target); gl.render(qs, cam); gl.setRenderTarget(null); gl.autoClear = ac; }

  // ---- 1. 软泥顶面的高度：优先用物理那边给的 tTop，没有就自己从上往下画一张
  let topRT = null, topScene = null, wetRT = null; const own = !U.tTop;
  if (own) { topRT = rt(128, 176, { depthBuffer: true }); wetRT = [rt(128, 176), rt(128, 176)]; topScene = new THREE.Scene(); U.tTop = { value: wetRT[0].texture }; }
  const uW = { tA: { value: null }, tH: { value: null }, uF: { value: Array.from({ length: 8 }, () => new THREE.Vector4()) }, uN: { value: 0 } };
  const wetM = own && pass(uW, `varying vec2 u; uniform sampler2D tA,tH; uniform vec4 uF[8]; uniform int uN; void main(){ vec4 h=texture2D(tH,u); float g=0.; for(int i=-1;i<2;i++) for(int j=-1;j<2;j++) g+=texture2D(tH,u+vec2(float(i),float(j))*vec2(.012,.0088)).g/9.; float a=texture2D(tA,u).a,b=0.; vec2 p=vec2(${F(TX0)},${F(TY0)})+u*vec2(${F(TWX)},${F(TWY)});
    for(int i=0;i<8;i++){ if(i>=uN) break; float r=length(p-uF[i].xy)/uF[i].w; b=max(b,(1.-smoothstep(.55,1.1,r))*min(1.,uF[i].z*3.)); a=max(a,(1.-smoothstep(.7,1.75,r))*min(1.,uF[i].z*2.4)); }
    gl_FragColor=vec4(h.r,g,b,a); }`);
  function ownTop() {
    if (!topScene.children.length) toy.traverse(m => { if (!m.userData.clay) return; const { head, xf } = m.material.userData.clay; const k = new THREE.Mesh(m.geometry, new THREE.ShaderMaterial({ uniforms: U, vertexShader: head + `varying float vZ; void main(){ vec3 P,N; ${xf}(P,N); vZ=P.z; gl_Position=vec4((P.xy-vec2(${F(TX0 + TWX / 2)},${F(TY0 + TWY / 2)}))/vec2(${F(TWX / 2)},${F(TWY / 2)}),-P.z*.3,1.); }`, fragmentShader: 'varying float vZ; void main(){ gl_FragColor=vec4(vZ,1.,0.,1.); }', side: THREE.DoubleSide })); k.frustumCulled = false; topScene.add(k); });
    const c = gl.getClearColor(new THREE.Color()), a = gl.getClearAlpha(); gl.setRenderTarget(topRT); gl.setClearColor(0x000000, 0); gl.clear(); gl.render(topScene, cam); gl.setRenderTarget(null); gl.setClearColor(c, a);
    uW.tA.value = wetRT[0].texture; uW.tH.value = topRT.texture; run(wetM, wetRT[1]); wetRT.reverse(); U.tTop.value = wetRT[0].texture;
  }
  // 静止时外壳顶面（扣子、蝴蝶结、帽檐都比软泥高）
  const rest = new Float32Array(120 * 176); for (let i = 0; i < rest.length; i++) rest[i] = Math.max(M.top[i] / 8000, -.6); const tRest = new THREE.DataTexture(Uint16Array.from(rest, THREE.DataUtils.toHalfFloat), 120, 176, THREE.RedFormat, THREE.HalfFloatType); tRest.minFilter = tRest.magFilter = THREE.LinearFilter; tRest.needsUpdate = true;

  // 膜有厚度，跟不进软泥高度图里一格一格的小起伏：先按膜的硬度抹平再压上去
  const topB = rt(NX, NY), topBM = pass({ tTop: U.tTop, tBag: U.tBag, tCov: U.tCov }, TOP + `varying vec2 u; uniform sampler2D tBag,tCov; void main(){ vec2 xy=vec2(${F(X0)},${F(Y0)})+u*vec2(${F(WX)},${F(WY)}); vec4 c=topS(xy); float h=0.,w=1e-4,cv=0.,cw=0.; ${lite ? 'for(int i=-2;i<3;i++) for(int j=-2;j<3;j++){ vec4 t=topS(xy+vec2(float(i),float(j))*.081); float k=exp(-float(i*i+j*j)*.39)*(t.g+1e-4); h+=t.r*k; w+=k; } for(int i=-1;i<2;i++) for(int j=-1;j<2;j++){ vec2 q=xy+vec2(float(i),float(j))*.28; float kc=exp(-float(i*i+j*j)*.60)*' : 'for(int i=-3;i<4;i++) for(int j=-3;j<4;j++){ vec4 t=topS(xy+vec2(float(i),float(j))*.058); float k=exp(-float(i*i+j*j)*.20)*(t.g+1e-4); h+=t.r*k; w+=k; } for(int i=-2;i<3;i++) for(int j=-2;j<3;j++){ vec2 q=xy+vec2(float(i),float(j))*.17; float kc=exp(-float(i*i+j*j)*.22)*'}(topS(q).g+.02); cv+=kc*textureLod(tCov,(q+vec2(3.15,4.2))/vec2(6.2,8.45),3.).g; cw+=kc; } float bare=(1.-smoothstep(.06,.36,cv/cw))*smoothstep(.3,.8,c.g)*smoothstep(${lite ? '1.5,2.8' : '4.,7.5'},cw); /* 壳没了、泥露出来的地方：膜落到泥上粘住 */ float iq=max(0.,textureLod(tBag,((xy-vec2(${F(BG[2])},${F(BG[3])}))/${F(BG[4])}+.5)/vec2(${F(BG[1])},${F(BG[0])}),0.).r),cp=${F(SEAM)}+.02+iq*(1.2+3.*iq); gl_FragColor=vec4(min(cp,mix(c.r,h/w,step(.02,c.g))),max(smoothstep(.02,.08,c.g),smoothstep(.1,.4,c.b)),c.b,max(c.a,.62*bare)); }`); // 指坑底下泥被压得很薄（G 只有 0.1 左右），但膜照样被手指按在上面

  // ---- 2. 膜的形状：张力 + 一点气压，压在软泥上；被揉过的地方粘住不再弹起来
  const nz = { type: flt ? THREE.FloatType : THREE.HalfFloatType, minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter }, mem = [rt(NX, NY, nz), rt(NX, NY, nz)];
  const uM = { tM: { value: null }, tB: { value: topB.texture }, tRest: { value: tRest }, tF2: { value: tF2 }, uS: { value: 1 }, uP: { value: 1 }, uW: { value: 0 }, uInit: { value: 0 }, tBag: U.tBag, uF: { value: Array.from({ length: 8 }, () => new THREE.Vector4()) }, uN: { value: 0 }, uR: { value: .2 }, uUp: { value: 9 }, uPh: { value: 0 } };
  const memM = pass(uM, `varying vec2 u; uniform sampler2D tM,tB,tRest,tF2,tBag; uniform float uS,uP,uW,uInit,uR,uUp,uPh; uniform vec4 uF[8]; uniform int uN; float inset(vec2 p){ return textureLod(tBag,((p-vec2(${F(BG[2])},${F(BG[3])}))/${F(BG[4])}+.5)/vec2(${F(BG[1])},${F(BG[0])}),0.).r; }
    void main(){ ivec2 c=ivec2(gl_FragCoord.xy),m=ivec2(${NX - 1},${NY - 1}); int s=int(uS); vec2 xy=vec2(${F(X0)},${F(Y0)})+u*vec2(${F(WX)},${F(WY)}); float ins=textureLod(tF2,u,0.).b,seam=${F(SEAM)}+.03*sin(xy.x*2.3+1.)*cos(xy.y*1.9);
      if(uInit>.5){ gl_FragColor=vec4(seam,0.,0.,0.); return; } vec4 a=texelFetch(tM,c,0); if(ins<.45||length(xy-vec2(${F(TOY.eye[0])},${F(TOY.eye[1])}))<${F(TOY.eye[2])}){ gl_FragColor=vec4(seam,0.,0.,0.); return; }
      vec4 t=texelFetch(tB,c,0); float shell=max(0.,textureLod(tRest,(xy+vec2(3.025,4.425))/vec2(6.,8.8),0.).r-.70*step(9.,1.)-t.r); float over=clamp(shell,0.,.34)*(1.-t.a)*step(.5,t.g); float H=mix(-.55,t.r+.045+over,smoothstep(.2,.8,t.g)),iq=max(0.,inset(xy)),cap=${F(SEAM)}+.045+iq*(1.2+3.*iq); H=min(H,max(cap,t.r+.03));
      vec4 nb=.25*(texelFetch(tM,clamp(c+ivec2(s,0),ivec2(0),m),0)+texelFetch(tM,clamp(c-ivec2(s,0),ivec2(0),m),0)+texelFetch(tM,clamp(c+ivec2(0,s),ivec2(0),m),0)+texelFetch(tM,clamp(c-ivec2(0,s),ivec2(0),m),0)); float av=nb.r,push=max(a.a*.985,nb.a*.992)*uPh;
      float go=step(1.,uUp); for(int i=0;i<8;i++){ if(i>=uN) break; vec2 d=xy-uF[i].xy; go=max(go,1.-smoothstep(.9,3.3,length(d)/uF[i].w*(1.+.22*sin(d.x*2.3+uF[i].y*3.)*cos(d.y*1.9-uF[i].x*2.)))); } /* 只有手指旁边、和泥正往上顶的地方，膜会动 */ go=max(go,push); float z=mix(a.r,av+uP*uS*uS*.00055*clamp(1.-(a.r-max(H,-.42))/.62,0.,1.),.92*go); z=min(z,a.r+uUp+.03*push); if(H>z+.001&&uUp<1.) push=1.; /* 软塑料压下去就留在那儿：不自己鼓回来，松手后也不再动 */ float stick=max(a.g*.96,smoothstep(.12,.7,t.b)); z=mix(z,min(z,H+.004),stick*smoothstep(.2,.8,t.g)); for(int i=0;i<8;i++){ if(i>=uN) break; vec2 d=xy-uF[i].xy; float r=uF[i].w,q=r*r-dot(d,d)*.97; if(q>0.) z=min(z,uF[i].z+(r-sqrt(q))*1.15); } // 手指直接压在膜上：底下是空的、是没破的壳，膜也一样陷下去、绷紧
      z=min(max(z,H),min(1.26,max(cap,H)));
      float w=a.g; if(uW>.5){ float gap=z-H,near=(1.-smoothstep(.02,.16,gap))*smoothstep(.25,.9,t.g); w=max(w,near*max(smoothstep(.10,.75,t.a),smoothstep(.10,.45,t.b))); w=max(w*smoothstep(.02,.4,t.g),0.); w=max(near*max(smoothstep(.10,.75,t.a),smoothstep(.10,.45,t.b)),a.g*near*smoothstep(.008,.03,t.a)); /* 粘在露出来的泥上就不松开，坑在膜也在 */ w=mix(a.g,w,w>a.g?uR:uR*.2); }
      gl_FragColor=vec4(z,w,H,push); }`);
  const slope = rt(NX, NY), slopeM = pass({ tM: uM.tM }, `varying vec2 u; uniform sampler2D tM; void main(){ ivec2 c=ivec2(gl_FragCoord.xy),m=ivec2(${NX - 1},${NY - 1}); vec2 g=vec2(0.); float w=0.; for(int i=-1;i<2;i++) for(int j=-1;j<2;j++){ vec4 t=texelFetch(tM,clamp(c+ivec2(i,j),ivec2(0),m),0); float a=i==0?2.:1.,b=j==0?2.:1.; g+=vec2(float(i)*b,float(j)*a)*t.r; w+=a*b*t.g/16.; } gl_FragColor=vec4(g/8./vec2(${F(WX / NX)},${F(WY / NY)}),w,texelFetch(tM,c,0).r); }`);

  // ---- 3. 手指压出来的褶：袋子是厚一点的软塑料，手指旁边只出一两道短而宽、圆钝的软褶，不放射、不成排
  const fold = rt(FW, FH), uF = { uF: { value: Array.from({ length: 8 }, () => new THREE.Vector4()) }, uS: { value: new Float32Array(8) }, uA: { value: new Float32Array(8) }, uN: { value: 0 }, uT: { value: new THREE.Vector4() }, uTa: { value: 0 }, uSc: { value: 1 } };
  const foldM = pass(uF, `varying vec2 u; uniform vec4 uF[8]; uniform float uS[8],uA[8]; uniform int uN; uniform vec4 uT; uniform float uTa,uSc;
    vec3 h3(float n){ return fract(sin(vec3(n,n+1.7,n+4.1))*vec3(43758.55,22578.15,19642.35)); }
    float soft(vec2 d,float an,float r,vec3 z){ vec2 e=vec2(cos(an),sin(an)); float t=dot(d,e),L=r*(1.6+1.2*z.x),g=(t-r*.50)/L; if(g<=0.||g>=1.) return 0.; float w=.085+.050*t+.035*z.y,o=(dot(d,vec2(-e.y,e.x))-(z.z-.5)*.55*t*t)/w,b=abs(o)-1.9; return w*.24*(.40*exp(-b*b)-exp(-o*o))*smoothstep(0.,.35,g)*(1.-g)*(1.-g*.5); }
    void main(){ vec2 p=vec2(${F(X0)},${F(Y0)})+u*vec2(${F(WX)},${F(WY)}); float A=0.,H=0.;
      for(int i=0;i<8;i++){ if(i>=uN) break; vec2 d=p-uF[i].xy; float l=length(d),r=uF[i].w; if(l>3.1) continue; vec3 z=h3(uS[i]*3.17+1.3); float h;
        if(uSc>1.1) h=soft(d,atan(-uF[i].y,-uF[i].x)+(z.x-.5)*1.1,.95,z)*1.5; else { h=soft(d,uA[i]+(z.x-.5)*.9,r,z); if(z.y>.4) h+=soft(d,uA[i]+2.2+1.3*z.z,r,z.zxy)*.8; }
        float w=uF[i].z*exp(-pow(max(l/r-.8,0.)/2.4,2.))*(1.-smoothstep(2.2,3.05,l)); H=mix(H,h,w); A=A+w-A*w; }
      if(uTa>.001){ vec2 q=uT.zw-uT.xy; float L=length(q); q/=L; vec2 d=p-uT.xy; float t=dot(d,q)/L,o=dot(d,vec2(-q.y,q.x)),sp=.14+1.0*max(0.,t*(1.-t)),env=smoothstep(-.05,.16,t)*(1.-smoothstep(.84,1.05,t)),h=0.; if(env>0.){ for(int k=0;k<2;k++){ vec3 z=h3(float(k)*3.7+2.+uS[0]); float tc=.5+(z.z-.5)*.5,ln=.22+.26*z.y,c=(float(k)-.5+(z.x-.5)*.7)*.85*sp+(z.x-.5)*.5*(t-tc)*(t-tc)*L,w=.075+.05*z.x,q=(o-c)/w; h-=w*.26*exp(-q*q)*(1.-smoothstep(ln*.25,ln,abs(t-tc))); } } float w=uTa*env*exp(-o*o/(sp*sp*1.6)); H=mix(H,h,w); A=A+w-A*w; }
      gl_FragColor=vec4(H,0.,0.,A); }`, { transparent: true, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor });

  // 静止的样子：四道宽而浅的起伏，靠近角和缝线，不横过身体。只在换一只的时候算一次
  const restS = rt(256, 349), restM = pass({ tRest: { value: tRest }, uR4: { value: new THREE.Vector4() } }, `varying vec2 u; uniform sampler2D tRest; uniform vec4 uR4;
    float und(vec2 p,vec2 a,vec2 e,float L,float w,float c){ e=normalize(e); vec2 d=p-a; float t=dot(d,e),g=t/L; if(g<=0.||g>=1.) return 0.; float o=(dot(d,vec2(-e.y,e.x))-c*t*t)/(w*(.8+.5*g)); return w*.62*exp(-o*o)*smoothstep(0.,.4,g)*(1.-smoothstep(.45,1.,g)); }
    ${TOY.rest || 'float restX(vec2 p){ return 0.; }'}
    float H(vec2 p){ float ex=restX(p); p/=vec2(${V1(TOY.bag[0])},${V1(TOY.bag[1])}); return ex+und(p,vec2(2.35+.2*uR4.x,3.75),vec2(-.50,-1.),2.0,.24,.10+.12*uR4.y)+und(p,vec2(-2.55,-3.45+.3*uR4.z),vec2(1.,.62),1.7,.22,-.14)-und(p,vec2(2.65,-3.0+.3*uR4.w),vec2(-1.,.35),1.4,.19,.16)+und(p,vec2(-2.35,2.1+.4*uR4.y),vec2(-.10,-1.),2.2,.21,.05+.08*uR4.x)*.8+und(p,vec2(2.35,1.9+.4*uR4.z),vec2(.05,-1.),1.9,.20,-.07)*.7; }
    void main(){ vec2 p=vec2(${F(X0)},${F(Y0)})+u*vec2(${F(WX)},${F(WY)}); const float e=.03; vec2 g=vec2(H(p+vec2(e,0.))-H(p-vec2(e,0.)),H(p+vec2(0.,e))-H(p-vec2(0.,e)))/(2.*e); float b=0.; for(int i=-2;i<3;i++) for(int j=-2;j<3;j++) b+=smoothstep(-.55,-.2,textureLod(tRest,(p+vec2(float(i),float(j))*.09+vec2(3.025,4.425))/vec2(6.,8.8),0.).r)/25.;
      g+=.055*vec2(cos(p.x*1.9+1.3*sin(p.y*1.1+6.*uR4.x)),cos(p.y*1.6+1.4*sin(p.x*1.2+6.*uR4.y))); gl_FragColor=vec4(g*(1.-.8*b),0.,1.); }`);
  // 膜粘住软泥以后自己的皱：从缝线往里走的三四道软褶，每换一只重新撒一次
  const crease = rt(FW, FH);
  function seedCrease() { const q = () => Math.random() - .5; restM.uniforms.uR4.value.set(q() * 2, q() * 2, q() * 2, q() * 2); run(restM, restS); [[-2.75, .3], [2.75, -.4], [2.4, 3.6], [-2.4, -3.7]].forEach(([x, y], i) => { uF.uF.value[i].set((x + q() * (i < 2 ? .3 : 1)) * TOY.bag[0], (y + q() * (i > 1 ? .4 : 3.2)) * TOY.bag[1], .95, 1.05); uF.uS.value[i] = 3.1 + i * 1.37 + q() * 1.2; }); uF.uN.value = 4; uF.uSc.value = 1.35; const c = gl.getClearColor(new THREE.Color()), a = gl.getClearAlpha(); gl.setClearColor(0x000000, 0); gl.setRenderTarget(crease); gl.clear(); gl.setRenderTarget(null); gl.setClearColor(c, a); run(foldM, crease); uF.uN.value = 0; uF.uSc.value = 1; }
  // 手指压出来的褶，在粘住软泥的地方会留下一半，手走了也还在，很慢才淡掉；没粘住的地方弹平
  const left = rt(FW, FH), uL = { tFold: { value: fold.texture }, tSl: { value: null }, uK: { value: 0 }, uQ: { value: 0 } };
  const leftM = pass(uL, `varying vec2 u; uniform sampler2D tFold,tSl; uniform float uK,uQ; void main(){ vec4 f=texture2D(tFold,u); float a=smoothstep(.2,.7,f.a)*smoothstep(.2,.75,texture2D(tSl,u).b)*uK; gl_FragColor=vec4(f.r*a,0.,0.,a+uQ*(1.-a)); }`, { transparent: true, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor });
  const uD = { uD: { value: 0 }, tSl: { value: null } }, fadeM = pass(uD, 'varying vec2 u; uniform sampler2D tSl; uniform float uD; void main(){ gl_FragColor=vec4(0.,0.,0.,uD*mix(1.,.45,texture2D(tSl,u).b)); }', { transparent: true, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor, blendSrcAlpha: THREE.ZeroFactor, blendDstAlpha: THREE.OneMinusSrcAlphaFactor }); // 手指拖走或松开以后，留在原地的旧褶慢慢平掉

  // ---- 4. 合成：形状 + 布料模拟的大褶 + 手指的褶 + 细皱
  const mix_ = rt(FW, FH), skin = rt(FW, FH); U.tSkin = { value: skin.texture };
  const uC = { tSl: { value: slope.texture }, tRs: { value: restS.texture }, tF2: { value: tF2 }, tFold: { value: fold.texture }, tCre: { value: crease.texture }, tLeft: { value: left.texture }, tTop: U.tTop, uJ: U.uJ, uCr: U.uCr };
  const mixM = pass(uC, TOP + `varying vec2 u; uniform sampler2D tSl,tRs,tF2,tFold,tCre,tLeft; uniform vec2 uJ; vec2 gr(sampler2D t,vec2 u,vec2 e){ return vec2(texture2D(t,u+vec2(e.x,0.)).r-texture2D(t,u-vec2(e.x,0.)).r,texture2D(t,u+vec2(0.,e.y)).r-texture2D(t,u-vec2(0.,e.y)).r)/(2.*vec2(${F(WX / FW)},${F(WY / FH)})); } uniform float uCr;
    // 膜的形状只有 160×218 格，用三次 B 样条放大，不留格子和直槽
    vec4 slB(vec2 u){ const vec2 N=vec2(${NX}.,${NY}.); vec2 g=u*N-.5,i=floor(g),f=g-i,f2=f*f,f3=f2*f,w0=(1.-3.*f+3.*f2-f3)/6.,w1=(4.-6.*f2+3.*f3)/6.,w3=f3/6.,g1=1.-w0-w1,g0=w0+w1,a=(i-1.+w1/g0+.5)/N,b=(i+1.+w3/g1+.5)/N; return g0.y*(g0.x*texture2D(tSl,a)+g1.x*texture2D(tSl,vec2(b.x,a.y)))+g1.y*(g0.x*texture2D(tSl,vec2(a.x,b.y))+g1.x*texture2D(tSl,b)); }
    void main(){ vec4 s=slB(u); vec4 b=texture2D(tF2,u); vec2 xy=vec2(${F(X0)},${F(Y0)})+u*vec2(${F(WX)},${F(WY)}); float k=topS(xy).a,w=s.b; const vec2 e=vec2(${F(1 / FW)},${F(1 / FH)});
      vec2 f=gr(tFold,u,e)+(gr(tCre,u,e)*.8+gr(tLeft,u,e)*.9)*w*(1.-.85*texture2D(tFold,u).a);
      float free=smoothstep(.44,.52,b.b); vec2 d=texture2D(tRs,u).rg;
      vec2 S=s.rg+d*(1.-.93*max(w,k))+f*free*mix(2.7,2.9,w); S/=sqrt(1.+dot(S,S)*mix(.30,.08,w)); gl_FragColor=vec4(S,w,k); }`);
  const skinM = pass({ tX: { value: mix_.texture } }, `varying vec2 u; uniform sampler2D tX; void main(){ const vec2 e=vec2(${F(1 / FW)},${F(1 / FH)}); vec4 c=texture2D(tX,u); float dv=(texture2D(tX,u+vec2(e.x*2.,0.)).r-texture2D(tX,u-vec2(e.x*2.,0.)).r)/(4.*${F(WX / FW)})+(texture2D(tX,u+vec2(0.,e.y*2.)).g-texture2D(tX,u-vec2(0.,e.y*2.)).g)/(4.*${F(WY / FH)}); dv*=-.05; gl_FragColor=vec4(c.rgb,dv/sqrt(1.+dv*dv*.7)); }`);

  // ---- 软泥的颜色：app.js 那边让一个连续的混合值跟着泥流走（tDye.b，顺着流抹开），这里只抹掉像素格
  const DW = lite ? 252 : 378, DH = lite ? 352 : 528, mixB = rt(DW, DH); U.tMix = { value: mixB.texture };
  // 大理石纹：混合值只往一个方向变（奶白→黄），不走来回，所以没有描边；边界一侧清楚、一侧化开，朝哪侧由位置定。细丝来自跟着泥走的原位置坐标，拉得太细就淡掉。搅到两分钟以上整体才往中间靠
  const mixM2 = pass({ tN3: U.tN3, tDye: U.tDye, tPig: U.tPig, uAge: U.uAge }, `varying vec2 u; uniform sampler2D tDye,tPig; uniform float uAge; vec4 M(vec2 p,float l){ return textureLod(tDye,p,l); }
    ${NOISE}
    void main(){ const vec2 S=vec2(6.3,8.8),R=vec2(${DW}.,${DH}.); vec2 x=vec2(-3.2,-4.4)+u*S,h=vec2(.03)/S,m=vec2(0.); float w=0.; for(int i=-1;i<2;i++) for(int j=-1;j<2;j++){ ${lite ? 'if(i*j!=0) continue; ' : ''}float k=exp(-float(i*i+j*j)*.5); m+=k*M(u+vec2(float(i),float(j))/R,0.).ba; w+=k; } m/=w;
    vec2 g2=vec2(M(u+vec2(h.x,0.),2.).b-M(u-vec2(h.x,0.),2.).b,M(u+vec2(0.,h.y),2.).b-M(u-vec2(0.,h.y),2.).b); float an=6.2832*n3(vec3(x*.45,9.)),so=smoothstep(-.5,.7,dot(g2,vec2(cos(an),sin(an)))/max(length(g2),.02));
    float mb=.2*(M(u,3.5).b+M(u+vec2(.07,0.)/S,3.).b+M(u-vec2(.07,0.)/S,3.).b+M(u+vec2(0.,.07)/S,3.).b+M(u-vec2(0.,.07)/S,3.).b);
    vec2 r=M(u,0.).rg,rx=M(u+vec2(1./R.x,0.),0.).rg-r,ry=M(u+vec2(0.,1./R.y),0.).rg-r; float gd=sqrt(dot(rx,rx)+dot(ry,ry)),f1=(n3(vec3(r.x*2.9+r.y*1.2,r.y*1.6-r.x*.6,4.))-.5)*(1.-smoothstep(.08,.22,gd)),f2=(n3(vec3(r.x*7.+r.y*2.4,r.y*3.-r.x,7.))-.5)*(1.-smoothstep(.03,.10,gd));
    float v=mix(m.x,mb,so*.7)+.62*f1+.40*f2,c0=.52+(m.y-.5)*.30,a=mix(.06,.30,so),g=smoothstep(c0-a,c0+a,v)*(.80+.20*smoothstep(.5,.95,mb)),o=smoothstep(.54,.80,m.y)*.75*smoothstep(.12,.5,g); vec4 P=vec4(0.); w=0.; for(int i=-1;i<2;i++) for(int j=-1;j<2;j++){ ${lite ? 'if(i*j!=0) continue; ' : ''}float q=exp(-float(i*i+j*j)*.7); P+=q*textureLod(tPig,u+vec2(float(i),float(j))/R,0.); w+=q; } P/=w; float k=1.-${V1(TOY.pig.fade ?? .62)}*smoothstep(15.,33.,P.a),fa=1.4*smoothstep(3.,11.,P.a),fr=(f1*.8+f2)*fa,red=clamp(P.r*(.30+.80*smoothstep(.05,.34,P.r+fr*.35)+fr*.5)*mix(.85,1.,k),0.,1.),car=clamp(P.g*(1.+fr*1.2),0.,1.)*(1.-P.r)*mix(.45,1.,k),wh=P.b*(1.-P.r)*${V1(TOY.pig.white)}; /* 掉下来的颜色 */
    g=mix(${V1(TOY.pig.end)},g,k)*(1.-.85*wh)*(1.-.6*smoothstep(.02,.25,P.r)); o=mix(.08,o,k)*(1.-wh); gl_FragColor=vec4(g,o,red,min(car*${V1(TOY.pig.bAmt)}*(1.-.5*wh),1.)); }`);
  const blend = () => { if (!U.tDye || lite && !U.tDye.fresh) return; U.tDye.fresh = false; mixM2.uniforms.tDye.value = U.tDye.value; run(mixM2, mixB); };

  // ---- 5. 画出来
  {
    const g = new THREE.BufferGeometry(), v = new Float32Array(M.fp.length), uv = M.fuv; for (let i = 0, j = 0; i < v.length; i += 3, j += 2) { v[i] = X0 + uv[j] * WX; v[i + 1] = Y0 + uv[j + 1] * WY; v[i + 2] = SEAM; }
    g.setAttribute('position', new THREE.BufferAttribute(v, 3)); g.setAttribute('uv', new THREE.BufferAttribute(uv, 2)); g.setIndex(new THREE.BufferAttribute(M.fi, 1));
    const mk = back => new THREE.ShaderMaterial({
      uniforms: { ...U, uE, uBack: { value: back }, tSl: { value: slope.texture }, tF1: { value: tF1 }, tF2: { value: tF2 }, tRs: { value: restS.texture } }, transparent: true, depthWrite: false, depthTest: true, side: THREE.DoubleSide, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor,
      vertexShader: EDGE + `uniform sampler2D tSl,tF2; uniform float uBack; varying vec2 vUv; varying vec3 vW; varying vec2 vP; varying mat3 vM;
        void main(){ vUv=uv; vec3 p=position; float w=smoothstep(.42,.5,textureLod(tF2,uv,0.).b),z=textureLod(tSl,uv,0.).a; p.z=uBack>.5?mix(p.z,-.79,w):mix(p.z,z,w); vP=p.xy; p=warpE(p,1.-w); vM=mat3(modelMatrix); vec4 W=modelMatrix*vec4(p,1.); vW=W.xyz; vec4 E=viewMatrix*W; gl_Position=projectionMatrix*E; if(uBack<.5){ float ib=textureLod(tF2,uv,0.).b; E.z+=.55*smoothstep(.47,.56,ib); vec4 b=projectionMatrix*E; gl_Position.z=b.z/b.w*gl_Position.w; } }`,
      fragmentShader: SKIN + TOP + `uniform sampler2D tF1,tF2,tRs; uniform float uBack; varying vec2 vUv; varying vec3 vW; varying vec2 vP; varying mat3 vM;
        // 左上一扇拉了纱帘的窗：中心亮、边上慢慢暗下去；加上天花板的一点散光
        float box(vec2 q,vec2 s,float e){ vec2 a=1.-smoothstep(s-e,s+e,abs(q)); return a.x*a.y; }
        vec3 env(vec3 r,float e,float wet,float ridge,out float hot){ vec3 d=normalize(mix(vec3(-.6457,.5740,.5022),vec3(-.44,.50,.75),wet)),x=normalize(cross(vec3(0.,1.,0.),d)),y=cross(d,x); float t=dot(r,d); hot=0.; vec3 c=mix(1.,.45,wet)*(vec3(.150,.150,.148)+vec3(.16,.155,.145)*smoothstep(.1,1.,r.x)*(1.-abs(r.y))+vec3(.10,.105,.11)*max(r.y,0.)); c+=vec3(.95,.97,1.)*.34*exp(-(1.-dot(r,vec3(-.23,.30,.925)))*16.);
          if(t>.05){ vec2 q=vec2(dot(r,x),dot(r,y))/t; float ew=e*mix(1.,.6,wet)+.01*wet,k=box(q,mix(vec2(.11,.32),vec2(.19,.42),wet),ew)*(1.-.75*box(vec2(q.x,1.),vec2(.012,2.),.012+ew)),sf=box(q,vec2(.36,.52),.16+ew); hot=k*(.34*.12)/((.34+ew*.6)*(.12+ew*.6)); c+=vec3(1.,.985,.96)*(mix(mix(9.,12.,ridge),mix(3.4,13.,ridge),wet)*hot+mix(mix(.8,2.2,ridge),mix(.30,.8,ridge),wet)*sf+mix(.35,.12,wet)*exp(-dot(q,q)*1.3)); } float t2=dot(r,vec3(.665,.268,.697)); c+=vec3(.92,.95,1.)*mix(2.9,1.8*ridge,wet)*smoothstep(mix(.945,.985,wet)-e*.12,1.+e*.02,t2); return c; }
        void main(){ float mk=smoothstep(.35,.65,texture2D(tF1,vUv).b); if(mk<.01) discard; float ib=texture2D(tF2,vUv).b,weld=1.-smoothstep(.41,.46,ib),edge=smoothstep(.0,.05,ib)*(1.-smoothstep(.05,.13,ib));
          vec4 k=uBack>.5?vec4(0.):skinS(vP); vec2 s=uBack>.5?texture2D(tRs,vec2(1.02-vUv.x,vUv.y*.94+.03)).rg*vec2(-1.3,1.3)*(1.-weld):k.rg; float air=(1.-k.b)*(1.-weld); if(weld>0.) s+=weld*.075*vec2(sin(vP.x*31.+4.*sin(vP.y*17.)),sin(vP.y*37.+4.*sin(vP.x*19.)));
          vec3 N=normalize(vM*vec3(-s,1.)),V=normalize(cameraPosition-vW); float nv=clamp(abs(dot(N,V)),0.,1.),wet=k.b; vec3 R=reflect(-V,N); float ew=clamp((fwidth(R.x)+fwidth(R.y))*.9,.03,.5),hot;
          float fr=.045+.955*pow(1.-nv,5.); // 空袋子是两层界面，反光多一倍；贴住软泥后里面那层就没了
          vec3 c=env(R,mix(${V1(TOY.blur?.[0] ?? .080)},${V1(TOY.blur?.[1] ?? .075)},wet)+ew,wet,smoothstep(.03,.30,k.a),hot)*fr*mix(1.9*${V1(TOY.dry ?? 1)},1.5*${V1(TOY.wet ?? 1)},wet)*(uBack>.5?.42:1.)*(1.-.6*weld);
          // 膜的厚度：越斜看穿过的塑料越多，越发白；褶谷里发暗，褶脊上有一道亮边
          float sl=1.-nv,cv=clamp(k.a,-1.,1.),kn=0.; vec4 tp=vec4(0.); if(uBack<.5){ tp=topS(vP); kn=max(tp.a,smoothstep(.05,.5,tp.b)); } float h=uBack>.5?.030+.10*weld+.11*pow(sl,1.4):mix(.035+.30*(1.-.7*kn)*pow(sl,1.35)+.03*clamp(cv,0.,1.),.012+.10*pow(sl,1.8),wet); if(uBack<.5) h+=(1.-wet)*(1.-weld)*(.16*smoothstep(.10,.7,cv)+.05*smoothstep(.2,.8,-cv)); { float sp=${LITE ? '.5+.4*sin(vP.x*5.1+vP.y*4.3)' : '.5+.25*sin(vP.x*5.1+2.*sin(vP.y*3.7))+.25*sin(vP.y*6.3+2.*sin(vP.x*2.9))'}; h=mix(h,.10+.13*sp+.15*edge+.10*pow(sl,1.5),weld); }; h+=.16*edge*(1.-weld); h=min(h,.5);
          float L=mix(.46,1.10,smoothstep(-.15,.95,dot(N,vec3(-.6457,.5740,.5022)))); vec3 body=pow(min(vec3(.90,.90,.905)*L,1.),vec3(1./2.2)); float dk=(uBack>.5?0.:1.)*(1.-weld)*smoothstep(.35,1.05,-cv)*mix(.13*(uBack>.5?1.:mix(.25,1.,smoothstep(.3,.8,tp.g))),.20,wet)*(1.-hot);
          vec3 col=c*1.3; col=col/(1.+max(col.g,col.b)*mix(${V1(TOY.glare ?? .28)},.5,wet)); gl_FragColor=vec4(body*h+col+${W(.30,.24,.19)}*dk,min(h+dk+.62*max(col.g-.12,0.),.96))*mk; }` });
    for (const [b, o] of [[1, 1], [0, 5]]) { const m = new THREE.Mesh(g, mk(b)); m.material.toneMapped = false; m.frustumCulled = false; m.renderOrder = o; toy.add(m); }
  }

  const fp0 = [0, 0, 0, 0]; let live = 0;
  function clear() { const c = gl.getClearColor(new THREE.Color()), a = gl.getClearAlpha(); gl.setClearColor(0x000000, 0); for (const t of [fold, left, ...(own ? [topRT, ...wetRT] : [])]) { gl.setRenderTarget(t); gl.clear(); } gl.setRenderTarget(null); gl.setClearColor(c, a); }
  function relax(n) { run(topBM, topB); uM.uP.value = 1; for (let i = 0; i < n; i++) { const k = n - i; uM.uS.value = lite && n < 9 ? (i ? 1 : 3) : k <= 4 ? 1 : k % 4 === 0 ? 6 : k % 4 === 3 ? 3 : k % 4 === 2 ? 2 : 1; /* 先大步后小步，最后四次都用最小步：不然隔格的误差会留成一排排亮点 */ uM.uW.value = i === n - 1 ? 1 : 0; uM.tM.value = mem[0].texture; run(memM, mem[1]); mem.reverse(); } uM.tM.value = mem[0].texture; }
  function compose() { blend(); run(slopeM, slope); run(mixM, mix_); run(skinM, skin); }
  function reset() { clear(); uM.uN.value = 0; seedCrease(); for (const e of uE.value) e.set(0, 0, 0, 0); slots.fill(null); if (H0) { quadCopy(memR, mem[0]); uM.tM.value = mem[0].texture; run(topBM, topB); } else { uM.uInit.value = 1; relax(1); uM.uInit.value = 0; if (own) ownTop(); uM.uUp.value = 9; relax(900); rest0(); quadCopy(mem[0], memR); } /* 膜摆好的样子每只都一样：第一次算好存下来，换一只时直接拿来用 */ compose(); live = 30; }
  const memR = rt(NX, NY, nz), copyM = pass({ tX: { value: null } }, 'uniform sampler2D tX; void main(){ gl_FragColor=texelFetch(tX,ivec2(gl_FragCoord.xy),0); }'); function quadCopy(a, b) { copyM.uniforms.tX.value = a.texture; run(copyM, b); }
  // 没按的时候膜有多高：第一次摆好以后读回来一次，形状每只都一样
  let H0 = null; function rest0() { if (H0) return; const n = NX * NY * 4, a = flt ? new Float32Array(n) : new Uint16Array(n); gl.readRenderTargetPixels(mem[0], 0, 0, NX, NY, a); H0 = new Float32Array(NX * NY); for (let i = 0; i < H0.length; i++) H0[i] = flt ? a[i * 4] : THREE.DataUtils.fromHalfFloat(a[i * 4]); }
  const h0 = (x, y) => H0 ? H0[Math.max(0, Math.min(NY - 1, (y - Y0) / WY * NY | 0)) * NX + Math.max(0, Math.min(NX - 1, (x - X0) / WX * NX | 0))] : SEAM;
  // 手指压着膜走多深：压在软泥和壳上跟着物理走；压在空膜上物理那边不动，膜自己陷下去
  function reach(f) { const old = f.fd || 0; if (f.on === false) { const to = f.p > 0 && !f.up ? Math.max(0, h0(f.x, f.y) + .60) : 0; f.fd = old + (to - old) * .16; f.fz = h0(f.x, f.y) - f.fd; } else { f.fd = f.depth; f.fz = Math.max(f.top - Math.min(f.depth, .40 + .7 * (f.k || 0)), -.67); /* 旁边是硬壳时膜是绷着的，陷不到底 */ } f.fv = Math.max(0, f.fd - old); return f.fd; }
  // 每个物理步调用一次：盖上新褶。轻装时先攒着，画之前一次盖完
  function stamp(n) { if (!lite) return paint(); for (const f of sim.fingers.values()) { reach(f); f.fvS = (f.fvS || 0) + f.fv; f.mvS = (f.mvS || 0) + f.mv; } steps += n; }
  function paint() {
    let n = 0, m = 0, k = 0, two = 0, am = 0; const F0 = [...sim.fingers.values()]; for (const f of F0) {
      const de = lite ? f.fd || 0 : reach(f), go = lite ? (f.fvS || 0) * 11 + (f.mvS || 0) * 2.4 : f.fv * 11 + f.mv * 2.4; f.fvS = f.mvS = 0; if (m < 8) uW.uF.value[m++].set(f.x, f.y, f.open === false ? 0 : f.depth, f.r); if (k < 8 && de > .02) uM.uF.value[k++].set(f.x, f.y, f.fz, f.r);
      if (n >= 8 || de < .04) continue; const a = (f.on === false ? .8 : f.open && f.full ? 1 : 0) * (1 - Math.exp(-go)) * Math.min(1, de / .2); if (two < 2) { fp0[two * 2] = f.x; fp0[two * 2 + 1] = f.y; two++; am = Math.max(am, a); } if (f.ax === undefined || Math.hypot(f.x - f.ax, f.y - f.ay) > f.r * 1.15) { f.ax = f.x; f.ay = f.y; f.fs = (f.fs || f.seed) + 1.618;
        // 那排细褶朝哪边：两指之间朝上，拖着走朝后，单指按朝离袋边近的一头
        const g = F0.find(q => q !== f); f.fa = g ? Math.atan2(Math.abs(g.x - f.x), -(g.y - f.y) * Math.sign(g.x - f.x || 1)) : f.mv > .01 ? Math.atan2(f.py - f.y, f.px - f.x) : (f.y > -.4 ? 1 : -1) * 1.5708; f.fa += Math.sin(f.fs * 7.7) * .5; }
      if (a < .002) continue; uF.uF.value[n].set(f.ax, f.ay, Math.min(1, a * 1.6), f.r); uF.uS.value[n] = f.fs % 17; uF.uA.value[n] = f.fa; n++;
    }
    uM.uN.value = k; uW.uN.value = m; const L = Math.hypot(fp0[2] - fp0[0], fp0[3] - fp0[1]); uF.uTa.value = Math.max(uF.uTa.value, two === 2 && L > .5 && L < 3 ? am : 0); uF.uT.value.set(...fp0); uF.uN.value = n; if (n) run(foldM, fold); uF.uTa.value = 0; if (m) live = 90; if (!lite) steps++;
  }
  // 每帧画之前调用一次
  const slots = Array(6).fill(null);
  function edge() { // 每根手指占一格；按下去慢慢收紧，松手慢慢放回
    for (const [id, f] of sim.fingers) if ((f.fd || 0) > .04 && !slots.includes(id)) { const i = slots.findIndex((q, k) => q === null && uE.value[k].z < .012); if (i >= 0) { slots[i] = id; uE.value[i].set(f.x, f.y, 0, 0); } }
    let on = false, sum = 0; for (const f of sim.fingers.values()) sum += .06 * Math.min(1, (f.fd || 0) / .5); const lim = Math.min(1, .28 / (sum || 1)); /* 整只捏时好几根手指一起按，收紧的总量封顶 */ slots.forEach((id, i) => { const e = uE.value[i], f = id === null ? null : sim.fingers.get(id); if (!f) slots[i] = null; else { e.x += (f.x - e.x) * .35; e.y += (f.y - e.y) * .35; } const to = f && (f.full || f.on === false) ? .06 * lim * Math.min(1, (f.fd || 0) / .5) : 0; e.z += (to - e.z) * (f ? .22 : .0015); if (!f && e.z < .001) e.z = 0; if (e.z) on = true; }); if (on) live = Math.max(live, 3);
  }
  let steps = 0, old = 0;
  function update(moving) { if (lite && steps) paint(); edge(); if (!live && !moving) return; if (live) live--; if (own) ownTop(); let mv = 0; for (const f of sim.fingers.values()) mv = Math.max(mv, f.mv); const dt = Math.min(steps, 12) / 60; old += steps; steps = 0; const dl = !lite ? dt : old > 3 ? Math.min(old, 12) / 60 : 0; if (dl || !lite) old = 0; uD.uD.value = 1 - Math.exp(-dl * (sim.fingers.size ? .25 + Math.min(3.2, mv * 90) : .02)); if (dt) uM.uR.value = 1 - Math.exp(-dt * 14); if (dl) { uL.tSl.value = uD.tSl.value = slope.texture; uL.uK.value = sim.fingers.size ? 1 - Math.exp(-dl * 6) : 0; uL.uQ.value = 1 - Math.exp(-dl / 45); run(leftM, left); run(fadeM, fold); } if (!sim.fingers.size) uM.uN.value = 0; const on = sim.fingers.size; uM.uPh.value = on ? 1 : uM.uPh.value * Math.exp(-dt * 25); /* 松手后马上停 */ uM.uUp.value = on && mv > .004 ? .0002 : 0; relax(lite ? 4 : mobile ? 8 : 12); compose(); }
  return { reset, stamp, update, skin, mem, fold, slope, left, topB };
}
