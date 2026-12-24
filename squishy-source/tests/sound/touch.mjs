// Real AudioContext + real touch: does tapping the start screen unlock sound, then press and hold
import { createRequire } from 'module'; import http from 'http'; import fs from 'fs'; import path from 'path';
const { chromium } = createRequire('/opt/node-tools/node_modules/')('playwright'); const dir = process.argv[2];
const mime = { '.html': 'text/html', '.js': 'text/javascript', '.json': 'application/json', '.jpg': 'image/jpeg' };
const srv = http.createServer((q, r) => { const f = path.join(dir, q.url.split('?')[0].replace(/\/$/, '/index.html')); fs.readFile(f, (e, b) => { r.writeHead(e ? 404 : 200, { 'content-type': mime[path.extname(f)] || 'application/octet-stream' }); r.end(b); }); }).listen(0);
const b = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--autoplay-policy=document-user-activation-required'] });
const cx = await b.newContext({ viewport: { width: 390, height: 780 }, hasTouch: true, isMobile: true, deviceScaleFactor: 1 }), p = await cx.newPage(); p.on('pageerror', e => console.log('[pageerror]', e.message));
await p.addInitScript(() => { window.__v = []; navigator.vibrate = v => (__v.push([Math.round(performance.now()), v]), true); });
await p.goto(`http://localhost:${srv.address().port}/`); await p.waitForFunction(() => window.__toy); await p.waitForTimeout(400);
const st = () => p.evaluate(() => ({ ctx: __toy.audio.ctx?.state ?? 'none', load: !!document.getElementById('load'), voices: __toy.audio.voices, prog: +__toy.sim.progress.toFixed(3), hint: document.getElementById('hint').textContent, vib: __v.length }));
console.log('loaded', await st()); await p.screenshot({ path: 'o/t0.jpg', type: 'jpeg', quality: 80 });
await p.touchscreen.tap(190, 400); await p.waitForTimeout(250); console.log('after one tap', await st()); await p.waitForTimeout(900);
const c = await cx.newCDPSession(p), T = (type, x, y) => c.send('Input.dispatchTouchEvent', { type, touchPoints: type === 'touchEnd' ? [] : [{ x, y }] });
await p.touchscreen.tap(190, 420); await p.waitForTimeout(200); console.log('knock', await st());
await T('touchStart', 190, 420); let vmax = 0; for (let i = 0; i < 12; i++) { await p.waitForTimeout(120); if (i > 5) await T('touchMove', 190 + (i - 5) * 6, 420 + (i - 5) * 8); vmax = Math.max(vmax, (await st()).voices); } console.log('press and hold', await st(), 'voices max', vmax); await p.screenshot({ path: 'o/t1.jpg', type: 'jpeg', quality: 80 });
await T('touchEnd'); await p.waitForTimeout(700); console.log('release', await st()); console.log('vibration', JSON.stringify(await p.evaluate(() => __v.slice(0, 14).map((v, i, a) => [i ? v[0] - a[i - 1][0] : 0, v[1]]))));
await b.close(); srv.close();
