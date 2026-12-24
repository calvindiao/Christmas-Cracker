"""Shadow on the table: lighter for the star, with a soft contact shadow added at the lower right of the bag. Usage: shade2.py <original shade.jpg> <model.json> <output>"""
import sys,json,base64,numpy as np
from PIL import Image
from scipy import ndimage as ndi
a=np.asarray(Image.open(sys.argv[1]).convert('RGB')).astype(np.float32)/255;L=np.where(a<=.04045,a/12.92,((a+.055)/1.055)**2.4);r=L/.2140
H,W=r.shape[:2];X=-6+(np.arange(W)+.5)*12/W;Y=6.5-(np.arange(H)+.5)*14/H;X,Y=np.meshgrid(X,Y);u=W/12
J=json.load(open(sys.argv[2]));b=base64.b64decode(J['b64']);q=J['arrays']['bag'];BH,BW,BX,BY,BS=J['bag_'];bag=np.frombuffer(b,np.int16,q['n'],q['o']).reshape(BH,BW)/1000.
def bg(x,y): return ndi.map_coordinates(bag,[(y-BY)/BS,(x-BX)/BS],order=1,mode='nearest')-np.hypot(x-np.clip(x,BX,BX+(BW-1)*BS),y-np.clip(y,BY,BY+(BH-1)*BS))
sil=(bg(X,Y)>-.17).astype(np.float32)
star=np.clip((bg(X,Y)*-1-.10)/.25,0,1)*(Y>2.6)*(X<-.4);r=1-(1-r)*(1-.52*star[...,None])
sh=lambda dx,dy,s:ndi.gaussian_filter(ndi.shift(sil,(dy*u,dx*u),order=1),s*u)
k=.30*sh(.07,.09,.07)+.16*sh(.20,.26,.20)+.07*sh(.45,.55,.55); out=1-ndi.gaussian_filter(sil,.02*u)*.80
r=r*(1-k[...,None]*out[...,None]*np.array([.94,1.,1.06]))
L=np.clip(r*.2140,0,1);a=np.where(L<=.0031308,L*12.92,1.055*L**(1/2.4)-.055);Image.fromarray((np.clip(a,0,1)*255+.5).astype(np.uint8)).save(sys.argv[3],quality=94)
