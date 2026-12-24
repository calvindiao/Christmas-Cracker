import sys
from PIL import Image
import numpy as np
for f in sys.argv[1:]:
    a=np.asarray(Image.open(f).convert('RGB').resize((504,704),2)).astype(float)[160:540,130:370];b=a[...,2].ravel();q=np.percentile(b,[5,50,95]); print(f,'B 5/50/95',q.round(),'range',round(q[2]-q[0]),'std',b.std().round(1))
