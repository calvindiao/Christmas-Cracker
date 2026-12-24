// node sh.mjs <webdir> <prefix> <width> <height> <scenes,comma>  Scenes do not affect each other (each gets a new toy with a fixed seed)
import { chromium } from '/opt/node-tools/node_modules/playwright/index.mjs';
import http from 'http'; import fs from 'fs'; import path from 'path';
const [,, dir, out, W='800', H='1000', want='rest'] = process.argv, SEED=+(process.env.SEED||12345);
const mt={'.js':'text/javascript','.html':'text/html','.json':'application/json','.jpg':'image/jpeg'};
const srv=http.createServer((q,r)=>{const u=q.url.split('?')[0],f=path.join(dir,u==='/'?'index.html':u); if(!fs.existsSync(f)||fs.statSync(f).isDirectory()){r.writeHead(404);return r.end();} r.writeHead(200,{'content-type':mt[path.extname(f)]||'application/octet-stream'});fs.createReadStream(f).pipe(r);}).listen(0);
await new Promise(r=>srv.on('listening',r));
const b=await chromium.launch({executablePath:'/usr/bin/google-chrome',args:['--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist','--no-sandbox']});
const p=await b.newPage({viewport:{width:+W,height:+H},deviceScaleFactor:+(process.env.DPR||1)});
p.on('console',m=>{const t=m.text(); if(m.type()==='error'||/ERROR|shader/i.test(t)) console.log('[page]',t.slice(0,1500));}); p.on('pageerror',e=>console.log('[err]',e.message)); await p.route(/fonts\.g/,r=>r.abort());
const t0=Date.now(); await p.goto(`http://localhost:${srv.address().port}/`); await p.waitForFunction(()=>window.__toy,null,{timeout:90000}); await p.evaluate(()=>__toy.stop()); if(!process.env.UI) await p.evaluate(()=>document.querySelectorAll('header,nav,#hint,#load').forEach(e=>e.style.display='none')); console.log('loaded',Date.now()-t0);
await p.evaluate(()=>{const T=__toy.tick; let k=0; window.__every=3; __toy.go=dt=>{T(dt); if(++k%window.__every===0) __toy.pre();}; window.D0={...__toy.cam.userData};
  window.fresh=S=>{let s=S; Math.random=()=>{s=(s*16807)%2147483647; return s/2147483647;}; __toy.sim.reset(); __toy.audio.reset(); __toy.renew&&0; __toy.film.reset(); Object.assign(__toy.cam.userData,D0); const o=__toy.orb; o.x=o.y=o.tx=o.ty=0;};
  window.run=n=>{for(let i=0;i<n;i++) __toy.go(1/60);}; window.stir=(n,s0=0)=>{ const S=__toy.sim; window.__every=2; S.press('a',0,-.3,{r:.5}); for(let i=0;i<n;i++){ const t=i/60+s0,a=t*7,r=1+.7*Math.sin(t*1.7); S.move('a',Math.cos(a)*r*1.2+.45*Math.sin(t*2.3),Math.sin(a*1.03)*r*1.15+.5*Math.sin(t*.9)); if(i%2) {__toy.tick(1/60);__toy.up();} else __toy.tick(1/60); if(i%4===3) __toy.pre(); if(i>n-24&&i%4===0) __toy.pre(); } S.release('a'); for(let i=0;i<50;i++){ __toy.tick(1/60); if(i%5===0) __toy.pre(); } window.__every=3; __toy.pre(); }; });
