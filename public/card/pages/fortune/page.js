// 第 4 页：转扭蛋机的旋钮，接住一颗扭蛋，打开是一张好运签
import { CONFIG as C } from './config.js';
import { createJar, UNIT } from './jar.js';
import { createConfetti } from './confetti.js';
import { makePoster } from './poster.js';
import { createChances } from './chances.js';
import { gap, width } from '../../sign.js';

const T = C.text, I = C.img, TAU = Math.PI * 2;
const clamp = (v, a = 0, b = 1) => v < a ? a : v > b ? b : v, mix = (a, b, p) => a + (b - a) * p;
const inOut = p => p * p * (3 - 2 * p), out3 = p => 1 - (1 - p) ** 3, in2 = p => p * p;
const back = p => 1 + 2.2 * (p - 1) ** 3 + 1.2 * (p - 1) ** 2;            // 稍微冲过头再回来
const unfold = p => p < 0.46 ? (p / 0.46) ** 1.9 : 1 + Math.sin((p - 0.46) / 0.54 * TAU * 1.5) * 0.085 * (1 - (p - 0.46) / 0.54) ** 1.6;   // 越翻越快，翻平后抖两下
const pick = a => a[Math.random() * a.length | 0];
const seg = s => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/[^，。！？]+[，。！？]*/g, '<span class="seg">$&</span>');      // 换行只断在标点后面

let root, ctx, $, jar, confetti, sheet, ro;
let state = 'idle', raf = 0, last = 0, clock = 0, tl = null, run = 0;
let box = { w: 390, h: 844 }, m = {};              // 舞台尺寸和各个关键位置
let knob = 0, bag = [], sign = null, color = 'coral', usedKeys = false;
const NOD = 7; let nod = 0, quipAt = 0, quipIndex = 0, float = 0, posterBlob = null;
let rounds = 0, pace = 1, turnedAt = 0, knocked = 0, refused = 0, refusedAt = -9;   // 这次进来第几次扭、播放快慢、敲了几下玻璃、接满以后又转了几次
let chances, limit = 0, drawn = false, fresh = false;               // 接到过哪几颗；一共最多几颗，0 是不限；这次打开贺卡已经接过了没有；眼前这张是刚转出来的，不是回看
const COLORS = ['white', 'coral', 'blue', 'yellow', 'pink', 'green', 'brown'], PAIR = [{ tilt: -9 }, { tilt: 8 }];      // 雪地上那两颗，各歪一点
const tucked = PAIR.map(() => ({ o: 0, up: 0, dx: 0, spin: 0, squash: 0 }));
const egg = {}, card = {}, burst = {};
const loaded = new Map();

// ---------- 时间轴：只跟着动画帧走，离开页面就停 ----------
function timeline() {
  const items = []; let t = 0, held = false;
  return {
    /** 从 at 秒开始，用 dur 秒把 f(0→1) 走完 */
    go(at, dur, f, ease = p => p) { items.push({ at, dur, f, ease }); return at + dur; },
    at(at, f) { items.push({ at, dur: 0, f, ease: p => p }); },
    /** 走到 at 秒时停住，等图片下载好再继续 */
    hold(at, wait) { this.at(at, () => { held = true; wait().finally(() => { held = false; }); }); },
    get now() { return t; },
    step(dt) { if (held) return; t += dt; for (const i of [...items].sort((a, b) => a.at - b.at)) { if (i.done || t < i.at || held) continue; const p = i.dur ? clamp((t - i.at) / i.dur) : 1; if (p >= 1) i.done = true; i.f(i.ease(p), p); } },
  };
}

// ---------- 页面结构 ----------
const html = () => `
  <img class="sprig" src="${I.sprig}" alt="">
  <header class="head"><h1 class="title">${T.title}</h1><p class="sub">${seg(T.sub)}</p></header>
  <img class="snow far" src="${I.snowFar}" alt="">
  <div class="rig idle">
    <img class="foot" src="${I.foot}" alt="">
    <div class="machine">
      <img class="body" src="${I.machine}" alt="">
      <canvas class="jar" aria-hidden="true"></canvas>
      <img class="glass" src="${I.glass}" alt="">
      <div class="flapbox"><img class="flap" src="${I.flap}" alt=""></div>
      <img class="turn" src="${I.turn}" alt="">
      <img class="knob" src="${I.knob}" alt="">
      <button class="hit tap" type="button" aria-label="敲敲玻璃罐"></button>
      <button class="hit grip" type="button" aria-label="${T.knob}"></button>
    </div>
  </div>
  <picture><source media="(orientation:landscape) and (max-height:479px)" srcset="${I.snowWide}"><img class="snow near" src="${I.snowNear}" alt=""></picture>
  <img class="snow cast" src="${I.cast}" alt="">
  <div class="tuck">${PAIR.map(() => `<button class="kept" type="button" hidden><span><i class="w"></i><i class="g"></i></span></button>`).join('')}<img class="ginger" src="${I.ginger}" alt=""></div>
  <img class="snow front" src="${I.snowFront}" alt="">
  <div class="shades" aria-hidden="true">${`<img src="${I.shade}" alt="">`.repeat(3)}</div>
  <button class="note" type="button" hidden><img src="${I.note}" alt=""><img class="pin" src="${I.holly}" alt=""><span class="ink"><span class="to"></span><span class="said"></span><span class="by"></span></span></button>
  <p class="quip"><span class="off"></span><span class="off"></span></p>
  <div class="veil"></div>
  <div class="show" aria-hidden="true">
    <img class="ground" src="${I.ground}" alt="">
    <img class="burst" src="${I.burst}" alt="">
    <div class="egg eb"><i class="cb"></i></div>
    <div class="sign">
      <i class="under-fold"></i><img class="shade" src="${I.signShadow}" alt="">
      <div class="sheet">${[1, 0, 2].map(i => `<div class="strip s${i}"><img class="f" alt=""><img class="b" src="${I.back}" alt=""><i class="dim"></i>${i === 1 ? '<i class="dim up"></i>' : ''}</div>`).join('')}</div>
      <img class="whole" alt=""><img class="crease" src="${I.crease}" alt="">
    </div>
    <div class="egg ef"><i class="cf"></i></div>
    <div class="egg el"><i class="ct"></i></div>
    <div class="egg ew"><i class="cw"></i></div>
    <div class="egg eg"><i class="cg"></i></div>
    <img class="leak" src="${I.leak}" alt="">
  </div>
  <canvas class="fx" aria-hidden="true"></canvas>
  <p class="tip sub">${seg(T.egg)}</p>
  <button class="open" type="button" aria-label="${T.egg}" hidden></button>
  <div class="result" inert>
    <h2 class="title head2"></h2><button class="slot" type="button" aria-label="${T.look}"></button><p class="line"></p>
    <div class="row"><button class="btn soft again" type="button">${T.again}</button><button class="btn save" type="button">${T.save}</button></div>
    <p class="look-hint">${T.look}</p>
    <div class="foot-row"><button class="link home" type="button">${T.home}</button><button class="link restart" type="button">${T.restart}</button></div>
  </div>
  <p class="back-hint" aria-hidden="true">${T.unlook}</p>
  <p class="sr" role="status"></p>
  <div class="keep" hidden><img alt=""><p class="sub">${T.manual}</p><button class="btn soft" type="button">${T.manualClose}</button></div>`;

const img = src => { if (!loaded.has(src)) { const i = new Image(); i.src = src; loaded.set(src, i.decode().catch(() => {}).then(() => i)); } return loaded.get(src); };

