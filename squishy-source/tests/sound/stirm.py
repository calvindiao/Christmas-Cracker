# Wild stirring in parts of 1.5 seconds: loud cracks per second, spectral centre, level, breaks, f.k, and the level before and after release
import sys,json,numpy as np; sys.path.insert(0,'/home/user/scripts'); from clicks import *
for fn in sys.argv[1:]:
    x=load(fn); h=S.sosfilt(S.butter(4,150,'high',fs=sr,output='sos'),x); J=json.load(open(fn.replace('.wav','.json'))); tr=J['trace']; _,on=onsets(x); print(fn)
    if 'stir' in fn:
        for a in np.arange(.3,12.3,1.5):
            s=h[int(a*sr):int((a+1.5)*sr)]; o=on[(on[:,0]>a)&(on[:,0]<a+1.5)&(on[:,1]>-30)]; f,P=S.welch(s,sr,nperseg=1024); hh=S.sosfilt(S.butter(4,2500,'high',fs=sr,output='sos'),x) if a<.4 else hh; cr=sum(1 for t0,_ in o if 10*np.log10((hh[int(t0*sr)-40:int(t0*sr)+90]**2).mean()+1e-9)>10*np.log10((h[int(t0*sr)-40:int(t0*sr)+90]**2).mean()+1e-9)-4); q=[z for z in tr if a<z[0]<=a+1.5]; print('  %4.1fs loud %4.1f/s of which crisp %4.1f/s centre %4.0f Hz level %.1f dB breaks %4.0f/s k %.2f I %.2f'%(a,len(o)/1.5,cr/1.5,(f*P).sum()/P.sum(),10*np.log10((s**2).mean()+1e-9),sum(z[1] for z in q)/1.5,np.mean([z[3][0][7] for z in q if z[3]] or [0]),np.mean([z[3][0][6] for z in q if z[3]] or [0])))
    for u in [e for e in J['ev'] if e['k']=='u']:
        L=lambda a,b:10*np.log10((h[int((u['t']+a)*sr):int((u['t']+b)*sr)]**2).mean()+1e-9); pk=max(L(i*.01,i*.01+.02) for i in range(0,18)); print('  release %.2f: before %.0f | 0-60 %.0f 60-120 %.0f 120-200 %.0f 200-400 %.0f | peak(20ms) %.0f dB'%(u['t'],L(-.15,0),L(0,.06),L(.06,.12),L(.12,.2),L(.2,.4),pk))
