# Changes of the feel work to film.js (no springing back after release), for the version of 04:36 or newer: python3 patch_film.py film.js
import sys
f=sys.argv[1]; s=open(f).read()
def R(a,b):
    global s
    if b in s: return
    assert s.count(a)==1,(s.count(a),a); s=s.replace(a,b)
# 1. Once the film is pressed into a dent it sticks, even where the clay was not kneaded, and does not tighten again
R("a.g*near*smoothstep(.04,.22,t.a));","a.g*near*smoothstep(.008,.03,t.a));")
# 2. The edge of the bag draws in only slightly when pressed and does not bounce back on release
R("sum += .14 * Math.min(1, (f.fd || 0) / .5)","sum += .06 * Math.min(1, (f.fd || 0) / .5)")
R("f ? .14 * lim * Math.min(1, (f.fd || 0) / .5) : 0; e.z += (to - e.z) * (f ? .22 : .10);","f ? .06 * lim * Math.min(1, (f.fd || 0) / .5) : 0; e.z += (to - e.z) * (f ? .22 : .0015);")
R("i = slots.findIndex((q, k) => q === null && uE.value[k].z < .002);","i = slots.findIndex((q, k) => q === null && uE.value[k].z < .012);")
# 3. Folds made by fingers stay after release and fade only after ten seconds or more
R("+ Math.min(3.2, mv * 90) : 1.5))","+ Math.min(3.2, mv * 90) : .02))")
open(f,'w').write(s)
