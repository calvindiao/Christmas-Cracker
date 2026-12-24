# Each light tap: loudest sound, time to fall to -12/-20 dB, number of sounds in that time, how deep the gap before the next one is, how many bonds broke
import sys,json,numpy as np; sys.path.insert(0,'/home/user/scripts'); from clicks import *
for fn in sys.argv[1:]:
    x=load(fn); h=S.sosfilt(S.butter(4,400,'high',fs=sr,output='sos'),x); J=json.load(open(fn.replace('.wav','.json'))); d=[e for e in J['ev'] if e['k']=='d']; u=[e for e in J['ev'] if e['k']=='u']; tr=J['trace']; n=int(.005*sr)
    L=np.array([10*np.log10((h[i:i+n]**2).mean()+1e-9) for i in range(0,len(h)-n,n)]); _,on=onsets(x); print(fn)
    for a,b,c in zip(d,u,[e['t'] for e in d[1:]]+[a['t']+.6 for a in d[-1:]]):
        c=min(c,a['t']+.6); i,j=int(a['t']/.005),min(len(L),int(c/.005)+6); s=L[i:j]
        if len(s)<5: continue
        p=s.argmax(); t12=np.where(s>s.max()-12)[0]; t20=np.where(s>s.max()-20)[0]; o=on[(on[:,0]>a['t'])&(on[:,0]<c+.03)&(on[:,1]>s.max()-14)]
        br=sum(q[1] for q in tr if a['t']<q[0]<=c); fu=max([z[2] for q in tr if a['t']<q[0]<=c for z in q[3]] or [0])
        print('  press %3d ms | start %3d ms peak %.0f dB | within -12dB for %3d ms, -20dB %3d ms | %d loud cracks | valley %.0f dB | breaks %d collapsed %d'%((b['t']-a['t'])*1000,p*5,s.max(),(t12[-1]-t12[0]+1)*5,(t20[-1]-t20[0]+1)*5,len(o),np.sort(s)[:max(2,len(s)//8)].mean(),br,fu))
