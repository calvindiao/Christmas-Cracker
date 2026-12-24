# 26 seconds of steady kneading in parts of 2.5 seconds: does the sound follow the stages of breaking
import sys,json,glob,numpy as np; sys.path.insert(0,'/home/user/scripts'); from clicks import *
for g in sys.argv[1:]:
    R=[]
    for f in sorted(glob.glob(g)):
        x=load(f); h=S.sosfilt(S.butter(4,150,'high',fs=sr,output='sos'),x); hi=S.sosfilt(S.butter(4,2000,'high',fs=sr,output='sos'),x); lo=S.sosfilt(S.butter(4,[150,1200],'band',fs=sr,output='sos'),x); tr=json.load(open(f.replace('.wav','.json')))['trace']; _,on=onsets(x); ot,ol=on[:,0],on[:,1]; r=[]
        for a in np.arange(.3,26.6,2.5):
            b=a+2.5; s=h[int(a*sr):int(b*sr)]; F=np.abs(np.fft.rfft(s))**2; fr=np.fft.rfftfreq(len(s),1/sr); w=int(.1*sr); lv=np.array([10*np.log10((s[i:i+w]**2).mean()+1e-9) for i in range(0,len(s)-w,w)]); e=lambda y:10*np.log10((y[int(a*sr):int(b*sr)]**2).mean()+1e-9); q=(ot>=a)&(ot<b); fing=[z for t in tr if a<=t[0]<b for z in t[3]]
            r.append([10*np.log10((s**2).mean()+1e-9),e(hi),e(lo),(q&(ol>-22)).sum()/2.5,(q&(ol>-34)).sum()/2.5,(F*fr).sum()/F.sum(),lv.std(),np.percentile(np.abs(s),99.9),sum(t[1] for t in tr if a<=t[0]<b)/2.5,np.mean([z[7] for z in fing]) if fing else np.nan])
        R.append(r)
    R=np.mean(R,0); print(g.split('/')[-1]); print('  s     level high  low   loud/s fine/s  centre fluct pk99.9 brk/s k')
    for a,r in zip(np.arange(.3,26.6,2.5),R): print('  %4.1f %6.1f %5.1f %5.1f %6.1f %6.1f %6.0f %5.1f %6.2f %5.0f %5.2f'%(a,*r))
