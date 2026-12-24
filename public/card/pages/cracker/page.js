// 第 1 页：拉开圣诞拉炮。可调的东西都在 config.js
import CFG from './config.js';
import { pop, creak } from './pop.js';
import { makeConfetti } from './confetti.js';

const A = CFG.assets, T = CFG.text, G = CFG.gesture;
// 裂缝折线，百分比坐标，和 cracker-left / right 的裂口是同一条线
const TEAR = [[49.17, 10.5], [50.1, 13.3], [50.19, 16], [49.56, 18.7], [49.12, 21.4], [49.32, 24.2], [50.75, 26.9], [50.06, 29.6], [49.35, 32.3], [49.77, 35.1], [50.31, 37.8], [50.66, 40.5], [49.96, 43.3], [48.9, 46], [49.79, 48.7], [50.65, 51.4], [51.15, 54.2], [49.49, 56.9], [48.9, 59.6], [49.65, 62.3], [49.94, 65.1], [50.74, 67.8], [49.8, 70.5]];
const clip = side => `polygon(${[[side, 0], [TEAR[0][0], 0], ...TEAR, [TEAR.at(-1)[0], 100], [side, 100]].map(p => `${p[0]}% ${p[1]}%`).join()})`;
const seam = TEAR.map(([x, y]) => `${x},${(y * .3682).toFixed(2)}`).join(' ');
const SPARK = '<svg class="spark" viewBox="0 0 24 24" aria-hidden="true"><path d="M12.3 1.2c.7 5.6 2.7 9 9.8 10.5-6.7 1.2-9 4.3-9.9 11.2-1.2-6.6-3.3-9.9-10.3-10.9C8.6 10.7 11 7.3 12.3 1.2Z"/></svg>';
const CHEV = '<svg viewBox="0 0 30 40" aria-hidden="true"><path class="c1" d="M12.5 8.5C9 13 6.5 16.5 4.6 20.3c2.5 3.8 5 7.2 8.3 11"/><path class="c2" d="M24.5 5.5c-4.2 5-7.2 9.8-9.3 14.7 2.8 5 5.9 9.3 9.7 14"/></svg>';

const rand = (a, b) => a + Math.random() * (b - a);
let root, ctx, el, confetti, state = 'off';     // off → idle → charging → popped
let timers = [], anims = [], stopTimer = 0, lastJoke = -1;

const later = (f, ms) => { const t = setTimeout(f, ms); timers.push(t); return t; };
const play = (node, frames, opt) => { const a = node.animate(frames, { fill: 'both', easing: 'linear', ...opt }); anims.push(a); return a; };

/* ---------- 声音 ---------- */
// 触屏要等手指抬起才算“用户操作过”，在那之前碰 AudioContext 只会换来一条警告
const mayPlay = () => ctx.sound.on && (!navigator.userActivation || navigator.userActivation.hasBeenActive);
const audio = () => (mayPlay() ? ctx.sound.ac : null);
let latePop = 0;
function playPop() {
  const c = audio(); if (!c) return false;
  pop(c, ctx.sound.out); return true;
}
function lateSound() {                            // 手指抬起后，补上刚才没能出声的「啪」
  if (performance.now() > latePop) return;
  if (playPop()) latePop = 0; else later(lateSound, 25);
}
function buzz(p) { if (navigator.userActivation?.hasBeenActive) try { navigator.vibrate?.(p); } catch { /* 不支持就算了 */ } }