const snap=async n=>{ const d=await p.evaluate(()=>{__toy.draw();return document.getElementById('c').toDataURL('image/jpeg',.93)}); fs.writeFileSync(`${out}-${n}.jpg`,Buffer.from(d.split(',')[1],'base64')); console.log(n,Date.now()-t0);};
const ev=(f,a)=>p.evaluate(f,a), view=(x,y,d,ox=0,oy=0)=>ev(([x,y,d,ox,oy])=>{const o=__toy.orb; o.x=o.tx=ox; o.y=o.ty=oy; Object.assign(__toy.cam.userData,{x,y,d});},[x,y,d,ox,oy]);
const SC={
 rest:async()=>{await snap('rest');}, star:async()=>{await view(.55,.1,3.2);await snap('star');}, thread:async()=>{await view(-1.9,2.1,3.2);await snap('thread');},
 close:async()=>{await view(0,-.2,9);await snap('close');}, hw:async()=>{await view(0,3.6,7);await snap('hw');}, side:async()=>{await view(0,.3,D,.5,-.35);await snap('side');},
 tap:async()=>{await ev(()=>{__toy.sim.press('a',-.6,-.9,{r:.5});run(6);__toy.sim.release('a');run(50);});await snap('tap');},
 press:async()=>{await ev(()=>{__toy.sim.press('a',-.6,-.9,{r:.5});run(48);});await snap('press');await ev(()=>{__toy.sim.release('a');run(60);});await snap('pressup');},
 tree:async()=>{await ev(()=>{__toy.sim.press('a',.65,-.45,{r:.5});run(48);});await snap('tree');},
 pinch:async()=>{await ev(()=>{const s=__toy.sim;s.press('a',-.7,-.6,{r:.52});s.press('b',.6,-.5,{r:.52});run(30);for(let i=0;i<40;i++){s.move('a',-.7+i*.009,-.6+i*.004);s.move('b',.6-i*.009,-.5+i*.004);run(1);}});await snap('pinch');},
 drag:async()=>{await ev(()=>{const s=__toy.sim;s.press('a',1.2,1.1,{r:.52});run(20);for(let i=0;i<70;i++){const t=i/70;s.move('a',1.2-2.3*t,1.1-2.2*t*t);run(1);}s.release('a');run(40);});await snap('drag');}};
SC.seq=async()=>{ const F=[2,5,8,10,13,20,40]; let k=0; await ev(()=>__toy.sim.press('a',-.5,-.8,{r:.5})); for(const f of F){ await ev(n=>run(n),f-k); k=f; await snap('q'+String(f).padStart(2,'0')); } await ev(()=>{__toy.sim.release('a');run(6);}); await snap('r06'); await ev(()=>run(114)); await snap('r120'); };
SC.all=async()=>{ let k=0; for(const n of [3,11]){ await ev(m=>{const A=document.getElementById('all'),O={bubbles:true,pointerId:1,pointerType:'mouse',button:0,isPrimary:true}; for(let q=0;q<m;q++){ A.dispatchEvent(new PointerEvent('pointerdown',O)); for(let f=0;f<78;f++){ if(f===6) A.dispatchEvent(new PointerEvent('pointerup',O)); __toy.go(1/60);} } },n-k); k=n; console.log('all',n,await ev(()=>__toy.sim.progress/.38)); await snap('all'+n);} };
SC.again=async()=>{ await ev(()=>{stir(240); __toy.renew(); run(150); __toy.sim.fingers.clear(); let s=12345; Math.random=()=>{s=(s*16807)%2147483647; return s/2147483647;};}); console.log('progress after new toy',await ev(()=>__toy.sim.progress)); await snap('again0'); await ev(()=>{const s=__toy.sim;s.press('a',1.2,1.1,{r:.52});run(20);for(let i=0;i<70;i++){const t=i/70;s.move('a',1.2-2.3*t,1.1-2.2*t*t);run(1);}s.release('a');run(40);}); await snap('again1'); };
SC.two=async()=>{ await ev(()=>{const s=__toy.sim; for(const [x,y] of [[-.6,-.9],[-.5,-.8]]){ s.press('a',x,y,{r:.5}); run(30); s.release('a'); run(25);} }); await snap('two'); };
for(const s of [2,5,10,15,25,40]) SC['stir'+s]=async()=>{await ev(n=>stir(n),s*60);console.log('fill',await ev(()=>[__toy.sim.fill(),__toy.sim.progress/.38]));await snap('stir'+s);};
SC.steps=async()=>{ let t=0; for(const s of [2,5,12,25]){ await ev(([n,q])=>stir(n,q),[(s-t)*60,t]); t=s; console.log('fill',s,await ev(()=>[__toy.sim.fill().toFixed(3),(__toy.sim.progress/.38).toFixed(3)]));await snap('s'+s);} };
const D=await ev(()=>D0.d);
for(const s of want.split(',')){ await ev(S=>fresh(S),SEED); await SC[s](); }
await b.close(); srv.close();
