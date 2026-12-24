import sys,numpy as np
from PIL import Image
for f in sys.argv[1:]:
    im=Image.open(f).convert('RGB');w,h=im.size;a=np.asarray(im.crop((int(w*.27),int(h*.24),int(w*.70),int(h*.66)))).reshape(-1,3).astype(float);L=a@[.299,.587,.114]
    print(f.split('/')[-1],'L',np.percentile(L,[5,25,50,75,95,99]).round(),'>245 %.1f%%'%(100*(L>245).mean()),[tuple(int(v) for v in a[np.abs(L-np.percentile(L,q))<3].mean(0)) for q in(10,25,50,75,95)])
