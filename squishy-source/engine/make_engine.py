"""Moves the colours, charm positions and framing that were written into the gingerbread web page (its first released version) into one toy.js.
Usage: python3 make_engine.py <gingerbread web folder> <output folder>. Run it again after changing the engine. It stops with an error at any line that no longer matches.
Writes app.js film.js index.tmpl.html. Every toy brings its own toy.js (toy.gingerbread.js is the one of the gingerbread man and gives the same result as the original)."""
import sys,re,os
S,O=sys.argv[1:3]; os.makedirs(O,exist_ok=True)
a=open(S+'/app.js').read(); f=open(S+'/film.js').read(); h=open(S+'/index.html').read()
def rep(s,x,y,n=1):
    assert s.count(x)==n,(s.count(x),x[:90]); return s.replace(x,y)
# ---- app.js
a=rep(a,"from './film.js';","from './film.js';\nimport { TOY, W, V3 } from './toy.js';")
a=rep(a,"vec3 c=mix(mix(vec3(1.,.93,.75),vec3(1.,.73,.28),m.x),vec3(.98,.62,.33),m.y); c=mix(c,vec3(.80,.39,.13),m.w); c=mix(c,vec3(1.,.44,.42),smoothstep(0.,.50,m.z)); return mix(c,vec3(.84,.085,.075),smoothstep(.36,1.,m.z)*.92); }",
 "vec3 c=mix(mix(${V3(TOY.clay[0])},${V3(TOY.clay[1])},m.x),${V3(TOY.clay[2])},m.y); ${TOY.pig.bMid ? `c=mix(c,${V3(TOY.pig.bMid)},smoothstep(.02,.24,m.w)); c=mix(c,${V3(TOY.pig.b)},smoothstep(.24,.78,m.w));` : `c=mix(c,${V3(TOY.pig.b)},m.w);`} c=mix(c,${V3(TOY.pig.aMid)},smoothstep(${V1(TOY.pig.sharp?.[0] ?? 0)},${V1(TOY.pig.sharp?.[1] ?? .50)},m.z)); return mix(c,${V3(TOY.pig.a)},smoothstep(${V1(TOY.pig.sharp?.[2] ?? .36)},${V1(TOY.pig.sharp?.[3] ?? 1)},m.z)*.92); }")
a=rep(a,"return vec3(.400,.275,.170)+pit*vec3(.02,.02,.015)+vec3(.345,.390,.430)*pow(vec3(q),mix(vec3(1.0,1.20,1.45),vec3(.85,1.0,1.15),pit)); }",
 "return ${V3(TOY.ramp.dark)}+pit*vec3(.02,.02,.015)+${V3(TOY.ramp.add)}*pow(vec3(q),mix(${V3(TOY.ramp.pow)},${V3(TOY.ramp.powPit)},pit)); }")