function layout() {
  const r = root.getBoundingClientRect(), at = e => { const b = e.getBoundingClientRect(); return { x: b.left - r.left, y: b.top - r.top, w: b.width, h: b.height }; };
  if (!r.width) return;
  box = { w: root.clientWidth, h: root.clientHeight };
  const rig = at($('.rig')), sl = $('.slot'), slot = { x: sl.offsetLeft, y: sl.offsetTop, w: sl.offsetWidth, h: sl.offsetHeight }, px = v => rig.x + v / UNIT.w * rig.w, py = v => rig.y + v / UNIT.h * rig.h;
  const cardW = Math.min(slot.w, box.w * C.cardWidth, slot.h * 740 / 1026), cardH = cardW * 1026 / 740;
  let big = Math.min(box.w * 0.95 / cardW, (box.h - 100) / cardH); if (big < 1.12) big = 1;      // 点签放大到多少倍；横屏放不大，就不放
  m = {
    rig, unit: rig.w / UNIT.w, holeX: px(602.3), holeY: py(1332.3), knobX: px(606.7), knobY: py(1456.7),
    ground: rig.y + rig.h + 16, mx: rig.x + rig.w / 2, mid: box.w / 2, my: box.h / 2, big, cx: slot.x + slot.w / 2, cy: slot.y + slot.h / 2, cardW, cardH,
    egg: Math.min(box.w * 0.6, box.h * 0.32), tuck: Math.max(46, rig.w * 0.178),
  };
  m.s0 = 96 * m.unit / (m.egg * 0.89); m.s1 = 0.46;
  for (const e of root.querySelectorAll('.egg,.leak')) e.style.width = e.style.height = m.egg + 'px';
  const s = $('.sign').style; s.width = cardW * big + 'px'; s.height = cardH * big + 'px'; s.setProperty('--ch', cardH * big + 'px');      // 按放大后的尺寸排，平时缩小显示，放大时字才清楚
  m.burst = Math.max(Math.min(box.w * 1.25, box.h * 1.1), cardH * 1.15); $('.ground').style.width = m.egg + 'px'; $('.burst').style.width = m.burst + 'px';
  const base = rig.y + rig.h, bury = Math.min(34, rig.w * 0.095), pos = (k, x, y, w, h) => { const e = $(k).style; e.left = x + 'px'; e.top = y + 'px'; e.width = w + 'px'; e.height = h + 'px'; };
  pos('.snow.far', 0, base - bury * 1.9, box.w, bury * 5); pos('.snow.near', 0, base - bury, box.w, box.h - base + bury + 2);      // 雪一直铺到屏幕底
  pos('.snow.cast', rig.x + rig.w * 0.1, base - bury + (box.h - base + bury) * 0.1 - 1, rig.w * 1.04, rig.w * 0.16);
  root.querySelectorAll('.kept').forEach((k, i) => { const T2 = m.tuck / 0.89; k.style.width = k.style.height = T2 + 'px'; k.style.left = keptAt(i).x - T2 / 2 + 'px'; k.style.top = keptAt(i).y - T2 / 2 + 'px'; });
  const front = box.w * 190 / 1080; pos('.snow.front', 0, m.ground - 5 - front * 0.17, box.w, front);      // 最前面一道雪沿，盖住扭蛋和姜饼人的下边
  const g = $('.ginger').style, gw = Math.max(46, rig.w * 0.185); m.gx = Math.min(rig.x + rig.w * 0.93, box.w - gw * 0.52); g.width = gw + 'px'; g.left = m.gx - gw / 2 + 'px'; g.bottom = box.h - m.ground + 2 + 'px';
  root.querySelectorAll('.shades img').forEach((e, i) => { const big = i < 2 ? m.tuck : gw * 0.8, x = i < 2 ? keptAt(i).x : m.gx, y = i < 2 ? keptAt(i).y + m.tuck / 2 : m.ground - 1; e.style.width = big * 1.5 + 'px'; e.style.left = x - big * 0.18 + 'px'; e.style.top = y - big * 0.1 + 'px'; });
  layNote(); const lh = $('.look-hint').style; lh.top = m.cy + cardH / 2 + Math.min(12, 4 + cardH * 0.025) + 'px'; lh.left = m.cx - 100 + 'px';
  const tip = $('.tip').style; tip.top = m.cy + m.egg * 0.5 + 34 + 'px'; tip.left = m.cx - slot.w / 2 + 'px'; tip.width = slot.w + 'px';
  jar.resize(rig.w, Math.min(devicePixelRatio || 1, 2.5)); confetti.resize(box.w, box.h);
  Object.assign(card, { x: m.cx, y: m.cy }); burst.y = m.cy; if (state === 'egg') Object.assign(egg, { x: m.cx, y: m.cy });
  paint();
}

/** 第 i 颗在雪地上的中心：挨着站在机器左边。小屏上扭蛋不能跟着机器一起变小，就往左让、往上提一点 */
function keptAt(i) {
  const { x, w } = m.rig, more = m.tuck - w * 0.178, right = x + w * 0.268 - more * 1.4;
  return { x: i ? right : Math.max(right - Math.max(w * 0.158, m.tuck * 0.9), m.tuck * 0.56 + 4), y: m.ground + (more ? -3 : 2) + (i ? m.tuck * 0.09 : 0) - m.tuck / 2 };      // 第二颗靠前一点，稍微压住第一颗
}
/** 都接到了，以后也没有了 */
const full = () => !!limit && chances.kept.length >= limit;
/** 这次不能再转了：这次的那一颗接过了，或者都接到了 */
const over = () => !!limit && (drawn || full());

// ---------- 每一帧把状态写成 transform ----------
// 先转再压：不管扭蛋滚到什么角度，都是朝地面压扁
const put = (el, x, y, w, h, rot, sx, sy, o) => { el.style.transform = `translate(${(x - w / 2).toFixed(2)}px,${(y - h / 2).toFixed(2)}px) scale(${sx.toFixed(4)},${sy.toFixed(4)}) rotate(${rot.toFixed(2)}deg)`; el.style.opacity = o; };
function paint() {
  const e = egg, E = m.egg; if (!E) return;
  const sx = e.s * e.sx, sy = e.s * e.sy, y = e.y + (1 - e.sy) * e.s * E * 0.445;       // 压扁时底边不离地
  if (e.shut) { put($('.ew'), e.x, y, E, E, e.r, sx, sy, e.o); put($('.eg'), e.x, y, E, E, 0, sx, sy, e.o); }      // 滚动时花纹转，高光不转
  else { for (const k of ['.eb', '.ef']) put($(k), e.x, y + e.drop, E, E, e.r + e.dr, sx, sy, e.o * e.bo); put($('.el'), e.x + e.lx, y + e.ly, E, E, e.r + e.lr, sx, sy, e.o * e.lo); }
  if (e.shut !== e.was) { e.was = e.shut; for (const k of ['.eb', '.ef', '.el']) $(k).style.visibility = e.shut ? 'hidden' : ''; for (const k of ['.ew', '.eg']) $(k).style.visibility = e.shut ? '' : 'hidden'; }
  put($('.leak'), e.x, y, E, E, e.r, sx * 1.02, sy * 1.02, e.leak);
  const up = clamp((m.ground - (e.y + E * 0.445 * e.s)) / 160); put($('.ground'), e.x, m.ground - 2, E, E * 0.3, 0, e.s * (1 - up * 0.45), e.s * (1 - up * 0.45), e.shadow * (1 - up * 0.8));
  put($('.burst'), m.cx, burst.y, m.burst, m.burst, burst.r, burst.s, burst.s, burst.o);
  const bob = card.o ? Math.sin(float * 1.5) * 4 * card.calm : 0;
  const z = card.zoom, cs = card.s * mix(1, m.big, z) / m.big, W = m.cardW * m.big, H = m.cardH * m.big;
  put($('.sign'), mix(card.x, m.mid, z), mix(card.y + bob, m.my, z), W, H, card.r + Math.sin(float * 1.1) * 0.7 * card.calm * (1 - z), cs, cs, card.o);
  if (card.o) {
    const flat = card.flat, t = $('.s0'), b = $('.s2');
    $('.whole').style.opacity = flat; $('.sheet').style.visibility = flat === 1 ? 'hidden' : 'visible'; $('.shade').style.opacity = card.shade; $('.under-fold').style.opacity = 1 - card.shade; $('.crease').style.opacity = card.crease * clamp(Math.min(1 - card.top / 70, 1 - card.bot / 70));
    if (flat < 1) {
      t.style.transform = `translateZ(1px) rotateX(${-card.top}deg)`; b.style.transform = `translateZ(.5px) rotateX(${card.bot}deg)`;
      const [, , d, u] = $('.s1').children; d.style.opacity = 0.5 * clamp(card.top / 150) ** 1.4; u.style.opacity = 0.5 * clamp(card.bot / 150) ** 1.4;      // 掀起来的那一折在下面的纸上投一道影子
      for (const [el, a] of [[t, card.top], [b, card.bot]]) { const bk = a > 90; el.children[1].style.opacity = +bk; el.children[0].style.opacity = +!bk; el.children[2].style.opacity = 0.34 * Math.sin(clamp(a, 0, 180) * Math.PI / 180); }
    }
  }
  const shades = $('.shades').children;
  root.querySelectorAll('.kept').forEach((k, i) => { const t = tucked[i]; k.style.opacity = t.o; const air = clamp(t.up / (m.tuck * 3)), ball = k.children[0], gr = shades[i];      // 离地越高，影子越小越淡
    ball.style.transform = `translate(${t.dx.toFixed(1)}px,${(-t.up).toFixed(1)}px) scale(${(1 + t.squash * 0.8).toFixed(3)},${(1 - t.squash).toFixed(3)})`; ball.children[0].style.transform = `rotate(${(PAIR[i].tilt + t.spin).toFixed(1)}deg)`;
    gr.style.transform = `translateX(${(t.dx * 0.5).toFixed(1)}px) scale(${(1 - 0.6 * air).toFixed(3)})`; gr.style.opacity = t.o * (1 - air); });
  if (note.on) paintNote();
  $('.knob').style.transform = state === 'idle' && !drag ? '' : `rotate(${knob.toFixed(2)}deg)`;
}

/** 姜饼人连同他的影子一起动 */
function ginger(x = 0, y = 0, turn = 0) { $('.ginger').style.transform = `translate(${x.toFixed(1)}px,${y.toFixed(1)}px) rotate(${turn.toFixed(2)}deg)`; const s = $('.shades').children[2].style; s.transform = `translateX(${x.toFixed(1)}px) scale(${(1 + y / 90).toFixed(3)})`; s.opacity = 1 + y / 60; }

