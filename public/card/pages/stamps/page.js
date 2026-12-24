// 第 2 页：点一下，随机一张邮票像落叶一样飘到中间，再慢慢展开
import C from './config.js';
import { PaperStage, rotation } from './paper.js';
import { VIEW, SCATTER, hover, rest, fall, leave, scatter, smooth } from './flight.js';

const T = C.time, R = Math.random, pick = n => Math.floor(R() * n);
let root, ctx, el, stage, g, raf = 0, last = 0, active = false, ready = null;
let mode, cards, now, count, lastImage = null, events, dots, tilt, drag, skipClick, press = null, tapAt = 0, nap = 0, bag = [], kept = false;

const loadImage = src => new Promise((ok, no) => { const i = new Image(); i.onload = () => ok(i); i.onerror = no; i.src = src; });

/* ---------- 画面 ---------- */

/** 没有 WebGL 时的替身：同样的飞行路线，只是纸不会弯 */
class FlatStage {
  constructor(host) { this.host = host; this.els = []; this.used = 0; }
  setImage() {}
  setBack() {}
  setDots() {}
  resize(w, h) { this.w = w; this.h = h; }
  begin() { this.used = 0; }
  draw(s) {
    const e = this.els[this.used] ||= (() => { const d = document.createElement('div'); d.className = 'flat'; d.innerHTML = '<i></i><img alt="">'; this.host.append(d); return d; })();
    this.used++;
    const im = e.lastChild, src = C.stamps[s.image].image; if (im.src !== src) im.src = src;
    e.firstChild.style.cssText = `background-image:url(${C.backs[s.back]});-webkit-mask-image:url(${src});mask-image:url(${src})`;
    const m = rotation(s);
    e.style.cssText = `width:${s.width}px;height:${s.height}px;margin:${-s.height / 2}px 0 0 ${-s.width / 2}px;opacity:${s.alpha};transform:perspective(1500px) matrix3d(${m[0]},${m[1]},${m[2]},0,${m[3]},${m[4]},${m[5]},0,${m[6]},${m[7]},${m[8]},0,${s.x},${s.y},${s.z},1)`;
  }
  points() {}
  end() { this.els.forEach((e, i) => { if (i >= this.used) e.style.opacity = 0; }); }
}

function measure() {
  if (!stage || !root.clientWidth) return;
  const w = root.clientWidth, h = root.clientHeight, top = el.spot.offsetTop, sh0 = el.spot.offsetHeight;
  const sh = Math.max(150, Math.min(sh0 - Math.max(20, h * 0.06 - 14), w * 0.62 / 0.75));
  g = { w, h, sw: sh * 0.75, sh, cx: 0, cy: top + sh0 / 2 - h / 2 };
  g.top = top - h / 2; g.bottom = top + sh0 - h / 2;   // 星光和雪花只在这中间飘，不压住字
  stage.resize(w, h, Math.min(window.devicePixelRatio || 1, 2));
  root.style.setProperty('--y', `${top + sh0 / 2 - w * 0.6}px`);
  wake();
}

/* ---------- 星光和雪花 ---------- */

const MAX = 60, buf = new Float32Array(MAX * 6);
function spark(x, y, o = {}) {
  if (dots.length >= MAX || ctx.reduced) return;
  const a = R() * 6.283, v = (o.speed ?? 30) * (0.35 + R()), kind = o.kind ?? (R() < 0.6 ? 0 : 1);
  dots.push({ x, y, vx: Math.cos(a) * v + (o.vx || 0), vy: Math.sin(a) * v + (o.vy || 0), r: kind ? R() * 6 : 0, vr: kind ? (R() - 0.5) * 1.6 : 0, t: 0, life: (o.life ?? 1.4) * (0.7 + R() * 0.6), kind, size: (o.size ?? 26) * (kind ? 0.75 : 1.25) * (0.6 + R() * 0.7) });
}
function moveDots(dt) {
  let n = 0;
  for (const p of dots) {
    p.t += dt; if (p.t >= p.life) continue;
    const f = Math.exp(-1.9 * dt); p.vx *= f; p.vy = p.vy * f + 26 * dt;
    p.x += (p.vx + Math.sin(p.t * 3 + p.life * 9) * 9) * dt; p.y += p.vy * dt; p.r += p.vr * dt;
    const k = p.t / p.life, out = smooth((k - 0.55) / 0.45), i = n * 6; dots[n++] = p;
    buf[i] = p.x; buf[i + 1] = p.y; buf[i + 2] = p.size * (0.4 + 0.6 * smooth(k / 0.15)) * (1 - 0.7 * out); buf[i + 3] = p.r;
    buf[i + 4] = p.kind; buf[i + 5] = smooth(k / 0.1) * (1 - smooth((k - 0.8) / 0.2)) * smooth((p.y - g.top + 6) / 16) * smooth((g.bottom + 6 - p.y) / 16);
  }
  dots.length = n;
}

