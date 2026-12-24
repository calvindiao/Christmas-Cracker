// 第 2 页：点一下，随机一张邮票像落叶一样飘到中间，再慢慢展开
import C from './config.js';
import { PaperStage, rotation } from './paper.js';
import { VIEW, hover, rest, fall, leave, scatter, blend, smooth } from './flight.js';

const T = C.time, R = Math.random, pick = n => Math.floor(R() * n);
let root, ctx, el, stage, g, raf = 0, last = 0, active = false, ready = null;
let mode, cards, now, count, lastImage, got, events, dots, tilt, drag, skipClick, hurry = 1, nap = 0, restAt = 0;
got = new Set();   // 收到的邮票：翻走再回来还在

const loadImage = src => new Promise((ok, no) => { const i = new Image(); i.onload = () => ok(i); i.onerror = no; i.src = src; });

/* ---------- 画面 ---------- */

/** 没有 WebGL 时的替身：同样的飞行路线，只是纸不会弯 */
class FlatStage {
  constructor(host) { this.host = host; this.els = []; this.used = 0; }
  setImage() {}
  setBack() {}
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
  const sh = Math.max(150, Math.min(sh0 - 26, w * 0.68 / 0.75));
  g = { w, h, sw: sh * 0.75, sh, cx: 0, cy: top + sh0 / 2 - h / 2 - 3 };
  stage.resize(w, h, Math.min(window.devicePixelRatio || 1, 2));
  root.style.setProperty('--y', `${top + sh0 / 2 - w * 0.6}px`);
  wake();
}

/* ---------- 小星星和雪屑 ---------- */

