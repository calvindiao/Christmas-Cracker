"""The edge of the bag shadow gets softer with distance instead of copying the scalloped edge. Usage: shade3.py <shade.jpg> <model.json> <output>"""
import sys,json,base64,numpy as np
from PIL import Image
from scipy import ndimage as ndi
a=np.asarray(Image.open(sys.argv[1]).convert('RGB')).astype(np.float32)/255
H,W=a.shape[:2];X=-6+(np.arange(W)+.5)*12/W;Y=6.5-(np.arange(H)+.5)*14/H;X,Y=np.meshgrid(X,Y);u=W/12
J=json.load(open(sys.argv[2]));b=base64.b64decode(J['b64']);q=J['arrays']['bag'];BH,BW,BX,BY,BS=J['bag_'];bag=np.frombuffer(b,np.int16,q['n'],q['o']).reshape(BH,BW)/1000.
d=ndi.map_coordinates(bag,[(Y-BY)/BS,(X-BX)/BS],order=1,mode='nearest')-np.hypot(X-np.clip(X,BX,BX+(BW-1)*BS),Y-np.clip(Y,BY,BY+(BH-1)*BS))
# Only beyond .30 outside the straight outline (without scallops) counts as table. Closer in, blur from the values there
m=(d<-.27).astype(np.float32)[...,None];s=.17*u
G=lambda v:ndi.gaussian_filter(v,(s,s,0));bl=G(a*m)/np.maximum(G(m),1e-3)
k=np.clip((d+1.0)/.45,0,1)*np.clip((-.02-d)/.12,0,1); star=np.clip((Y-2.2)/.4,0,1)*np.clip((.2-X)/.4,0,1); k=(k*(1-star))[...,None]
con=1-.16*np.exp(-np.maximum(0,-d-.17)/.10)[...,None] # Contact shadow right along the edge of the bag
Image.fromarray((np.clip(a*(1-k)+bl*con*k,0,1)*255+.5).astype(np.uint8)).save(sys.argv[3],quality=94)
