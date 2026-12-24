import sys
from PIL import Image,ImageDraw
d=sys.argv[1]
def sheet(names,out,cw,box=None,cols=4):
    L=[]
    for n in names:
        i=Image.open(f'{d}/x-{n}.jpg'); i=i.crop(box) if box else i; i=i.resize((cw,int(i.size[1]*cw/i.size[0])));ImageDraw.Draw(i).text((8,8),n,fill=(0,0,0));L.append(i)
    h=L[0].size[1];r=-(-len(L)//cols);c=Image.new('RGB',(cw*cols,h*r))
    for k,i in enumerate(L): c.paste(i,(k%cols*cw,k//cols*h))
    c.save(f'{d}/sheet-{out}.jpg',quality=93)
sheet(['q02','q05','q08','q10','q13','q20','q40','r06','r120'],'press-timeline',480,(90,200,570,740),3)
sheet(['tap','press','two','pinch','drag','side'],'actions',640,(60,200,830,1010),3)
sheet(['s2','s5','s12','s25'],'knead',800,(40,140,608,740),2)