/* ---------- 声音 ---------- */

const S = {
  gust() { ctx.sound.noise({ dur: 1.1, vol: 0.13, freq: 380, to: 1300, q: 0.7, attack: 0.35 }); },
  flap(v = 1) { ctx.sound.noise({ dur: 0.11, vol: 0.05 * v, freq: 1500, to: 3200, q: 0.9, attack: 0.03 }); },
  unfold() {
    for (let i = 0; i < 6; i++) ctx.sound.noise({ dur: 0.03 + R() * 0.03, vol: 0.05 + R() * 0.03, freq: 2600 + R() * 2600, q: 1.4, at: i * 0.045 + R() * 0.02 });
    ctx.sound.noise({ dur: 0.16, vol: 0.09, freq: 900, to: 420, q: 0.8, at: 0.1 });
  },
  land() { [784, 988, 1175].forEach((f, i) => ctx.sound.chime(f, 0.06, i * 0.09)); },
  mark() { ctx.sound.tone({ freq: 170, to: 62, dur: 0.14, vol: 0.32 }); ctx.sound.noise({ dur: 0.05, vol: 0.13, freq: 700, to: 300 }); },
};

/* ---------- 流程 ---------- */

function say(text) {
  if (el.sub.textContent === text) return;
  const s = document.createElement('span'); s.className = 'swap'; s.textContent = text; el.sub.replaceChildren(s);
}

function reset() {
  mode = 'idle'; now = 0; count = 0; events = []; dots = []; drag = null; skipClick = false;
  tilt = { x: 0, y: 0, tx: 0, ty: 0 };
  const order = [0, 1, 2]; for (let i = 2; i; i--) { const j = pick(i + 1); [order[i], order[j]] = [order[j], order[i]]; }
  cards = [0, 2, 1].map(i => ({ image: order[i], slot: i, back: i, phase: 'hover', t: 0, up: 0 }));
  root.classList.remove('landed', 'lift', 'flying');
  el.start.classList.remove('off'); el.start.inert = false;
  el.result.className = 'result'; el.result.inert = true;
  el.spot.setAttribute('aria-label', C.drawLabel);
  el.sub.textContent = C.intro;
}

function choose() {
  if (Number.isInteger(C.force)) return C.force;
  if (!bag.length) {   // 几张都轮过一遍才会重复，也不会连着两次一样
    bag = C.stamps.map((_, i) => i);
    for (let i = bag.length - 1; i; i--) { const j = pick(i + 1); [bag[i], bag[j]] = [bag[j], bag[i]]; }
    if (bag.at(-1) === lastImage) bag.unshift(bag.pop());
  }
  return bag.pop();
}

const late = () => ctx.toast('邮票还在路上，请检查网络后再点一下');

