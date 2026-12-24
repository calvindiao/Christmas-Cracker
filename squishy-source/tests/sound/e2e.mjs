// Real page + offline audio: drives pointer events from a gesture script frame by frame and renders what the page really plays to a wav
import { createRequire } from 'module'; import http from 'http'; import fs from 'fs'; import path from 'path';
const { chromium } = createRequire('/opt/node-tools/node_modules/')('playwright');
const [dir, gestureFile, out, seed = '1', shots = '', mobile = ''] = process.argv.slice(2); const G = JSON.parse(fs.readFileSync(gestureFile));
const mime = { '.html': 'text/html', '.js': 'text/javascript', '.json': 'application/json', '.jpg': 'image/jpeg' };
const srv = http.createServer((q, r) => { const f = path.join(dir, decodeURIComponent(q.url.split('?')[0]).replace(/\/$/, '/index.html')); fs.readFile(f, (e, b) => { if (e) { r.writeHead(404); r.end(); } else { r.writeHead(200, { 'content-type': mime[path.extname(f)] || 'application/octet-stream' }); r.end(b); } }); }).listen(0);
const b = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
const p = await (await b.newContext({ viewport: mobile ? { width: 390, height: 780 } : { width: 700, height: 760 }, hasTouch: !!mobile })).newPage();
p.on('console', m => ['error', 'warning'].includes(m.type()) && !/GPU stall|GL Driver/.test(m.text()) && console.log('[page]', m.text().slice(0, 300)) || (m.type() === 'error' && /SyntaxError/.test(m.text()) && process.exit(1))); p.on('pageerror', e => console.log('[pageerror]', e.message, e.stack?.slice(0, 400)));
await p.addInitScript(({ dur, seed }) => {
  let s = seed * 7919 + 13 | 0; window.__reseed = () => { s = seed * 7919 + 13 | 0; }; Math.random = () => { s = s + 0x6D2B79F5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
  window.__clock = null; const now = performance.now.bind(performance); performance.now = () => window.__clock ?? now(); window.__realNow = now;
  const OC = OfflineAudioContext; window.AudioContext = function () { const o = new OC(2, Math.ceil(44100 * dur), 44100); o._resume = o.resume.bind(o); Object.defineProperty(o, 'state', { get: () => 'running' }); o.resume = () => Promise.resolve(); o.suspendAt = o.suspend.bind(o); o.suspend = () => Promise.resolve(); window.__oc = o; return o; };
  window.__vib = []; navigator.vibrate = v => { __vib.push([performance.now(), v]); return true; };
}, { dur: G.dur, seed: +seed });
await p.goto(`http://localhost:${srv.address().port}/`); await p.waitForFunction(() => window.__toy, null, { timeout: 40000 });
const res = await p.evaluate(async ({ G, shots, mobile }) => {
  const T = window.__toy; T.stop(); await new Promise(r => setTimeout(r, 100)); const cv = document.getElementById('c'); cv.setPointerCapture = () => {}; const log = [], cost = [], im = []; const V = T.toy.position.constructor;
  const cl = (x, y) => { T.toy.updateMatrixWorld(); T.cam.updateMatrixWorld(); const v = new V(x, y, .5).applyMatrix4(T.toy.matrixWorld).project(T.cam); return [(v.x + 1) / 2 * innerWidth, (1 - v.y) / 2 * innerHeight]; };
  const fire = (g, type) => { const [x, y] = cl(g.x, g.y); const el = g.el ? document.getElementById(g.el) : cv; if (el !== cv) el.setPointerCapture = () => {}; el.dispatchEvent(new PointerEvent(type, { pointerId: g.id || 1, clientX: x, clientY: y, pointerType: mobile ? 'touch' : 'mouse', bubbles: true, pressure: .5, button: type === 'pointermove' ? -1 : 0, buttons: type === 'pointerup' ? 0 : 1 })); };
  T.sim.reset(); T.audio.reset?.(); __reseed(); T.draw(); window.__clock = 1000; T.audio.start(); const oc = window.__oc, N = Math.floor(G.dur * 60) - 1; let gi = 0, lastEv = null; const trace = [], st0 = T.sim.step; T.sim.step = d => { const e = st0.call(T.sim, d); lastEv = { n: e.breaks.length, snap: e.snap }; return e; };
  const shotF = shots ? shots.split(',').map(v => Math.round(v * 60)) : [];
  for (let k = 0; k < N; k++) oc.suspendAt((k + 1) / 60).then(() => {
    const t = (k + 1) / 60; window.__clock = 1000 + t * 1000; while (gi < G.ev.length && G.ev[gi].t <= t) { const g = G.ev[gi++]; fire(g, { d: 'pointerdown', m: 'pointermove', u: 'pointerup' }[g.k]); }
    const a = __realNow(); T.tick(1 / 60); { const e = lastEv || { breaks: [] }; trace.push([+t.toFixed(4), e.n | 0, +(e.snap || 0).toFixed(2), [...T.sim.fingers.values()].map(f => [f.on ? 1 : 0, f.open ? 1 : 0, f.full ? 1 : 0, f.up ? 1 : 0, +f.depth.toFixed(3), +(f.v || 0).toFixed(2), +(f.I ?? 0).toFixed(2), +(f.k ?? -1).toFixed(2)]), T.audio.voices]); } cost.push(__realNow() - a); log.push(+(T.audio.sand ?? 0).toFixed(2)); if (shotF.includes(k)) { T.draw(); im.push(cv.toDataURL('image/jpeg', .85)); }
    oc._resume(); });
  const r = await oc.startRendering(); const L = r.getChannelData(0), Rr = r.getChannelData(1), o = new Int16Array(L.length * 2); let clip = 0, peak = 0; for (let i = 0; i < L.length; i++) { for (const [c, d] of [[0, L], [1, Rr]]) { const v = d[i]; peak = Math.max(peak, Math.abs(v)); if (Math.abs(v) >= 1) clip++; o[i * 2 + c] = Math.max(-1, Math.min(1, v)) * 32767; } }
  const u = new Uint8Array(o.buffer); let s = ''; for (let i = 0; i < u.length; i += 32768) s += String.fromCharCode.apply(null, u.subarray(i, i + 32768));
  return { trace, wav: btoa(s), clip, peak, prog: T.sim.progress, cost: cost.reduce((a, b) => a + b, 0) / cost.length, im, vib: window.__vib.length, stats: log.filter((_, i) => i % 30 === 29) };
}, { G, shots, mobile });
const pcm = Buffer.from(res.wav, 'base64'), h = Buffer.alloc(44); h.write('RIFF', 0); h.writeUInt32LE(36 + pcm.length, 4); h.write('WAVEfmt ', 8); h.writeUInt32LE(16, 16); h.writeUInt16LE(1, 20); h.writeUInt16LE(2, 22); h.writeUInt32LE(44100, 24); h.writeUInt32LE(176400, 28); h.writeUInt16LE(4, 32); h.writeUInt16LE(16, 34); h.write('data', 36); h.writeUInt32LE(pcm.length, 40);
fs.writeFileSync(out, Buffer.concat([h, pcm])); fs.writeFileSync(out.replace('.wav', '.json'), JSON.stringify({ trace: res.trace, ev: G.ev })); res.im.forEach((d, i) => fs.writeFileSync(out.replace('.wav', `_${i}.jpg`), Buffer.from(d.split(',')[1], 'base64')));
console.log(out, 'peak', res.peak.toFixed(2), 'clip', res.clip, 'progress', res.prog.toFixed(3), 'tick ms', res.cost.toFixed(1), 'vib', res.vib, res.stats ? JSON.stringify(res.stats) : ''); await b.close(); srv.close();