// ---------- 收尾的小纸条：接到好运以后，姜饼人把它抛上去，飘下来贴在玻璃罐上 ----------
const HOP = 0.36, TOSS = 0.55, LAND = 2, BYE = 0.5;      // 姜饼人捏着纸条蹲下起跳用几秒；抛到最高处、贴到玻璃上各在第几秒；飘走用几秒
const jump = t => { const p = (t + HOP) / 0.78; return p <= 0 || p >= 1 ? 0 : p < 0.22 ? -0.2 * Math.sin(p / 0.22 * Math.PI) : Math.sin((p - 0.22) / 0.78 * Math.PI); };      // 先蹲一点，再跳起来
const note = { on: false, t: 0, end: 0, kick: -9, wave: -9, big: false, z: 0, scratch: 0 };
const letters = globalThis.Intl?.Segmenter ? s => [...new Intl.Segmenter('zh').segment(s)].map(x => x.segment) : s => [...s];
const HAN = /[\u2e80-\u9fff\uf900-\ufaff\uff00-\uffef]/, STOP = /^[，。！？、；：,.!?;:~…”’）)]+$/;
/** 填字。寄卡人写的内容只当文字放进去；每个字的高低、大小、歪斜、墨色都差一点点，像手写的，一个接一个写出来 */
function fillNote() {
  const { to, from, note: said } = ctx.card, rows = [to ? C.note.hello(to) : '', String(said ?? '').trim() || C.note.text, from || '']; let at = 0.4, n = 0; const all = [];
  $('.note').setAttribute('aria-label', rows.filter(Boolean).join(' '));
  [...$('.ink').children].forEach((p, i) => {
    p.hidden = !rows[i]; p.replaceChildren(); if (!rows[i]) return; at += i ? C.note.rowPause : 0;
    let sense, word;                                                              // sense：两个标点之间的一截；word：不能拆开的一小块，标点跟着前面的字，英文单词不断开
    const fresh = () => { sense = p.appendChild(document.createElement('span')); sense.className = 'seg'; word = null; }; fresh();
    for (const c of letters(rows[i])) {
      if (c === ' ') { sense.append(' '); word = null; at += C.note.perChar * 0.5; continue; }
      const stop = STOP.test(c), han = HAN.test(c); if (!word || (!stop && (han || word.han || word.childElementCount > 11))) { word = sense.appendChild(document.createElement('span')); word.className = 'word'; word.han = han; }
      const b = word.appendChild(document.createElement('b')), k = Math.sin(++n * 12.9898) * 43758.5453, r = k - Math.floor(k), q = (r * 7) % 1; b.textContent = c;
      b.style.cssText = `top:${((r - 0.5) * 0.11).toFixed(3)}em;font-size:${(0.96 + q * 0.08).toFixed(3)}em;rotate:${((q - 0.5) * (han ? 5 : 2)).toFixed(1)}deg;--dark:${(0.84 + r * 0.16).toFixed(2)}`; all.push([b, at]); at += C.note.perChar;
      if (stop) { at += C.note.stopPause; if (HAN.test(c)) fresh(); }
    }
  });
  const k = Math.min(1, C.note.longest / at); for (const [b, t] of all) b.style.animationDelay = (t * k).toFixed(2) + 's';      // 话多就写快一点
  note.end = LAND + at * k + 0.3;
}
function layNote() {
  const e = $('.note'); if (e.hidden) return; const w = Math.min(268, m.rig.w * 0.86, Math.max(m.rig.w * 0.74, 214)), ink = $('.ink'), said = $('.said'), fits = v => ink.scrollHeight <= ink.clientHeight + 1 && (said.classList.contains('run') || [...said.children].every(e => e.offsetHeight < v * 2.2));      // 按标点断行时，每一截都要一行写得下
  const size = (h, top, min) => { e.style.width = w + 'px'; e.style.height = h + 'px'; note.w = w; note.h = h; for (let v = top; v >= min; v--) { ink.style.fontSize = v + 'px'; if (fits(v)) return true; } };
  const top = Math.round(C.note.size * (said.textContent.length < 16 ? 1.2 : 1) * Math.min(1, w / 236)), low = Math.min(top, C.note.min + 2 - (w < 200) * 2);      // 话少就写大一点
  // 先按标点断行；放不下就连着写；再放不下，纸长一点、字小一点
  said.classList.remove('run'); size(w * 0.8, top, low) || (said.classList.add('run'), size(w * 0.8, top, low)) || [0.9, 0.98, 1.06].some(k => size(w * k, low, C.note.min));
  note.x = m.rig.x + m.rig.w / 2 - w / 2; note.y = m.rig.y + m.rig.h * 0.385 - note.h / 2; e.style.left = note.x + 'px'; e.style.top = note.y + 'px';
}
/** 差不多写完了才算看过 */
const noteRead = () => note.on && note.t >= note.end - 0.9;
/** wait 秒以后抛上来 */
function dropNote(wait) {
  if (note.on) return; Object.assign(note, { on: true, t: -wait, kick: -9, bye: 0 }); const e = $('.note'); fillNote(); e.hidden = false; e.inert = true; e.classList.remove('write'); layNote(); if (ctx.reduced) note.t = LAND; paintNote();
}
function hideNote() { note.on = note.big = false; note.z = note.bye = 0; $('.note').hidden = true; reading(false); }
/** 点一下纸条，放大看；再点一下收回去 */
function reading(on) {
  if (on && (!/idle|spent/.test(state) || note.t < LAND)) return; if (on !== note.big) S.paper(on);
  note.big = on; root.classList.toggle('reading', on); ctx.stage.classList.toggle('near', on); $('.note').setAttribute('aria-expanded', on);
}
function paintNote() {
  const e = $('.note').style, t = note.t, gw = $('.ginger').offsetWidth; e.visibility = t < -HOP ? 'hidden' : ''; if (t < -HOP) return;
  const { rig } = m, ox = note.x + note.w / 2, oy = note.y + note.h * 0.06, x0 = m.gx - gw * 0.56 - ox, y0 = m.ground - gw * 0.66 - oy, x1 = rig.w * 0.2, y1 = rig.y + note.h * 0.1 - oy;      // 从姜饼人手里出发，过了罐子顶再落下来
  let x = 0, y = 0, s = 1, a = -2.4, bend = 0;
  if (t < 0) { const p = clamp(1 + t / HOP), j = jump(t); x = x0 + 4 * j; y = y0 - 24 * j; s = 0.13 * out3(clamp(p * 2.5)); a = -20 - 16 * j; }      // 先捏在手里，跟着他一起跳
  else if (t < TOSS) { const p = t / TOSS, u = out3(p); const j = jump(0); x = mix(x0 + 4 * j, x1, p); y = mix(y0 - 24 * j, y1, u); s = mix(0.13, 0.82, p); a = mix(-20 - 16 * j, 14, u); bend = Math.sin(p * Math.PI) * 0.8; }
  else if (t < LAND) { const p = (t - TOSS) / (LAND - TOSS), q = 1 - p; x = x1 * Math.cos(p * 8.2) * q ** 0.8; y = y1 * (1 - inOut(p) * 0.35 - p * 0.65); s = mix(0.82, 1.06, inOut(p)); a = -2.4 * p + 14 * Math.cos(p * 8.2 + 0.5) / Math.cos(0.5) * q; bend = Math.sin(p * 8.2) * q; }
  else { const k = t - LAND; s = 1 + 0.06 * Math.exp(-k * 11) * Math.cos(k * 24); }      // 贴上去的时候往玻璃上按一下
  const k = clock - note.kick, z = note.z, Z = Math.min(box.w * 0.9 / note.w, (box.h - 230) / note.h, 2.2); if (k < 1.6) a += Math.sin(k * 15) * Math.exp(-k * 3.4) * 3.4;
  if (note.bye) { const p = (clock - note.bye) / BYE; y += p * p * box.h * 0.9; x -= p * 30; a -= p * 26; }
  s = mix(s, Z, z); x = mix(x, m.mid - ox, z); y = mix(y, box.h * 0.47 - note.h * 0.44 * Z - oy, z);
  e.transform = `translate(${x.toFixed(1)}px,${y.toFixed(1)}px) rotate(${mix(a, -1, z).toFixed(2)}deg) skewX(${(bend * 9).toFixed(2)}deg) scale(${s.toFixed(4)},${(s * (1 - Math.abs(bend) * 0.16)).toFixed(4)})`;
}
function stepNote(dt) {
  if (!note.on) return; if (note.bye && clock - note.bye > BYE) return hideNote(); const was = note.t, t = note.t += dt, here = /idle|spent|back/.test(state);
  if (t >= LAND && !$('.note').classList.contains('write')) {
    $('.note').classList.add('write'); $('.note').inert = false; if (ctx.reduced) note.t = note.end;
    if (here) { S.paper(false); S.thud(0.45); note.kick = clock; if (!ctx.reduced) jar.knock(0.5, 0.45, 0.3); const f = ctx.card.from; say(f ? T.noteFrom(f + gap(f)) : T.noteLands); quipAt = clock + note.end - note.t + 1.8; quipIndex = -1; }
  }
  if (here && t > LAND + 0.4 && t < note.end - 0.3 && t > note.scratch) { note.scratch = t + 0.1 + Math.random() * 0.09; S.scratch(); } else if (t < LAND) note.scratch = 0;
  if (here && !ctx.reduced && state !== 'spent') {      // 姜饼人蹦起来把纸条抛出去，贴好了再高兴地跳两下
    const j = jump(t), b = (t - LAND - 0.15) / 0.9;
    if (j) ginger(0, -24 * j, -16 * Math.max(0, j)); else if (b > 0 && b < 1) cheer(b); else if (was < TOSS || t < LAND + 1.2) ginger();
    if (was < 0 && t >= 0) ctx.sound.noise({ dur: 0.35, vol: 0.09, freq: 900, to: 2800, q: 0.5, attack: 0.06 });
  }
  if (note.big || note.z) { const to = +note.big; note.z = ctx.reduced || Math.abs(to - note.z) < 0.003 ? to : mix(note.z, to, 1 - Math.exp(-dt * 11)); $('.note').classList.toggle('big', note.z > 0.02); if (/idle|spent/.test(state)) $('.veil').style.opacity = note.z * 0.92; }
}
const cheer = p => ginger(0, -Math.abs(Math.sin(p * TAU)) * 12 * (1 - p * 0.5), Math.sin(p * TAU * 2) * 9 * (1 - p));