const MAX = 90, buf = new Float32Array(MAX * 8);
function spark(x, y, o = {}) {
  if (dots.length >= MAX || ctx.reduced) return;
  const a = R() * 6.283, v = (o.speed ?? 40) * (0.35 + R());
  dots.push({ x, y, vx: Math.cos(a) * v + (o.vx || 0), vy: Math.sin(a) * v + (o.vy || 0), r: R() * 6, vr: (R() - 0.5) * 3, t: 0, life: (o.life ?? 1.4) * (0.6 + R() * 0.7), kind: o.kind ?? (R() < 0.55 ? 1 : 2), size: (o.size ?? 16) * (0.55 + R() * 0.8) });
}
function moveDots(dt) {
  let n = 0;
  for (const p of dots) {
    p.t += dt; if (p.t >= p.life) continue;
    const f = Math.exp(-1.9 * dt); p.vx *= f; p.vy = p.vy * f + 26 * dt;
    p.x += (p.vx + Math.sin(p.t * 3 + p.r) * 9) * dt; p.y += p.vy * dt; p.r += p.vr * dt;
    const k = p.t / p.life, i = n * 8; dots[n++] = p;
    buf[i] = p.x; buf[i + 1] = p.y; buf[i + 2] = p.size * (0.5 + 0.5 * smooth(k / 0.15)); buf[i + 3] = p.r;
    buf[i + 4] = p.kind; buf[i + 5] = smooth(k / 0.12) * (1 - smooth((k - 0.5) / 0.5)); buf[i + 6] = p.kind === 1 ? 1 : 0; buf[i + 7] = 0;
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
  complete() { [784, 988, 1175, 1568].forEach((f, i) => ctx.sound.chime(f, 0.09, 0.25 + i * 0.13)); },
};

/* ---------- 流程 ---------- */

function say(text) {
  if (el.sub.textContent === text) return;
  const s = document.createElement('span'); s.className = 'swap'; s.textContent = text; el.sub.replaceChildren(s);
}

function reset() {
  mode = 'idle'; now = 0; count = 0; lastImage = null; events = []; dots = []; drag = null; skipClick = false;
  tilt = { x: 0, y: 0, tx: 0, ty: 0 };
  const order = [0, 1, 2]; for (let i = 2; i; i--) { const j = pick(i + 1); [order[i], order[j]] = [order[j], order[i]]; }
  cards = [0, 2, 1].map(i => ({ image: order[i], slot: i, back: i, phase: 'hover', t: 0 }));
  root.classList.remove('landed', 'lift', 'flying');
  el.start.classList.remove('off'); el.start.inert = false;
  el.result.className = 'result'; el.result.inert = true;
  label();
  el.spot.setAttribute('aria-label', C.drawLabel);
  el.sub.textContent = C.intro;
}

const label = () => el.album.setAttribute('aria-label', `${C.albumLabel}，已收集 ${got.size} 张，共 ${C.stamps.length} 张`);

function choose() {
  if (Number.isInteger(C.force)) return C.force;
  const pool = C.stamps.map((_, i) => i).filter(i => i !== lastImage);
  return pool[pick(pool.length)];
}

/** slot：开场点中的是哪一张，按钮和键盘默认中间那张 */
function draw(slot = 1) {
  if (!active) return;
  if (!stage) { prepare().then(wake).catch(() => ctx.toast('邮票还在路上，请检查网络后再点一下')); return; }
  if (mode === 'flying') { hurry = T.hurry; return; }
  const first = mode === 'idle', image = choose();
  count++; mode = 'flying'; hurry = 1; events = [];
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
      c.from = { ...c.pose }; c.t = 0; c.phase = c === mine ? 'fall' : 'scatter'; c.side = side; c.lead = 0.75;
      if (c === mine) { c.from.spin += Math.PI * 2 * side; if (side < 0) c.from.yaw -= Math.PI * 2; }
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
  [0.35, 0.85, 1.8, 2.5].forEach((t, i) => on(t, () => S.flap(1 - i * 0.12)));
  on(T.title[first ? 0 : 1], () => root.classList.remove('lift'));
  on(T.unfold, S.unfold);
  on(T.fall - 0.05, () => {
    root.classList.add('landed'); S.land();
    for (let i = 0; i < 26; i++) { const a = R() * 6.283; spark(g.cx + Math.cos(a) * g.sw * 0.46, g.cy + Math.sin(a) * g.sh * 0.46, { vx: Math.cos(a) * 150, vy: Math.sin(a) * 150 - 20, speed: 40, life: 1.9, size: 20 }); }
  });
  on(T.caption, () => arrive(image));
  on(T.mark, () => { card.inkAt = card.t; S.mark(); });
  on(T.mark + 0.15, () => { mode = 'rest'; restAt = now; el.result.classList.add('done'); el.result.inert = false; });
  events.sort((a, b) => a[0] - b[0]);
  if (ctx.reduced) { root.classList.remove('lift'); events.forEach(e => e[1]()); events = []; card.t = T.mark + 2; card.inkAt = 0; }
  wake();
}

const phrases = list => list.map(t => `<span>${t}</span>`).join('');
const turn = list => list[count % list.length];

function arrive(image) {
  const s = C.stamps[image], fresh = !got.has(image); got.add(image);
  el.name.textContent = s.name; el.value.textContent = `面值 ${s.value}`; el.text.innerHTML = phrases(s.text);
  root.classList.remove('flying'); el.result.classList.add('show'); el.slots[image].classList.add('got'); label();
  el.spot.setAttribute('aria-label', `${s.alt}。${C.againLabel}`);
  const done = got.size === C.stamps.length;
  say(done && fresh ? C.complete : fresh ? C.collected[got.size - 1] : turn(done ? C.after : C.repeated));
  if (done && fresh) { S.complete(); for (let i = 0; i < 40; i++) spark((R() - 0.5) * g.w, g.cy + (R() - 0.7) * g.sh, { vx: (R() - 0.5) * 60, vy: 30, life: 3.2, size: 22, kind: 1 }); }
}

/* ---------- 每一帧 ---------- */

function pose(c) {
  const still = ctx.reduced;
  if (c.phase === 'hover') return hover(g, now, c.slot, still);
  if (c.phase === 'scatter') return scatter(g, c.t, c.from, c.slot);
  if (c.phase === 'leave') return leave(g, c.t, c.from, c.side, T.leave);
  let p = still ? rest(g, 0, c.side, true) : fall(g, c.t, c.side, T.fall, T.unfold, !!c.from);
  // 第一张从开场的位置被风托起来，再接上落叶的路线
  if (c.from && c.t < c.lead) { const k = smooth(c.t / c.lead); p = blend(c.from, p, k); p.y -= Math.sin(k * Math.PI) * g.h * 0.03; }
  if (c.inkAt !== undefined) {   // 盖邮戳的那一下，纸被按下去再弹回来
    const q = c.t - c.inkAt, d = Math.exp(-7 * q) * Math.cos(16 * q);
    if (!still) { p.z -= 150 * d * smooth(q / 0.03); p.y += 9 * d; p.roll += 0.03 * d * c.side; p.pitch -= 0.1 * d; p.yaw += 0.07 * d; }
    p.ink = 0.96 * smooth(q / 0.05);
  }
  if (c.pokeAt !== undefined) { const q = c.t - c.pokeAt, d = Math.exp(-6 * q) * Math.sin(26 * q); p.roll += 0.045 * d; p.z += 40 * d; }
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
    if (c.phase === 'fall' && c.t > 0.2 && c.t < T.fall - 0.3 && R() < dt * 13) spark(p.x + (R() - 0.5) * g.sw * 0.5, p.y + (R() - 0.5) * g.sh * 0.3, { speed: 22, life: 1.5, size: 15 });
  }
  stage.end();
}