/** slot：开场点中的是哪一张，按钮和键盘默认中间那张 */
function draw(slot = 1) {
  if (!active) return;
  if (!stage) {   // 图片还没下载完就点了：先记着，好了马上送下来
    prepare().then(() => { if (active && mode === 'idle') { measure(); render(0); draw(slot); } }).catch(late); return;
  }
  if (mode === 'flying') return;
  const first = mode === 'idle', image = choose();
  count++; mode = 'flying'; events = [];
  root.classList.remove('landed'); el.result.classList.remove('show', 'done'); el.result.inert = true;
  tilt.tx = tilt.ty = 0;
  S.gust();
  el.line.textContent = C.flying[(count - 1) % C.flying.length]; root.classList.add('lift', 'flying');
  const side = first ? (slot ? 1 : -1) : count % 2 ? 1 : -1;
  let start = 0;
  if (first) {
    el.start.classList.add('off'); el.start.inert = true; el.result.classList.add('on');
    // 随机的是图案，不是位置：点中哪张就飞哪张，图案在这一刻换过去
    const mine = cards.find(c => c.slot === slot), other = cards.find(c => c.image === image);
    [mine.image, other.image] = [other.image, mine.image];
    for (const c of cards) {
      c.from = { ...c.pose }; c.t = 0; c.phase = c === mine ? 'fall' : 'scatter'; c.side = c === mine ? side : c.slot === 1 ? -side : c.slot - 1;
    }
    cards.sort((a, b) => (a === mine) - (b === mine));
  } else {
    const old = cards.at(-1);
    Object.assign(old, { phase: 'leave', from: old.pose, t: 0, side });
    start = -T.overlap;
    cards = [old, { image, back: pick(C.backs.length), phase: 'fall', t: start, side }];
  }
  if (ctx.reduced) { cards = [{ image, back: 0, phase: 'fall', t: T.fall, side }]; start = T.unfold; }
  const card = cards.at(-1); lastImage = image;
  const on = (t, f) => { if (t >= start) events.push([t, f]); };
  [0.25, 0.6, 0.95].forEach((t, i) => on(t, () => S.flap(1 - i * 0.2)));
  on(T.title, () => { root.classList.remove('lift', 'flying'); say(count < 2 ? C.received : C.another[(count - 2) % C.another.length]); });
  on(T.unfold, S.unfold);
  on(T.fall - 0.05, () => {
    root.classList.add('landed'); S.land();
    for (let i = 0; i < 16; i++) { const a = (i + R()) / 16 * 6.283; spark(g.cx + Math.cos(a) * g.sw * 0.5, g.cy + Math.sin(a) * g.sh * 0.46, { vx: Math.cos(a) * 95, vy: Math.sin(a) * 95 - 16, speed: 20, life: 1.9, size: 30 }); }
  });
  on(T.caption, () => arrive(image));
  on(T.mark, () => { card.inkAt = card.t; S.mark(); });
  const open = () => {
    if (!ctx.reduced && performance.now() - tapAt < T.quiet * 1000) { events.push([card.t + 0.1, open]); return; }
    mode = 'rest'; kept = true; el.result.classList.add('done'); el.result.inert = false;
  };
  on(T.mark + 0.15, open);
  events.sort((a, b) => a[0] - b[0]);
  if (ctx.reduced) { root.classList.remove('lift'); events.forEach(e => e[1]()); events = []; card.t = T.mark + 2; card.inkAt = 0; }
  wake();
}

const phrases = list => list.map(t => `<span>${t}</span>`).join('');

function arrive(image) {
  const s = C.stamps[image];
  el.name.textContent = s.name; el.value.textContent = `面值 ${s.value}`; el.text.innerHTML = phrases(s.text);
  el.result.classList.add('show');
  el.spot.setAttribute('aria-label', s.alt);
}

/** 点一下停稳的邮票：它晃一晃，抖下几颗星光 */
function poke() {
  const c = cards.at(-1); c.pokeAt = c.t; S.flap(0.8);
  for (let i = 0; i < 5; i++) { const a = R() * 6.283; spark(g.cx + Math.cos(a) * g.sw * 0.5, g.cy + Math.sin(a) * g.sh * 0.48, { vx: Math.cos(a) * 60, vy: Math.sin(a) * 60, speed: 10, life: 1.2, size: 26 }); }
  wake();
}

/* ---------- 每一帧 ---------- */

function pose(c) {
  const still = ctx.reduced;
  if (c.phase === 'hover') {   // 手指按住的那张先翘起来一点
    const p = hover(g, now, c.slot, still); p.z += 130 * c.up; p.y -= 8 * c.up; p.roll += 0.09 * c.up * (c.slot - 1 || 1); p.pitch -= 0.12 * c.up; return p;
  }
  if (c.phase === 'scatter') return scatter(g, c.t, c.from, c.side);
  if (c.phase === 'leave') return leave(g, c.t, c.from, c.side, T.leave);
  const p = still ? rest(g, 0, c.side, true) : fall(g, c.t, c.side, T.fall, T.unfold, c.from);
  if (c.inkAt !== undefined) {   // 盖邮戳的那一下，纸被按下去再弹回来
    const q = c.t - c.inkAt, d = Math.exp(-7 * q) * Math.cos(16 * q);
    if (!still) { p.z -= 150 * d * smooth(q / 0.03); p.y += 9 * d; p.roll += 0.03 * d * c.side; p.pitch -= 0.1 * d; p.yaw += 0.07 * d; }
    p.ink = 0.96 * smooth(q / 0.05);
  }
  if (c.pokeAt !== undefined) { const q = c.t - c.pokeAt, d = Math.exp(-4.5 * q) * Math.sin(17 * q); p.roll += 0.1 * d; p.yaw += 0.24 * d; p.z += 60 * d; }
  p.yaw += tilt.x; p.pitch -= tilt.y; p.x += tilt.x * 22; p.y += tilt.y * 22;
  return p;
}

