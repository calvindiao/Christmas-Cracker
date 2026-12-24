import { createRequire } from 'module'; const { chromium } = createRequire('/opt/node-tools/node_modules/')('playwright'); import http from 'http'; import fs from 'fs'; import path from 'path';
const dir='/tmp/w/rev8/snowman', mt={js:'text/javascript',html:'text/html',json:'application/json',jpg:'image/jpeg'};
const srv=http.createServer((q,r)=>{const f=path.join(dir,q.url.split('?')[0].replace(/^\/$/,'/index.html'));fs.readFile(f,(e,b)=>{if(e){r.writeHead(404);return r.end()}r.writeHead(200,{'content-type':mt[f.split('.').pop()]||'text/plain'});r.end(b)})}).listen(0);
const b=await chromium.launch({executablePath:'/usr/bin/google-chrome',args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']});
const c=await b.newContext({viewport:{width:390,height:780},hasTouch:true,isMobile:true,deviceScaleFactor:1});const p=await c.newPage();
p.on('console',m=>{const t=m.text();if(m.type()=='error'&&!/ERR_FAILED/.test(t))console.log('CONSOLE',t.slice(0,300))});p.on('pageerror',e=>console.log('PAGEERR',e.message));await p.route('https://fonts.*/**',r=>r.abort());
await p.goto(`http://localhost:${srv.address().port}/`);await p.waitForFunction('window.__toy',null,{timeout:60000});await p.waitForTimeout(1500);
const sh=async n=>{await p.screenshot({path:`ck_${n}.jpg`,type:'jpeg',quality:85,timeout:60000})};const st=()=>p.evaluate(()=>({pct:document.getElementById('pct').textContent,hint:document.getElementById('hint').textContent,ov:document.getElementById('load')?.className??'gone',w:document.documentElement.scrollWidth}));
await sh('0');console.log('open',JSON.stringify(await st()));
if(await p.$('#go:not([hidden])'))await p.tap('#go').catch(e=>console.log('go',e.message.slice(0,80)));await p.waitForTimeout(1500);console.log('go',JSON.stringify(await st()));

const px=(x,y)=>p.evaluate(([x,y])=>{const v=new __toy.THREE.Vector3(x,y,0).project(__toy.cam);return [(v.x+1)/2*innerWidth,(1-v.y)/2*innerHeight]},[x,y]);
await p.evaluate(()=>{window.L=[];const o=__toy.audio.play.bind(__toy.audio);__toy.audio.play=(...a)=>{L.push(a[0]);return o(...a)}});
for(const [n,x,y] of [['bell',.55,3.65],['eyelet',0,2.66],['ring',0,3.25],['empty',-2.6,4.6],['body',0,-.8]]){const q=await px(x,y);await p.evaluate(()=>{L.length=0});await p.touchscreen.tap(...q);await p.waitForTimeout(900);console.log(n,q.map(Math.round).join(),JSON.stringify(await p.evaluate(()=>L.slice(0,6))),(await st()).pct)}
await p.tap('#snd');await p.waitForTimeout(1200);console.log('snd',await p.textContent('#snd'),await p.getAttribute('#snd','aria-pressed'));
await p.tap('#snd');await p.waitForTimeout(1200);console.log('snd2',await p.textContent('#snd'));
await sh('2');await b.close();srv.close();
