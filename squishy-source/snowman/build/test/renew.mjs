// renew.mjs <dir>: after wrinkling and stirring, take a new toy and compare with a fresh start. The film must be flat again
import { chromium } from '/opt/node-tools/node_modules/playwright/index.mjs';
import http from 'http'; import fs from 'fs'; import path from 'path';
const dir=process.argv[2],mt={'.js':'text/javascript','.html':'text/html'};
const srv=http.createServer((q,r)=>{const f=path.join(dir,decodeURIComponent(q.url.split('?')[0])); if(!fs.existsSync(f)||fs.statSync(f).isDirectory()){r.writeHead(404);return r.end();} r.writeHead(200,{'content-type':mt[path.extname(f)]||'application/octet-stream'});fs.createReadStream(f).pipe(r);}).listen(0);
await new Promise(r=>srv.on('listening',r));
const b=await chromium.launch({executablePath:'/usr/bin/google-chrome',args:['--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist','--no-sandbox']}),p=await b.newPage({viewport:{width:450,height:600}});
p.on('pageerror',e=>console.log('[err]',e.message)); await p.route(/fonts\.g/,r=>r.abort()); await p.goto(`http://localhost:${srv.address().port}/index.html`); await p.waitForFunction(()=>window.__toy,null,{timeout:60000}); await p.evaluate(()=>__toy.stop());
const go=n=>p.evaluate(n=>{for(let i=0;i<n;i++){__toy.tick(1/60);if(i%4==0)__toy.pre()}},n), snap=n=>p.evaluate(()=>{__toy.draw(); return document.querySelector('canvas').toDataURL('image/jpeg',.95);}).then(u=>fs.writeFileSync(`shots/rn-${n}.jpg`,Buffer.from(u.split(',')[1],'base64')));
await go(5); await snap(0); await p.evaluate(()=>{__toy.sim.press('a',1.9,2.6,{r:.5});__toy.sim.press('b',0,-1,{r:.5})}); await go(20); for(let i=0;i<8;i++){ await p.evaluate(i=>{__toy.sim.move('a',1.9*Math.cos(i),2.4*Math.sin(i));__toy.sim.move('b',-1.6*Math.cos(i),-2*Math.sin(i))},i); await go(8);} await p.evaluate(()=>{__toy.sim.release('a');__toy.sim.release('b')}); await go(10); await snap(1);
await p.evaluate(()=>__toy.renew()); await go(240); await snap(2); await b.close(); srv.close();
