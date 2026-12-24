# 手感线程对 film.js 的改动（松手不回弹），可以打在 04:36 或更新的 film.js 上：python3 patch_film.py film.js
import sys
f=sys.argv[1]; s=open(f).read()
def R(a,b):
    global s
    if b in s: return
    assert s.count(a)==1,(s.count(a),a); s=s.replace(a,b)
# 1. 膜一旦被按进坑里就贴住，没揉过的坑也一样，不再绷平
R("a.g*near*smoothstep(.04,.22,t.a));","a.g*near*smoothstep(.008,.03,t.a));")
# 2. 按下去袋子边只轻轻收一点，松手不再弹回去
R("sum += .14 * Math.min(1, (f.fd || 0) / .5)","sum += .06 * Math.min(1, (f.fd || 0) / .5)")
R("f ? .14 * lim * Math.min(1, (f.fd || 0) / .5) : 0; e.z += (to - e.z) * (f ? .22 : .10);","f ? .06 * lim * Math.min(1, (f.fd || 0) / .5) : 0; e.z += (to - e.z) * (f ? .22 : .0015);")
R("i = slots.findIndex((q, k) => q === null && uE.value[k].z < .002);","i = slots.findIndex((q, k) => q === null && uE.value[k].z < .012);")
# 3. 手指压出来的褶松手以后留着，十几秒才淡
R("+ Math.min(3.2, mv * 90) : 1.5))","+ Math.min(3.2, mv * 90) : .02))")
open(f,'w').write(s)
