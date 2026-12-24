import { createRequire } from 'module'; const { chromium } = createRequire('/opt/node-tools/node_modules/')('playwright'); import http from 'http'; import fs from 'fs'; import path from 'path';
const dir='/tmp/w/sn/web', mt={js:'text/javascript',html:'text/html',json:'application/json',jpg:'image/jpeg'};
const srv=http.createServer((q,r)=>{const f=path.join(dir,q.url.split('?')[0].replace(/^\/$/,'/index.html'));fs.readFile(f,(e,b)=>{if(e){r.writeHead(404);return r.end()}r.writeHead(200,{'content-type':mt[f.split('.').pop()]||'text/plain'});r.end(b)})}).listen(0);
const b=await chromium.launch({executablePath:'/usr/bin/google-chrome',args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']});
const c=await b.newContext({viewport:{width:390,height:780},hasTouch:true,isMobile:true,deviceScaleFactor:1});const p=await c.newPage();
p.on('console',m=>{const t=m.text();if(m.type()=='error'&&!/ERR_FAILED/.test(t))console.log('CONSOLE',t.slice(0,300))});p.on('pageerror',e=>console.log('PAGEERR',e.message));await p.route('https://fonts.*/**',r=>r.abort());
await p.goto(`http://localhost:${srv.address().port}/`);await p.waitForFunction('window.__toy',null,{timeout:60000});await p.waitForTimeout(1500);
const sh=async n=>{await p.screenshot({path:`ck_${n}.jpg`,type:'jpeg',quality:85,timeout:60000})};const st=()=>p.evaluate(()=>({pct:document.getElementById('pct').textContent,hint:document.getElementById('hint').textContent,ov:document.getElementById('load')?.className??'gone',w:document.documentElement.scrollWidth}));
await sh('0');console.log('open',JSON.stringify(await st()));
if(await p.$('#go:not([hidden])'))await p.tap('#go').catch(e=>console.log('go',e.message.slice(0,80)));await p.waitForTimeout(1500);console.log('go',JSON.stringify(await st()));


await p.evaluate(()=>{window.E=[];const b=document.getElementById('snd');for(const t of ['pointerdown','pointerup','pointercancel','click'])b.addEventListener(t,()=>E.push(t+Math.round(performance.now())+b.textContent))});
const T=async n=>{await p.waitForTimeout(1500);console.log(n,await p.textContent('#snd'),JSON.stringify(await p.evaluate(()=>E.splice(0))))};
await p.tap('#snd');await T('tap');await p.tap('#snd');await T('tap');await p.click('#snd');await T('mouse');await p.evaluate(()=>document.getElementById('snd').click());await T('js');await p.keyboard.press('m');await T('key');
await b.close();srv.close();
