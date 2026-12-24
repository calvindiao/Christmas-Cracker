# Measurements of the second round: envelope of each burst, loud cracks, gaps, and whether sound comes before or after the break. The video has no physics log, so the first loud sound marks the start
import sys,json,os,glob,numpy as np; sys.path.insert(0,'/home/user/scripts'); from clicks import *
def env(h,ms=20):
    n=int(ms*.001*sr); c=np.concatenate([[0],np.cumsum(h**2)]); hop=int(.005*sr); i=np.arange(0,len(h)-n,hop); return i/sr,10*np.log10((c[i+n]-c[i])/n+1e-9)   # t = start of the window
def bursts(x):
    h=S.sosfilt(S.butter(4,400,'high',fs=sr,output='sos'),x); t,L=env(h); sm=np.convolve(L,np.ones(17)/17,'same'); on=sm>np.percentile(sm,97)-11; seg=[]; i=0
    while i<len(on):
        if on[i]:
            j=i
            while j<len(on) and on[j:j+14].any(): j+=1
            if (j-i)*.005>.16: seg.append((t[i],t[min(j,len(t)-1)]))
            i=j
        else: i+=1
    return h,t,L,seg
def first(h,a,b,rel=9):  # First sound in the section that is close to the loudest
    p=np.abs(h[int(a*sr):int(b*sr)]); 
    if len(p)==0: return None
    k=np.where(p>p.max()*10**(-rel/20))[0]; return a+k[0]/sr if len(k) else None
def run(fn,verbose=False):
    x=load(fn); h,t,L,seg=bursts(x); j=fn.replace('.wav','.json'); tr=json.load(open(j))['trace'] if os.path.exists(j) else None
    st=[]; lead=[]
    if tr:   # The moment of the real break in the physics: full turns true, or many bonds break in this frame
        prev=0; last=-1
        for q in tr:
            f=sum(z[2] for z in q[3]); 
            if (q[2]>.3) and q[0]-last>.15:
                a=first(h,q[0]-.03,q[0]+.12,8); st.append(q[0]); last=q[0]; lead.append((a-q[0])*1000 if a else np.nan)
    if not st: st=[first(h,a-.03,min(b,a+.15),10) for a,b in seg]; st=[s for s in st if s]
    E=[]
    for s in st:
        k=np.arange(0,.5,.05)+s; E.append([10*np.log10((h[int(q*sr):int((q+.05)*sr)]**2).mean()+1e-9) if (q+.05)*sr<len(h) else np.nan for q in k])
    _,on=onsets(x); ot,ol=on[:,0],on[:,1]; peak=np.percentile(L,99)
    loud=[((ot>s)&(ot<s+.35)&(ol>-22)).sum()/.35 for s in st]
    G=[]; gr=[]; gl=[]
    ed=[(a,b) for a,b in seg]
    for (a,b),(c,d) in zip(ed,ed[1:]):
        if .18<c-b<1.2:
            u=(t>b+.06)&(t<c-.05); 
            if u.sum()<6: continue
            G.append(np.median(L[u])); v=(ot>b+.06)&(ot<c-.05); gr.append((v&(ol>-27)).sum()/(c-b-.11)); gl+=list(ol[v&(ol>-27)])
    r=dict(E=np.nanmean(np.array(E),0) if E else np.full(10,np.nan),loud=np.mean(loud) if loud else np.nan,gap=np.mean(G) if G else np.nan,gapn=np.mean(gr) if gr else np.nan,gapl=np.median(gl) if gl else np.nan,lead=np.nanmedian(lead) if lead else np.nan,n=len(st),seg=[(round(a,2),round(b-a,2)) for a,b in seg])
    return r
if __name__=='__main__':
    for tag in sys.argv[1:]:
        fs=sorted(glob.glob(tag)) ; R=[run(f) for f in fs]; m=lambda k:'%.1f±%.1f'%(np.nanmean([r[k] for r in R]),np.nanstd([r[k] for r in R]))
        print('%-22s'%tag.split('/')[-1],'n',[r['n'] for r in R],'envelope/50ms',' '.join('%.0f'%v for v in np.nanmean([r['E'] for r in R],0)),'| loud/s',m('loud'),'| gap dB',m('gap'),'cracks/s',m('gapn'),'crack dB',m('gapl'),'| sound late ms',m('lead'))
        if '-v' in os.environ.get('V',''): print('   ',[r['seg'] for r in R])