/* ---------- 绷紧：一根弹簧 ---------- */
let x = 0, v = 0, target = 0, held = false, dir = 0, tilt = 0, raf = 0, last = 0, creakAt = 0, charge0 = 0;
function wake() { if (!raf) { last = performance.now(); raf = requestAnimationFrame(tick); } }
function tick(t) {
  const dt = Math.min(.032, Math.max(0, (t - last) / 1000)); last = t;
  if (state === 'charging') {
    const k = Math.min(1, (t - charge0) / G.chargeMs);
    x = 1 - (1 - k) ** 2.4; v = 0;
    if (k >= 1) crack(0);
  } else if (held) { x += (target - x) * (1 - Math.exp(-38 * dt)); v = 0; } else {
    // 松手：弹回去，过冲一点再停
    const K = state === 'popped' ? 1500 : 860, C = state === 'popped' ? 60 : 15;
    for (let i = 0; i < 4; i++) { v += (-K * (x - target) - C * v) * dt / 4; x += v * dt / 4; }
  }
  if (state !== 'popped' && x - creakAt > .13) { creakAt = x; const c = audio(); if (c) creak(c, ctx.sound.out, x); }
  if (x < creakAt) creakAt = x;
  draw();
  raf = held || state === 'charging' || Math.abs(x - target) > .002 || Math.abs(v) > .02 ? requestAnimationFrame(tick) : 0;
  if (!raf) { x = target; v = 0; if (!x) el.pull.style.transform = ''; }
}
function draw() {
  const p = Math.max(0, x), j = ctx.reduced || state === 'popped' ? 0 : p * p, u = el.pull.clientWidth / 320;
  el.pull.style.transform = `translate3d(${((dir * 9 * p + rand(-1.7, 1.7) * j) * u).toFixed(2)}px,${(rand(-1.3, 1.3) * j * u).toFixed(2)}px,0) rotate(${(tilt * p + rand(-.45, .45) * j).toFixed(3)}deg) scale(${(1 + .078 * x).toFixed(4)},${(1 - .042 * x).toFixed(4)})`;
  el.seam.style.opacity = state === 'popped' ? 0 : Math.min(1, p ** 1.6 * 1.05).toFixed(3);
  el.arrows.style.opacity = Math.max(0, 1 - p * 1.7).toFixed(3);
}

/* ---------- 手势 ---------- */
const pts = new Map(); let base = 0, carry = 0, pull = 0, moved = false;
const span = () => { const q = [...pts.values()]; return q.length > 1 ? Math.abs(q[0].x - q[1].x) : q[0].x; };
function down(e) {
  if (state !== 'idle' || e.button > 0 || pts.size > 1) return;
  if (e.pointerType === 'mouse') audio();
  try { el.zone.setPointerCapture(e.pointerId); } catch { /* 指针已经离开 */ }
  if (!pts.size) { moved = false; pull = 0; carry = 0; dir = 0; tilt = 0; } else carry = Math.abs(pull);
  pts.set(e.pointerId, { x: e.clientX, y: e.clientY, x0: e.clientX, y0: e.clientY });
  base = span(); held = true; clearTimeout(nudgeT); wake();
}
function move(e) {
  const p = pts.get(e.pointerId); if (!p || state !== 'idle') return;
  p.x = e.clientX; p.y = e.clientY;
  const two = pts.size > 1, d = carry + span() - base;
  pull = two ? Math.max(0, d) : d;
  if (Math.hypot(p.x - p.x0, p.y - p.y0) > G.tapSlop) moved = true;
  dir = two ? 0 : Math.sign(pull); tilt = two ? 0 : Math.max(-2.4, Math.min(2.4, (p.y - p.y0) * .05)) * (dir || 1);
  const k = Math.abs(pull) / G.threshold; target = Math.min(1, k) ** .85;
  if (k >= 1) crack(dir);
}
function up(e) {
  if (performance.now() < latePop) { ctx.sound.ac; lateSound(); }
  if (!pts.delete(e.pointerId) || state !== 'idle') return;
  if (pts.size) { carry = Math.abs(pull) * (dir || 1); base = span(); return; }
  held = false; target = 0;
  if (e.type === 'pointerup' && !moved) return charge();
  later(() => { if (!pts.size) moved = false; }, 60);     // 只挡掉拖拽后紧跟着的那次点击，之后键盘和读屏照常能用
  if (Math.abs(pull) > G.threshold * .3) almost();
  wake(); nudge(4200);
}

/** 点击、键盘、甩手机：自动绷紧一下再裂开 */
function charge() {
  if (state !== 'idle') return;
  clearTimeout(nudgeT); state = 'charging'; held = false; dir = 0; tilt = 0; creakAt = 0;
  if (ctx.reduced) return crack(0);
  charge0 = performance.now(); wake();
}

let almostT = 0;
function almost() {
  clearTimeout(almostT); el.hintText.textContent = T.almost; el.hint.classList.add('nag');
  almostT = later(() => { el.hintText.textContent = T.hint; el.hint.classList.remove('nag'); }, 1700);
}

/** 没人动的时候，拉炮自己轻轻绷一下，提示可以往两边拉 */
let nudgeT = 0;
function nudge(ms) {
  clearTimeout(nudgeT); if (ctx.reduced) return;
  nudgeT = later(() => {
    if (state !== 'idle' || held) return;
    dir = 0; tilt = 0; held = true; target = .42; creakAt = 9; wake();
    later(() => { if (state === 'idle' && !pts.size) { held = false; target = 0; creakAt = 9; wake(); } }, 300);
    nudge(5200);
  }, ms);
}

