import numpy as np
from PIL import Image
a=Image.open('/tmp/sock/web/shade.jpg');print(a.size,a.mode);x=np.array(a).astype(int)
f1=Image.open('/tmp/sock/web/film1.jpg');f2=Image.open('/tmp/sock/web/film2.jpg');print(f1.size,f2.size)
b=Image.new('RGB',(1500,900));b.paste(a.resize((720,840)),(0,0));b.paste(f1.resize((380,520)),(730,0));b.paste(f2.resize((380,520)),(1115,0));b.save('/tmp/s/sh.png')
print(x[0,0],x[400,360],x[700,100],x[100,600])