# Warm dark colours: every one passes through W(), so toy.js decides whether they are warm or cool
i=a.index("// ---------------------------------------------------------------- Brittle shell\n"); j=a.index("// ---------------------------------------------------------------- Clear bag: see film.js"); b=a[i:j]
WARM=["(.165,.105,.055)","(.22,.17,.11)","(1.05,.95,.85)","(.76,.60,.46)","(.90,.83,.73)","(.33,.225,.125)","(.10,.07,.05)","(.92,.78,.58)","(1.08,.93,.70)","(.13,.095,.055)","(.42,.34,.235)","(1.,.90,.75)","(.86,.72,.54)","(.97,.88,.76)","(.72,.56,.40)","(.80,.58,.34)","(.86,.66,.42)","(.56,.38,.22)"]
KEY={"(.165,.105,.055)":"wall","(.33,.225,.125)":"cut","(.56,.38,.22)":"shadow","(.80,.58,.34)":"pit","(.76,.60,.46)":"shellPit","(.13,.095,.055)":"bounce"} # These three (broken edges, sides of pieces, shadows of pieces on the clay) can get their own colours through TOY.edge, otherwise nothing changes
for w in WARM: b=rep(b,"vec3"+w,"${EDG('%s',%s)}"%(KEY[w],w[1:-1]) if w in KEY else "${W"+w+"}")
b=rep(b,"diffuseColor.rgb*.58+${EDG('cut'","diffuseColor.rgb*${V1(TOY.edge?.keep ?? .58)}+${EDG('cut'")
b=rep(b,"w1=(.008+.034*fc)*(.15+1.9*ev*ev+.25*ev)+.012*(gq-.5)","w1=((.008+.034*fc)*(.15+1.9*ev*ev+.25*ev)+.012*(gq-.5))*${V1(TOY.edge?.width ?? 1)}")
b=rep(b,"clamp(sh*.95+ao*ao*.6,0.,1.)","clamp((sh*.95+ao*ao*.6)*${V1(TOY.edge?.press ?? 1)},0.,1.)")
# Parts containing ${} must be template strings, so replace ordinary quotes
b=re.sub(r"'([^'\n`]*\$\{W[^'\n`]*)'",r"`\1`",b)
# Colour coming off: shed in toy.js decides which colour each piece counts as
b=rep(b,"float g=k.g/max(k.r,.02),wh=smoothstep(.42,.70,k.b/max(k.r,.02))*smoothstep(.10,.30,k.r),rd=(1.-smoothstep(.14,.27,g))*smoothstep(.06,.18,k.r)*(1.-wh); gl_FragColor=vec4(1.,smoothstep(-.05,.01,vUp),rd,wh); }'",
 "vec2 q=shed(k); gl_FragColor=vec4(1.,smoothstep(-.05,.01,vUp),q); }'")
b=rep(b,"'uniform sampler2D tAl; varying float vUp;","TOY.shed + 'uniform sampler2D tAl; varying float vUp;")
a=a[:i]+b+a[j:]
a=rep(a,"*vec3(1.,.8,.7)*(1.-exp(","*${V3(TOY.pig.rate ?? [1, .8, .7])}*(1.-exp(") # How fast the three colours come off: a, b, white
a=rep(a,"const m = new THREE.Mesh(g, mats[mt]); m.castShadow = m.receiveShadow = true;","const m = new THREE.Mesh(g, mats[mt]); m.castShadow = true; m.receiveShadow = TOY.hangShadow ?? true;")
a=rep(a,"(1.62+.7*n3(vRest*3.1)+.25*n3(vRest*11.)-vStr)*.10","(${V1(TOY.tear?.[0] ?? 1.62)}+.7*n3(vRest*3.1)+.25*n3(vRest*11.)-vStr)*${V1(TOY.tear?.[1] ?? .10)}") # How far the shell stretches before it tears, and how wide the edge of the tear is
a=rep(a,"vStr>1.62+.7*n3","vStr>' + V1(TOY.tear?.[0] ?? 1.62) + '+.7*n3",2)
a=rep(a,"key.shadow.normalBias = .012;","key.shadow.normalBias = TOY.shadowBias ?? .012;")
a=rep(a,"'+normal*(.0045*sin(","'+normal*' + V1(TOY.wobble ?? 1) + '*(.0045*sin(") # Unevenness of the stitching
a=rep(a,"audio.play('bell', .32, -1);","audio.whenRunning(() => audio.play('bell', .32, TOY.bellPan ?? -1));") # The bell must sound even when it is the very first tap, and it can be on the left or the right
a=rep(a,"audio.play('bell', .14, -1)","audio.play('bell', .14, TOY.bellPan ?? -1)"); a=rep(a,"audio.play('bell', .12, -1, 1, .05)","audio.play('bell', .12, TOY.bellPan ?? -1, 1, .05)")
a=rep(a,"swing.rotation.set(0, 0, sw.a * .10)","swing.rotation.set(0, 0, sw.a * (TOY.swing ?? .10))")
a=rep(a,"sw.v += (Math.random() < .5 ? -1 : 1) * 3;","sw.v += (Math.abs(sw.v) > .3 ? Math.sign(sw.v) : Math.random() < .5 ? -1 : 1) * 3;")
a=rep(a,"sm=smearS(vRest,sk.b)*.85","sm=smearS(vRest,sk.b)*${V1(TOY.smear ?? .85)}") # How thick the clay smeared on the pieces is
a=rep(a,"mix(1.,.45,smoothstep(.1,.9,-vD))","mix(1.,${V1(TOY.shell.pitGlow ?? .45)},smoothstep(.1,.9,-vD))") # How much light the shell lets through inside a dent
a=rep(a,"vec2(-.045,.050)+.036*o","(vec2(-.045,.050)+.036*o)*${V1(TOY.edge?.near ?? 1)}") # How far the shadow is from the piece
if "did = false; b.addEventListener" not in a: # Skip if the gingerbread version already has this change (merged/fix10.py)
    a=rep(a,"at = -1e9; b.addEventListener('pointerdown', e => { if (!e.button) pid = e.pointerId; })","did = false; b.addEventListener('pointerdown', e => { if (!e.button) { pid = e.pointerId; did = false; } })") # A late click during heavy stutter no longer counts twice
    a=rep(a,"at = performance.now(); fn(); })","did = true; fn(); })")
    a=rep(a,"if (!e.detail || performance.now() - at > 700) fn(); })","if (e.detail && did) { did = false; return; } fn(); })")
