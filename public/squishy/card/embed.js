// 贺卡第三页用的内嵌外壳：引擎（app.js、sim.js、film.js、audio.js）和单独玩的页面共用，这里只在外面接线，并让它用轻装画法（lite.js）。
//   画布变透明，桌面只留下影子；原来的标题和按钮不显示；模型用压小的 model.bin；和贺卡用 postMessage 通信。
// 贺卡 → 这里：init{files,sound,pad} sound{on} squeeze{down} renew{round} pause bye
// 这里 → 贺卡：hello ready state{round,p,done,held,count,taps,secs,pieces} press{k} crack{n} mute again error
import { VIEW as ALL } from './view.js';
const up = parent === window ? null : parent, post = (type, more) => up?.postMessage({ squishy: 1, type, ...more }, '*');
const toy = document.documentElement.dataset.toy, VIEW = ALL[toy];
// 贺卡里的进度：一半看碎了多少（引擎的 FULL 的 ENOUGH 倍就算满），一半看实际捏了多久。连续捏 17 到 22 秒到 100%，手法笨的人也不会卡在最后。只改进度的算法，物理一点没动
const FULL = .38, ENOUGH = .75, PER_SEC = .03;

// 按住圆贴纸不放：一把一把接着捏，不然捏一下就停在那里，像坏了
const REGRIP = 850; let grip = 0, auto = false;
function whole(down) { document.getElementById('all').dispatchEvent(new PointerEvent(down ? 'pointerdown' : 'pointerup', { pointerId: 99, pointerType: 'touch', button: 0 })); if (down) count++; }
function regrip() { if (over) return; whole(false); grip = setTimeout(() => { whole(true); grip = setTimeout(regrip, REGRIP); }, 110); }

let files = {}, soundOn = true, pad = { up: 0, down: 0, side: 0 }, T = null, tails = [], shared = null, started = null;
const init = new Promise(ok => { started = ok; });
const on = {
  init(m) { files = m.files || {}; soundOn = m.sound !== false; pad = { ...pad, ...m.pad }; started(); },
  sound(m) { soundOn = m.on; if (T) T.audio.on = m.on; },
  squeeze(m) { clearTimeout(grip); auto = m.down; whole(m.down); if (m.down) grip = setTimeout(regrip, REGRIP); },
  renew(m) { clearTimeout(grip); auto = false; T?.renew(); reset(); swapping = true; round = m.round; },
  pause() { clearTimeout(grip); T?.stop(); if (T) T.audio.on = false; },
  bye() { T?.stop(); for (const n of tails) n.disconnect(); if (T && !shared) T.audio.ctx?.close(); T?.gl.dispose(); T?.gl.forceContextLoss(); T = null; },
};
addEventListener('message', e => { if (e.source === up && e.data?.squishy) on[e.data.cmd]?.(e.data); });
addEventListener('pagehide', () => { for (const n of tails) n.disconnect(); });
addEventListener('keydown', e => { if (e.key === 'm' || e.key === 'M') { e.stopImmediatePropagation(); post('mute'); } else if ((e.key === 'r' || e.key === 'R') && up) { e.stopImmediatePropagation(); if (!e.repeat) post('again'); } }, true); // 声音开关只有贺卡右上角那一个；换新的也要先告诉贺卡，进度和小票才跟着归零