const scene = (rig, veil) => { for (const k of ['.rig', '.snow.far', '.snow.near', '.snow.cast', '.tuck', '.snow.front', '.shades', '.note']) $(k).style.opacity = rig; $('.veil').style.opacity = veil; };
function resetShow() {
  Object.assign(egg, { x: m.holeX || 0, y: m.holeY || 0, s: 0.1, sx: 1, sy: 1, r: 0, o: 0, lx: 0, ly: 0, lr: 0, lo: 1, drop: 0, dr: 0, bo: 1, leak: 0, shadow: 0, shut: true, was: null });
  Object.assign(card, { x: m.cx || 0, y: m.cy || 0, s: 1, r: 0, o: 0, top: 180, bot: 180, flat: 0, shade: 0, calm: 0, crease: 0.8, zoom: 0 }); look(false); if (note.on) { reading(false); note.z = 0; $('.note').classList.remove('big'); }
  Object.assign(burst, { y: m.cy || 0, r: 0, s: 0.2, o: 0 });
  scene(1, 0); $('.quip').style.opacity = 1; $('.tip').classList.remove('on'); $('.open').hidden = true; for (const k of ['.flap', '.machine']) $(k).style.transform = ''; ginger();
  $('.result').classList.remove('on', 'live', 'ready', 'swap'); $('.result').inert = true; $('.keep').hidden = true; $('.fx').classList.remove('under'); $('.head').style.opacity = 1; $('.head').style.transform = '';
}

/** 雪地上摆好看过的扭蛋。but 是正拿在手里的那一颗，先不摆 */
function tuck(but = '') {
  const list = limit ? chances.kept : []; root.classList.toggle('tucked', !!list.length);
  root.querySelectorAll('.kept').forEach((k, i) => {
    const e = list[i], on = !!e && e.id !== but; Object.assign(tucked[i], { o: +on, up: 0, dx: 0, spin: 0, squash: 0 }); k.hidden = !on; if (!e) return;
    k.setAttribute('aria-label', T.kept(C.signs.find(s => s.id === e.id).name)); for (const f of k.querySelectorAll('i')) f.style.backgroundImage = `url(${I.capsule(e.color)})`;
  });
}
/** 标题和旋钮跟着「还能不能接」变 */
function heading() {
  const done = over(), n = limit ? chances.kept.length : 0; $('.head .title').textContent = !done ? T.title : n > 1 ? T.titleFull : T.titleOne; $('.head .sub').innerHTML = seg(done ? T.subDone : n ? T.subAgain : T.sub);
  $('.grip').setAttribute('aria-label', done ? T.knobDone : T.knob); $('.rig').classList.toggle('full', done);
}
const amid = f => gap([...f][0]) + f + gap(f);      // 名字夹在汉字中间，英文名两边留空格
const quips = () => { const f = ctx.card.from, n = limit ? chances.kept.length : 0; return note.on && (over() || !limit) ? [f ? T.reply(amid(f)) : T.replyAny, ...(n ? [n > 1 ? T.keptTwo : T.keptOne] : [])] : n ? C.quipsAgain : C.quips; };
const toNote = () => { const f = ctx.card.from; return f && width(f) <= 6 ? T.toNoteFrom(amid(f)) : T.toNote; };

/** 结果页的字先填好再量尺寸，签就不会压到字。nth 是第几颗，从 0 数 */
function words(nth) {
  const from = ctx.card.from, kept = chances.kept, isNew = !!limit && fresh, last = limit > 1 && nth === limit - 1, done = isNew || over(), read = !isNew && noteRead(), waits = !!limit && done && !read;
  $('.result').classList.toggle('rare', !!sign.rare || last); $('.head2').textContent = sign.rare ? (last ? T.openedLastRare : T.openedRare) : last ? T.openedLast : from ? T.openedFrom(from) : T.opened;
  // 接完先引着去看纸条；纸条看过了就换另一张签看，没有另一张就回机器。不限次数的（寄卡的人先看一眼）随时能接着转，也随时能看纸条
  const swap = kept.some(e => e.id !== sign.id) && T.other(nth ? 0 : 1), left = !limit ? [T.again, () => home(false)] : done && !read ? [toNote(), () => home(true)] : done && swap ? [swap, other] : [T.home, () => home(false)];
  const link = !limit ? [toNote(), () => home(true)] : done && swap ? (read ? [T.home, () => home(false)] : [swap, other]) : null;
  $('.again').textContent = left[0]; go.left = left[1]; $('.home').hidden = !link; if (link) { $('.home').textContent = link[0]; go.link = link[1]; }
  // 红的那颗总在右边，是下一步该点的：纸条没看就是看纸条，看过了就是保存
  $('.row').append(waits ? $('.again') : $('.save')); $('.again').classList.toggle('soft', !waits); $('.save').classList.toggle('soft', waits); $('.result').classList.toggle('waits', waits); $('.look-hint').hidden = m.big === 1; $('.restart').textContent = full() || (isNew && last) ? T.restartFull : T.restart;
  const l = $('.line'); l.style.minHeight = ''; l.innerHTML = seg(quip()); saveBtn();
  layout(); l.style.minHeight = l.offsetHeight + 'px';
}
const quip = () => sign.quip + (ctx.card.owner ? T.preview : '');      // 寄卡的人先看一眼时抽到的不算数，写明是预览
const go = { left() {}, link() {} };                  // 结果页那两颗会变的按钮，点了做什么
let zoomed = false;
/** 点一下签，放大到满屏看；再点一下收回去 */
function look(on) {
  if (on && (m.big === 1 || !$('.result').classList.contains('live'))) return;
  zoomed = on; root.classList.toggle('looking', on); ctx.stage.classList.toggle('near', on); $('.slot').setAttribute('aria-expanded', on);
}
function saveBtn(text = T.save, off = false) { const b = $('.save'); b.textContent = text; b.disabled = off; }
const hush = () => { quipAt = clock + C.quipEvery; for (const e of $('.quip').children) { e.classList.add('off'); e.textContent = ''; } };
function hint(text) { say(text); const r = $('.rig'); r.classList.remove('hey'); void r.offsetWidth; r.classList.add('hey'); }

function say(text) {
  const [a, b] = $('.quip').children, on = a.classList.contains('off') ? b : a, off = on === a ? b : a;
  if (on.textContent === text && !on.classList.contains('off')) return;
  off.innerHTML = seg(text); off.classList.remove('off'); on.classList.add('off'); quipAt = clock + C.quipEvery;
}

// ---------- 声音 ----------
const S = {
  click(v = 1) { const s = ctx.sound; s.noise({ dur: 0.028, vol: 0.2 * v, freq: 3200, to: 1800, q: 1.4 }); s.tone({ freq: 230, to: 120, dur: 0.05, vol: 0.13 * v, type: 'triangle' }); navigator.vibrate?.(6); },
  clack: (() => { let at = 0; return v => { const n = performance.now(); if (n - at < 34) return; at = n; ctx.sound.tone({ freq: 620 + Math.random() * 520, to: 420, dur: 0.045 + v * 0.03, vol: 0.03 + v * 0.1, type: 'sine', attack: 0.001 }); }; })(),
  rumble() { for (let i = 0; i < 5; i++) ctx.sound.tone({ freq: 130 - i * 8, to: 74, dur: 0.1, vol: 0.22, type: 'sine', at: i * 0.085 }); ctx.sound.noise({ dur: 0.45, vol: 0.09, freq: 260, to: 180, q: 0.7 }); },
  creak() { ctx.sound.tone({ freq: 340, to: 520, dur: 0.13, vol: 0.05, type: 'triangle' }); },
  pop(v = 1) { ctx.sound.tone({ freq: 260, to: 980, dur: 0.085, vol: 0.32 * v }); ctx.sound.noise({ dur: 0.05, vol: 0.16 * v, freq: 1500, to: 3200, q: 0.7 }); navigator.vibrate?.(14); },
  thud(v = 1) { ctx.sound.tone({ freq: 210, to: 96, dur: 0.13, vol: 0.26 * v }); ctx.sound.noise({ dur: 0.07, vol: 0.07 * v, freq: 900, to: 400, q: 0.6 }); },
  tick() { ctx.sound.tone({ freq: 520, to: 430, dur: 0.04, vol: 0.07, type: 'triangle' }); },
  open() { S.pop(1.1); ctx.sound.noise({ dur: 0.5, vol: 0.11, freq: 2400, to: 7000, q: 0.5 }); [1047, 1319, 1568, 2093].forEach((f, i) => ctx.sound.chime(f, 0.085, 0.05 + i * 0.085)); navigator.vibrate?.([12, 40, 22]); },
  rare() { [1568, 2093, 2637, 3136, 2637, 3136, 3520].forEach((f, i) => ctx.sound.chime(f, 0.06, 0.55 + i * 0.1)); },
  scratch() { ctx.sound.noise({ dur: 0.05 + Math.random() * 0.05, vol: 0.022, freq: 3600 + Math.random() * 1500, to: 2600, q: 1.2, attack: 0.012 }); },
  paper(up) { ctx.sound.noise({ dur: 0.2, vol: 0.17, freq: up ? 1700 : 2900, to: up ? 3600 : 1500, q: 0.6, attack: 0.03 }); ctx.sound.noise({ dur: 0.05, vol: 0.1, freq: 4200, q: 0.8, at: 0.17 }); },
};

