import sys,numpy as np; sys.path.insert(0,'scripts'); from clicks import *
C=(200,300,450,700,1000,1400,2000,2800,4000,5600,8000,11000,16000)
def feat(fn):
    x=load(fn); h=S.sosfilt(S.butter(4,400,'high',fs=sr,output='sos'),x); n=int(.02*sr)
    r=np.array([np.sqrt((h[i:i+n]**2).mean()) for i in range(0,len(h)-n,n)]); L=20*np.log10(r+1e-6); s=np.convolve(L,np.ones(5)/5,'same'); on=s>s.max()-9
    seg=[];i=0
    while i<len(on):
        if on[i]:
            j=i
            while j<len(on) and on[max(0,j-3):j+3].any(): j+=1
            if (j-i)*.02>.18: seg.append((i*n,j*n))
            i=j
        else: i+=1
    q=lambda v,p=(10,50,90):' '.join('%.1f'%k for k in np.percentile(v,p))
    B=np.concatenate([x[a:b] for a,b in seg]); hB=np.concatenate([h[a:b] for a,b in seg]); f,P=S.welch(B,sr,nperseg=1024); sp=np.array([10*np.log10(P[(f>=k*.84)&(f<k*1.19)].mean()+1e-15) for k in C]); sp-=sp[5:9].mean()
    _,o=onsets(B); lev=o[:,1]; loud=o[lev>np.median(20*np.log10(abs(hB)+1e-6))+12]
    med=[20*np.log10(np.median(abs(h[a:b]))+1e-6) for a,b in seg]; rm=[20*np.log10(h[a:b].std()) for a,b in seg]
    # 20ms fluctuation
    fl=np.concatenate([L[a//n+2:b//n-2]-np.convolve(L,np.ones(9)/9,'same')[a//n+2:b//n-2] for a,b in seg])
    print('%-14s bursts %d len %s | rms %.1f bed %.1f crest %.1f kurt %.1f | loud/s %.0f all/s %.0f lvl %s | flutter %.1f dB | clip%% %.3f'%(fn.split('/')[-1],len(seg),q([(b-a)/sr for a,b in seg]),np.mean(rm),np.mean(med),20*np.log10(abs(hB).max()/hB.std()),((hB/hB.std())**4).mean(),len(loud)/len(B)*sr,len(o)/len(B)*sr,q(lev),fl.std(),(abs(x)>.97).mean()*100))
    print('   spec',' '.join('%d:%+.0f'%(c,v) for c,v in zip(C,sp))); return sp
if __name__=="__main__":
  a=[feat(f) for f in sys.argv[1:]]
  for f,v in zip(sys.argv[2:],a[1:]): print('  spec diff rms 450-11k: %.1f dB'%np.sqrt(((v-a[0])[2:12]**2).mean()),f)
