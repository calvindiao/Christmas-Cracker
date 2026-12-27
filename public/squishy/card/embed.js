// Embedded shell for page 3 of the card. The engine (app.js, sim.js, film.js, audio.js) is shared with the standalone page. This file only connects it from outside and switches it to the light renderer (lite.js).
//   The canvas becomes transparent and only the shadow of the table remains. The original title and buttons are hidden, the smaller model.bin is used, and it talks to the card through postMessage.
// Card → here: init{files,sound,pad,asleep,pace,early} go sound{on} squeeze{down} renew{round} pause bye
// Here → card: hello ready state{round,p,done,held,count,taps,secs,pieces} press{k} crack{n} mute again error
import { VIEW as ALL } from './view.js';
const up = parent === window ? null : parent, post = (type, more) => up?.postMessage({ squishy: 1, type, ...more }, '*');
// asleep: loaded in the background while the previous page is still on screen. Everything is built and one picture is drawn, but nothing moves or sounds until the card sends go
const toy = document.documentElement.dataset.toy, VIEW = ALL[toy];
// Progress inside the card: half is how much broke (ENOUGH times the FULL of the engine counts as complete), half is how long it was really kneaded. Steady kneading reaches 100% in 10 to 13 seconds of pressing, so 10 to 15 with the pauses, and nobody gets stuck at the end. Only the way progress is counted differs, the physics is untouched
// The card or the game may send its own pace: { enough, perSec }
const FULL = .38; let pace = { enough: .42, perSec: .07 }, early = false;

// While the round sticker is held, squeezes follow one after another. A single squeeze that stops would look broken
const REGRIP = 850; let grip = 0, auto = false;
function whole(down) { document.getElementById('all').dispatchEvent(new PointerEvent(down ? 'pointerdown' : 'pointerup', { pointerId: 99, pointerType: 'touch', button: 0 })); if (down) count++; }
function regrip() { if (over) return; whole(false); grip = setTimeout(() => { whole(true); grip = setTimeout(regrip, REGRIP); }, 110); }

let files = {}, soundOn = true, pad = { up: 0, down: 0, side: 0 }, T = null, tails = [], shared = null, started = null, asleep = false, built = false, watching = false;
const init = new Promise(ok => { started = ok; });
const on = {
  init(m) { files = m.files || {}; soundOn = m.sound !== false; pad = { ...pad, ...m.pad }; asleep = !!m.asleep; pace = { ...pace, ...m.pace }; early = !!m.early; started(); },
  go() { asleep = false; if (T) { T.audio.on = soundOn; T.start(); } wake(); },
  sound(m) { soundOn = m.on; if (T) T.audio.on = m.on && !asleep; },
  squeeze(m) { clearTimeout(grip); auto = m.down; whole(m.down); if (m.down) grip = setTimeout(regrip, REGRIP); },
  renew(m) { clearTimeout(grip); auto = false; T?.renew(); reset(); swapping = true; round = m.round; },
  pause() { clearTimeout(grip); T?.stop(); if (T) T.audio.on = false; },
  bye() { T?.stop(); for (const n of tails) n.disconnect(); if (T && !shared) T.audio.ctx?.close(); T?.gl.dispose(); T?.gl.forceContextLoss(); T = null; },
};
// Safari reports a wrong source for a reply sent from inside the message handler of the card, so the same origin counts too. Without this, init got lost there: the toy waited four seconds and then came out far too large
addEventListener('message', e => { if (up && (e.source === up || e.origin === location.origin) && e.data?.squishy && e.data.cmd) on[e.data.cmd]?.(e.data); });
addEventListener('pagehide', () => { for (const n of tails) n.disconnect(); });
addEventListener('keydown', e => { if (e.key === 'm' || e.key === 'M') { e.stopImmediatePropagation(); post('mute'); } else if ((e.key === 'r' || e.key === 'R') && up) { e.stopImmediatePropagation(); if (!e.repeat) post('again'); } }, true); // The only sound switch is the one in the top right corner of the card. A new toy must be announced to the card first, so progress and receipt reset with it

// ---------------------------------------------------------------- Loading
/** model.bin → the model.json the engine understands. For the encoding see tools/squishy_pack.py */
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
  window.atob = () => { window.atob = old; return { length: u.length, charCodeAt: i => u[i] }; }; // The engine would decode base64 back to bytes. The bytes are handed over directly to save the round trip
  return new Response(JSON.stringify({ ...J, b64: '-' }));
}
const web = window.fetch.bind(window);
window.fetch = async (u, o) => {
  const name = String(u).split('/').pop();
  if (name === 'model.json' && !files[name] && window.DecompressionStream) { const f = files['model.bin'] || await web('model.bin').then(r => r.ok ? r.blob() : null).catch(() => null); if (f) return unpack(f); }
  return files[name] ? new Response(files[name]) : web(u, o);
};

// ---------------------------------------------------------------- Sound: use the context the card has already unlocked if possible, so phones play from the first touch. early: the toy is built before the visitor has touched anything (the game), so the context is taken over while it still sleeps
function borrow() {
  try { shared = parent !== window && parent.__card?.ctx.sound[early ? 'context' : 'ac'] || null; } catch { shared = null; } // Once published the origin may differ, then use our own
  if (!shared) return;
  const own = window.AudioContext;
  window.AudioContext = function () {
    window.AudioContext = own; const make = shared.createWaveShaper;
    shared.createWaveShaper = function () { delete shared.createWaveShaper; const n = make.call(shared); tails.push(n); return n; }; // Last stage, disconnected here when leaving
    return shared;
  };
}