/* ---------- 啪 ---------- */
/** 半截纸筒的飞行轨迹：先弹开、往上一窜，再翻着落下去 */
function flight(side, boost, u) {
  const f = [], n = 34, total = .92; let px = 0, py = 0, vx = side * 275 * boost, vy = -250, w = side * 225 * boost, r = 0;
  for (let i = 0; i <= n; i++) {
    const t = i / n * total, sx = 1 - .17 * Math.exp(-15 * t) * Math.cos(44 * t), wob = 5 * Math.exp(-2.4 * t) * Math.sin(17 * t) * side;
    const fade = Math.min(1, Math.max(0, (t - .42) / .46));
    f.push({ offset: i / n, opacity: +(1 - fade * fade * (3 - 2 * fade)).toFixed(3), transform: `translate3d(${(px * u).toFixed(1)}px,${(py * u).toFixed(1)}px,0) rotate(${(r + wob).toFixed(2)}deg) scale(${sx.toFixed(4)},${(1 + (1 - sx) * .45).toFixed(4)})` });
    for (let s = 0; s < 4; s++) { const dt = total / n / 4; vx *= Math.exp(-1.25 * dt); vy = (vy + 2350 * dt) * Math.exp(-.6 * dt); w *= Math.exp(-1.3 * dt); px += vx * dt; py += vy * dt; r += w * dt; }
  }
  return f;
}

function crack(side) {
  if (state === 'popped') return;
  state = 'popped'; held = false; target = 0; pts.clear(); clearTimeout(nudgeT); clearTimeout(almostT);
  root.classList.add('popped'); el.hint.disabled = true;
  if (!playPop() && ctx.sound.on) latePop = performance.now() + G.lateSoundMs;
  buzz([22, 40, 14]);

  const u = el.pull.clientWidth / 320, b = el.pull.getBoundingClientRect(), o = root.getBoundingClientRect();
  const cx = b.left - o.left + b.width / 2, cy = b.top - o.top + b.height * .405;
  el.full.style.opacity = 0; el.seam.style.opacity = 0; el.left.style.opacity = el.right.style.opacity = 1;

  if (ctx.reduced) {
    for (const [n, s] of [[el.left, -1], [el.right, 1]]) play(n, [{ opacity: 1, transform: `translateX(${s * 10}px)` }, { opacity: 0, transform: `translateX(${s * 10}px)` }], { duration: 500, delay: 250 });
  } else {
    play(el.left, flight(-1, side < 0 ? 1.14 : 1, u), { duration: 920 });
    play(el.right, flight(1, side > 0 ? 1.14 : 1, u), { duration: 920 });
    el.star.style.transform = `translate(${cx}px,${cy}px)`;
    play(el.starIn, [{ opacity: 1, transform: 'scale(.34) rotate(-10deg)' }, { opacity: 1, transform: 'scale(.94) rotate(-3deg)', offset: .16, easing: 'cubic-bezier(.1,.7,.3,1)' }, { opacity: .9, transform: 'scale(1.04) rotate(0deg)', offset: .45, easing: 'ease-out' }, { opacity: 0, transform: 'scale(1.1) rotate(2deg)' }], { duration: 390 });
    play(el.halo, [{ opacity: .7, transform: 'scale(.4)' }, { opacity: 1, transform: 'scale(1)', offset: .16, easing: 'ease-out' }, { opacity: .85, transform: 'scale(1.1)', offset: .4, easing: 'ease-out' }, { opacity: .16, transform: 'scale(1.2)' }], { duration: 1100 });
    play(el.scene, [0, -4, 5, -3, 2, -1, 0].map((d, i) => ({ transform: `translate3d(${d * (i % 2 ? 1 : .6)}px,${d * .7}px,0)` })), { duration: 240, fill: 'none' });
    paper().burst(cx, cy);
  }
  later(reveal, ctx.reduced ? 300 : CFG.revealMs);
  if (CFG.autoTransition) later(leaveNext, Math.max(CFG.autoDelayMs, CFG.revealMs + 600));
}
const paper = () => (confetti ||= makeConfetti(el.canvas, CFG.confetti));

function reveal() {
  root.classList.add('revealed'); el.reveal.inert = false; el.play.inert = true;
  if (document.activeElement === document.body || el.play.contains(document.activeElement)) el.next.focus({ preventScroll: true, focusVisible: false });
}
function leaveNext() { if (state !== 'popped' || el.next.disabled) return; el.next.disabled = true; ctx.next(); }