// ---------- 抽签：接到过的不再出现；不限次数时其余的轮完一遍才会重复 ----------
function draw() {
  const wait = limit && chances.waiting; if (wait) return C.signs.find(s => s.id === wait.id);
  const had = limit ? chances.kept.map(e => e.id) : sign ? [sign.id] : [];
  let next = C.force && !(limit && had.includes(C.force)) && C.signs.find(s => s.id === C.force);
  next ||= C.signs.find(s => s.odds && !had.includes(s.id) && Math.random() < s.odds);      // 写了 odds 的签按自己的机会出，其余的平分
  if (!next) { bag = bag.filter(s => !had.includes(s.id)); if (!bag.length) bag = C.signs.filter(s => !s.odds && !had.includes(s.id)); next = bag.splice(Math.random() * bag.length | 0, 1)[0]; }
  if (limit) chances.add(next.id, next.capsule || pick(COLORS.slice(1)));
  return next;
}
/** 从罐里挑一颗：上次没看到签的还用原来的颜色；两颗不同色，摆在雪地上才分得清 */
function pickBall() {
  const taken = limit && chances.kept[0]?.color, want = (limit && chances.waiting?.color) || sign.capsule; wear(jar.release(want === taken ? '' : want, taken));
  if (limit) chances.paint(sign.id, color);
}
function show(s) { sign = s; root.querySelectorAll('.strip .f,.whole').forEach(i => { i.src = I.sign(s.id); }); }
function wear(c) { color = c; for (const l of 'bftwg') $(`.c${l}`).style.backgroundImage = `url(${I.capsule(c)})`; }

// ---------- 转旋钮 ----------
let drag = null, dragEnd = -1e9;
const angle = e => { const r = $('.rig').getBoundingClientRect(); return Math.atan2(e.clientY - r.top - r.height * 0.8381, e.clientX - r.left - r.width * 0.4924) * 180 / Math.PI; };
function bindKnob() {
  const g = $('.grip');
  g.addEventListener('pointerdown', e => { if (state !== 'idle' || e.button) return; g.setPointerCapture?.(e.pointerId); drag = { id: e.pointerId, a: angle(e), sum: 0, notch: 0, x: e.clientX, y: e.clientY, far: 0 }; knob = 0; $('.rig').classList.remove('idle'); });
  g.addEventListener('pointermove', e => {
    if (!drag || e.pointerId !== drag.id || state !== 'idle') return;
    const a = angle(e); let d = a - drag.a; d -= Math.round(d / 360) * 360; drag.a = a; drag.sum += d; drag.far = Math.max(drag.far, Math.hypot(e.clientX - drag.x, e.clientY - drag.y));
    knob = drag.sum; const n = Math.trunc(knob / 30); if (n !== drag.notch) { drag.notch = n; S.click(); jar.stir(0.35, Math.sign(d) || 1); }
    if (Math.abs(knob) >= C.dragToTurn) { const dir = Math.sign(knob); drag = null; turn(dir); }
  });
  const end = e => {
    if (!drag || e.pointerId !== drag.id) return;
    const d = drag; drag = null; jar.stir(0); if (state !== 'idle') return;
    if (e.type === 'pointerup' && d.far < 24) return turn(1);           // 只是点了一下
    dragEnd = performance.now();
    if (Math.abs(knob) > 25) { if (over()) refuse(); else say(T.more); }
    const from = knob; tl = timeline(); tl.go(0, 0.45, p => { knob = from * (1 - p); }, back); tl.at(0.46, () => { tl = null; knob = 0; if (state === 'idle') $('.rig').classList.add('idle'); });
  };
  g.addEventListener('pointerup', end); g.addEventListener('pointercancel', end); g.addEventListener('lostpointercapture', end);
  g.addEventListener('click', () => { if (!drag && performance.now() - dragEnd > 400) turn(1); });   // 键盘、读屏软件；刚拖完那一下不算
  $('.tap').addEventListener('click', e => {
    if (state !== 'idle') return; const r = $('.rig').getBoundingClientRect();
    jar.knock(e.detail ? (e.clientX - r.left) / r.width : 0.5, e.detail ? (e.clientY - r.top) / r.height : 0.5);
    ctx.sound.chime(1760, 0.05); ctx.sound.tone({ freq: 2300, to: 1900, dur: 0.05, vol: 0.06, type: 'triangle' }); if (over()) say(pick(C.knocksDone)); else if (++knocked === 2 || knocked > 4) hint(T.knob2); else say(pick(C.knocks));
  });
  let swipe = null; const tap = $('.tap');                               // 在玻璃上划过去，球也跟着晃
  tap.addEventListener('pointerdown', e => { swipe = { x: e.clientX, y: e.clientY }; });
  tap.addEventListener('pointermove', e => { if (!swipe || state !== 'idle' || !(e.buttons || e.pressure) || Math.hypot(e.clientX - swipe.x, e.clientY - swipe.y) < 46) return; swipe = { x: e.clientX, y: e.clientY }; const r = $('.rig').getBoundingClientRect(); jar.knock((e.clientX - r.left) / r.width, (e.clientY - r.top) / r.height + 0.08, 0.5); });
  for (const n of ['pointerup', 'pointercancel']) tap.addEventListener(n, () => { swipe = null; });
  $('.machine').addEventListener('click', e => { if (state === 'idle' && !e.target.closest('.hit')) { S.tick(); over() ? refuse() : hint(T.hint); } });      // 点到机器别的地方
  $('.knob').addEventListener('animationend', () => $('.rig').classList.remove('hey'));
  root.addEventListener('pointerdown', () => { if (state === 'turn' && clock - turnedAt > 0.8) pace = 2.6; });                       // 等不及的人点一下就快进
}

