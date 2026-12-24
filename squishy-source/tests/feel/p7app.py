# 手感线程第四版，app.js 的改动（可以打在更新的 app.js 上）：python3 p7app.py <旧 app.js> <新 app.js>
import sys
s=open(sys.argv[1]).read()
def R(a,b):
    global s
    if b in s: return
    assert s.count(a)==1,(s.count(a),a[:90]); s=s.replace(a,b)
# 揉开的地方：碎片整片只转和挪（用片心那里揉过多少来定，整片一致），不再跟着泥拉长，也不会翻到背面
R("  // 片的边伸出泥的轮廓就收回来","""  float kp=smoothstep(.35,.60,topS(a.xy).a); if(kp>0.){ vec2 ex=qr(q,vec3(1.,0.,0.)).xy,ey=qr(q,vec3(0.,1.,0.)).xy,w=vec2(ex.x+ey.y,ex.y-ey.x); w/=max(length(w),1e-4); vec2 o=r.xy-c.xy; tg=mix(tg,vec3(a.xy+vec2(o.x*w.x-o.y*w.y,o.x*w.y+o.y*w.x)-P.xy,0.),kp); h*=1.-kp; D=normalize(mix(D,vec3(0.,0.,1.),kp)); vStr=mix(vStr,1.,kp); }
  // 片的边伸出泥的轮廓就收回来""")
R("if(gb<lim) tg*=max(","if(gb<lim) tg*=mix(1.,max(")
R("min(1.,.03/max(length(tg),1e-4)));\n","min(1.,.03/max(length(tg),1e-4))),1.-kp);\n")
R("fz=max(smoothstep(.25,.7,N.z),smoothstep(.55,.70,r.z)),fw=smoothstep(.03,.14,length(tg.xy))*fz;","fz=max(kp,max(smoothstep(.25,.7,N.z),smoothstep(.55,.70,r.z))),fw=max(kp,smoothstep(.03,.14,length(tg.xy)))*fz;")
R("float kk=smoothstep(.35,.7,topS(P.xy).a);","float kk=max(kp,smoothstep(.35,.7,topS(P.xy).a));")
R("Nn=normalize(N*mix(.8,1.3,fw)+qr(q,normal)*mix(1.2,.7,fw)); }","{ vec3 nq=qr(q,normal); if(kp>0.) nq.z=mix(nq.z,abs(nq.z),kp); Nn=normalize(N*mix(.8,1.3,fw)+nq*mix(1.2,.7,fw)); } }")
# 提示跟着节奏走
R("if (stage === 2 && sim.progress >= FULL) { stage = 3; say('壳碎透了，接着揉，软泥会铺满袋子'); }","if (stage === 2 && sim.progress >= FULL * .5) { stage = 3; say('大片都碎开了，接着揉，越揉越细'); }")
R("if (sim.fill() > .93) { stage = 4;","if (sim.progress >= FULL * .995 && sim.fill() > .9) { stage = 4;")
R("say('袋子都撑满了，换一只新的吧');","say('揉透了，再来一只新的吧');")
open(sys.argv[2],'w').write(s)
