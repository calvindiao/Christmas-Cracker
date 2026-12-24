// node run.mjs <dir> <script.js> <tag> [w h]
import { createRequire } from 'module'; const { chromium } = createRequire('/opt/node-tools/node_modules/')('playwright'); import http from 'http'; import fs from 'fs'; import path from 'path';
const [dir, scr, tag, W = '620', H = '820', touch = ''] = process.argv.slice(2), mt = { js: 'text/javascript', html: 'text/html', json: 'application/json', jpg: 'image/jpeg' };
const srv = http.createServer((q, r) => { const f = path.join(dir, decodeURIComponent(q.url.split('?')[0]).replace(/^\/$/, '/index.html')); fs.readFile(f, (e, b) => { if (e) { r.writeHead(404); return r.end(); } r.writeHead(200, { 'content-type': mt[f.split('.').pop()] || 'text/plain' }); r.end(b); }); }).listen(0);
const b = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] }).catch(() => chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] }));
const p = await b.newPage({ viewport: { width: +W, height: +H }, deviceScaleFactor: +(process.env.DPR || 1), hasTouch: !!touch, isMobile: !!touch });
p.on('console', m => { const t = m.text(); if (!/GPU stall|GL Driver|ReadPixels/.test(t)) console.log('LOG', t.slice(0, 1200)); }); p.on('pageerror', e => console.log('ERR', e.message.slice(0, 800)));
await p.route('https://fonts.*/**', r => r.abort());
await p.addInitScript(s => { window.__s = s; Math.random = () => { __s = (__s * 1664525 + 1013904223) >>> 0; return __s / 4294967296; }; const r = requestAnimationFrame; window.requestAnimationFrame = f => window.__toy ? 0 : r(f); }, +(process.env.SEED || 7));
const t0 = Date.now(); await p.goto(`http://localhost:${srv.address().port}/`); await p.waitForFunction('window.__toy', null, { timeout: 90000 }); await p.evaluate(s => { __toy.stop(); __s = s; __toy.sim.reset(); document.querySelectorAll('header,nav,#hint,#load').forEach(e => e.style.display = 'none'); }, +(process.env.SEED || 7)); console.log('loaded', Date.now() - t0);
const snap = async n => { const d = await p.evaluate(() => { __toy.draw(); return document.getElementById('c').toDataURL('image/jpeg', .93); }); fs.writeFileSync(`${tag}_${n}.jpg`, Buffer.from(d.split(',')[1], 'base64')); };
await new (Object.getPrototypeOf(async () => { }).constructor)('p', 'snap', 'console', fs.readFileSync(scr, 'utf8'))(p, snap, console);
await b.close(); srv.close();
