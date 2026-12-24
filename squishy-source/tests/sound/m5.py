# Points from the review of the fourth round: m5.py even|hold|bed|one|low <wav…>
import sys,json,glob,numpy as np; sys.path.insert(0,'/home/user/scripts'); from clicks import *; from m2 import bursts
mode=sys.argv[1]; gs=sys.argv[2:]
bp=lambda x,a,b:S.sosfilt(S.butter(4,[a,b],'band',fs=sr,output='sos'),x)
for g in gs:
    fs=sorted(glob.glob(g)); A=[]; P=[]
    for f in fs:
        x=load(f)
        if mode=='even':
            h,t,L,seg=bursts(x); _,on=onsets(x); ot,ol=on[:,0],on[:,1]
            for a,b in seg:
                b=min(b,a+.45); n=int((b-a)/.025)
                if n<6: continue
                k=np.array([((ot>=a+i*.025)&(ot<a+(i+1)*.025)).sum() for i in range(n)]); r=np.array([np.sqrt((h[int((a+i*.025)*sr):int((a+(i+1)*.025)*sr)]**2).mean()) for i in range(n)]); q=np.array([(10**(ol[(ot>=a+i*.025)&(ot<a+(i+1)*.025)]/20)).sum() for i in range(n)])
                A.append([k.std()/max(.1,k.mean()),r.std()/r.mean(),q.std()/max(1e-6,q.mean()),k.sum()/(n*.025)])
            for (a,b),(c,d) in zip(seg,seg[1:]):
                if .15<c-b<1.2:
                    v=(ot>b+.04)&(ot<c-.04); s=h[int((b+.04)*sr):int((c-.04)*sr)]
                    if v.sum()>3: P.append([10*np.log10((s**2).mean()+1e-9),v.sum()/(c-b-.08),np.percentile(ol[v],90)])
        if mode=='hold':
            G=json.load(open('/home/user/scripts/g_hold.json'))['ev']; tr=json.load(open(f.replace('.wav','.json')))['trace']
            for d,u in ((0,1),(2,3)):
                a,b=G[d]['t']+1,G[u]['t']; s=np.abs(x[int(a*sr):int(b*sr)]); pk,_=S.find_peaks(s,height=.12,distance=int(.004*sr)); br=sum(q[1] for q in tr if a<=q[0]<b)
                big=[(round(a+p/sr,2),round(float(s[p]),2),sum(q[1] for q in tr if abs(q[0]-a-p/sr)<.06)) for p in pk if s[p]>.25]; P.append([s.max(),len(pk),len(big),br]); print('  ',f,'no. %d'%(d//2+1),'loudest %.2f cracks(>.12) %d breaks %d'%(s.max(),len(pk),br),'loud ones (time, peak, breaks nearby)',big[:8])
        if mode=='bed':
            y=bp(x,1500,9000)[int(4*sr):int(12.2*sr)]; F=np.fft.rfft(y,2*len(y)); a=np.fft.irfft(np.abs(F)**2); n=len(y); lg=np.arange(int(.8*sr),int(4.8*sr)); c=np.abs(a[lg]/a[0]*n/(n-lg)); k=c.argmax(); print('  ',f,'1.5–9 kHz highest autocorrelation %.2f at %.3f s'%(c[k],lg[k]/sr))
        if mode=='one':
            h,on=onsets(x)
            for a,b in on:
                i=int(a*sr); s=h[max(0,i-30):i+260]
                if len(s)<290 or b<-26: continue
                F=abs(np.fft.rfft(s*np.hanning(580)[290:],4096))**2; fr=np.fft.rfftfreq(4096,1/sr); e=np.sqrt(np.convolve(h[i:i+1300]**2,np.ones(33)/33,'same')); Lq=20*np.log10(e/e[:60].max()+1e-6); w=np.where(Lq[20:]<-10)[0]; A.append([(F*fr).sum()/F.sum(),(w[0]+20)/sr*1000 if len(w) else 29])
        if mode=='low':
            h,t,L,seg=bursts(x); m=np.zeros(len(x),bool)
            for a,b in seg: m[int(a*sr):int(min(b,a+.35)*sr)]=1
            q=[]
            for lo,hi in ((180,225),(225,280),(280,355),(355,450),(450,560),(560,710),(710,900)): q.append(10*np.log10((bp(x,lo,hi)[m]**2).mean()))
            A.append(np.array(q)-10*np.log10((bp(x,1000,8000)[m]**2).mean()))
    A=np.array(A); P=np.array(P); n=g.split('/')[-1][:14]
    if mode=='even': print(n,'25 ms fluctuation: cracks %.2f level %.2f grain energy %.2f | in bursts %.0f cracks/s'%tuple(A.mean(0)),'| gaps %.1f dB %.0f cracks/s p90 %.1f dB (%d parts)'%(*P.mean(0),len(P)) if len(P) else '')
    if mode=='one': print(n,'single crack centre %.0f Hz -10dB %.2f ms (%d cracks)'%(np.median(A[:,0]),np.median(A[:,1]),len(A)))
    if mode=='hold': print(n,'loudest %.2f mean loud cracks %.1f'%(P[:,0].max(),P[:,2].mean()))
    if mode=='low':
        v=A.mean(0)
        if g==gs[0]: ref=v; print('Hz        200   250   315   400   500   630   800'); print(n,' '.join('%+5.1f'%q for q in v))
        else: print(n,' '.join('%+5.1f'%q for q in v-ref),'(difference)')
