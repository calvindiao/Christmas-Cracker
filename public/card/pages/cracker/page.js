// Page 1: pull the Christmas cracker. Everything adjustable is in config.js
import CFG from './config.js';
import { pop, creak } from './pop.js';
import { makeConfetti } from './confetti.js';

const A = CFG.assets, T = CFG.text, G = CFG.gesture;
// The crack as a zigzag in percent, the same line as the torn edges of cracker-left / right
const TEAR = [[49.17, 10.5], [50.1, 13.3], [50.19, 16], [49.56, 18.7], [49.12, 21.4], [49.32, 24.2], [50.75, 26.9], [50.06, 29.6], [49.35, 32.3], [49.77, 35.1], [50.31, 37.8], [50.66, 40.5], [49.96, 43.3], [48.9, 46], [49.79, 48.7], [50.65, 51.4], [51.15, 54.2], [49.49, 56.9], [48.9, 59.6], [49.65, 62.3], [49.94, 65.1], [50.74, 67.8], [49.8, 70.5]];
const clip = side => `polygon(${[[side, 0], [TEAR[0][0], 0], ...TEAR, [TEAR.at(-1)[0], 100], [side, 100]].map(p => `${p[0]}% ${p[1]}%`).join()})`;
const seam = TEAR.map(([x, y]) => `${x},${(y * .3682).toFixed(2)}`).join(' ');

let byKey = false, left = false, onIt = false, deck = [];
const rand = (a, b) => a + Math.random() * (b - a);
let root, ctx, el, confetti, state = 'off';     // off → idle → charging → popped
let timers = [], anims = [], stopTimer = 0, lastJoke = -1;

const later = (f, ms) => { const t = setTimeout(f, ms); timers.push(t); return t; };
const play = (node, frames, opt) => { const a = node.animate(frames, { fill: 'both', easing: 'linear', ...opt }); anims.push(a); return a; };

/* ---------- Sound ---------- */
// On touch screens a gesture counts only when the finger lifts. Touching the AudioContext before that only produces a warning
const mayPlay = () => ctx.sound.on && (!navigator.userActivation || navigator.userActivation.hasBeenActive);
const audio = () => (mayPlay() ? ctx.sound.ac : null);
let latePop = 0;
function playPop() {
  const c = audio(); if (!c) return false;
  pop(c, ctx.sound.out); return true;
}
function lateSound() {                            // When the finger lifts, play the snap that could not sound earlier
  if (performance.now() > latePop) return;
  if (playPop()) latePop = 0; else later(lateSound, 25);
}
function buzz(p) { if (navigator.userActivation?.hasBeenActive) try { navigator.vibrate?.(p); } catch { /* Not supported, never mind */ } }

