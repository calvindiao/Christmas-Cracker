"""给 film.js 加一个可选的 TOY.rest（静止起伏的附加高度，GLSL）。不写就和原来一样"""
import sys
f=sys.argv[1];s=open(f).read()
if 'TOY.rest' not in s:
    a="    float H(vec2 p){ p/=vec2(${V1(TOY.bag[0])},${V1(TOY.bag[1])}); return und("
    assert s.count(a)==1
    s=s.replace(a,"    ${TOY.rest || 'float restX(vec2 p){ return 0.; }'}\n    float H(vec2 p){ float ex=restX(p); p/=vec2(${V1(TOY.bag[0])},${V1(TOY.bag[1])}); return ex+und(")
    open(f,'w').write(s)
print('ok')
