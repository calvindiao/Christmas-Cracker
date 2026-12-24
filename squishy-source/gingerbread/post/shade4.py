"""袋子里桌面上的光斑抹平：原来烘的一条条白丝看上去像膜上的褶。用法 shade4.py <shade.jpg> <model.json> <输出>"""
import sys,json,base64,numpy as np
from PIL import Image
from scipy import ndimage as ndi
a=np.asarray(Image.open(sys.argv[1]).convert('RGB')).astype(np.float32)/255
H,W=a.shape[:2];X=-6+(np.arange(W)+.5)*12/W;Y=6.5-(np.arange(H)+.5)*14/H;X,Y=np.meshgrid(X,Y);u=W/12
J=json.load(open(sys.argv[2]));b=base64.b64decode(J['b64']);q=J['arrays']['bag'];BH,BW,BX,BY,BS=J['bag_'];bag=np.frombuffer(b,np.int16,q['n'],q['o']).reshape(BH,BW)/1000.
d=ndi.map_coordinates(bag,[(Y-BY)/BS,(X-BX)/BS],order=1,mode='nearest')
m=(d>-.05).astype(np.float32)[...,None];s=.20*u;lo=ndi.minimum_filter(ndi.gaussian_filter(a,(1.,1.,0)),(7,7,1)) # 先压掉细亮丝再抹
G=lambda v:ndi.gaussian_filter(v,(s,s,0));bl=G((.45*a+.55*lo)*m)/np.maximum(G(m),1e-3)
k=np.clip((d+.12)/.16,0,1)[...,None]
Image.fromarray((np.clip(a*(1-k)+(.84*bl+.16*a)*k,0,1)*255+.5).astype(np.uint8)).save(sys.argv[3],quality=94)