/* ---------- Tension: one spring ---------- */
let x = 0, v = 0, target = 0, held = false, dir = 0, tilt = 0, raf = 0, last = 0, creakAt = 0, charge0 = 0, chargeX = 0, downAt = 0;
function wake() { if (!raf) { last = performance.now(); raf = requestAnimationFrame(tick); } }
function tick(t) {
  const dt = Math.min(.032, Math.max(0, (t - last) / 1000)); last = t;
  if (state === 'charging') {
    const k = Math.min(1, (t - charge0) / G.chargeMs);
    x = chargeX + (1 - chargeX) * (1 - (1 - k) ** 2.4); v = 0;
    if (k >= 1) crack(0);
  } else if (held) {
    // Holding still also tightens it slowly, with a faint glow
    if (pts.size && !moved && onIt) target = Math.min(.62, Math.max(0, (t - downAt - 140) / 1100));
    x += (target - x) * (1 - Math.exp(-38 * dt)); v = 0;
  } else {
    // Released: springs back, overshoots a little, then stops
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

/* ---------- Gestures ---------- */
const pts = new Map(); let base = 0, carry = 0, pull = 0, moved = false;
const span = () => { const q = [...pts.values()]; return q.length > 1 ? Math.abs(q[0].x - q[1].x) : q[0].x; };
function down(e) {
  if (state !== 'idle' || e.button > 0 || pts.size > 1) return;
  byKey = false;
  if (e.pointerType === 'mouse') audio();
  try { root.setPointerCapture(e.pointerId); } catch { /* The pointer is already gone */ }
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
  // Pulling outwards from the wrapper ends: close to the edge of the screen a shorter pull counts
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
  later(() => { if (!pts.size) moved = false; }, 60);     // Blocks only the click right after a drag. Keyboard and screen readers keep working
  if (Math.abs(pull) > G.threshold * .3) say(T.almost);
  else if (e.type === 'pointerup') { say(T.sideways); point(); }
  wake(); nudge(4200);
}

/** Tap, keyboard or flick: tightens by itself for a moment, then snaps */
function charge() {
  if (state !== 'idle') return;
  clearTimeout(nudgeT); state = 'charging'; held = false; dir = 0; tilt = 0; creakAt = 0;
  if (ctx.reduced) return crack(0);
  chargeX = Math.max(0, x); charge0 = performance.now(); wake();
}

/** Shows another sentence in the hint area for a moment */
let sayT = 0;
function say(s) {
  clearTimeout(sayT); el.hintText.textContent = s; el.hint.classList.add('nag');
  sayT = later(() => { el.hintText.textContent = T.hint; el.hint.classList.remove('nag'); }, 1700);
}

/** Tapped somewhere else: the two arrows hop to show where to pull */
function point() {
  if (state !== 'idle' || ctx.reduced) return;
  for (const [n, s] of [[el.arrL, -1], [el.arrR, 1]]) play(n, [0, 9, -2, 6, 0].map(d => ({ transform: `translate3d(${s * d}px,0,0)` })), { duration: 620, easing: 'ease-out', fill: 'none' });
}

/** When nobody touches it, the cracker tightens slightly by itself to hint at pulling both ends */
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

/* ---------- Snap ---------- */
/** Flight path of one half. from is its pose just before the snap. It shoots outwards from there, then tumbles down */
function flight(side, from, o, u) {
  const f = [], n = 40, total = .72; let px = 0, py = 0, vx = side * 690 * o.push, vy = -o.up, w = side * o.spin, r = 0;
  for (let i = 0; i <= n; i++) {
    const t = i / n * total, settle = Math.exp(-13 * t), ring = settle * Math.cos(46 * t), sx = 1 + from.sx * ring, sy = 1 - from.sy * ring;
    const hold = Math.exp(-9 * t), wob = o.wob * Math.exp(-2.2 * t) * Math.sin(15 * t) * side, fade = Math.min(1, Math.max(0, (t - .34) / .3));
    // The picture scales around its own centre. Adding .23 of its width makes the frame of the snap match the tightened whole picture
    const x0 = from.x * hold + side * .23 * 320 * from.sx * hold;
    f.push({ offset: i / n, opacity: +(1 - fade * fade * (3 - 2 * fade)).toFixed(3), transform: `translate3d(${((px + x0) * u).toFixed(1)}px,${(py * u).toFixed(1)}px,0) rotate(${(r + wob + from.r * hold).toFixed(2)}deg) scale(${sx.toFixed(4)},${sy.toFixed(4)})` });
    for (let s = 0; s < 4; s++) { const dt = total / n / 4; vx *= Math.exp(-6.2 * dt); vy = (vy + 2550 * dt) * Math.exp(-.5 * dt); w *= Math.exp(-1.1 * dt); px += vx * dt; py += vy * dt; r += w * dt; }
  }
  return f;
}

function crack(side) {
  if (state === 'popped') return;
  ctx.opened?.();
  state = 'popped'; held = false; target = 0; pts.clear(); clearTimeout(nudgeT); clearTimeout(sayT);
  root.classList.add('popped'); el.hint.disabled = true;
  if (!playPop() && ctx.sound.on) latePop = performance.now() + G.lateSoundMs;
  buzz([22, 40, 14]);

  const u = el.pull.clientWidth / 320, b = el.pull.getBoundingClientRect(), o = root.getBoundingClientRect();
  const cx = b.left - o.left + b.width / 2, cy = b.top - o.top + b.height * .405;
  const p = Math.max(0, x), from = { x: dir * 9 * p, r: tilt * p, sx: .14 * p, sy: .06 * p };
  cancelAnimationFrame(raf); raf = 0; x = v = 0; el.pull.style.transform = '';
  el.full.style.opacity = 0; el.seam.style.opacity = 0; if (!ctx.reduced) play(el.seam, [{ opacity: 1 }, { opacity: 1, offset: .35 }, { opacity: 0 }], { duration: 120, fill: 'none' }); el.left.style.opacity = el.right.style.opacity = 1;

  if (ctx.reduced) {
    for (const [n, s] of [[el.left, -1], [el.right, 1]]) play(n, [{ opacity: 1, transform: `translateX(${s * 10}px)` }, { opacity: 0, transform: `translateX(${s * 10}px)` }], { duration: 500, delay: 250 });
  } else {
    // The halves differ: one jumps higher, one spins faster, and the side being dragged flies further. Sides are swapped at random
    const hi = { push: 1, up: rand(260, 310), spin: rand(170, 215), wob: 7 }, lo = { push: 1.06, up: rand(70, 120), spin: rand(290, 350), wob: 4 }, swap = side ? side > 0 : Math.random() < .5;
    const [l, r] = swap ? [lo, hi] : [hi, lo]; if (side) (side < 0 ? l : r).push *= 1.12;
    play(el.left, flight(-1, from, l, u), { duration: 720 }); play(el.right, flight(1, from, r, u), { duration: 720 });
    for (const n of el.lit) play(n, [{ opacity: .85 }, { opacity: .7, offset: .3 }, { opacity: 0 }], { duration: 380 });
    el.star.style.transform = `translate(${cx}px,${cy}px)`;
    // Yellow fading out over the blue sky turns grey, so a creamy glow sits below it (like the large stars in the background). The yellow melts into the white first, then the white fades slowly
    play(el.flash, [{ opacity: 1, transform: 'scale(.3) rotate(-10deg)', easing: 'cubic-bezier(.1,.7,.3,1)' }, { opacity: 1, transform: 'scale(.86) rotate(-2deg)', offset: .3 }, { opacity: .9, transform: 'scale(.92) rotate(0deg)', offset: .58 }, { opacity: 0, transform: 'scale(.97) rotate(1deg)' }], { duration: 270 });
    play(el.rays, [{ opacity: 0, transform: 'scale(.9)' }, { opacity: 1, transform: 'scale(.94)', offset: .2, easing: 'cubic-bezier(.15,.6,.4,1)' }, { opacity: .9, transform: 'scale(1.1) rotate(2deg)', offset: .6 }, { opacity: 0, transform: 'scale(1.16) rotate(3deg)' }], { duration: 270, delay: 150 });
    play(el.halo, [{ opacity: .9, transform: 'scale(.35)', easing: 'ease-out' }, { opacity: 1, transform: 'scale(.9)', offset: .2 }, { opacity: 1, transform: 'scale(1)', offset: .42, easing: 'ease-in' }, { opacity: .8, transform: 'scale(.82)', offset: .7, easing: 'ease-out' }, { opacity: 0, transform: 'scale(.42)' }], { duration: 440 });
    toss(cx, cy);
    play(el.scene, [0, -4, 5, -3, 2, -1, 0].map((d, i) => ({ transform: `translate3d(${d * (i % 2 ? 1 : .6)}px,${d * .7}px,0)` })), { duration: 240, fill: 'none' });
    paper().burst(cx, cy);
  }
  later(reveal, ctx.reduced ? 300 : CFG.revealMs);
  later(() => { root.classList.add('ready'); el.next.disabled = false; if (byKey) el.next.focus({ preventScroll: true }); }, CFG.buttonReadyMs);
  punchT = later(punch, CFG.punchlineMs);
  if (CFG.autoTransition) later(leaveNext, Math.max(CFG.autoDelayMs, CFG.revealMs + 600));
}
/** The paper crown is thrown up from the burst and sways down onto the pine branch */
function toss(cx, cy) {
  const c = el.crown.getBoundingClientRect(), o = root.getBoundingClientRect(), w = c.width;
  // Rises no higher than just below the title, never over the text
  const t = el.title.getBoundingClientRect(), h = Math.max(8, Math.min(92, c.top - t.bottom - w * .13));
  const dx = cx - (c.left - o.left + w / 2), dy = cy - (c.top - o.top + c.height / 2);
  const at = (ms, px, py, r, s, opacity, easing = 'ease-in-out') => ({ offset: ms / 1060, opacity, easing, transform: `translate(${px.toFixed(1)}px,${py.toFixed(1)}px) rotate(${r}deg) scale(${s})` });
  play(el.crown, [at(0, dx, dy, -50, .3, 0), at(50, dx, dy - h * .25, -40, .5, 1, 'cubic-bezier(.1,.6,.4,1)'), at(350, w * .16, -h, 11, 1, 1), at(590, -w * .16, -h * .5, -20, 1, 1), at(800, w * .06, -h * .1, 6, 1, 1, 'ease-in'),
    at(880, 0, 3, -9, 1, 1, 'ease-out'), at(960, 0, -5, -2, 1, 1), at(1060, 0, 0, -5, 1, 1)], { duration: 1060, delay: 40 });
}
/** Tap the crown and it tilts */
function wobble() { if (state === 'popped' && !ctx.reduced) play(el.crown, [-5, 11, -15, 2, -8, -5].map((r, i) => ({ transform: `translateY(${[0, -9, -3, 0, 0, 0][i]}px) rotate(${r}deg)` })), { duration: 620, easing: 'ease-out', fill: 'none' }); }

/* ---------- Joke slip ---------- */
function tell(j) { el.q.innerHTML = T.jokes[j][0].split(/(?<=，)/).map(s => `<span>${s}</span>`).join(''); el.a.textContent = T.jokes[j][1]; }
let punchT = 0, tapAt = 0;
function punch() {                                 // Reveals the answer. A little later the bottom of the slip says there is another one
  clearTimeout(punchT); root.classList.add('punch');
  punchT = later(() => { el.more.textContent = deck.length ? T.slipMore : T.slipEnd; el.slip.classList.add('again'); }, CFG.slipMoreMs);
}
/** Tap the slip: reveals the answer if it is still hidden, otherwise shows the next joke */
function tapSlip() {
  const t = performance.now(); if (!root.classList.contains('ready') || t - tapAt < 320) return; tapAt = t;
  const flip = f => ctx.reduced || play(el.slip, f, { duration: 420, fill: 'none' });
  if (!root.classList.contains('punch')) return punch();
  if (!deck.length) return flip([0, -5, 4, -2, 0].map(d => ({ transform: `translateX(${d}px)` })));
  flip([{ transform: 'none', easing: 'ease-in' }, { transform: 'translateY(10px) rotate(3deg) scale(.95,.86)', offset: .3, easing: 'cubic-bezier(.2,1.3,.4,1)' }, { transform: 'none' }]);
  clearTimeout(punchT);
  later(() => { root.classList.remove('punch'); el.slip.classList.remove('again'); el.head.textContent = T.slipAgain; tell(lastJoke = deck.shift()); punchT = later(punch, 1500); }, 126);
}
/** Tap the gingerbread man: he ducks and peeks out again */
function duck() { if (root.classList.contains('punch') && !ctx.reduced) play(el.ginger, [{ transform: 'rotate(15deg)', easing: 'ease-in' }, { transform: 'translate(-12px,50px) rotate(4deg)', offset: .3 }, { transform: 'translate(-12px,50px) rotate(4deg)', offset: .5, easing: 'cubic-bezier(.3,1.5,.5,1)' }, { transform: 'rotate(15deg)' }], { duration: 900, fill: 'none' }); }

const paper = () => (confetti ||= makeConfetti(el.canvas, CFG.confetti));

function reveal() {
  root.classList.add('revealed'); el.reveal.inert = false; el.play.inert = true;
  const o = root.getBoundingClientRect();
  confetti?.avoid([el.crown, el.line].map(n => { const r = n.getBoundingClientRect(); return [r.left - o.left, r.top - o.top, r.right - o.left, r.bottom - o.top]; }));
}
function leaveNext() { if (state !== 'popped' || left) return; left = el.next.disabled = true; ctx.next(); }

/* ---------- Flick the phone (without sensor data this quietly does nothing and never asks for permission) ---------- */
let hits = [], lastG = null;
function onMotion(e) {
  let a = e.acceleration, m;
  if (a && a.x != null) m = Math.hypot(a.x, a.y, a.z);
  else { a = e.accelerationIncludingGravity; if (!a || a.x == null) return; m = lastG ? Math.hypot(a.x - lastG.x, a.y - lastG.y, a.z - lastG.z) : 0; lastG = { x: a.x, y: a.y, z: a.z }; }
  if (m < CFG.shake.force || state !== 'idle' || held) return;
  const t = performance.now(); hits = hits.filter(h => t - h < 600); if (hits.length && t - hits.at(-1) < 70) return;
  hits.push(t); if (hits.length >= CFG.shake.hits) { hits = []; charge(); }
}

/* ---------- Artwork ---------- */
const ready = src => { const i = new Image(); i.src = src; return i.decode().then(() => true, () => false); };
async function loadHalves() {
  // Starts with the whole picture cut along the zigzag, and switches once both half pictures have arrived
  for (const [n, s] of [[el.left, 0], [el.right, 100]]) { const i = n.firstChild; i.src = A.full; i.style.clipPath = clip(s); }
  const ok = await Promise.all([ready(A.left), ready(A.right), ready(A.night), ready(A.flash), ready(A.rays), ready(A.crown), ready(A.sprig), ready(A.ginger)]);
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
        <div class="star" aria-hidden="true"><i class="halo"></i>${img(A.rays, 'rays')}${img(A.flash, 'flash')}</div>
        <header>
          <h1 class="title" aria-label="${T.title}">${img(A.title, 'ink')}${img(A.star, 'spark')}</h1>
          <p class="sub">${T.sub}</p>
        </header>
        <div class="body">
          <div class="play">
            <div class="zone">
              <i class="glow"></i>
              <div class="arrows" aria-hidden="true"><span class="l">${img(A.arrow)}</span><span class="r">${img(A.arrow)}</span></div>
              <button class="cracker" type="button" aria-label="拉开圣诞拉炮">
                <span class="float"><span class="pull">
                  ${img(A.full, 'full')}<span class="half">${img(A.full)}<i class="lit"></i></span><span class="half">${img(A.full)}<i class="lit"></i></span>
                  <svg class="seam" viewBox="0 0 100 36.82" aria-hidden="true">
                    <defs><radialGradient id="ck-seam"><stop offset="0" stop-color="#fff1c4" stop-opacity=".95"/><stop offset=".4" stop-color="#ffd987" stop-opacity=".5"/><stop offset="1" stop-color="#ffc766" stop-opacity="0"/></radialGradient></defs>
                    <ellipse cx="50" cy="14.9" rx="11" ry="14.5" fill="url(#ck-seam)"/>
                    ${[[3.4, .16], [2, .28], [1, .6], [.42, 1]].map(([w, o]) => `<polyline points="${seam}" stroke-width="${w}" stroke-opacity="${o}"/>`).join('')}
                  </svg>
                </span></span>
              </button>
            </div>
            <div class="info">
              <p class="note">${ctx.card.from ? '<span class="sign"></span>' : ''}${T.note.map(s => `<span>${s}</span>`).join('')}${img(A.holly, 'holly')}</p>
              <button class="hint" type="button"><span class="t"></span></button>
            </div>
          </div>
          <div class="reveal" aria-live="polite">
            <div class="crest"><i class="sprig l">${img(A.sprig)}</i><i class="sprig r">${img(A.sprig)}</i>${img(A.holly, 'sprig berries')}${img(A.star, 'twinkle a')}${img(A.star, 'twinkle b')}<span class="crown">${img(A.crown)}</span></div>
            <p class="line">${T.popped}</p>
            <div class="gift">${img(A.ginger, 'ginger')}<button class="slip" type="button"><span class="head"></span><span class="q"></span><span class="a"></span><span class="more"></span></button></div>
            <button class="btn" type="button">${T.button}<svg class="go" viewBox="0 0 28 16" aria-hidden="true"><path d="M2 8.6c7-.9 14-1 22.5-.5M18.5 2.5c1.8 2.3 3.8 4.2 6.5 5.6-2.7 1.3-4.8 3-6.7 5.5"/></svg></button>
          </div>
        </div>
        <canvas class="confetti" aria-hidden="true"></canvas>
      </div>`;
    if (ctx.card.from) root.querySelector('.note .sign').textContent = T.sign(ctx.card.from, ctx.card.to);
    const $ = s => root.querySelector(s), halves = root.querySelectorAll('.half');
    el = { scene: $('.scene'), play: $('.play'), zone: $('.zone'), cracker: $('.cracker'), pull: $('.pull'), full: $('.full'), left: halves[0], right: halves[1], seam: $('.seam'), arrows: $('.arrows'),
      arrL: $('.arrows .l'), arrR: $('.arrows .r'), lit: [...root.querySelectorAll('.lit')], crest: $('.crest'), line: $('.line'),
      hint: $('.hint'), hintText: $('.hint .t'), reveal: $('.reveal'), next: $('.reveal .btn'), q: $('.slip .q'), a: $('.slip .a'), star: $('.star'), flash: $('.flash'), rays: $('.rays'), crown: $('.crown'), slip: $('.slip'), head: $('.slip .head'), more: $('.slip .more'), ginger: $('.ginger'), title: $('.title'), halo: $('.halo'), canvas: $('.confetti') };
    root.style.setProperty('--ck-label', `url("${new URL(A.label, document.baseURI)}")`);
    root.style.setProperty('--ck-night', `url("${new URL(A.night, document.baseURI)}")`);
    root.style.setProperty('--ck-grain', `url("${new URL(A.grain, document.baseURI)}")`);
    root.style.setProperty('--ck-slip', `url("${new URL(A.slip, document.baseURI)}")`);

    // Gestures are read on the whole page, so a thumb swiping across the lower half works too
    root.addEventListener('pointerdown', down); root.addEventListener('pointermove', move);
    for (const t of ['pointerup', 'pointercancel']) root.addEventListener(t, up);
    for (const t of ['contextmenu', 'gesturestart']) root.addEventListener(t, e => e.preventDefault());
    el.cracker.addEventListener('click', e => { if (moved || state !== 'idle') return; byKey = e.detail === 0; charge(); });   // Keyboard and screen readers come through here
    el.hint.addEventListener('click', e => { if (moved || state !== 'idle') return; byKey = e.detail === 0; charge(); });
    el.slip.addEventListener('click', tapSlip); el.crown.addEventListener('click', wobble); el.ginger.addEventListener('click', duck);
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
    stopTimer = setTimeout(() => this.reset(), 750);       // Tidy up only after the page has faded out
  },

  reset() {
    timers.forEach(clearTimeout); timers = []; anims.forEach(a => a.cancel()); anims = [];
    cancelAnimationFrame(raf); raf = 0; x = v = target = dir = tilt = 0; held = moved = false; hits = []; latePop = 0; pts.clear(); confetti?.stop();
    root.classList.remove('popped', 'revealed', 'ready', 'punch'); byKey = left = false; el.reveal.inert = true; el.play.inert = false;
    el.hint.disabled = false; el.next.disabled = true; el.slip.classList.remove('again'); el.more.textContent = T.slipMore; el.head.textContent = T.slipHead; el.hint.classList.remove('nag'); el.hintText.textContent = T.hint;
    el.pull.style.transform = ''; el.full.style.opacity = ''; el.left.style.opacity = el.right.style.opacity = ''; el.seam.style.opacity = 0; el.arrows.style.opacity = '';
  },

  preload() {},
};