/* ---------- 轻甩手机（收不到信号就当没有这回事，不弹任何授权） ---------- */
let canShake = false, hits = [], lastG = null;
function onMotion(e) {
  let a = e.acceleration, m;
  if (a && a.x != null) m = Math.hypot(a.x, a.y, a.z);
  else { a = e.accelerationIncludingGravity; if (!a || a.x == null) return; m = lastG ? Math.hypot(a.x - lastG.x, a.y - lastG.y, a.z - lastG.z) : 0; lastG = { x: a.x, y: a.y, z: a.z }; }
  if (!canShake) { canShake = true; el.hintShake.hidden = false; }
  if (m < CFG.shake.force || state !== 'idle' || held) return;
  const t = performance.now(); hits = hits.filter(h => t - h < 600); if (hits.length && t - hits.at(-1) < 70) return;
  hits.push(t); if (hits.length >= CFG.shake.hits) { hits = []; charge(); }
}

/* ---------- 素材 ---------- */
const ready = src => { const i = new Image(); i.src = src; return i.decode().then(() => true, () => false); };
async function loadHalves() {
  // 先用整图按锯齿线切开兜底；两张半图都到齐了再换上
  for (const [n, s] of [[el.left, 0], [el.right, 100]]) { const i = n.firstChild; i.src = A.full; i.style.clipPath = clip(s); }
  const ok = await Promise.all([ready(A.left), ready(A.right)]);
  if (!ok[0] || !ok[1] || state === 'popped') return;
  for (const [n, src] of [[el.left, A.left], [el.right, A.right]]) { const i = n.firstChild; i.src = src; i.style.clipPath = ''; }
}