function turn(dir) {
  if (state !== 'idle') return;
  if (over()) return spent(dir); if (note.on) ctx.reduced || note.t < 0 ? hideNote() : note.bye = clock;      // 又要转了，纸条先飘走
  state = 'turn'; const me = ++run, first = !rounds++; tl = timeline(); turnedAt = clock; pace = first ? 1 : 1.3; posterBlob = null; confetti.clear(); resetShow(); root.scrollTop = 0;
  const nth = limit ? chances.kept.length : rounds - 1; fresh = true; show(draw()); words(nth);
  $('.rig').classList.remove('idle', 'hey'); lock(true);
  if (ctx.reduced) return calm(me);

  const from = knob, to = (Math.floor(Math.abs(from) / 360) + 1) * 360 * dir, dur = 0.95 * Math.abs(to - from) / 360 + 0.12; let notch = Math.trunc(from / 30);
  say(T.turning);
  tl.go(0, dur, p => { knob = mix(from, to, p); jar.stir(p < 1 ? Math.min(1, 0.35 + Math.sin(p * Math.PI)) : 0, dir); const n = Math.trunc(knob / 30); if (n !== notch) { notch = n; S.click(0.9); } }, p => p < 0.5 ? 2 * p * p * 0.9 + 0.1 * p : 1 - (1 - p) ** 2 * 2);
  tl.go(0, dur, (_, p) => { $('.machine').style.transform = `rotate(${(Math.sin(p * 44) * 0.55 * Math.sin(p * Math.PI)).toFixed(3)}deg)`; });

  // 选中的球沉到底，在机器里咕噜咕噜滚下来
  const t1 = dur - 0.18;
  tl.at(t1, () => { pickBall(); say(T.dropping); img(I.capsule(color)); });
  const t2 = t1 + 0.56;
  tl.at(t2, () => { S.rumble(); });
  tl.go(t2, 0.5, (_, p) => { const a = Math.sin(p * Math.PI); $('.machine').style.transform = p < 1 ? `translate(${(Math.sin(p * 47) * 1.6 * a).toFixed(2)}px,${(-Math.abs(Math.sin(p * 31)) * 2.4 * a).toFixed(2)}px)` : ''; ginger(0, -Math.abs(Math.sin(p * TAU)) * 7); });

  // 小门顶开，扭蛋卡了一下，啵地挤出来
  const t3 = t2 + 0.42;
  tl.hold(t3 - 0.02, () => img(I.capsule(color)));
  tl.at(t3, () => { S.creak(); Object.assign(egg, { x: m.holeX, y: m.holeY, r: -14 }); });
  tl.at(t3 + 0.05, () => { egg.o = 1; });
  tl.go(t3, 0.16, p => { $('.flap').style.transform = `rotateX(${(p * 112).toFixed(1)}deg)`; }, out3);
  tl.go(t3, 0.4, (_, p) => { const k = 0.5 + 0.52 * out3(clamp(p * 1.6)) + Math.sin(p * 24) * 0.05 * p; egg.s = m.s0 * k; egg.sx = 1 - 0.1 * p; egg.sy = 1 + 0.08 * p; egg.r = -14 + Math.sin(p * 21) * 9; egg.y = m.holeY + m.s0 * m.egg * 0.05 * p; });
  const stuck = nth % 2 === 0, wait = stuck ? 0.98 : 0;                // 头一颗会卡一下，姜饼人跑来撞一下
  if (stuck) {
    const jam = t3 + 0.4, hit = jam + 0.82;
    tl.at(t3, () => say(T.stuck));
    tl.go(jam, 0.82, (_, p) => { egg.r = -14 + Math.sin(p * 40) * 5 * (1 - p); });
    const far = () => -m.rig.w * 0.13;
    tl.go(jam + 0.4, 0.42, (_, p) => { ginger(-far() * 0.35 * Math.sin(Math.min(1, p * 1.8) * Math.PI) + far() * in2(p), -Math.sin(p * Math.PI) * 26, -26 * p); });
    tl.at(hit, () => { S.thud(1.2); jar.knock(0.75, 0.62, 0.7); });
    tl.go(hit, 0.42, (_, p) => { $('.machine').style.transform = p < 1 ? `rotate(${(Math.sin(p * 26) * -1.5 * (1 - p)).toFixed(3)}deg)` : ''; });
    tl.go(hit + 0.06, 0.5, (_, p) => { ginger(far() * (1 - p), -Math.sin(p * Math.PI) * 20, -26 * (1 - p)); });
  }
  const t4 = t3 + 0.4 + wait, side = nth || Math.random() < 0.5 ? 1 : -1, far2 = first && !stuck, turnBy = d => d / (m.egg * 0.445 * m.s1) * 180 / Math.PI;      // 滚过多远就转多少度
  const g1 = () => m.ground - m.egg * 0.445 * m.s1, hole = () => m.holeX, x1 = () => m.mx + side * m.rig.w * 0.143, x2 = () => m.mx + side * m.rig.w * (far2 ? 0.275 : 0.143);   // 都现算，中途转屏也不会错位
  tl.at(t4, () => { S.pop(); confetti.puff(m.holeX, m.holeY); });
  tl.go(t4 + 0.34, 0.3, p => { $('.flap').style.transform = p < 1 ? `rotateX(${((1 - p) * 112).toFixed(1)}deg)` : ''; }, back);
  // 弹跳：越弹越低，边弹边滚；第二次起只弹一下，不让人久等
  const hop = (at, d, xa, xb, ya, h, sa, sb, hard) => {
    tl.go(at, d, (_, p) => {
      egg.x = mix(xa(), xb(), p); egg.y = mix(ya(), g1(), p) - 4 * h * p * (1 - p); egg.s = mix(sa, sb, inOut(p)); egg.shadow = p > 0.35 || sa === sb ? 1 : p * 2.8;
      const v = Math.abs(1 - 2 * p), st = 0.07 * v * hard; egg.sy = 1 + st; egg.sx = 1 - st * 0.8;
      egg.r = egg.r0 + turnBy(egg.x - xa());
    });
    tl.at(at + d, () => { S.thud(hard); egg.r0 = egg.r; confetti.snow(xb(), m.ground, hard); });
    tl.go(at + d, 0.085, (_, p) => { const q = Math.sin(p * Math.PI) * 0.2 * hard; egg.sy = 1 - q; egg.sx = 1 + q * 0.8; });
    return at + d + 0.075;
  };
  tl.at(t4, () => { egg.r0 = egg.r; });
  let t = hop(t4, 0.5, hole, x1, () => m.holeY, box.h * 0.055, m.s0, m.s1, 1);
  if (far2) t = hop(t, 0.34, x1, x2, g1, box.h * 0.05, m.s1, m.s1, 0.62);
  // 滚回中间，刹住
  const roll = t; tl.at(roll, () => { egg.r0 = egg.r; egg.sx = egg.sy = 1; });
  const rollT = far2 ? 0.5 : 0.34; tl.go(roll, rollT, p => { egg.x = mix(x2(), m.mx, p); egg.r = egg.r0 + turnBy(egg.x - x2()); }, inOut);
  leap(roll + rollT, () => m.mx, g1, m.s1, () => ready(me));
}

/** 扭蛋蹲一下，从雪地上跳到眼前。x、y、s 是起跳的位置和大小 */
function leap(t5, x, y, s, then) {
  tl.at(t5, () => { egg.r1 = egg.r; egg.r2 = Math.round(egg.r / 360) * 360; });
  tl.go(t5, 0.17, p => { egg.sy = 1 - 0.17 * p; egg.sx = 1 + 0.13 * p; }, out3);
  const t6 = t5 + 0.17, fly = 0.66;
  tl.at(t6, () => { ctx.sound.tone({ freq: 280, to: 760, dur: 0.28, vol: 0.09 }); });
  tl.go(t6, fly, (e, p) => {
    egg.x = mix(x(), m.cx, inOut(p)); egg.y = mix(y(), m.cy, back(p)); egg.s = mix(s, 1, out3(p)); egg.shadow = 1 - clamp(p * 3);
    const st = Math.sin(clamp(p * 1.4) * Math.PI) * 0.09; egg.sy = 1 + st - 0.17 * (1 - clamp(p * 6)); egg.sx = 1 - st * 0.8 + 0.13 * (1 - clamp(p * 6));
    egg.r = mix(egg.r1, egg.r2, inOut(p)); scene(1, clamp(p * 1.4)); $('.quip').style.opacity = 1 - clamp(p * 2); $('.head').style.opacity = 1 - clamp(p * 2);
  });
  tl.at(t6 + fly, then);
}

/** 接过了还来转：旋钮转半圈自己弹回去，姜饼人摇摇头 */
function spent(dir) {
  if (!$('.rig').classList.contains('full')) { heading(); tuck(); dropNote(1.5); }      // 是在别的标签页里接到的
  if (ctx.reduced) { state = 'spent'; knob = 0; refuse(); tl = timeline(); tl.at(0.5, () => idle()); return; }      // 停一下，免得一次点击算成两次
  reading(false); state = 'spent'; $('.rig').inert = true; $('.rig').classList.remove('idle'); tl = timeline(); pace = 1; root.scrollTop = 0; const from = knob, to = Math.abs(from) > 60 ? from : 105 * dir, t1 = to === from ? 0 : 0.34; let notch = Math.trunc(from / 30);
  const turnTo = v => { knob = v; const n = Math.trunc(v / 30); if (n !== notch) { notch = n; S.click(0.7); } };
  if (t1) tl.go(0, t1, p => { turnTo(mix(from, to, p)); jar.stir(0.5 * Math.sin(p * Math.PI), dir); }, out3);
  tl.at(t1, () => { jar.stir(0); S.thud(0.6); refuse(); });
  tl.go(t1 + 0.06, 0.5, p => turnTo(to * (1 - p)), back);
  tl.go(t1 + 0.3, 1, (_, p) => { ginger(0, 0, Math.sin(p * TAU * 2.5) * 14 * (1 - p)); });
  tl.at(t1 + 1.32, () => { idle(); if (usedKeys) $('.grip').focus({ preventScroll: true }); });
}
/** 接满以后的俏皮话，按顺序说，每句停够时间；雪地上那两颗跟着跳一下，提醒还能点开 */
function refuse() {
  note.kick = clock; if (note.on && !noteRead()) { if (note.t < LAND) say(T.noteComing); return; }      // 纸条正在路上，或者正在写，先不说别的
  if (clock - refusedAt < C.spentEvery) return; refusedAt = clock;
  const list = full() ? C.spent : C.spentOnce, text = list[refused++ % list.length]; say(text); $('.sr').textContent = text; nod = NOD - 0.12;
}
/** 点雪地上的扭蛋：跳起来，再打开一次 */
function revisit(i) {
  const e = chances.kept[i], turned = knob; if (!/idle|spent/.test(state) || !e || (note.on && note.guard && note.t < LAND)) return;      // 刚说要看纸条，纸条还没贴好，手快多点的那一下不算
  if (note.on && !noteRead()) hideNote();                                  // 没写完就走开了，回来重新抛一次
  state = 'turn'; const me = ++run; tl = timeline(); turnedAt = clock; pace = 1.4; posterBlob = null; confetti.clear(); resetShow(); root.scrollTop = 0; rounds++; const up = tucked.map(c => c.up);
  fresh = false; show(C.signs.find(s => s.id === e.id)); wear(e.color); words(i); $('.rig').classList.remove('idle', 'hey'); lock(true); tuck(sign.id); tucked.forEach((c, j) => { c.up = up[j]; }); knob = 0;
  if (ctx.reduced) return calm(me, true); if (turned) tl.go(0, 0.3, p => { knob = turned * (1 - p); }, out3);
  const s = m.tuck / 0.89 / m.egg; S.pop(0.5); Object.assign(egg, { o: 1, x: keptAt(i).x, y: keptAt(i).y - up[i], s, r: PAIR[i].tilt, shadow: 1 });
  leap(0, () => keptAt(i).x, () => keptAt(i).y - up[i], s, () => { if (me !== run) return; state = 'egg'; open(); });
}