a=rep(a,"piv = [-2.0, 3.23]","piv = TOY.piv")
a=rep(a,"TINT = new THREE.Color().setRGB(.93, .74, .45, THREE.SRGBColorSpace)","TINT = new THREE.Color().setRGB(...TOY.crumb, THREE.SRGBColorSpace)")
m0=a.index("  const mats = {\n"); m1=a.index("  for (const k in mats) mats[k].transparent = true;")
a=a[:m0]+"  const mats = TOY.mats(THREE); // Materials of thread, metal, star clip and bell\n"+a[m1:]
a=rep(a,"if (Math.hypot(p[0] + 1.57, p[1] - 4.41) < .5 || Math.hypot(p[0] + 3.04, p[1] - 4.73) < 1)","if (TOY.ring.some(([x, y, r]) => Math.hypot(p[0] - x, p[1] - y) < r))")
a=rep(a,"Math.abs(p[0]) < 2.9 && Math.abs(p[1]) < 4","Math.abs(p[0]) < TOY.reach[0] && Math.abs(p[1]) < TOY.reach[1]",2)
s0=a.index("const SPOT = ["); s1=a.index("\n",s0); a=a[:s0]+"const SPOT = TOY.spots;"+a[s1:]
a=rep(a,"cam.userData.d = Math.max(10.0 / (2 * T * (1 - pad)), 7.5 / (2 * T * a)); cam.userData.x = a < .8 ? -.45 : -.15; cam.userData.y = .72 - 10 * pad * .42;",
 "const V = TOY.view; cam.userData.d = Math.max(V.h / (2 * T * (1 - pad)), V.w / (2 * T * a)); cam.userData.x = a < .8 ? V.x[0] : V.x[1]; cam.userData.y = V.y - V.h * pad * .42;")
