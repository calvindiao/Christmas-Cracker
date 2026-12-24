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
const CHEV = '<svg viewBox="0 0 30 40" aria-hidden="true">' + [['c1', 'M12.5 8.5C9 13 6.5 16.5 4.6 20.3c2.5 3.8 5 7.2 8.3 11'], ['c2', 'M24.5 5.5c-4.2 5-7.2 9.8-9.3 14.7 2.8 5 5.9 9.3 9.7 14']].map(([c, d]) => `<g class="${c}"><path class="o" d="${d}"/><path d="${d}"/></g>`).join('') + '</svg>';

let byKey = false, left = false, onIt = false, deck = [];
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
let x = 0, v = 0, target = 0, held = false, dir = 0, tilt = 0, raf = 0, last = 0, creakAt = 0, charge0 = 0, chargeX = 0, downAt = 0;
function wake() { if (!raf) { last = performance.now(); raf = requestAnimationFrame(tick); } }
function tick(t) {
  const dt = Math.min(.032, Math.max(0, (t - last) / 1000)); last = t;
  if (state === 'charging') {
    const k = Math.min(1, (t - charge0) / G.chargeMs);
    x = chargeX + (1 - chargeX) * (1 - (1 - k) ** 2.4); v = 0;
    if (k >= 1) crack(0);
  } else if (held) {
    // 按住不动也会慢慢绷起来，发一点光
    if (pts.size && !moved && onIt) target = Math.min(.62, Math.max(0, (t - downAt - 140) / 1100));
    x += (target - x) * (1 - Math.exp(-38 * dt)); v = 0;
  } else {
    // 松手：弹回去，过冲一点再停
    for (let i = 0; i < 4; i++) { v += (-860 * (x - target) - 15 * v) * dt / 4; x += v * dt / 4; }
  }
  if (state !== 'popped' && x - creakAt > .13) { creakAt = x; const c = audio(); if (c) creak(c, ctx.sound.out, x); }
  if (x < creakAt) creakAt = x;
  draw();
  raf = held || state === 'charging' || Math.abs(x - target) > .002 || Math.abs(v) > .02 ? requestAnimationFrame(tick) : 0;
  if (!raf) { x = target; v = 0; if (!x) el.pull.style.transform = ''; }
}
function draw() {
  if (state === 'popped') return;
  const p = Math.max(0, x), j = ctx.reduced ? 0 : p * p, u = el.pull.clientWidth / 320;
  el.pull.style.transform = `translate3d(${((dir * 9 * p + rand(-2.4, 2.4) * j) * u).toFixed(2)}px,${(rand(-1.7, 1.7) * j * u).toFixed(2)}px,0) rotate(${(tilt * p + rand(-.45, .45) * j).toFixed(3)}deg) scale(${(1 + .14 * x).toFixed(4)},${(1 - .06 * x).toFixed(4)})`;
  el.seam.style.opacity = Math.min(1, p ** 1.6 * 1.05).toFixed(3);
  el.arrows.style.opacity = Math.max(0, 1 - p * 1.7).toFixed(3);
}

