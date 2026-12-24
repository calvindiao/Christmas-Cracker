// Mouse, keyboard, landscape, switching to the background, mute: real AudioContext
import { createRequire } from 'module'; import http from 'http'; import fs from 'fs'; import path from 'path';
const { chromium } = createRequire('/opt/node-tools/node_modules/')('playwright'); const [dir, mode] = process.argv.slice(2);
const mime = { '.html': 'text/html', '.js': 'text/javascript', '.json': 'application/json', '.jpg': 'image/jpeg' };
const srv = http.createServer((q, r) => { const f = path.join(dir, q.url.split('?')[0].replace(/\/$/, '/index.html')); fs.readFile(f, (e, b) => { r.writeHead(e ? 404 : 200, { 'content-type': mime[path.extname(f)] || 'application/octet-stream' }); r.end(b); }); }).listen(0);
const b = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--autoplay-policy=document-user-activation-required'] });
const land = mode === 'land', cx = await b.newContext(land ? { viewport: { width: 740, height: 340 }, hasTouch: true, isMobile: true } : { viewport: { width: 360, height: 420 } }), p = await cx.newPage(); let errs = 0; p.on('pageerror', e => { errs++; console.log('[pageerror]', e.message); });
await p.goto(`http://localhost:${srv.address().port}/`); await p.waitForFunction(() => window.__toy); await p.waitForTimeout(500);
const st = n => p.evaluate(n => n + ' ' + JSON.stringify({ ctx: __toy.audio.ctx?.state, on: __toy.audio.on, load: !!document.querySelector('#load.ready'), fingers: __toy.sim.fingers.size, prog: +__toy.sim.progress.toFixed(3), hint: document.getElementById('hint').textContent, snd: document.getElementById('snd').textContent, v: __toy.audio.voices }), n).then(s => console.log(s));
const until = async f => { for (let i = 0; i < 80; i++) { if (await p.evaluate(f)) return true; await p.waitForTimeout(100); } return false; };
if (land) { await st('loaded in landscape'); await p.screenshot({ path: 'o/land0.jpg', type: 'jpeg' }); await p.touchscreen.tap(300, 170); await p.waitForTimeout(1200); await st('after one tap'); await p.screenshot({ path: 'o/land1.jpg', type: 'jpeg' }); }
else {
  await st('loaded with mouse'); await p.mouse.move(180, 210); await p.mouse.down(); await until(() => __toy.sim.progress > .01); await st('hold'); await p.mouse.move(200, 230, { steps: 3 }); await p.mouse.up(); await until(() => !__toy.sim.fingers.size); await st('release');
  await p.focus('#c'); await p.keyboard.down('Space'); await until(() => __toy.sim.fingers.size > 2); await st('Space squeezes all'); await p.keyboard.up('Space'); await until(() => !__toy.sim.fingers.size); await st('Space released');
  await p.keyboard.press('m'); await st('M mutes'); await p.keyboard.press('m'); await st('M unmutes'); await p.keyboard.press('r'); await until(() => __toy.sim.progress === 0); await until(() => Math.abs(__toy.toy.position.x) < .1); await st('R new toy');
}
console.log('page errors', errs); await b.close(); srv.close();