function render(dt) {
  stage.begin();
  moveDots(dt); stage.points(buf, dots.length);   // 星屑画在邮票后面，不挡脸
  for (const c of cards) {
    const p = c.pose = c.t < 0 ? null : pose(c); if (!p) continue;
    const s = C.stamps[c.image];
    stage.draw({ ...p, image: c.image, width: g.sw, height: g.sh, back: c.back, markBox: s.mark, inkColor: s.ink });
    if (c.phase === 'fall' && c.t > 0.2 && c.t < T.fall - 0.2 && R() < dt * 11) { const f = VIEW / (VIEW - p.z); spark((p.x + (R() - 0.5) * g.sw * 0.6) * f, (p.y + (R() - 0.5) * g.sh * 0.4) * f, { speed: 16, life: 1.3, size: 24 }); }
  }
  stage.end();
}

function frame(ts) {
  raf = 0; if (!active) return;
  const real = Math.min(0.05, Math.max(0, (ts - last) / 1000 || 0.016));
  // 停稳以后每秒 30 帧就够，省电
  const calm = mode === 'rest' && !dots.length && !drag && Math.abs(tilt.x) + Math.abs(tilt.y) < 0.002 && cards.at(-1).t > Math.max(T.mark, cards.at(-1).pokeAt || 0) + 1.2;
  if (calm && ts - last < 30) { raf = requestAnimationFrame(frame); return; }
  last = ts;
  now += real;
  for (const c of cards) c.t += real;
  cards = cards.filter(c => !(c.phase === 'scatter' && c.t > SCATTER) && !(c.phase === 'leave' && c.t > T.leave));
  if (mode === 'idle') for (const c of cards) c.up += ((press?.down && press.slot === c.slot ? 1 : 0) - c.up) * (1 - Math.exp(-16 * real));
  const f = 1 - Math.exp(-9 * real); tilt.x += (tilt.tx - tilt.x) * f; tilt.y += (tilt.ty - tilt.y) * f;
  if (events.length) { const t = cards.at(-1).t; while (events.length && events[0][0] <= t) events.shift()[1](); }
  render(real);
  if (!ctx.reduced) wake();
}
const wake = () => { if (active && stage && g && !raf) raf = requestAnimationFrame(frame); };

/* ---------- 手指 ---------- */

/** 开场点中了哪一张：先看最上面的中间那张，再看左右。图片还没好时算中间那张 */
function slotAt(e) {
  if (!stage || !g || !cards[0].pose) return 1;
  const r = root.getBoundingClientRect(), k = r.width / g.w || 1, x = (e.clientX - r.left) / k - g.w / 2, y = (e.clientY - r.top) / k - g.h / 2;
  const p = cards.find(c => c.slot === 1).pose, f = VIEW / (VIEW - p.z);
  if (Math.abs(x - p.x * f) < g.sw * f / 2 && Math.abs(y - p.y * f) < g.sh * f / 2) return 1;
  return Math.abs(x) < g.w * 0.06 ? 1 : x < 0 ? 0 : 2;
}

function pointer() {
  const s = el.spot, lean = e => {
    const r = s.getBoundingClientRect(), k = v => Math.max(-1, Math.min(1, v));
    tilt.tx = k((e.clientX - r.left - r.width / 2) / (g.sw * 0.5)) * 0.42; tilt.ty = k((e.clientY - r.top - r.height / 2) / (g.sh * 0.5)) * 0.3;
  };
  const settle = () => { drag = null; tilt.tx = tilt.ty = 0; };
  s.addEventListener('pointerdown', e => { if (mode === 'rest') { drag = { x: e.clientX, y: e.clientY }; skipClick = false; s.setPointerCapture?.(e.pointerId); } });
  s.addEventListener('pointermove', e => {
    if (ctx.reduced || mode !== 'rest') return;
    if (drag && Math.hypot(e.clientX - drag.x, e.clientY - drag.y) > C.dragThreshold) skipClick = true;
    if (drag ? skipClick : e.pointerType === 'mouse') lean(e);
  });
  for (const n of ['pointerup', 'pointercancel', 'pointerleave']) s.addEventListener(n, settle);
  s.addEventListener('click', e => {
    e.stopPropagation();
    if (skipClick) { skipClick = false; return; }
    if (mode === 'rest') poke(); else if (mode === 'idle') draw(e.detail ? press?.slot ?? slotAt(e) : 1);
  });
  // 记下手指按在哪、按了多久前：开场点空白处也算，但划过去不算；按住一张卡拖开再松手，飞的还是那一张
  root.addEventListener('pointerdown', e => {
    tapAt = performance.now(); press = { x: e.clientX, y: e.clientY, down: true };
    if (mode === 'idle') press.slot = slotAt(e);
  }, true);
  for (const n of ['pointerup', 'pointercancel', 'pointerleave']) root.addEventListener(n, () => { if (press) press.down = false; }, true);
  root.addEventListener('click', e => { if (mode === 'idle' && !e.target.closest('button') && press && Math.hypot(e.clientX - press.x, e.clientY - press.y) < C.dragThreshold) draw(); });
}

