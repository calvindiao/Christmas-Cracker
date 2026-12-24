"""Bag and charms -> bag_arrays.pkl. In pack.py: for n,a in B['arrays'].items(): add(n,a,a.dtype), then store B['hw'] and B['bag_'] in J. The film shape is computed live in the web page, this only provides a flat mesh"""
import numpy as np,pickle
from PIL import Image
from scipy import ndimage as ndi
mk=np.array(Image.open('film1.png'))[...,2].astype(float)/255;g=.042;xs=np.arange(-3.12,3.05,g);ys=np.arange(-3.4,3.4,g);X,Y=np.meshgrid(xs,ys)
k=ndi.map_coordinates(ndi.maximum_filter(mk,13),[(4.25-Y)/8.45*1400,(X+3.15)/6.2*1024],order=1)>.05
I=np.full(X.shape,-1);I[k]=np.arange(k.sum());q=np.stack([I[:-1,:-1],I[:-1,1:],I[1:,1:],I[1:,:-1]],-1).reshape(-1,4);q=q[(q>=0).all(1)]
A=dict(fp=np.round(np.c_[X[k],Y[k],np.full(k.sum(),-.42)]*7000).astype(np.int16),fuv=np.c_[(X[k]+3.15)/6.2,(Y[k]+4.2)/8.45].astype(np.float32),fi=np.r_[q[:,[0,1,2]],q[:,[0,2,3]]].astype(np.uint16),bag=np.load('bag.npy'))
hw=[]
for i,(kd,mt,v,t,_) in enumerate(pickle.load(open('hw.pkl','rb'))): A[f'h{i}p']=np.round(v*5000).astype(np.int16);A[f'h{i}i']=t.astype(np.uint16);hw.append([kd,mt])
pickle.dump(dict(arrays=A,hw=hw,bag_=[176,126,-3.2,-4.4,.05]),open('bag_arrays.pkl','wb'));print('film',k.sum(),'MB',sum(a.nbytes for a in A.values())/1e6)
for f in('film1','film2'):Image.open(f+'.png').save(f+'.jpg',quality=95,subsampling=0)
