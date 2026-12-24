// reb.mjs <dir> <tag>: one tap and one hold. Is the picture still the same .05 to 2 seconds after release, and how much is left after 2 seconds
import { chromium } from '/opt/node-tools/node_modules/playwright/index.mjs';
import http from 'http'; import fs from 'fs'; import path from 'path'; import { execFileSync } from 'child_process';
const [,,dir,tag]=process.argv; const mt={'.js':'text/javascript','.html':'text/html','.json':'application/json','.jpg':'image/jpeg'};
const srv=http.createServer((q,r)=>{const f=path.join(dir,decodeURIComponent(q.url.split('?')[0])); if(!fs.existsSync(f)||fs.statSync(f).isDirectory()){r.writeHead(404);return r.end();} r.writeHead(200,{'content-type':mt[path.extname(f)]||'application/octet-stream'});fs.createReadStream(f).pipe(r);}).listen(0);
await new Promise(r=>srv.on('listening',r));
const b=await chromium.launch({executablePath:'/usr/bin/google-chrome',args:['--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist','--no-sandbox']});
const p=await b.newPage({viewport:{width:450,height:600}}); p.on('pageerror',e=>console.log('[err]',e.message)); await p.route(/fonts\.g/,r=>r.abort());
await p.goto(`http://localhost:${srv.address().port}/index.html`); await p.waitForFunction(()=>window.__toy,null,{timeout:60000}); await p.evaluate(()=>{__toy.stop(); document.querySelectorAll('header,nav,#hint,#load').forEach(e=>e.style.display='none');});
const go=n=>p.evaluate(n=>{for(let i=0;i<n;i++){__toy.tick(1/60);__toy.pre()}},n), snap=n=>p.evaluate(()=>{__toy.draw(); return document.querySelector('canvas').toDataURL('image/jpeg',.95);}).then(u=>fs.writeFileSync(`shots/${tag}-${n}.jpg`,Buffer.from(u.split(',')[1],'base64')));
for(const [nm,h,x,y] of [['tap',6,.1,-.9],['hold',40,.1,-.9]]){ await p.evaluate(()=>{let s=5;Math.random=()=>{s=(s*16807)%2147483647;return s/2147483647};__toy.sim.reset();}); await go(60); await snap(nm+'0'); await p.evaluate(([x,y])=>__toy.sim.press('a',x,y,{r:.5}),[x,y]); await go(h); await snap(nm+'1'); await p.evaluate(()=>__toy.sim.release('a')); let d=0,i=2; for(const k of [6,20,120]){ await go(k-d); d=k; await snap(nm+(i++)); } }
await b.close(); srv.close();
console.log(execFileSync('python3',['-c',`
import numpy as np
from PIL import Image
for n in('tap','hold'):
    I=[np.asarray(Image.open('shots/${tag}-%s%d.jpg'%(n,i)).convert('RGB')).astype(float) for i in range(5)]
    d=[np.abs(I[i]-I[0]).mean() for i in range(1,5)]; r=np.abs(I[4]-I[2]).mean()
    print(n,'difference from unpressed at press/.1/.33/2 s',[round(x,2) for x in d],'left after 2 s %.0f%%'%(100*d[3]/d[1]),'moved after release %.2f'%r)
`]).toString());