/** 扭蛋停在眼前，轻轻晃，等人点开 */
async function ready(me) {
  if (me !== run) return;
  state = 'egg'; egg.r = egg.r2 = 0; egg.sx = egg.sy = 1; egg.y = m.cy;
  $('.tip').classList.add('on'); $('.open').hidden = false; if (usedKeys) $('.open').focus({ preventScroll: true });
  tl = timeline(); pace = 1; let n = 0;
  const wobble = at => { tl.at(at, () => S.tick()); tl.go(at, 0.6, (_, p) => { if (state !== 'egg') return; const a = Math.sin(p * TAU * 2) * (1 - p) * (6 + n * 1.5); egg.r = a; egg.x = m.cx + a * 0.9; egg.leak = Math.min(0.8, 0.12 + n * 0.1 + Math.sin(p * Math.PI) * 0.3); }); tl.at(at + 0.6, () => { n++; wobble(at + 0.95); }); };
  wobble(0.12);
  const auto = rounds > 1 ? C.autoOpenAgain : C.autoOpenAfter; if (auto) tl.at(auto, () => open());
}

/** 打开扭蛋：盖子弹飞，纸包升起来，上下两折依次翻开 */
async function open() {
  if (state !== 'egg') return;
  state = 'opening'; const me = run; $('.open').hidden = true; $('.tip').classList.remove('on');
  const src = I.sign(sign.id), wait = Promise.all([img(src), img(I.back), ...[...root.querySelectorAll('.strip .f,.whole')].map(i => i.decode().catch(() => {}))]);
  tl = timeline(); pace = limit && chances.kept.some(e => e.id === sign.id) ? 1.5 : rounds > 1 ? 1.15 : 1; const t0 = 0.24;
  tl.go(0, t0, (_, p) => { const q = Math.sin(p * Math.PI * 0.5); egg.sy = 1 - 0.11 * q; egg.sx = 1 + 0.08 * q; egg.x = m.cx + Math.sin(p * 40) * 3 * p; egg.r = Math.sin(p * 34) * 2 * p; egg.leak = mix(0.4, 1, p); });
  tl.hold(t0, () => wait);                                                 // 图片还没下载完就停在这里等，不然后面的动画会一下子全放完
  await wait; if (me !== run || state !== 'opening') return;
  const rare = !!sign.rare;
  tl.at(t0, () => { $('.fx').classList.add('under'); S.open(); if (rare) S.rare(); egg.x = m.cx; egg.r = 0; egg.shut = false; confetti.burst(m.cx, m.cy + m.egg * 0.05, m.egg * 0.36, rare); burst.y = m.cy; });
  tl.at(t0 + 0.17, () => $('.fx').classList.remove('under'));                   // 碎纸先从壳后面喷出来，散开后再飘到前面
  tl.go(t0, 0.16, (_, p) => { egg.leak = 1 - p; const q = 1 - p; egg.sy = 1 - 0.11 * q + 0.05 * Math.sin(p * Math.PI); egg.sx = 1 + 0.08 * q; });
  tl.go(t0, 0.5, p => { burst.s = mix(0.12, 1, p); burst.o = clamp(p * 5); }, out3);
  tl.go(t0 + 0.5, 0.9, p => { burst.o = mix(1, rare ? 0.4 : 0.24, p); }, inOut);
  tl.go(t0 + 0.04, 0.34, p => scene(0.86 * (1 - p), 1 - 0.45 * p));      // 机器退场，露出星空
  // 上半边翻着飞出画面，下半边先托着纸包再掉出去：壳一直是实心的，不变透明
  tl.go(t0, 0.72, (_, p) => { const E = m.egg; egg.lx = -(m.cx + E * 0.75) * p; egg.ly = -E * 1.5 * p + E * 1.25 * p * p; egg.lr = -150 * p; if (p === 1) egg.lo = 0; });
  tl.go(t0, 0.3, (_, p) => { egg.drop = Math.sin(p * Math.PI) * m.egg * 0.06; });
  tl.go(t0 + 0.5, 0.55, p => { egg.drop = (box.h - m.cy + m.egg * 0.6) * p; egg.dr = 17 * p; if (p === 1) egg.bo = 0; }, in2);
  // 折好的签
  const small = () => m.egg * 0.6 / m.cardW, y0 = () => m.cy + m.egg * 0.06, y1 = () => m.cy - m.egg * 0.19;
  tl.at(t0 + 0.02, () => Object.assign(card, { o: 1, x: m.cx, y: y0(), s: small(), r: -5, crease: 0.8, top: 180, bot: 180, flat: 0, calm: 0, shade: 0 }));
  tl.go(t0 + 0.02, 0.4, p => { card.s = small(); card.y = mix(y0(), y1(), p); card.r = mix(-5, 4, p); }, out3);
  tl.go(t0 + 0.42, 0.5, (_, p) => { card.s = mix(small(), 1, inOut(p)); card.y = mix(y1(), m.cy, inOut(p)); card.r = mix(4, 0, inOut(p)); });
  const t1 = t0 + 0.86;
  tl.at(t1, () => { S.paper(true); $('.fx').classList.add('under'); }); tl.go(t1, 0.95, p => { card.top = 180 * (1 - p); }, unfold);
  tl.at(t1 + 0.36, () => S.paper(false)); tl.go(t1 + 0.36, 0.95, p => { card.bot = 180 * (1 - p); }, unfold);
  const t2 = t1 + 1.32;
  tl.go(t1 + 0.8, 0.5, p => { card.shade = p; });
  tl.at(t2, () => { card.top = card.bot = 0; }); tl.go(t2, 0.3, p => { card.flat = p; });
  tl.go(t2 + 0.1, 1.1, p => { card.crease = mix(0.8, 0.5, p); }, inOut);                         // 折痕淡下去，但一直留着一点
  tl.go(t2, 1.2, p => { card.calm = p; });
  tl.at(t1 + 0.86, result); tl.at(t1 + 2.05, live); tl.at(t1 + 2.8, ready2);
  if (rare) for (const d of [0.5, 1.1]) tl.at(t0 + d, () => confetti.stars(box.w, m.cy));
}

function result() {
  state = 'result'; if (limit) { drawn ||= fresh; chances.see(sign.id); } const w = $('.whole'); w.alt = `${sign.name}：${sign.say}`; $('.show').removeAttribute('aria-hidden');
  $('.sr').textContent = `${sign.name}：${sign.say}`; $('.result').inert = false; $('.result').classList.add('on');
  if (usedKeys) { live(); $('.save').focus({ preventScroll: true }); }
}

const live = () => { if (state === 'result') $('.result').classList.add('live'); };      // 签停稳一秒后按钮才能点，免得连点的人把没看的签翻走；「从头再玩」再晚一点
const ready2 = () => { if (state !== 'result') return; $('.result').classList.add('ready'); poster().catch(() => {}); };      // 动画都停了再悄悄画好保存图

/** 用户要求减少动态：直接淡入淡出 */
async function calm(me, seen) {
  if (!seen) { pickBall(); jar.finish(); jar.settle(300); }
  await Promise.all([img(I.capsule(color)), img(I.sign(sign.id)), $('.whole').decode().catch(() => {})]); if (me !== run) return;
  ctx.sound.chime(1319, 0.08); state = 'opening'; tl = timeline(); pace = 1;
  Object.assign(egg, { x: m.cx, y: m.cy, s: 1, r: 0 }); Object.assign(card, { x: m.cx, y: m.cy, s: 1, r: 0, top: 0, bot: 0, flat: 1, shade: 1, crease: 0.5 }); burst.s = 1;
  tl.go(0, 0.4, p => { scene(1 - p, 0.55 * p); $('.quip').style.opacity = $('.head').style.opacity = 1 - p; egg.o = p; burst.o = p * 0.24; });
  tl.go(1.1, 0.25, p => { egg.o = 1 - p; }); tl.go(1.35, 0.35, p => { card.o = p; }); tl.at(1.6, result); tl.at(2.5, live); tl.at(3.2, ready2);
}

/** 签飞回去，变回扭蛋落在雪地上，回到机器前；toNote 表示是去看纸条的 */
function home(toNote) {
  if (state !== 'result') return;
  state = 'back'; run++; pace = 1; look(false); hush(); $('.result').classList.remove('on', 'live', 'ready'); $('.result').inert = true; $('.show').setAttribute('aria-hidden', 'true'); tl = timeline(); flatten();
  const y = card.y, k = ctx.reduced ? 0 : 1, calm0 = card.calm, b0 = burst.o, i = limit ? chances.kept.slice(0, PAIR.length).findIndex(e => e.id === sign.id) : -1; ctx.sound.noise({ dur: 0.3, vol: 0.09, freq: 1200, to: 3800, q: 0.5, attack: 0.08 });
  heading(); tuck(sign.id); note.guard = toNote; if (over() || toNote) dropNote(1.2);
  // 签先往下沉一点，再整张飞出画面；等它走了，机器才亮起来
  tl.go(0, 0.44, (_, p) => { const e = p < 0.25 ? -0.035 * Math.sin(p / 0.25 * Math.PI) : ((p - 0.25) / 0.75) ** 2; card.calm = calm0 * (1 - p); card.y = y - k * (y + m.cardH * 0.6) * e; card.r = k * 9 * Math.max(0, e); card.s = 1 - k * 0.12 * Math.max(0, e); card.o = k ? 1 : 1 - p; burst.o = b0 * (1 - p); });
  tl.go(0.24, 0.32, p => { scene(p, 0.55 * (1 - p)); $('.head').style.opacity = p; }, inOut);
  let t = 0.58;
  if (i < 0) tl.at(0.3, () => { jar.refill(color); if (ctx.reduced) jar.settle(400); });
  else {
    const c = tucked[i]; tl.at(0.4, () => { root.querySelectorAll('.kept')[i].hidden = false; });
    if (!k) tl.go(0.4, 0.3, p => { c.o = p; });
    else {
      tl.go(0.4, 0.42, (e, p) => { c.o = 1; c.up = (keptAt(i).y + m.tuck) * (1 - e); c.dx = (m.cx - keptAt(i).x) * 0.7 * (1 - p); c.spin = 230 * (1 - p); }, in2);      // 从签飞走的地方划一道弧线落下来，边落边转
      tl.at(0.82, () => { S.thud(0.8); confetti.snow(keptAt(i).x, m.ground + 4, 0.8); });
      tl.go(0.82, 0.3, (_, p) => { c.squash = Math.sin(p * TAU * 1.25) * 0.16 * (1 - p); });
    }
    tl.at(0.82, () => { quipIndex = 0; if (!note.on || noteRead()) say(quips()[0]); }); t = 1.14; nod = 0;
  }
  tl.at(0.3, () => { $('.quip').style.opacity = 1; });
  tl.at(t, () => { resetShow(); idle(); if (usedKeys) $(over() ? '.kept:not([hidden])' : '.grip')?.focus({ preventScroll: true }); });
}