/* ---------- 页面接口 ---------- */

function prepare() {
  return ready ||= Promise.all([...C.stamps.map(s => s.image), ...C.backs, C.star, C.flake].map(loadImage)).then(async list => {
    await document.fonts?.ready;
    const cv = root.querySelector('.sky');
    try { stage = new PaperStage(cv, { markText: C.postmark }); } catch (e) { cv.remove(); stage = new FlatStage(root); }
    const n = C.stamps.length; list.slice(0, n).forEach((im, i) => stage.setImage(i, im)); list.slice(n, -2).forEach((im, i) => stage.setBack(i, im)); stage.setDots(list.slice(-2));
    measure();
  }).catch(e => { ready = null; throw e; });
}

export default {
  mount(r, c) {
    root = r; ctx = c;
    root.innerHTML = `
      <div class="glow" aria-hidden="true"></div>
      <div class="deco" aria-hidden="true"><img class="sprig" src="${C.sprig}" alt=""><img class="f1" src="${C.snowflake}" alt=""><img class="f2" src="${C.flake}" alt=""><img class="f3" src="${C.snowflake}" alt=""></div>
      <header><h1 class="title">${C.title}</h1><p class="sub" role="status"></p></header>
      <button class="spot" type="button"></button>
      <canvas class="sky" aria-hidden="true"></canvas>
      <div class="foot">
        <div class="result">
          <div class="slip"><div><h2><span class="name"></span><small class="value"></small></h2><p class="text"></p></div></div>
          <div class="acts"><button class="btn soft again" type="button">${C.againLabel}</button><button class="btn next" type="button">${C.nextLabel}<svg viewBox="0 0 28 16" aria-hidden="true"><path d="M2 8.6c7-.9 14-1 22.5-.5M18.5 2.5c1.8 2.3 3.8 4.2 6.5 5.6-2.7 1.3-4.8 3-6.7 5.5"/></svg></button></div>
        </div>
        <div class="aloft" aria-hidden="true"><p class="line"></p></div>
        <div class="start"><p class="note">${C.pickHint}</p><button class="btn" type="button">${C.drawLabel}</button></div>
      </div>`;
    const q = s => root.querySelector(s);
    el = { spot: q('.spot'), sub: q('.sub'), start: q('.start'), line: q('.aloft .line'), result: q('.result'), name: q('.name'), value: q('.value'), text: q('.text') };
    // 先放最长的一句，让位置从一开始就定好，后面不会跳
    const long = C.stamps.reduce((a, b) => (b.text.join('').length > a.text.join('').length ? b : a));
    el.name.textContent = long.name; el.value.textContent = `面值 ${long.value}`; el.text.innerHTML = phrases(long.text);
    q('.start .btn').onclick = q('.again').onclick = () => draw();
    q('.next').onclick = () => ctx.next();
    pointer(); reset();
    // 回到第 1 页就算重新开始；从后面翻回来，收到的那张还在
    new MutationObserver(() => { if (ctx.stage.dataset.page === 'cracker') kept = false; }).observe(ctx.stage, { attributes: true, attributeFilter: ['data-page'] });
    new ResizeObserver(measure).observe(el.spot);
  },
  enter() {
    active = true; clearTimeout(nap); if (!kept || mode !== 'rest') reset();
    // 不等图片：外壳在这里返回之前不接受点击
    prepare().then(() => { if (active) { measure(); last = 0; wake(); } }).catch(late);
  },
  leave() {
    active = false; cancelAnimationFrame(raf); raf = 0; events = []; dots = []; drag = null;
    // 转场结束后缩小画布，把显存让给捏捏乐
    nap = setTimeout(() => stage?.resize(g.w, g.h, 0), 1200);
  },
  preload() { return prepare(); },
};
