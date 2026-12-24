import sys; sys.path.insert(0,'/home/user/scripts'); from clicks import *
x=load(sys.argv[1])
for a in range(0,int(len(x)/sr)):
    y=x[a*sr:(a+1)*sr]; f,P=S.welch(y,sr,nperseg=2048); bd=lambda l,h:10*np.log10(P[(f>=l)&(f<h)].sum()*(f[1]-f[0])+1e-12); _,o=onsets(y); print(a,'rms %.1f'%(20*np.log10(y.std()+1e-9)),'100-700 %.1f'%bd(100,700),'1-3k %.1f'%bd(1000,3000),'3-10k %.1f'%bd(3000,10000),'on/s',len(o))