/** 签还没翻平就按了键盘：直接当作已经翻平 */
const flatten = () => { Object.assign(card, { top: 0, bot: 0, flat: 1, shade: 1, crease: 0.5, s: 1, r: 0 }); };

/** 两张签来回换着看：这张往一边滑走，另一张从另一边滑进来 */
function other() {
  const i = chances.kept.findIndex(e => e.id !== sign.id), e = chances.kept[i]; if (!e) return;
  state = 'back'; const me = ++run, k = ctx.reduced ? 0 : 1, side = i ? 1 : -1, off = () => (box.w / 2 + m.cardW * 0.7) * side; pace = 1; look(false); posterBlob = null;
  $('.result').classList.remove('live', 'ready'); $('.result').classList.add('swap'); $('.result').inert = true; tl = timeline(); S.paper(true); flatten();      // 按钮留在原地，只换字
  tl.go(0, 0.3, p => { card.x = m.cx - k * off() * p; card.r = k * -7 * side * p; card.o = k ? 1 : 1 - p; }, in2);
  tl.at(0.3, () => { if (me !== run) return; fresh = false; show(C.signs.find(s => s.id === e.id)); wear(e.color); words(i); card.o = 0; });
  tl.hold(0.31, () => Promise.all([img(I.sign(e.id)), $('.whole').decode().catch(() => {})]));
  tl.at(0.32, () => { S.paper(false); if (sign.rare) S.rare(); });
  tl.go(0.32, 0.5, p => { card.o = k ? 1 : p; card.x = m.cx + k * off() * (1 - p); card.r = k * 7 * side * (1 - p); }, k ? back : p => p);
  tl.at(0.62, () => { $('.result').classList.remove('swap'); result(); }); tl.at(1.1, live); tl.at(1.9, ready2);
}

/** 机器和雪地上的扭蛋能不能点 */
function lock(on) { $('.rig').inert = $('.tuck').inert = on; }
function idle() { state = 'idle'; tl = null; knob = 0; drag = null; pace = 1; lock(false); $('.rig').classList.add('idle'); }

// ---------- 保存 ----------
const poster = () => posterBlob ||= makePoster(C, { ...sign, quip: quip() }, ctx.card);
const saved = () => $('.result').classList.contains('waits') ? T.savedNote : T.saved;
let kept = () => {};                                                     // 长按保存的大图关掉以后要做的事
async function save() {
  if (state !== 'result') return; const me = run; saveBtn(T.save, true);
  const note = (text, btn) => {                                            // 结果写在签下面那句话的位置，不盖住按钮
    $('.line').innerHTML = seg(text); $('.sr').textContent = text; saveBtn(btn, !!btn);
    if (btn) tl.at(tl.now + 2.6, () => saveBtn(T.saveAgain));
  };
  try {
    const blob = await poster(); if (me !== run) return;
    const how = await ctx.save(blob, C.poster.file(sign.name)); if (me !== run) return;
    if (how === 'manual') { kept = () => { if (me === run && state === 'result') note(saved(), T.savedBtn); }; const k = $('.keep'), i = k.querySelector('img'); URL.revokeObjectURL(i.src); i.src = URL.createObjectURL(blob); i.alt = `${sign.name}：${sign.say}`; k.hidden = false; k.querySelector('button').focus({ preventScroll: true }); saveBtn(); }
    else if (how === 'saved') note(saved(), T.savedBtn); else note(T.declined);
  } catch { posterBlob = null; if (me === run) note(T.saveFailed); }
}

// ---------- 循环 ----------
function frame(ts) {
  raf = requestAnimationFrame(frame); const dt = clamp(last ? (ts - last) / 1000 : 0.016, 0, 0.05); last = ts; clock += dt; float += dt;
  tl?.step(dt * pace); if (ctx.reduced) float = 0; else { if (burst.o) burst.r += dt * 2.4; jar.step(dt, pace); }
  if (/idle|spent/.test(state) && !ctx.reduced && over() && noteRead() && !note.big) {                 // 纸条写完以后，雪地上的扭蛋隔一会儿跳一下
    nod += dt; tucked.forEach((c, i) => { const p = ((nod - i * 0.16) % NOD) / 0.46; c.up = nod > NOD && p > 0 && p < 1 ? Math.sin(p * Math.PI) * m.tuck * 0.2 : 0; c.squash = nod > NOD && p > 1 && p < 1.5 ? Math.sin((p - 1) * TAU) * 0.09 : 0; });
  } else if (state === 'turn') for (const c of tucked) { c.up *= Math.exp(-dt * 16); c.squash *= Math.exp(-dt * 16); }      // 正跳着就点了别的，落回去
  card.zoom = ctx.reduced ? +zoomed : card.zoom + (zoomed - card.zoom) * (1 - Math.exp(-dt * 11));
  confetti.step(dt); jar.draw(); stepNote(dt); paint();
  if (state === 'idle' && !tl) {
    const w = (clock - note.wave) / 0.9; if (w > 0 && w < 1.1 && !ctx.reduced) w < 1 ? cheer(w) : ginger();
    if (clock > quipAt && (!note.on || noteRead())) { const q = quips(); quipIndex = (quipIndex + 1) % q.length; say(q[quipIndex]); }
  }
}

export default {
  async mount(el, context) {
    root = el; ctx = context; root.innerHTML = html(); $ = s => root.querySelector(s);
    sheet = new Image(); sheet.src = I.balls; await sheet.decode().catch(() => {});
    jar = createJar($('.jar'), sheet, v => { if (state !== 'opening' && state !== 'result') S.clack(v); });
    confetti = createConfetti($('.fx'), await Promise.all([I.bits, I.star, I.flake, I.holly].map(img)));
    limit = ctx.card.owner ? 0 : Math.min(C.chances, C.signs.length); chances = createChances(C.signs.map(s => s.id), COLORS);
    resetShow(); bindKnob(); root.querySelectorAll('.kept').forEach((k, i) => { k.onclick = () => revisit(i); });
    $('.open').onclick = open; $('.save').onclick = save; $('.again').onclick = () => { if (state === 'result') go.left(); }; $('.home').onclick = () => { if (state === 'result') go.link(); }; $('.restart').onclick = () => ctx.restart();
    $('.note').onclick = () => reading(!note.big); $('.ginger').onclick = () => { if (state !== 'idle') return; S.tick(); if (!note.on && limit && chances.kept.length) return dropNote(HOP); note.wave = clock; if (!note.on || noteRead()) say(pick(C.gingers)); };      // 上次看过纸条，这次又打开：点姜饼人，他再抛一次
    new MutationObserver(() => { if (ctx.stage.dataset.page === ctx.card.pages[0]) drawn = false; }).observe(ctx.stage, { attributes: true, attributeFilter: ['data-page'] });      // 回到第一页从头再玩，算新的一次
    $('.keep button').onclick = () => { $('.keep').hidden = true; $('.save').focus({ preventScroll: true }); kept(); kept = () => {}; };
    $('.slot').onclick = () => { if (state === 'result') { const was = zoomed; look(!zoomed); if (zoomed !== was) S.paper(zoomed); } };
    addEventListener('keydown', () => { usedKeys = true; }, true); addEventListener('pointerdown', () => { usedKeys = false; }, true);
    ro = new ResizeObserver(layout); ro.observe(root); layout();
  },
  enter() {
    run++; tl = null; jar.reset(); confetti.clear(); layout(); resetShow(); heading(); tuck(); idle(); posterBlob = null; last = 0; float = 0; quipIndex = 0; rounds = 0; knocked = 0; nod = NOD - 1; refusedAt = -9; root.scrollTop = 0; hideNote(); hush();
    if (over()) { note.guard = false; dropNote(0.8); } else say(limit && chances.waiting ? T.turnAgain : quips()[0]); $('.sr').textContent = '';
    if (ctx.reduced) jar.settle(); cancelAnimationFrame(raf); raf = requestAnimationFrame(frame); this.preload();
  },
  leave() { state = 'left'; run++; look(false); reading(false); cancelAnimationFrame(raf); raf = 0; tl = null; drag = null; jar.stir(0); },
  /** 上一页停留时先把签和扭蛋下载好 */
  async preload() { for (const u of [I.back, I.burst, I.note, ...COLORS.map(I.capsule), ...C.signs.map(s => I.sign(s.id))]) await img(u); },
};
