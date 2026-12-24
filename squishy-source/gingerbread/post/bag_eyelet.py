"""The eyelet clamps both layers of film, so nothing can get in there: cut the small area between eyelet and stitching out of the inside of the bag. Physics, keepIn and the leak test all read bag from model.json, so changing it here is enough.
Usage: bag_eyelet.py <original model.json> <output>"""
import json,base64,sys,numpy as np
J=json.load(open(sys.argv[1]));b=bytearray(base64.b64decode(J['b64']));a=J['arrays']['bag'];BH,BW,BX,BY,BS=J['bag_'];bag=np.frombuffer(b,np.int16,a['n'],a['o']).reshape(BH,BW)/1000.
X,Y=np.meshgrid(BX+np.arange(BW)*BS,BY+np.arange(BH)*BS);p,q=np.array([-2.0,3.23]),np.array([-2.42,4.0]);t=np.clip(((X-p[0])*(q[0]-p[0])+(Y-p[1])*(q[1]-p[1]))/((q-p)**2).sum(),0,1)
d=np.hypot(X-p[0]-t*(q[0]-p[0]),Y-p[1]-t*(q[1]-p[1]))-.27;k=.12;h=np.clip(.5+.5*(d-bag)/k,0,1);n=d*(1-h)+bag*h-k*h*(1-h);n=np.where(d>1.2,bag,np.minimum(n,bag))
print('changed cells',int((np.abs(n-bag)>.001).sum()),'/',n.size);b[a['o']:a['o']+a['n']*2]=np.round(n*1000).astype(np.int16).tobytes();J['b64']=base64.b64encode(bytes(b)).decode();json.dump(J,open(sys.argv[2],'w'),separators=(',',':'))