// ---------------------------------------------------------------- 载入
/** model.bin → 引擎认得的 model.json。编码方法见 tools/squishy_pack.py */
async function unpack(blob) {
  const b = new Uint8Array(await new Response(blob.stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer());
  const n = new DataView(b.buffer).getUint32(0, true), J = JSON.parse(new TextDecoder().decode(b.subarray(4, 4 + n))), raw = new ArrayBuffer(J.size); let at = 4 + n;
  const W = { int16: Uint16Array, uint16: Uint16Array, int8: Uint8Array, uint8: Uint8Array, uint32: Uint32Array, float32: Uint32Array };
  for (const k in J.arrays) {
    const a = J.arrays[k], out = new W[a.t](raw, a.o, a.n), size = out.BYTES_PER_ELEMENT, N = a.n, S = a.s, flip = S > 1 && N % S === 0, rows = flip ? N / S : N, step = flip ? S : 1;
    for (let c = 0, i = at; c < step; c++) for (let r = 0, o = c; r < rows; r++, o += step, i++) { let v = b[i]; for (let q = 1; q < size; q++) v |= b[i + N * q] << (8 * q); out[o] = v; }
    if (S) for (let i = S; i < N; i++) out[i] += out[i - S];
    at += N * size;
  }
  const u = new Uint8Array(raw), old = window.atob;
  window.atob = () => { window.atob = old; return { length: u.length, charCodeAt: i => u[i] }; }; // 引擎会把 base64 解回字节；这里直接把字节给它，省掉一来一回
  return new Response(JSON.stringify({ ...J, b64: '-' }));
}
const web = window.fetch.bind(window);
window.fetch = async (u, o) => {
  const name = String(u).split('/').pop();
  if (name === 'model.json' && !files[name] && window.DecompressionStream) { const f = files['model.bin'] || await web('model.bin').then(r => r.ok ? r.blob() : null).catch(() => null); if (f) return unpack(f); }
  return files[name] ? new Response(files[name]) : web(u, o);
};

// ---------------------------------------------------------------- 声音：能用贺卡已经解锁的那一个就用它，手机上第一下就有声
function borrow() {
  try { shared = parent !== window && parent.__card?.ctx.sound.ac || null; } catch { shared = null; } // 发布后可能不同源，那就用自己的
  if (!shared) return;
  const own = window.AudioContext;
  window.AudioContext = function () {
    window.AudioContext = own; const make = shared.createWaveShaper;
    shared.createWaveShaper = function () { delete shared.createWaveShaper; const n = make.call(shared); tails.push(n); return n; }; // 最后一级，离开时从这里断开
    return shared;
  };
}

// ---------------------------------------------------------------- 状态
let round = 0, count = 0, taps = 0, secs = 0, busy = 0, over = false, swapping = false, seen = new Set(), sent = '', sentAt = 0, last = 0, broke = 0, crackAt = 0, movedAt = -1e4; const was = new Map();
function reset() { taps = count = secs = busy = broke = 0; over = false; seen.clear(); was.clear(); sent = ''; }
function pieces() { const P = T.sim.pose; let n = 0; for (let p = 1; p < P.top; p++) if (P.on[p]) n++; return n; }
function watch(t) {
  if (!T) return; requestAnimationFrame(watch); const dt = Math.min(.1, (t - last) / 1000 || 0); last = t;
  if (swapping) { if (document.body.classList.contains('done') || T.sim.progress > .001) return; swapping = false; } // 旧的那只还没滑走，它的进度不能算给新的
  for (const s of T.ptr.values()) if (!seen.has(s) && s.k !== 'wait') { seen.add(s); if (s.k === 'press') count++; post('press', { k: s.k }); }
  const F = T.sim.fingers, held = F.size > 0 || auto, b = T.sim.progress * 1e4;
  for (const [id, f] of F) { const o = was.get(id); if (!o || Math.hypot(f.x - o[0], f.y - o[1]) > .05) { was.set(id, [f.x, f.y, o ? o[2] : t]); movedAt = t; } }
  for (const [id, o] of was) if (!F.has(id)) { was.delete(id); if (!auto) taps = t - o[2] < 420 ? taps + 1 : 0; } // 连着点了几下、一次都没按住：贺卡会指一指圆贴纸
  if (auto) movedAt = t;
  if (held) { secs += dt; if (t - movedAt < 600) busy += dt; } // 按着一动不动不算在捏
  if (b > broke + 6 && t - crackAt > 260) { post('crack', { n: b - broke }); broke = b; crackAt = t; } else if (b < broke) broke = b;
  if (t - sentAt < 100) return; sentAt = t;
  const v = Math.min(1, T.sim.progress / FULL / ENOUGH) * .5 + busy * PER_SEC; if (v >= 1) over = true;
  const m = { round, p: over ? 1 : Math.min(.99, Math.round(v * 100) / 100), done: over, held, count, taps, secs: Math.round(secs), pieces: pieces() }, key = JSON.stringify(m);
  if (key !== sent) { sent = key; post('state', m); }
}

// ---------------------------------------------------------------- 接线
function dress() {
  const { THREE, gl, cam, toy: bag } = T, scene = bag.parent, tan = Math.tan(cam.fov * Math.PI / 360);
  // 透明画布：没有背景色，桌面换成只画影子的一层，落在贺卡的星空上
  scene.background = null; gl.setClearColor(0, 0);
  const table = scene.children.find(m => m.isMesh && m.geometry.parameters?.width === 60), img = new Image(), tS = new THREE.Texture(img); tS.colorSpace = THREE.SRGBColorSpace;
  table.visible = false; img.onload = () => { table.visible = true; tS.needsUpdate = true; T?.dead(); T?.draw(); }; Promise.resolve(files['shade.jpg'] || web('shade.jpg').then(r => r.blob())).then(b => { img.src = URL.createObjectURL(b); });
  table.renderOrder = -1; table.receiveShadow = false;
  table.material = new THREE.ShaderMaterial({ uniforms: { t: { value: tS }, o: { value: bag.position } }, transparent: true, depthWrite: false, premultipliedAlpha: true,
    vertexShader: 'varying vec2 v; void main(){ v=position.xy; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }',
    fragmentShader: 'varying vec2 v; uniform sampler2D t; uniform vec3 o; void main(){ vec2 u=(v-o.xy+vec2(6.,7.5))/vec2(12.,14.); vec2 e=smoothstep(vec2(0.),vec2(.12),u)*smoothstep(vec2(0.),vec2(.12),1.-u); float a=smoothstep(.05,1.,1.-dot(texture2D(t,clamp(u,0.,1.)).rgb,vec3(.3333))/.2140)*1.15*e.x*e.y; /* 引擎里 .2140 是没有影子的地方 */ gl_FragColor=vec4(vec3(.018,.045,.13)*a,min(a,.85)); }' });
  // 构图由贺卡定：原来给标题和按钮留的边不要了。四周多出来的 pad 像素是给袋子晃动、拖动的余地，不算进构图
  const px = () => Math.min((innerWidth - pad.side * 2) / VIEW.w, (innerHeight - pad.up - pad.down) / VIEW.h); // 一个玩具单位占多少像素
  Object.defineProperties(cam.userData, { d: { get: () => innerHeight / px() / (2 * tan), set() { } }, x: { get: () => VIEW.x, set() { } }, y: { get: () => VIEW.y + (pad.up - pad.down) / 2 / px(), set() { } } });
  dispatchEvent(new Event('resize'));
}

try {
  if (up) { post('hello'); await Promise.race([init, new Promise(r => setTimeout(r, 4000))]); }
  borrow();
  window.__lite = !/[?&]full\b/.test(location.search); // 网址带 ?full 可以看全套画法，只为对比
  await import(new URL(`../${toy}/app.js`, import.meta.url).href);
  T = window.__toy; T.audio.on = soundOn; dress();
  const load = document.getElementById('load'); if (load?.classList.contains('ready')) load.click(); // 原来的「点一下开始」用贺卡自己的引导代替
  T.draw(); requestAnimationFrame(() => requestAnimationFrame(t => { post('ready'); watch(t); }));
} catch (e) { console.error(e); post('error', { text: String(e?.message || e) }); }
