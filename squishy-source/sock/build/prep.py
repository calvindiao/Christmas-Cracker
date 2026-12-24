import numpy as np
from PIL import Image
for n,f in (('sock','088f0f6b-_____.webp'),('snow','777b8cf9-_____.webp')):
    im=Image.open('/mnt/user-data/uploads/'+f);print(im.mode)
    im=im.convert('RGBA');a=np.array(im)[...,3];print(np.unique(a)[:5],(a>250).mean(),a[700,150],a[900,430])
    # 100px/unit canvas, unit 0,0 at (445,650) ; src unit 0,0 at (432,670), 112px/unit
    W,H=900,1300;s=1.12
    o=im.transform((W,H),Image.AFFINE,(s,0,432-445*s,0,s,670-650*s),Image.BICUBIC);o.save(f'{n}100.png')
    bg=Image.new('RGBA',im.size,(120,160,200,255));bg.alpha_composite(im);bg.convert('RGB').save(f'{n}_bg.png')
a=Image.open('sock_bg.png');b=Image.open('snow_bg.png')
a.crop((300,90,560,430)).resize((1040,1360),3).save('/tmp/s/hw.png')
c=Image.new('RGB',(1300,650));c.paste(a.crop((90,310,310,530)).resize((650,650),3),(0,0));c.paste(b.crop((90,310,310,530)).resize((650,650),3),(650,0));c.save('/tmp/s/corner.png')
