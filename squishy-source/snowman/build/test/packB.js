const sq=!(await p.evaluate(()=>__toy.sim.inset(0,3.6)>0)),ky=sq?1.4:1.4,yy=sq?-.1:0,sw=sq?.9:1.7;
await p.evaluate(([ky,yy,sw])=>{window.kn=(a,b)=>{const S=__toy.sim;for(let i=a;i<b;i++){const t=i/60,q=t*5,r=1+.6*Math.sin(t*1.7);S.move('k',Math.cos(q)*r*(yy?1.5:1.2)+.6*Math.sin(t*.9),yy+Math.sin(q*1.03)*r*ky+sw*Math.sin(t*.55+.6));__toy.tick(1/60);if(i%4==0)__toy.pre()}};__toy.sim.press('k',0,-.6,{r:.5})},[ky,yy,sw]);
let last=0;for(const s of [2,5,12,25]){await p.evaluate(([a,b])=>kn(a*60,b*60),[last,s]);last=s;await snap('1'+s.toString().padStart(2,'0')+'s_knead');}
await p.evaluate(()=>{__toy.sim.release('k');for(let i=0;i<120;i++){__toy.tick(1/60);if(i%6==0)__toy.pre()}});await snap('190stopped2s');
