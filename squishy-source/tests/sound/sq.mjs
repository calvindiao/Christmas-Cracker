// How many squeezes of the whole toy finish it, how the reduced mode differs in feel from the full one, and the time per step
import fs from 'fs';const {createSim}=await import(process.argv[2]+'/sim.js');
const J=JSON.parse(fs.readFileSync(process.argv[2]+'/model.json'));const u=new Uint8Array(Buffer.from(J.b64,'base64'));const T={int16:Int16Array,int8:Int8Array,uint8:Uint8Array,uint16:Uint16Array,uint32:Uint32Array,float32:Float32Array};
const M={h:J.h,l0:J.l0,dim:J.dim,top_:J.top,bag_:J.bag_};for(const k in J.arrays){const a=J.arrays[k];M[k]=new T[a.t](u.buffer.slice(a.o,a.o+a.n*T[a.t].BYTES_PER_ELEMENT));}
const S=createSim(M);const run=(n)=>{for(let i=0;i<n;i++)S.step(1/60)};
const SPOT = [[-.8, -.2], [.8, -.2], [-.85, -1.9], [.85, -1.9], [-.45, 1.6], [.45, 1.5], [0, -.9], [-1.6, -.1], [1.6, -.1], [0, 2.4], [0, .35], [-.9, -2.6], [.9, -2.6], [0, 1.0]];
for(const hold of[.75,1.0,1.4]){const cnt=[];let ex='';for(let t=0;t<4;t++){S.reset();const pr=[];let k=0;for(;k<9;k++){const s=[];
  for (const [p] of SPOT.map(p => p.map(v => v + (Math.random() - .5) * .45)).map(p => [p, (S.tap(...p) || 0) + Math.random() * .22]).sort((a, b) => b[1] - a[1])) if (s.length < 4 && s.every(q => Math.hypot(q[0] - p[0], q[1] - p[1]) > .95)) s.push(p);
  s.forEach(([x,y],i)=>{S.press('g'+i,x,y,{r:.58,max:.8,rate:.8+Math.random()*.5});run(3)});run(6);s.forEach(([x,y],i)=>S.move('g'+i,x*.62,y*.7-.05));run(Math.round(hold*60)-18);s.forEach((_,i)=>S.release('g'+i));run(16);pr.push((S.progress*100)|0);}cnt.push(pr.join(' '));ex=pr.join(' ')}console.log('hold',hold,'squeezes to finish','\n  '+cnt.join('\n  '));}
