import sys,numpy as np,scipy.io.wavfile as W,scipy.signal as S,matplotlib; matplotlib.use('Agg'); import matplotlib.pyplot as plt
fs=sys.argv[2:]; fig,ax=plt.subplots(2*len(fs),1,figsize=(18,5.5*len(fs)),squeeze=False)
for k,fn in enumerate(fs):
    sr,x=W.read(fn); x=x.astype(float)/(32768 if x.dtype==np.int16 else 1); x=x if x.ndim==1 else x.mean(1)
    f,t,Z=S.stft(x,sr,nperseg=1024,noverlap=1024-220); D=20*np.log10(abs(Z)+1e-7)
    ax[2*k,0].plot(np.arange(len(x))/sr,x,lw=.3); ax[2*k,0].set_xlim(0,len(x)/sr); ax[2*k,0].set_title(fn); ax[2*k,0].set_ylim(-1,1)
    a=ax[2*k+1,0]; a.pcolormesh(t,f[1:],D[1:],vmin=-95,vmax=-25,cmap='magma',shading='auto',rasterized=True); a.set_yscale('log'); a.set_ylim(43,20000); a.set_xlim(0,len(x)/sr)
plt.tight_layout(); plt.savefig(sys.argv[1],dpi=75)
