import sys,numpy as np,scipy.io.wavfile as W,scipy.signal as S
def load(fn):
    sr,x=W.read(fn); x=x.astype(float)/(32768 if x.dtype==np.int16 else 1); x=x if x.ndim==1 else x.mean(1)
    if sr!=44100: x=S.resample_poly(x,44100,sr)
    return x
sr=44100
def onsets(x,thr=8):
    h=S.sosfilt(S.butter(2,700,'high',fs=sr,output='sos'),x); n=44 # 1ms
    e=np.sqrt(np.convolve(h**2,np.ones(n)/n,'same'))[::22]; le=20*np.log10(e+1e-5); on=[]
    pk,_=S.find_peaks(le,distance=5)
    for p in pk:
        a=max(0,p-8); 
        if a==p: continue
        if le[p]-np.median(le[a:max(a+1,p-2)])>thr and le[p]>-45: on.append((p*22/sr,le[p]))
    return h,np.array(on)
if __name__=='__main__':
    for fn in sys.argv[1:]:
        x=load(fn); h,on=onsets(x); t,l=on[:,0],on[:,1]; print(fn,'n',len(on),'rate/s in window',round(len(on)/((abs(x)>1e-4).sum()/sr),1))
        # Single cracks: peak frequency, spectral centre, decay to -10/-20 dB
        pf,cen,d10,d20,sp=[],[],[],[],[]
        for a,b in zip(t,l):
            i=int(a*sr); s=h[max(0,i-30):i+260]; 
            if len(s)<290 or b<-26: continue
            F=abs(np.fft.rfft(s*np.hanning(580)[290:],4096))**2; f=np.fft.rfftfreq(4096,1/sr); sp.append(F/F.sum()); pf.append(f[F.argmax()]); cen.append((F*f).sum()/F.sum())
            en=np.sqrt(np.convolve(h[i:i+1300]**2,np.ones(33)/33,'same')); L=20*np.log10(en/en[:60].max()+1e-6); 
            for th,o in((-10,d10),(-20,d20)):
                w=np.where(L[20:]<th)[0]; o.append((w[0]+20)/sr*1000 if len(w) else 29)
        q=lambda v:np.round(np.percentile(v,[10,25,50,75,90]),1)
        print(' loud clicks',len(pf),'peak f',q(pf),'centroid',q(cen),'\n -10dB ms',q(d10),'-20dB ms',q(d20)); print(' level',q(l),'interval ms',q(np.diff(t)*1000))
        m=np.mean(sp,0); f=np.fft.rfftfreq(4096,1/sr); print(' mean spectrum dB',' '.join('%d:%.0f'%(k,10*np.log10(m[(f>=k*.84)&(f<k*1.19)].mean()+1e-12)) for k in (700,1000,1400,2000,2800,4000,5600,8000,11000,16000)))