// ---------------------------------------------------------------- State
let round = 0, count = 0, taps = 0, secs = 0, busy = 0, over = false, swapping = false, seen = new Set(), sent = '', sentAt = 0, last = 0, broke = 0, crackAt = 0, movedAt = -1e4; const was = new Map();
function reset() { taps = count = secs = busy = broke = 0; over = false; seen.clear(); was.clear(); sent = ''; }
function pieces() { const P = T.sim.pose; let n = 0; for (let p = 1; p < P.top; p++) if (P.on[p]) n++; return n; }
function wake() { if (built && !asleep && !watching) { watching = true; requestAnimationFrame(watch); } }
function watch(t) {
  if (!T) return; requestAnimationFrame(watch); const dt = Math.min(.1, (t - last) / 1000 || 0); last = t;
  if (swapping) { if (document.body.classList.contains('done') || T.sim.progress > .001) return; swapping = false; } // The old toy has not slid away yet, its progress must not count for the new one
  for (const s of T.ptr.values()) if (!seen.has(s) && s.k !== 'wait') { seen.add(s); if (s.k === 'press') count++; post('press', { k: s.k }); }
  const F = T.sim.fingers, held = F.size > 0 || auto, b = T.sim.progress * 1e4;
  for (const [id, f] of F) { const o = was.get(id); if (!o || Math.hypot(f.x - o[0], f.y - o[1]) > .05) { was.set(id, [f.x, f.y, o ? o[2] : t]); movedAt = t; } }
  for (const [id, o] of was) if (!F.has(id)) { was.delete(id); if (!auto) taps = t - o[2] < 420 ? taps + 1 : 0; } // Several taps in a row without a single hold: the card points to the round sticker
  if (auto) movedAt = t;
  if (held) { secs += dt; if (t - movedAt < 600) busy += dt; } // Holding without moving does not count as kneading
  if (b > broke + 6 && t - crackAt > 260) { post('crack', { n: b - broke }); broke = b; crackAt = t; } else if (b < broke) broke = b;
  if (t - sentAt < 100) return; sentAt = t;
  const v = Math.min(1, T.sim.progress / FULL / pace.enough) * .5 + busy * pace.perSec; if (v >= 1) over = true;
  const m = { round, p: over ? 1 : Math.min(.99, Math.round(v * 100) / 100), done: over, held, count, taps, secs: Math.round(secs), pieces: pieces() }, key = JSON.stringify(m);
  if (key !== sent) { sent = key; post('state', m); }
}

// ---------------------------------------------------------------- Wiring
function dress() {
  const { THREE, gl, cam, toy: bag } = T, scene = bag.parent, tan = Math.tan(cam.fov * Math.PI / 360);
  // Transparent canvas: no background colour, and the table becomes a layer that draws only the shadow on the starry sky of the card
  scene.background = null; gl.setClearColor(0, 0);
  const table = scene.children.find(m => m.isMesh && m.geometry.parameters?.width === 60), img = new Image(), tS = new THREE.Texture(img); tS.colorSpace = THREE.SRGBColorSpace;
  table.visible = false; img.onload = () => { table.visible = true; tS.needsUpdate = true; T?.dead(); T?.draw(); }; Promise.resolve(files['shade.jpg'] || web('shade.jpg').then(r => r.blob())).then(b => { img.src = URL.createObjectURL(b); });
  table.renderOrder = -1; table.receiveShadow = false;
  table.material = new THREE.ShaderMaterial({ uniforms: { t: { value: tS }, o: { value: bag.position } }, transparent: true, depthWrite: false, premultipliedAlpha: true,
    vertexShader: 'varying vec2 v; void main(){ v=position.xy; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }',
    fragmentShader: 'varying vec2 v; uniform sampler2D t; uniform vec3 o; void main(){ vec2 u=(v-o.xy+vec2(6.,7.5))/vec2(12.,14.); vec2 e=smoothstep(vec2(0.),vec2(.12),u)*smoothstep(vec2(0.),vec2(.12),1.-u); float a=smoothstep(.05,1.,1.-dot(texture2D(t,clamp(u,0.,1.)).rgb,vec3(.3333))/.2140)*1.15*e.x*e.y; /* In the engine, .2140 is where there is no shadow */ gl_FragColor=vec4(vec3(.018,.045,.13)*a,min(a,.85)); }' });
  // The card decides the framing, so the margins once kept for title and buttons are dropped. The extra pad pixels on each side leave room for the bag to swing and be dragged, and do not count towards the framing
  const px = () => Math.min((innerWidth - pad.side * 2) / VIEW.w, (innerHeight - pad.up - pad.down) / VIEW.h); // How many pixels one toy unit takes
  Object.defineProperties(cam.userData, { d: { get: () => innerHeight / px() / (2 * tan), set() { } }, x: { get: () => VIEW.x, set() { } }, y: { get: () => VIEW.y + (pad.up - pad.down) / 2 / px(), set() { } } });
  dispatchEvent(new Event('resize'));
}

try {
  if (up) { post('hello'); await Promise.race([init, new Promise(r => setTimeout(r, 4000))]); }
  borrow();
  window.__lite = !/[?&]full\b/.test(location.search); // Add ?full to the address to see the full renderer, for comparison only
  await import(new URL(`../${toy}/app.js`, import.meta.url).href);
  T = window.__toy; T.audio.on = soundOn && !asleep; if (asleep) T.stop(); dress();
  const load = document.getElementById('load'); if (load?.classList.contains('ready')) load.click(); // The card has its own introduction instead of the original tap to start
  T.draw(); requestAnimationFrame(() => requestAnimationFrame(() => { built = true; post('ready'); wake(); }));
} catch (e) { console.error(e); post('error', { text: String(e?.message || e) }); }
