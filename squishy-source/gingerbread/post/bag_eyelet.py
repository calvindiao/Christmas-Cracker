"""鸡眼扣把两层膜夹死，里面的东西进不去：把扣眼到缝线那一小块从袋子内部里挖掉。物理、keepIn、防漏测试都读 model.json 的 bag，所以改这里就都生效。
用法 bag_eyelet.py <原 model.json> <输出>"""
import json,base64,sys,numpy as np
J=json.load(open(sys.argv[1]));b=bytearray(base64.b64decode(J['b64']));a=J['arrays']['bag'];BH,BW,BX,BY,BS=J['bag_'];bag=np.frombuffer(b,np.int16,a['n'],a['o']).reshape(BH,BW)/1000.
X,Y=np.meshgrid(BX+np.arange(BW)*BS,BY+np.arange(BH)*BS);p,q=np.array([-2.0,3.23]),np.array([-2.42,4.0]);t=np.clip(((X-p[0])*(q[0]-p[0])+(Y-p[1])*(q[1]-p[1]))/((q-p)**2).sum(),0,1)
d=np.hypot(X-p[0]-t*(q[0]-p[0]),Y-p[1]-t*(q[1]-p[1]))-.27;k=.12;h=np.clip(.5+.5*(d-bag)/k,0,1);n=d*(1-h)+bag*h-k*h*(1-h);n=np.where(d>1.2,bag,np.minimum(n,bag))
print('改动的格子',int((np.abs(n-bag)>.001).sum()),'/',n.size);b[a['o']:a['o']+a['n']*2]=np.round(n*1000).astype(np.int16).tobytes();J['b64']=base64.b64encode(bytes(b)).decode();json.dump(J,open(sys.argv[2],'w'),separators=(',',':'))