/* ---------- 手势 ---------- */
const pts = new Map(); let base = 0, carry = 0, pull = 0, moved = false;
const span = () => { const q = [...pts.values()]; return q.length > 1 ? Math.abs(q[0].x - q[1].x) : q[0].x; };
function down(e) {
  if (state !== 'idle' || e.button > 0 || pts.size > 1) return;
  byKey = false;
  if (e.pointerType === 'mouse') audio();
  try { root.setPointerCapture(e.pointerId); } catch { /* 指针已经离开 */ }
  if (!pts.size) { onIt = !!e.target.closest('.zone,.hint'); moved = false; pull = 0; carry = 0; dir = 0; tilt = 0; } else carry = Math.abs(pull);
  pts.set(e.pointerId, { x: e.clientX, y: e.clientY, x0: e.clientX, y0: e.clientY });
  base = span(); held = true; downAt = performance.now(); clearTimeout(nudgeT); wake();
}
function move(e) {
  const p = pts.get(e.pointerId); if (!p || state !== 'idle') return;
  p.x = e.clientX; p.y = e.clientY;
  const two = pts.size > 1, d = carry + span() - base;
  pull = two ? Math.max(0, d) : d;
  if (Math.hypot(p.x - p.x0, p.y - p.y0) > G.tapSlop) moved = true;
  dir = two ? 0 : Math.sign(pull); tilt = two ? 0 : Math.max(-2.4, Math.min(2.4, (p.y - p.y0) * .05)) * (dir || 1);
  // 从糖纸两头往外拉，离屏幕边太近就少拉一点也算
  const room = pull < 0 ? p.x0 : innerWidth - p.x0, need = two ? G.threshold : Math.max(G.edgeMin, Math.min(G.threshold, room * .62));
  const k = Math.abs(pull) / need; target = Math.min(1, k) ** .85;
  if (k >= 1) crack(dir);
}
function up(e) {
  if (performance.now() < latePop) { ctx.sound.ac; lateSound(); }
  if (!pts.delete(e.pointerId) || state !== 'idle') return;
  if (pts.size) { carry = Math.abs(pull) * (dir || 1); base = span(); return; }
  held = false; target = 0;
  if (e.type === 'pointerup' && !moved) { if (onIt) return charge(); point(); return nudge(4200); }
  later(() => { if (!pts.size) moved = false; }, 60);     // 只挡掉拖拽后紧跟着的那次点击，之后键盘和读屏照常能用
  if (Math.abs(pull) > G.threshold * .3) say(T.almost);
  else if (e.type === 'pointerup') { say(T.sideways); point(); }
  wake(); nudge(4200);
}

/** 点击、键盘、甩手机：自动绷紧一下再裂开 */
function charge() {
  if (state !== 'idle') return;
  clearTimeout(nudgeT); state = 'charging'; held = false; dir = 0; tilt = 0; creakAt = 0;
  if (ctx.reduced) return crack(0);
  chargeX = Math.max(0, x); charge0 = performance.now(); wake();
}

/** 提示区短暂换一句话 */
let sayT = 0;
function say(s) {
  clearTimeout(sayT); el.hintText.textContent = s; el.hint.classList.add('nag');
  sayT = later(() => { el.hintText.textContent = T.hint; el.hint.classList.remove('nag'); }, 1700);
}