export default {
  mount(r, c) {
    root = r; ctx = c;
    const img = (src, cls = '') => `<img class="${cls}" src="${src}" alt="" draggable="false">`;
    root.innerHTML = `
      <i class="veil"></i>
      <div class="scene">
        <header>
          <h1 class="title" aria-label="${T.title.join(' ')}">${T.title.map(s => `<span>${s}</span>`).join(' ')}${SPARK}</h1>
          <p class="sub">${T.sub}</p>
        </header>
        <div class="body">
          <div class="play">
            <div class="zone">
              <i class="glow"></i>
              <button class="cracker" type="button" aria-label="拉响圣诞拉炮">
                <span class="float"><span class="pull">
                  ${img(A.full, 'full')}<span class="half">${img(A.full)}</span><span class="half">${img(A.full)}</span>
                  <svg class="seam" viewBox="0 0 100 36.82" aria-hidden="true">
                    <defs><radialGradient id="ck-seam"><stop offset="0" stop-color="#fff1c4" stop-opacity=".95"/><stop offset=".4" stop-color="#ffd987" stop-opacity=".5"/><stop offset="1" stop-color="#ffc766" stop-opacity="0"/></radialGradient></defs>
                    <ellipse cx="50" cy="14.9" rx="11" ry="14.5" fill="url(#ck-seam)"/>
                    ${[[3.4, .16], [2, .28], [1, .6], [.42, 1]].map(([w, o]) => `<polyline points="${seam}" stroke-width="${w}" stroke-opacity="${o}"/>`).join('')}
                  </svg>
                </span></span>
              </button>
              <div class="arrows" aria-hidden="true"><span class="l">${CHEV}</span><span class="r">${CHEV}</span></div>
            </div>
            <div class="info">
              <p class="note">${T.note.map(s => `<span>${s}</span>`).join('')}</p>
              <button class="hint" type="button"><span><span class="t"></span>${SPARK}</span><span class="s" hidden>${T.hintShake}</span></button>
            </div>
            <p class="whisper">${T.whisper}</p>
          </div>
          <div class="reveal" aria-live="polite">
            <div class="shout"><span class="crown"><img src="${A.crown}" alt="" draggable="false"></span><p class="bang">${T.popped[0].replace('！', '<b>！</b>')}</p></div>
            <p class="line">${T.popped[1]}${SPARK}</p>
            <button class="btn" type="button">${T.button}<svg class="go" viewBox="0 0 28 16" aria-hidden="true"><path d="M2 8.6c7-.9 14-1 22.5-.5M18.5 2.5c1.8 2.3 3.8 4.2 6.5 5.6-2.7 1.3-4.8 3-6.7 5.5"/></svg></button>
            <div class="slip"><p class="head">${T.slipHead}</p><p class="q"></p><p class="a"></p></div>
          </div>
        </div>
      </div>
      <div class="star" aria-hidden="true"><i class="halo"></i><svg viewBox="-200 -200 400 400"><defs>
        <radialGradient id="ck-ray" gradientUnits="userSpaceOnUse" r="200"><stop offset=".2" stop-color="#fffaf0"/><stop offset=".55" stop-color="#ffecd0" stop-opacity=".86"/><stop offset="1" stop-color="#ffd6a4" stop-opacity=".22"/></radialGradient>
        <radialGradient id="ck-core"><stop offset="0" stop-color="#fffdf6"/><stop offset=".34" stop-color="#fff6e2"/><stop offset=".6" stop-color="#ffdcae" stop-opacity=".62"/><stop offset="1" stop-color="#ffc58c" stop-opacity="0"/></radialGradient></defs>
        <path d="M-14-58 L6-196 L24-60 L92-138 L56-34 L190-64 L70 4 L150 58 L48 40 L60 150 L14 60 L-22 186 L-28 56 L-112 112 L-60 28 L-196 34 L-66-6 L-150-78 L-48-40 L-60-128 Z" fill="url(#ck-ray)"/>
        <circle r="104" fill="url(#ck-core)"/></svg></div>
      <canvas class="confetti" aria-hidden="true"></canvas>`;
    const $ = s => root.querySelector(s), halves = root.querySelectorAll('.half');
    el = { scene: $('.scene'), play: $('.play'), zone: $('.zone'), cracker: $('.cracker'), pull: $('.pull'), full: $('.full'), left: halves[0], right: halves[1], seam: $('.seam'), arrows: $('.arrows'),
      hint: $('.hint'), hintText: $('.hint .t'), hintShake: $('.hint .s'), reveal: $('.reveal'), next: $('.reveal .btn'), q: $('.slip .q'), a: $('.slip .a'), star: $('.star'), starIn: $('.star svg'), halo: $('.halo'), canvas: $('.confetti') };
    root.style.setProperty('--ck-label', `url("${new URL(A.label, document.baseURI)}")`);
    root.style.setProperty('--ck-slip', `url("${new URL(A.slip, document.baseURI)}")`);

    el.zone.addEventListener('pointerdown', down); el.zone.addEventListener('pointermove', move);
    for (const t of ['pointerup', 'pointercancel']) el.zone.addEventListener(t, up);
    el.zone.addEventListener('contextmenu', e => e.preventDefault());
    el.zone.addEventListener('gesturestart', e => e.preventDefault());
    el.cracker.addEventListener('click', () => { if (!moved) charge(); });   // 键盘和读屏软件走这里
    el.hint.addEventListener('click', charge);
    el.next.addEventListener('click', leaveNext);
    loadHalves();
    (window.requestIdleCallback || (f => setTimeout(f, 300)))(() => paper());
  },

  enter() {
    clearTimeout(stopTimer); this.reset(); state = 'idle';
    let j = T.forceJoke ?? Math.floor(Math.random() * T.jokes.length);
    if (T.forceJoke == null && j === lastJoke) j = (j + 1) % T.jokes.length;
    lastJoke = j; el.q.innerHTML = T.jokes[j][0].split(/(?<=，)/).map(s => `<span>${s}</span>`).join(''); el.a.textContent = T.jokes[j][1];
    if (CFG.shake.enabled && 'DeviceMotionEvent' in window) addEventListener('devicemotion', onMotion);
    nudge(2600);
  },

  leave() {
    state = 'off'; removeEventListener('devicemotion', onMotion);
    timers.forEach(clearTimeout); timers = []; pts.clear(); held = false; latePop = 0;
    stopTimer = setTimeout(() => this.reset(), 750);       // 等翻页淡出以后再收拾
  },

  reset() {
    timers.forEach(clearTimeout); timers = []; anims.forEach(a => a.cancel()); anims = [];
    cancelAnimationFrame(raf); raf = 0; x = v = target = dir = tilt = 0; held = moved = false; hits = []; latePop = 0; pts.clear(); confetti?.stop();
    root.classList.remove('popped', 'revealed'); el.reveal.inert = true; el.play.inert = false;
    el.next.disabled = el.hint.disabled = false; el.hint.classList.remove('nag'); el.hintText.textContent = T.hint;
    el.pull.style.transform = ''; el.full.style.opacity = ''; el.left.style.opacity = el.right.style.opacity = ''; el.seam.style.opacity = 0; el.arrows.style.opacity = '';
  },

  preload() {},
};
