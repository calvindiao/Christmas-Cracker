// 按钮在卡顿时点一次只算一次；铃铛能点响
import { chromium } from '/opt/node-tools/node_modules/playwright/index.mjs'; import http from 'http'; import fs from 'fs'; import path from 'path';
const dir=process.argv[2],mt={'.js':'text/javascript','.html':'text/html','.json':'application/json','.jpg':'image/jpeg'};
const srv=http.createServer((q,r)=>{const u=q.url.split('?')[0],f=path.join(dir,u==='/'?'index.html':u);if(!fs.existsSync(f)){r.writeHead(404);return r.end();}r.writeHead(200,{'content-type':mt[path.extname(f)]||'application/octet-stream'});fs.createReadStream(f).pipe(r);}).listen(0);
const b=await chromium.launch({executablePath:'/usr/bin/google-chrome',args:['--use-angle=swiftshader','--enable-unsafe-swiftshader','--no-sandbox']}),p=await b.newPage({viewport:{width:500,height:800}});p.on('pageerror',e=>console.log('ERR',e.message));await p.route(/fonts\.g/,r=>r.abort());
await p.goto(`http://localhost:${srv.address().port}/`);await p.waitForFunction(()=>window.__toy,null,{timeout:60000});await p.evaluate(()=>{__toy.stop();document.getElementById('load')?.click();});await p.waitForTimeout(800);
const id=await p.evaluate(()=>[...document.querySelectorAll('nav button')].map(e=>[e.id,e.textContent]));console.log(JSON.stringify(id));const sid=id.find(x=>/声音/.test(x[1]))[0];
// 每次 pointerup 之后卡 900 毫秒，再来 click
await p.evaluate(s=>document.getElementById(s).addEventListener('pointerup',()=>{const t=performance.now();while(performance.now()-t<900);}),sid);
for(let i=0;i<2;i++){await p.click('#'+sid);await p.waitForTimeout(200);console.log('点',i+1,await p.textContent('#'+sid));}
const r=await p.evaluate(()=>{const c=document.getElementById('c');c.setPointerCapture=()=>{};const V=__toy.toy.position.constructor,out=[],o=__toy.audio.play;let n=[];__toy.audio.play=(...a)=>{n.push(a[0]);return o(...a);};for(const [x,y,l] of [[.73,3.38,'铃铛'],[0,4.3,'星扣'],[0,3.2,'钢环'],[0,2.52,'扣眼']]){n=[];const v=new V(x,y,0).applyMatrix4(__toy.toy.matrixWorld).project(__toy.cam),e={pointerId:1,clientX:(v.x+1)/2*innerWidth,clientY:(1-v.y)/2*innerHeight,bubbles:true,pointerType:'mouse',button:0,buttons:1};c.dispatchEvent(new PointerEvent('pointerdown',e));c.dispatchEvent(new PointerEvent('pointerup',{...e,buttons:0}));for(let i=0;i<30;i++)__toy.tick(1/60);out.push(l+':'+n.join(','));}return out;});console.log(r.join(' | '));
await b.close();srv.close();