/** 点到别处：两边的箭头跳一下，告诉人往哪儿拉 */
function point() {
  if (state !== 'idle' || ctx.reduced) return;
  for (const [n, s] of [[el.arrL, -1], [el.arrR, 1]]) play(n, [0, 9, -2, 6, 0].map(d => ({ transform: `translate3d(${s * d}px,0,0)` })), { duration: 620, easing: 'ease-out', fill: 'none' });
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
/** 半截纸筒的飞行轨迹。from 是裂开前一刻的姿势，从那里接着往外冲，然后翻着落下去 */
function flight(side, from, o, u) {
  const f = [], n = 40, total = .72; let px = 0, py = 0, vx = side * 690 * o.push, vy = -o.up, w = side * o.spin, r = 0;
  for (let i = 0; i <= n; i++) {
    const t = i / n * total, settle = Math.exp(-13 * t), ring = settle * Math.cos(46 * t), sx = 1 + from.sx * ring, sy = 1 - from.sy * ring;
    const hold = Math.exp(-9 * t), wob = o.wob * Math.exp(-2.2 * t) * Math.sin(15 * t) * side, fade = Math.min(1, Math.max(0, (t - .34) / .3));
    // 图是绕自己中心缩放的，补上 .23 个图宽的位移，裂开那一帧才和绷紧的整图对得上
    const x0 = from.x * hold + side * .23 * 320 * from.sx * hold;
    f.push({ offset: i / n, opacity: +(1 - fade * fade * (3 - 2 * fade)).toFixed(3), transform: `translate3d(${((px + x0) * u).toFixed(1)}px,${(py * u).toFixed(1)}px,0) rotate(${(r + wob + from.r * hold).toFixed(2)}deg) scale(${sx.toFixed(4)},${sy.toFixed(4)})` });
    for (let s = 0; s < 4; s++) { const dt = total / n / 4; vx *= Math.exp(-6.2 * dt); vy = (vy + 2550 * dt) * Math.exp(-.5 * dt); w *= Math.exp(-1.1 * dt); px += vx * dt; py += vy * dt; r += w * dt; }
  }
  return f;
}

function crack(side) {
  if (state === 'popped') return;
  state = 'popped'; held = false; target = 0; pts.clear(); clearTimeout(nudgeT); clearTimeout(sayT);
  root.classList.add('popped'); el.hint.disabled = true;
  if (!playPop() && ctx.sound.on) latePop = performance.now() + G.lateSoundMs;
  buzz([22, 40, 14]);

  const u = el.pull.clientWidth / 320, b = el.pull.getBoundingClientRect(), o = root.getBoundingClientRect();
  const cx = b.left - o.left + b.width / 2, cy = b.top - o.top + b.height * .405;
  const p = Math.max(0, x), from = { x: dir * 9 * p, r: tilt * p, sx: .14 * p, sy: .06 * p };
  cancelAnimationFrame(raf); raf = 0; x = v = 0; el.pull.style.transform = '';
  el.full.style.opacity = 0; el.seam.style.opacity = 0; el.left.style.opacity = el.right.style.opacity = 1;

  if (ctx.reduced) {
    for (const [n, s] of [[el.left, -1], [el.right, 1]]) play(n, [{ opacity: 1, transform: `translateX(${s * 10}px)` }, { opacity: 0, transform: `translateX(${s * 10}px)` }], { duration: 500, delay: 250 });
  } else {
    // 两半不对称：一边窜得高、一边转得快，被拖的那一边飞得远一点；每次随机换边
    const hi = { push: 1, up: rand(260, 310), spin: rand(170, 215), wob: 7 }, lo = { push: 1.06, up: rand(70, 120), spin: rand(290, 350), wob: 4 }, swap = side ? side > 0 : Math.random() < .5;
    const [l, r] = swap ? [lo, hi] : [hi, lo]; if (side) (side < 0 ? l : r).push *= 1.12;
    play(el.left, flight(-1, from, l, u), { duration: 720 }); play(el.right, flight(1, from, r, u), { duration: 720 });
    for (const n of el.lit) play(n, [{ opacity: .85 }, { opacity: .7, offset: .3 }, { opacity: 0 }], { duration: 380 });
    el.star.style.transform = `translate(${cx}px,${cy}px)`;
    // 整团暖光叠在蓝天上淡出会发灰，所以闪光先换成烧空的一帧，只剩几道光芒往外散
    play(el.flash, [{ opacity: 1, transform: 'scale(.3) rotate(-10deg)', easing: 'cubic-bezier(.1,.7,.3,1)' }, { opacity: 1, transform: 'scale(.82) rotate(-2deg)', offset: .4 }, { opacity: 1, transform: 'scale(.88) rotate(0deg)', offset: .96, easing: 'steps(1, end)' }, { opacity: 0, transform: 'scale(.88) rotate(0deg)' }], { duration: 185 });
    play(el.rays, [{ opacity: 0, transform: 'scale(.88)' }, { opacity: 1, transform: 'scale(.9)', offset: .1, easing: 'cubic-bezier(.15,.6,.4,1)' }, { opacity: 1, transform: 'scale(1.1) rotate(2deg)', offset: .6 }, { opacity: 0, transform: 'scale(1.18) rotate(3deg)' }], { duration: 300, delay: 150 });
    play(el.halo, [{ opacity: .9, transform: 'scale(.4)', easing: 'ease-out' }, { opacity: 1, transform: 'scale(1)', offset: .4 }, { opacity: 0, transform: 'scale(.6)' }], { duration: 175 });
    toss(cx, cy);
    play(el.scene, [0, -4, 5, -3, 2, -1, 0].map((d, i) => ({ transform: `translate3d(${d * (i % 2 ? 1 : .6)}px,${d * .7}px,0)` })), { duration: 240, fill: 'none' });
    paper().burst(cx, cy);
  }
  later(reveal, ctx.reduced ? 300 : CFG.revealMs);
  later(() => { root.classList.add('ready'); el.next.disabled = false; if (byKey) el.next.focus({ preventScroll: true }); }, CFG.buttonReadyMs);
  later(punch, CFG.punchlineMs);
  if (CFG.autoTransition) later(leaveNext, Math.max(CFG.autoDelayMs, CFG.revealMs + 600));
}
/** 纸皇冠从爆开的地方抛起来，左右晃着落到「啪」字头上 */
function toss(cx, cy) {
  const c = el.crown.getBoundingClientRect(), o = root.getBoundingClientRect(), h = Math.min(126, o.height * .145), w = c.width;
  const dx = cx - (c.left - o.left + w / 2), dy = cy - (c.top - o.top + c.height / 2);
  const at = (ms, px, py, r, s, opacity, easing = 'ease-in-out') => ({ offset: ms / 1060, opacity, easing, transform: `translate(${px.toFixed(1)}px,${py.toFixed(1)}px) rotate(${r}deg) scale(${s})` });
  play(el.crown, [at(0, dx, dy, -50, .3, 0), at(50, dx, dy - h * .25, -40, .5, 1, 'cubic-bezier(.1,.6,.4,1)'), at(350, w * .16, -h, 20, 1, 1), at(590, -w * .16, -h * .56, -30, 1, 1), at(800, w * .06, -h * .1, 0, 1, 1, 'ease-in'),
    at(880, 0, 3, -15, 1, 1, 'ease-out'), at(960, 0, -5, -9, 1, 1), at(1060, 0, 0, -12, 1, 1)], { duration: 1060, delay: 40 });
}
/** 点一下皇冠，它歪一歪 */
function wobble() { if (state === 'popped' && !ctx.reduced) play(el.crown, [-12, 6, -22, -5, -15, -12].map((r, i) => ({ transform: `translateY(${[0, -9, -3, 0, 0, 0][i]}px) rotate(${r}deg)` })), { duration: 620, easing: 'ease-out', fill: 'none' }); }

/* ---------- 冷笑话纸条 ---------- */
function tell(j) { el.q.innerHTML = T.jokes[j][0].split(/(?<=，)/).map(s => `<span>${s}</span>`).join(''); el.a.textContent = T.jokes[j][1]; }
function punch() {
  root.classList.add('punch');
  later(() => { el.slip.classList.add('swap'); later(() => { el.head.textContent = deck.length ? T.slipMore : T.slipEnd; el.slip.classList.remove('swap'); el.slip.disabled = !deck.length; }, 260); }, CFG.slipMoreMs);
}
function another() {
  if (!deck.length || el.slip.disabled) return;
  el.slip.disabled = true;
  if (!ctx.reduced) play(el.slip, [{ transform: 'rotate(-1.3deg)', easing: 'ease-in' }, { transform: 'translateY(10px) rotate(2deg) scale(.95,.86)', offset: .3, easing: 'cubic-bezier(.2,1.3,.4,1)' }, { transform: 'rotate(-1.3deg)' }], { duration: 460, fill: 'none' });
  later(() => { root.classList.remove('punch'); el.head.textContent = T.slipHead; tell(lastJoke = deck.shift()); later(punch, 1500); }, 130);
}

const paper = () => (confetti ||= makeConfetti(el.canvas, CFG.confetti));

function reveal() {
  root.classList.add('revealed'); el.reveal.inert = false; el.play.inert = true;
  const o = root.getBoundingClientRect();
  confetti?.avoid([el.bang, el.line].map(n => { const r = n.getBoundingClientRect(); return [r.left - o.left, r.top - o.top, r.right - o.left, r.bottom - o.top]; }));
}
function leaveNext() { if (state !== 'popped' || left) return; left = el.next.disabled = true; ctx.next(); }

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
  const ok = await Promise.all([ready(A.left), ready(A.right), ready(A.night), ready(A.flash), ready(A.rays), ready(A.crown)]);
  if (!ok[0] || !ok[1] || state === 'popped') return;
  for (const [n, src] of [[el.left, A.left], [el.right, A.right]]) { const i = n.firstChild, m = `url("${i.src = src, i.src}") center/100% 100% no-repeat`; i.style.clipPath = ''; n.lastChild.style.cssText = `display:block;-webkit-mask:${m};mask:${m}`; }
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
                  ${img(A.full, 'full')}<span class="half">${img(A.full)}<i class="lit"></i></span><span class="half">${img(A.full)}<i class="lit"></i></span>
                  <svg class="seam" viewBox="0 0 100 36.82" aria-hidden="true">
                    <defs><radialGradient id="ck-seam"><stop offset="0" stop-color="#fff1c4" stop-opacity=".95"/><stop offset=".4" stop-color="#ffd987" stop-opacity=".5"/><stop offset="1" stop-color="#ffc766" stop-opacity="0"/></radialGradient></defs>
                    <ellipse cx="50" cy="14.9" rx="11" ry="14.5" fill="url(#ck-seam)"/>
                    ${[[3.4, .16], [2, .28], [1, .6], [.42, 1]].map(([w, o]) => `<polyline points="${seam}" stroke-width="${w}" stroke-opacity="${o}"/>`).join('')}
                  </svg>
                </span></span>
              </button>
              <div class="arrows" aria-hidden="true"><span class="l"><i>${CHEV}</i></span><span class="r"><i>${CHEV}</i></span></div>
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
            <button class="slip" type="button"><span class="head"></span><span class="q"></span><span class="a"></span></button>
          </div>
        </div>
      </div>
      <div class="star" aria-hidden="true"><i class="halo"></i><img class="rays" src="${A.rays}" alt="" draggable="false"><img class="flash" src="${A.flash}" alt="" draggable="false"></div>
      <canvas class="confetti" aria-hidden="true"></canvas>`;
    const $ = s => root.querySelector(s), halves = root.querySelectorAll('.half');
    el = { scene: $('.scene'), play: $('.play'), zone: $('.zone'), cracker: $('.cracker'), pull: $('.pull'), full: $('.full'), left: halves[0], right: halves[1], seam: $('.seam'), arrows: $('.arrows'),
      arrL: $('.arrows .l'), arrR: $('.arrows .r'), lit: [...root.querySelectorAll('.lit')], bang: $('.bang'), line: $('.line'),
      hint: $('.hint'), hintText: $('.hint .t'), hintShake: $('.hint .s'), reveal: $('.reveal'), next: $('.reveal .btn'), q: $('.slip .q'), a: $('.slip .a'), star: $('.star'), flash: $('.flash'), rays: $('.rays'), crown: $('.crown'), slip: $('.slip'), head: $('.slip .head'), halo: $('.halo'), canvas: $('.confetti') };
    root.style.setProperty('--ck-label', `url("${new URL(A.label, document.baseURI)}")`);
    root.style.setProperty('--ck-night', `url("${new URL(A.night, document.baseURI)}")`);
    root.style.setProperty('--ck-grain', `url("${new URL(A.grain, document.baseURI)}")`);
    root.style.setProperty('--ck-slip', `url("${new URL(A.slip, document.baseURI)}")`);

    // 手势收在整页上：拇指在下半屏横着划也拉得开
    root.addEventListener('pointerdown', down); root.addEventListener('pointermove', move);
    for (const t of ['pointerup', 'pointercancel']) root.addEventListener(t, up);
    for (const t of ['contextmenu', 'gesturestart']) root.addEventListener(t, e => e.preventDefault());
    el.cracker.addEventListener('click', e => { if (moved || state !== 'idle') return; byKey = e.detail === 0; charge(); });   // 键盘和读屏软件走这里
    el.hint.addEventListener('click', e => { if (moved || state !== 'idle') return; byKey = e.detail === 0; charge(); });
    el.slip.addEventListener('click', another); el.crown.addEventListener('click', wobble);
    el.next.addEventListener('click', leaveNext);
    loadHalves();
    (window.requestIdleCallback || (f => setTimeout(f, 300)))(() => paper());
  },

  enter() {
    clearTimeout(stopTimer); this.reset(); state = 'idle';
    let j = T.forceJoke ?? Math.floor(Math.random() * T.jokes.length);
    if (T.forceJoke == null && j === lastJoke) j = (j + 1) % T.jokes.length;
    lastJoke = j; tell(j); deck = T.jokes.map((_, i) => i).filter(i => i !== j).sort(() => Math.random() - .5);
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
    root.classList.remove('popped', 'revealed', 'ready', 'punch'); byKey = left = false; el.reveal.inert = true; el.play.inert = false;
    el.hint.disabled = false; el.next.disabled = el.slip.disabled = true; el.slip.classList.remove('swap'); el.head.textContent = T.slipHead; el.hint.classList.remove('nag'); el.hintText.textContent = T.hint;
    el.pull.style.transform = ''; el.full.style.opacity = ''; el.left.style.opacity = el.right.style.opacity = ''; el.seam.style.opacity = 0; el.arrows.style.opacity = '';
  },

  preload() {},
};
