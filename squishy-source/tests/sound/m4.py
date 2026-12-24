# Measurements of the fourth round
import sys,json,glob,numpy as np; sys.path.insert(0,'/home/user/scripts'); from clicks import *
bp=lambda x,a,b:S.sosfilt(S.butter(3,[a,b],'band',fs=sr,output='sos'),x)
def rms(h,a,b): s=h[max(0,int(a*sr)):int(b*sr)]; return 10*np.log10((s**2).mean()+1e-9) if len(s) else np.nan
def bands(fn,segs=None):
    from m2 import bursts
    x=load(fn); _,_,_,seg=bursts(x); B=np.concatenate([x[int(a*sr):int(b*sr)] for a,b in seg]); f,P=S.welch(B,sr,nperseg=2048); C=(200,250,315,400,500,700,1000,1400,2000,2800,4000,5600,8000,11000); sp=np.array([10*np.log10(P[(f>=k*.89)&(f<k*1.12)].mean()+1e-15) for k in C]); return C,sp-sp[6:11].mean()
def after(fn):  # Peaks later than 120 ms after release
    x=load(fn); J=json.load(open(fn.replace('.wav','.json'))); U=[e['t'] for e in J['ev'] if e['k']=='u']; D=[e['t'] for e in J['ev'] if e['k']=='d']; r=[]
    for u in U:
        e=min([d for d in D if d>u]+[u+.9]); s=np.abs(x[int((u+.12)*sr):int(min(e,u+.9)*sr)]); pk,_=S.find_peaks(s,height=.12,distance=400); r.append((round(float(s.max()),2),len(pk),int((s[pk]>.3).sum())))
    return r
if __name__=='__main__':
    ref=None; mode=sys.argv[1]
    if mode=='bands':
        C,ref=bands('ref/ref.wav'); print('band Hz ',' '.join('%5d'%c for c in C)); print('video   ',' '.join('%5.1f'%v for v in ref))
        for tag in sys.argv[2:]:
            V=np.mean([bands(f)[1] for f in sorted(glob.glob(tag))],0); print('%-9s'%tag.split('/')[-1][:9],' '.join('%+5.1f'%v for v in V-ref),'(difference)')
    if mode=='after':
        for tag in sys.argv[2:]:
            for f in sorted(glob.glob(tag)): print(f,'120 ms after release (loudest, cracks above .12, cracks above .3):',after(f))
    if mode=='goo':
        for f in sys.argv[2:]:
            x=load(f); y=bp(x,200,1200)[int(6*sr):int(12.2*sr)]; e=y; F=np.fft.rfft(e,2*len(e)); a=np.fft.irfft(np.abs(F)**2); n=len(e); L=np.arange(int(1.2*sr),int(4.6*sr)); c=a[L]/a[0]*n/(n-L); k=c.argmax(); w=int(.1*sr); lv=np.array([10*np.log10((y[i:i+w]**2).mean()+1e-9) for i in range(0,n-w,w)]); print(f,'highest autocorrelation %.2f at %.3f s | 100ms level mean %.1f std %.1f range %.1f..%.1f'%(c[k],L[k]/sr,lv.mean(),lv.std(),np.percentile(lv,5),np.percentile(lv,95)))
    if mode=='grab8':
        for f in sys.argv[2:]:
            x=load(f); h=S.sosfilt(S.butter(4,400,'high',fs=sr,output='sos'),x); e=[rms(h,t,t+.03) for t in np.arange(.3,2.3,.03)]; print(f,' '.join('%.0f'%v for v in e)); P=[]; 
            for i in range(8): s=e[int(i*7):int(i*7)+7]; P.append(max(s)-min(s))
            print('   peak to valley per burst dB',' '.join('%.0f'%v for v in P))
    if mode=='hold':
        for f in sys.argv[2:]:
            x=load(f); h=S.sosfilt(S.butter(4,400,'high',fs=sr,output='sos'),x); tr=json.load(open(f.replace('.wav','.json')))['trace']
            for a in (.3,4.7): print(f,'hold from %.1f, level per 200ms'%a,' '.join('%.0f'%rms(h,a+i*.2,a+i*.2+.2) for i in range(18)),'\n      breaks',' '.join('%d'%sum(q[1] for q in tr if a+i*.2<q[0]<=a+i*.2+.2) for i in range(18)))
