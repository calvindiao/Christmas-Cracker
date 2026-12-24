# Fourth version of the feel work, changes to app.js (can be applied to a newer app.js): python3 p7app.py <old app.js> <new app.js>
import sys
s=open(sys.argv[1]).read()
def R(a,b):
    global s
    if b in s: return
    assert s.count(a)==1,(s.count(a),a[:90]); s=s.replace(a,b)
# Kneaded areas: pieces only turn and slide as a whole (decided by how much the clay at their centre was kneaded, the same for the whole piece). They no longer stretch with the clay or flip over
R("  // A piece that reaches past the outline of the clay is pulled in","""  float kp=smoothstep(.35,.60,topS(a.xy).a); if(kp>0.){ vec2 ex=qr(q,vec3(1.,0.,0.)).xy,ey=qr(q,vec3(0.,1.,0.)).xy,w=vec2(ex.x+ey.y,ex.y-ey.x); w/=max(length(w),1e-4); vec2 o=r.xy-c.xy; tg=mix(tg,vec3(a.xy+vec2(o.x*w.x-o.y*w.y,o.x*w.y+o.y*w.x)-P.xy,0.),kp); h*=1.-kp; D=normalize(mix(D,vec3(0.,0.,1.),kp)); vStr=mix(vStr,1.,kp); }
  // A piece that reaches past the outline of the clay is pulled in""")
R("if(gb<lim) tg*=max(","if(gb<lim) tg*=mix(1.,max(")
R("min(1.,.03/max(length(tg),1e-4)));\n","min(1.,.03/max(length(tg),1e-4))),1.-kp);\n")
R("fz=max(smoothstep(.25,.7,N.z),smoothstep(.55,.70,r.z)),fw=smoothstep(.03,.14,length(tg.xy))*fz;","fz=max(kp,max(smoothstep(.25,.7,N.z),smoothstep(.55,.70,r.z))),fw=max(kp,smoothstep(.03,.14,length(tg.xy)))*fz;")
R("float kk=smoothstep(.35,.7,topS(P.xy).a);","float kk=max(kp,smoothstep(.35,.7,topS(P.xy).a));")
R("Nn=normalize(N*mix(.8,1.3,fw)+qr(q,normal)*mix(1.2,.7,fw)); }","{ vec3 nq=qr(q,normal); if(kp>0.) nq.z=mix(nq.z,abs(nq.z),kp); Nn=normalize(N*mix(.8,1.3,fw)+nq*mix(1.2,.7,fw)); } }")
# Hints follow the pace
R("if (stage === 2 && sim.progress >= FULL) { stage = 3; say('壳碎透了，接着揉，软泥会铺满袋子'); }","if (stage === 2 && sim.progress >= FULL * .5) { stage = 3; say('大片都碎开了，接着揉，越揉越细'); }")
R("if (sim.fill() > .93) { stage = 4;","if (sim.progress >= FULL * .995 && sim.fill() > .9) { stage = 4;")
R("say('袋子都撑满了，换一只新的吧');","say('揉透了，再来一只新的吧');")
open(sys.argv[2],'w').write(s)
