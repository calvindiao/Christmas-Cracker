# Reports several seeds together: mean ± standard deviation
import sys,glob,io,re,contextlib,numpy as np; sys.path.insert(0,'/home/user/scripts'); sys.argv=[sys.argv[0]]+sys.argv[1:]
args=sys.argv[1:]; sys.argv=['x']; from cmp import feat
from clicks import *
def one(f):
    b=io.StringIO()
    with contextlib.redirect_stdout(b): sp=feat(f)
    t=b.getvalue(); g=lambda k:float(re.search(k+r' (-?[\d.]+)',t).group(1)); return sp,[g('rms'),g('bed'),g('kurt'),g('loud/s'),g('flutter')]
ref,rv=one('ref/ref.wav'); print('%-10s'%'video',' '.join('%s %.1f'%z for z in zip(('rms','bed','kurt','loud/s','flutter'),rv)))
for tag in args:
    for g in ('ref','one','grab','taps'):
        fs=sorted(glob.glob('o/m_%s_%s_*.wav'%(tag,g)))
        if not fs: continue
        R=[one(f) for f in fs]; V=np.array([r[1] for r in R]); d=[np.sqrt(((r[0]-ref)[2:12]**2).mean()) for r in R]
        print('%-10s'%(tag+' '+g),' '.join('%s %.1f±%.1f'%(k,m,s) for k,m,s in zip(('rms','bed','kurt','loud/s','flutter'),V.mean(0),V.std(0))),'spec %.1f±%.1f dB'%(np.mean(d),np.std(d)))