a=rep(a,"scene.background = new THREE.Color('#d9d2c6')","scene.background = new THREE.Color(TOY.scene.bg)")
a=rep(a,"color: '#d9dadb', map: t","color: TOY.scene.table, map: t")
a=rep(a,"normalScale: new THREE.Vector2(.62, .62), roughnessMap: tRou, roughness: .92, clearcoat: .46, clearcoatRoughness: .36","normalScale: new THREE.Vector2(TOY.shell.normal, TOY.shell.normal), roughnessMap: tRou, roughness: .92, clearcoat: TOY.shell.coat, clearcoatRoughness: TOY.shell.coatRough")
a=rep(a,"*(.035+.16*rv*rv)","*(${V1(TOY.shell.glow[0])}+${V1(TOY.shell.glow[1])}*rv*rv)")
a=rep(a,"{ TOY, W, V3 }","{ TOY, W, V3, V1 }")
a=rep(a,"from './toy.js';","from './toy.js';\nconst EDG = (k, r, g, b) => TOY.edge?.[k] ? V3(TOY.edge[k]) : W(r, g, b);")
# ---- film.js
f=rep(f,"import * as THREE from 'three';","import * as THREE from 'three';\nimport { TOY, W, V1 } from './toy.js';")
f=rep(f,"length(xy-vec2(-2.,3.23))<.27","length(xy-vec2(${F(TOY.eye[0])},${F(TOY.eye[1])}))<${F(TOY.eye[2])}")
f=rep(f,"vec3(.30,.24,.19)*dk","${W(.30,.24,.19)}*dk")
f=rep(f,"float H(vec2 p){ return und(","float H(vec2 p){ p/=vec2(${V1(TOY.bag[0])},${V1(TOY.bag[1])}); return und(")
f=rep(f,"    float H(vec2 p){ p/=","    ${TOY.rest || 'float restX(vec2 p){ return 0.; }'}\n    float H(vec2 p){ float ex=restX(p); p/="); f=rep(f,"${V1(TOY.bag[1])}); return und(","${V1(TOY.bag[1])}); return ex+und(") # Each toy can add a few resting waves (added for the stocking)
f=rep(f,"uF.uF.value[i].set(x + q() * (i < 2 ? .3 : 1), y + q() * (i > 1 ? .4 : 3.2), .95, 1.05)","uF.uF.value[i].set((x + q() * (i < 2 ? .3 : 1)) * TOY.bag[0], (y + q() * (i > 1 ? .4 : 3.2)) * TOY.bag[1], .95, 1.05)")
f=rep(f,"wh=P.b*(1.-P.r); /* Colour that has come off */","wh=P.b*(1.-P.r)*${V1(TOY.pig.white)}; /* Colour that has come off */")
f=rep(f,"car*.75*(1.-.5*wh)","min(car*${V1(TOY.pig.bAmt)}*(1.-.5*wh),1.)")
f=rep(f,"k=1.-.62*smoothstep(15.,33.,P.a)","k=1.-${V1(TOY.pig.fade ?? .62)}*smoothstep(15.,33.,P.a)") # How far the pattern fades when fully kneaded
f=rep(f,"g=mix(.36,g,k)","g=mix(${V1(TOY.pig.end)},g,k)")
f=rep(f,'*fr*mix(1.9,1.5,wet)*','*fr*mix(1.9*${V1(TOY.dry ?? 1)},1.5*${V1(TOY.wet ?? 1)},wet)*') # Reflection where the film sticks to the clay (weaker for white clay, otherwise it is one dead white area)
f=rep(f,'*mix(.28,.5,wet)); gl','*mix(${V1(TOY.glare ?? .28)},.5,wet)); gl') # Film that does not touch clay: dry is the strength of the reflection, glare how much the highlight is held down
f=rep(f,'mix(.080,.075,wet)','mix(${V1(TOY.blur?.[0] ?? .080)},${V1(TOY.blur?.[1] ?? .075)},wet)') # Softness of the reflections on the film: away from the clay, stuck to the clay
# ---- index.html
h=rep(h,"<title>姜饼人捏捏乐</title>","<title>{{NAME}}捏捏乐</title>"); h=rep(h,"<h1>姜饼人捏捏乐</h1>","<h1>{{NAME}}捏捏乐</h1>"); h=rep(h,'aria-label="姜饼人捏捏乐。','aria-label="{{NAME}}捏捏乐。')
h=re.sub(r'(<meta name="claude:search" content=")[^"]*','\\1{{META}}',h)
open(O+'/app.js','w').write(a); open(O+'/film.js','w').write(f); open(O+'/index.tmpl.html','w').write(h)
print('ok')