function frame(ts) {
  raf = 0; if (!active) return;
  const real = Math.min(0.05, Math.max(0, (ts - last) / 1000 || 0.016));
  // 停稳以后每秒 30 帧就够，省电
  const calm = mode === 'rest' && !dots.length && !drag && Math.abs(tilt.x) + Math.abs(tilt.y) < 0.002 && cards.at(-1).t > T.mark + 1.2;
  if (calm && ts - last < 30) { raf = requestAnimationFrame(frame); return; }
  last = ts;
  const dt = real * (mode === 'flying' ? hurry : 1);
  now += real;
  for (const c of cards) c.t += dt;
  cards = cards.filter(c => !(c.phase === 'scatter' && c.t > 1.25) && !(c.phase === 'leave' && c.t > T.leave));
  const f = 1 - Math.exp(-9 * real); tilt.x += (tilt.tx - tilt.x) * f; tilt.y += (tilt.ty - tilt.y) * f;
  if (events.length) { const t = cards.at(-1).t; while (events.length && events[0][0] <= t) events.shift()[1](); }
  render(real);
  if (!ctx.reduced) wake();
}
const wake = () => { if (active && stage && g && !raf) raf = requestAnimationFrame(frame); };

/* ---------- 手指 ---------- */

/** 开场点中了哪一张：先看最上面的中间那张，再看左右 */
function slotAt(e) {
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
    if (mode === 'rest' && now - restAt < T.guard) { const c = cards.at(-1); c.pokeAt = c.t; S.flap(0.8); return; }
    draw(mode === 'idle' && e.detail ? slotAt(e) : 1);
  });
  // 开场和飘落时，点空白处也算数
  root.addEventListener('click', e => { if (!e.target.closest('button') && mode !== 'rest') draw(); });
}

/* ---------- 页面接口 ---------- */

function prepare() {
  return ready ||= Promise.all([...C.stamps.map(s => s.image), ...C.backs].map(loadImage)).then(async list => {
    await document.fonts?.ready;
    const cv = root.querySelector('.sky');
    try { stage = new PaperStage(cv, { markText: C.postmark }); } catch (e) { cv.remove(); stage = new FlatStage(root); }
    const n = C.stamps.length; list.forEach((im, i) => (i < n ? stage.setImage(i, im) : stage.setBack(i - n, im)));
    measure();
  }).catch(e => { ready = null; throw e; });
}

export default {
  mount(r, c) {
    root = r; ctx = c;
    root.innerHTML = `
      <div class="glow" aria-hidden="true"></div>
      <div class="album" role="img">${C.stamps.map(s => `<i style="--m:url(${s.mini})"><img src="${s.mini}" alt=""></i>`).join('')}<span>${C.albumLabel}</span></div>
      <header><h1 class="title">${C.title}</h1><p class="sub" role="status"></p></header>
      <button class="spot" type="button"></button>
      <canvas class="sky" aria-hidden="true"></canvas>
      <div class="foot">
        <div class="result">
          <div class="slip"><div><h2><span class="name"></span><small class="value"></small></h2><p class="text"></p></div></div>
          <div class="acts"><button class="btn soft again" type="button">${C.againLabel}</button><button class="btn next" type="button">${C.nextLabel}<svg viewBox="0 0 28 16" aria-hidden="true"><path d="M2 8.6c7-.9 14-1 22.5-.5M18.5 2.5c1.8 2.3 3.8 4.2 6.5 5.6-2.7 1.3-4.8 3-6.7 5.5"/></svg></button></div>
        </div>
        <div class="aloft" aria-hidden="true"><p class="line"></p><p class="note">${C.hurryHint}</p></div>
        <div class="start"><p class="note">${C.pickHint}</p><button class="btn" type="button">${C.drawLabel}</button></div>
      </div>`;
    const q = s => root.querySelector(s);
    el = { spot: q('.spot'), sub: q('.sub'), album: q('.album'), slots: [...root.querySelectorAll('.album i')], start: q('.start'), line: q('.aloft .line'), result: q('.result'), name: q('.name'), value: q('.value'), text: q('.text') };
    // 先放最长的一句，让位置从一开始就定好，后面不会跳
    const long = C.stamps.reduce((a, b) => (b.text.join('').length > a.text.join('').length ? b : a));
    el.name.textContent = long.name; el.value.textContent = `面值 ${long.value}`; el.text.innerHTML = phrases(long.text);
    q('.start .btn').onclick = q('.again').onclick = () => draw();
    q('.next').onclick = () => ctx.next();
    pointer(); reset();
    new ResizeObserver(measure).observe(el.spot);
  },
  async enter() {
    active = true; clearTimeout(nap); reset();
    await prepare();
    if (active) { measure(); last = 0; wake(); }
  },
  leave() {
    active = false; cancelAnimationFrame(raf); raf = 0; events = []; dots = [];
    // 转场结束后缩小画布，把显存让给捏捏乐
    nap = setTimeout(() => stage?.resize(g.w, g.h, 0), 1200);
  },
  preload() { return prepare(); },
};
