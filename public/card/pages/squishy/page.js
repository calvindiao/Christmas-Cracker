// 第三页：捏捏乐。每位收卡人随机拿到一只。3D 部分是 public/squishy/ 里现成的，放在 iframe 里，用 postMessage 说话（协议写在 squishy/card/embed.js 开头）。
import { CONFIG as C } from './config.js';
import { VIEW } from '../../../squishy/card/view.js';

const BASE = new URL(C.base, import.meta.url).href, ART = BASE + 'card/', TOYS = Object.keys(C.toys);
const wait = ms => new Promise(r => setTimeout(r, ms)), rnd = (a, b) => a + Math.random() * (b - a);
let ctx, $ = {};

// ------------------------------------------------------------ 下载：每只只下一次，留在内存里，返回再进不用重下
const store = {};
// 代码由 iframe 自己去取，这里先取一遍，让它们躺在浏览器的缓存里。手机上存的要是旧版（version 对不上），每个文件都去问一声有没有新的，全换好了才开玩具，免得新旧混着用
const code = toy => [`${toy}/card.html`, `${toy}/app.js`, `${toy}/sim.js`, `${toy}/film.js`, `${toy}/audio.js`, ...(toy === 'gingerbread' ? [] : [`${toy}/toy.js`]), 'card/embed.js', 'card/view.js', 'card/lite.js', 'gingerbread/lib/three.module.js', 'gingerbread/lib/three.core.js'];
const stamp = toy => `card-squishy-v-${toy}`, isOld = toy => { try { return localStorage.getItem(stamp(toy)) !== C.version; } catch { return true; } };
function fetchToy(toy) {
  const s = store[toy] ||= { got: 0, more: 0, files: null, job: null, listen: null }, dir = `${BASE}${toy}/`; if (s.job) return s.job;
  const old = isOld(toy), how = old ? { cache: 'no-cache' } : {}, codes = Promise.all(code(toy).map(f => fetch(BASE + f, how).then(async r => { await r.blob(); return r.ok; }).catch(() => false)));
  return s.job = Promise.all(C.files.map(async name => {
    let r = name === 'model.bin' && !window.DecompressionStream ? null : await fetch(dir + name, how).catch(e => { if (name !== 'model.bin') throw e; });
    if (name === 'model.bin' && !r?.ok) { name = 'model.json'; s.more = 9.5e6; r = await fetch(dir + name, how); } // 旧浏览器解不开，或者网站不收 .bin：用原来的 model.json，大一些但一样能玩
    if (!r.ok) throw new Error(`${name} ${r.status}`);
    if (!r.body?.getReader) { const b = await r.blob(); s.got += b.size; return [name, b]; }
    const rd = r.body.getReader(), parts = [];
    for (;;) { const { done, value } = await rd.read(); if (done) break; parts.push(value); s.got += value.length; s.listen?.(Math.min(.99, s.got / (C.toys[toy].bytes + s.more))); }
    return [name, new Blob(parts, { type: name.endsWith('.jpg') ? 'image/jpeg' : 'application/octet-stream' })];
  })).then(async list => { if (old && !(await codes).every(Boolean)) throw new Error('代码没换全'); /* 不拿新旧混着的去开，让贴纸变成「再试一次」 */ if (old) try { localStorage.setItem(stamp(toy), C.version); } catch { /* 不让存就每次都问 */ } return (s.files = Object.fromEntries(list)); }).catch(e => { s.job = null; s.got = s.more = 0; throw e; });
}

// ------------------------------------------------------------ 抽一只。这次打开期间一直是它；回到第一页从头再玩，或者下次再打开，会换成别的
let toy = null, played = false;
function draw() {
  const key = 'card-squishy'; let was = toy; try { was ||= localStorage.getItem(key); } catch { /* 有的环境不让存 */ }
  const left = TOYS.filter(t => t !== was); if (toy && !C.force) delete store[toy];
  toy = C.force || left[Math.floor(Math.random() * left.length)]; played = false; try { localStorage.setItem(key, toy); } catch { /* 同上 */ }
}

// ------------------------------------------------------------ 这一只的状态。gen 每换一次新的、每次进出都加一，旧的回调看到号码不对就作废
let gen = 0, frame = null, phase = 'load', p = 0, held = false, last = null, lineAt = 0, lineI = 0, lineT = 0, idleI = 0, edgeI = 0, swayAt = 0, done = false, printed = false, inked = false, bellSaid = false, nudged = 0, freeAt = 0, round = 0;
const timers = new Set(), anims = new Set();
const after = (ms, fn) => { const g = gen, t = setTimeout(() => { timers.delete(t); if (g === gen) fn(); }, ms); timers.add(t); return t; };
const play = (el, frames, opt) => { const a = el.animate(frames, { fill: 'both', ...opt }); anims.add(a); if (opt.fill === 'none') a.finished.then(() => anims.delete(a), () => {}); return a; }; // 播完也留着记录：停在最后一帧的也要能撤掉
const tell = (cmd, more) => frame?.contentWindow?.postMessage({ squishy: 1, cmd, ...more }, '*');

function stopAll() { gen++; for (const t of timers) clearTimeout(t); timers.clear(); mittOff = null; lineT = 0; for (const a of anims) a.cancel(); anims.clear(); $.air.replaceChildren($.mitt); }
/** 收走 3D：先停声音和循环，等画面淡出后再拆掉，显存才会马上还回去 */
function retire(ms) {
  const f = frame; if (!f) return; frame = null; tellTo(f, 'pause');
  setTimeout(() => { tellTo(f, 'bye'); setTimeout(() => f.remove(), 60); }, ms);
}
const tellTo = (f, cmd) => f.contentWindow?.postMessage({ squishy: 1, cmd }, '*');

// ------------------------------------------------------------ 说话
function say(text, tip, { now = false } = {}) {
  if (!text || (!now && performance.now() - lineAt < C.lineGap)) return false;
  lineAt = performance.now(); if (tip) $.tip.textContent = tip;
  if ($.say.textContent === text) return true;
  $.say.textContent = text;
  if (!ctx.reduced) play($.say, [{ transform: 'translateY(7px) rotate(-.6deg)', opacity: .35 }, { transform: 'none', opacity: 1 }], { duration: 320, easing: 'cubic-bezier(.3,1.4,.5,1)' });
  return true;
}
const T = () => C.toys[toy], line = key => T().lines.find(l => l[0] === key)?.[1];
function seam(v) { $.run.style.transform = `translateX(${(v - 1) * 100}%)`; $.runSvg.style.transform = `translateX(${(1 - v) * 100}%)`; $.pct.textContent = Math.round(v * 100) + '%'; }
function unseam() { $.slip.classList.add('snap'); $.slip.classList.remove('loading'); seam(0); void $.run.offsetWidth; $.slip.classList.remove('snap'); }   // 归零不倒着退，直接换成空的
const kneadTip = () => $.whole.classList.contains('on') ? C.tips.grip : last?.taps >= C.nudgeAfter ? C.tips.whole : p > C.late ? C.tips.late : C.tips.knead;
const ARROW = '<svg viewBox="0 0 28 16" aria-hidden="true"><path d="M2 8.6c7-.9 14-1 22.5-.5M18.5 2.5c1.8 2.3 3.8 4.2 6.5 5.6-2.7 1.3-4.8 3-6.7 5.5"/></svg>';   // 和第二页按钮上的是同一支手绘箭头
/** 下面那个按钮一直都在：没捏透是不起眼的「先不捏了」，捏透后是红色主按钮 */
function onward(main) { $.next.className = main ? 'btn next' : 'btn next quiet'; $.next.textContent = main ? C.next : C.skip; if (main) $.next.insertAdjacentHTML('beforeend', ARROW); }

// ------------------------------------------------------------ 拿出这一只
async function show(first) {
  stopAll(); retire(0); const g = gen; played = true; phase = 'load'; done = held = printed = bellSaid = false; nudged = round = 0; hideReceipt(); onward(false); sticker('whole', true);
  p = 0; last = null; lineI = edgeI = 0; idleI = Math.floor(rnd(0, 3)); lineAt = 0;
  $.bag.classList.remove('live'); $.poster.src = `${ART}poster-${toy}.webp`; $.poster.alt = `装在透明小袋里的${T().name}`; unseam();
  { const b = document.createElement('b'), n = $.tag.firstElementChild; b.textContent = T().tag[1]; n.replaceChildren(T().tag[0], b); } place();
  say(T().load, C.tips.load, { now: true });
  // 挂着星扣从上面荡下来，铃铛响一声
  if (!ctx.reduced) play($.bag, [
    { transform: 'translateY(-125%) rotate(7deg)', easing: 'cubic-bezier(.35,.1,.5,1)' }, { transform: 'translateY(2.5%) rotate(-5deg)', offset: .46, easing: 'ease-in-out' },
    { transform: 'translateY(-.6%) rotate(3deg)', offset: .64, easing: 'ease-in-out' }, { transform: 'translateY(0) rotate(-1.4deg)', offset: .82, easing: 'ease-in-out' }, { transform: 'none' }], { duration: 1150, delay: first ? 120 : 0 });
  if (!ctx.reduced) { if (first) play($.head, [{ opacity: 0, transform: 'translateY(6px)' }, { opacity: 1, transform: 'none' }], { duration: 340, delay: 520, easing: 'ease-out' }); play($.tag, [{ opacity: 0 }, { opacity: 1 }], { duration: 340, delay: 860 }); }   // 标题和小字等袋子落稳再出来，不和它叠字
  after(620, () => { ctx.sound.chime(2350, .07); ctx.sound.chime(3560, .035, .07); });

  const s = store[toy] ||= { got: 0, more: 0, files: null, job: null, listen: null }, t0 = performance.now();
  s.listen = v => { if (g === gen) { $.tip.textContent = `${C.tips.load} ${Math.round(v * 100)}%`; seam(v); $.slip.classList.add('loading'); } };
  try {
    after(C.timeout, () => { if (phase === 'load') fail(); });
    const files = await fetchToy(toy); if (g !== gen) return;
    s.listen = null; await wait(Math.max(0, (first ? C.settle : 1150) - (performance.now() - t0))); if (g !== gen) return;
    $.tip.textContent = C.tips.open;
    const f = document.createElement('iframe'); f.title = `${T().name}捏捏乐，按住捏碎`; f.allow = 'autoplay'; f.src = `${BASE}${toy}/card.html`; f.files = files; frame = f; $.bag.append(f);
  } catch (e) { console.error(e); if (g === gen) fail(); }
}
function fail() { stopAll(); retire(0); phase = 'error'; unseam(); say(`${T().name}卡在半路上了`, C.tips.error, { now: true }); sticker('retry'); onward(true); }

function sticker(kind, off) { $.whole.dataset.kind = kind; $.whole.disabled = !!off; $.whole.classList.toggle('hot', kind === 'retry'); $.whole.replaceChildren(...C[kind].map(t => { const s = document.createElement('span'); s.textContent = t; return s; })); }

// ------------------------------------------------------------ iframe 发来的消息
addEventListener('message', e => {
  const f = frame, m = e.data; if (!f || !m?.squishy || e.source !== f.contentWindow) return;
  if (m.type === 'hello') f.contentWindow.postMessage({ squishy: 1, cmd: 'init', files: f.files, sound: ctx.sound.on, pad: C.pad }, '*');
  else if (m.type === 'ready') ready();
  else if (m.type === 'error') fail();
  else if (m.type === 'mute') ctx.sound.toggle();
  else if (m.type === 'press') touch(m);
  else if (m.type === 'crack') sway(m);
  else if (m.type === 'again') again();
  else if (m.type === 'state' && phase !== 'load' && m.round === round) update(m);
});
function ready() {
  phase = 'tap'; if (ctx.reduced) unseam(); else { play($.run, [{ opacity: 1 }, { opacity: 0 }], { duration: 260, fill: 'none' }); after(240, unseam); } $.bag.classList.add('live'); sticker('whole');   // 装袋的金线淡掉，再换成空的进度线
  say(T().lines[0][1], C.tips.tap, { now: true }); hintIn(C.hintAfter);
}
function touch(m) {
  hintOff();
  if (m.k === 'bell') { if (!bellSaid && say(C.bell)) bellSaid = true; return; }
  if (m.k === 'press') closeReceipt();
}
function update(m) {
  const was = held; last = m; held = m.held; p = m.p; seam(p); if (was && !held) freeAt = performance.now(); if (held) hintOff();
  if (m.done && !done) return finish();
  if (!done && Math.floor(m.taps / C.nudgeAfter) > nudged) { nudged++; $.tip.textContent = C.tips.whole; if (!ctx.reduced) play($.whole, [6, -6, 14, -2, 11, 3, 6].map((r, i) => ({ transform: `rotate(${r}deg) scale(${[1, 1.12, 1.16, 1.12, 1.1, 1.04, 1][i]})` })), { duration: 900, fill: 'none' }); } else if (!done && !m.taps && nudged) { nudged = 0; if (phase === 'knead') $.tip.textContent = kneadTip(); }
  if (done) return;
  if (was && !held) {
    if (phase === 'tap') { phase = p > .03 ? 'knead' : 'hold'; if (phase === 'hold') say(line('tap'), C.tips.hold, { now: true }); }
    hintIn(phase === 'hold' ? 1500 : C.idle);
  }
  if (p > .03 && phase !== 'knead') { phase = 'knead'; $.tip.textContent = kneadTip(); }
  if (p > C.late && $.tip.textContent === C.tips.knead) $.tip.textContent = C.tips.late;
  const marks = T().lines.filter(l => typeof l[0] === 'number'); let i = lineI; while (i + 1 < marks.length && p >= marks[i + 1][0]) i++;
  if (i > lineI) {
    if (say(marks[i][1], kneadTip(), { now: !lineI })) lineI = i;
    else lineT ||= after(C.lineGap - (performance.now() - lineAt) + 20, () => { lineT = 0; if (last && !done) update(last); });   // 刚说过话：等间隔一到，补上最新的一句
  }
}

// ------------------------------------------------------------ 小手套示范：先按住捏，裂开以后揉圈
let mittOff = null;
function toyPoint([x, y]) { const v = VIEW[toy], W = $.bag.clientWidth, H = $.bag.clientHeight, s = Math.min(W / v.w, H / v.h); return [W / 2 + (x - v.x) * s, H / 2 - (y - v.y) * s, s]; }
function place() { const [x, y, side] = T().tagAt, [X, Y] = toyPoint([x, y]); $.tag.className = 'tag ' + side; $.tag.style.transform = `translate(${X}px,${Math.max(0, Y)}px)`; }
function hintIn(ms) { clearTimeout(hintIn.t); hintIn.t = after(ms, () => { if (!held && !done && phase !== 'load' && phase !== 'error') { if (ms === C.idle) say(T().idle[idleI++ % T().idle.length], phase === 'knead' ? kneadTip() : null); hintOn(); } }); }
function hintOff() { clearTimeout(hintIn.t); if (!mittOff) return; const f = mittOff; mittOff = null; f(); }
function hintOn() {
  if (mittOff) return; const edge = phase === 'knead' && p > C.late, [x, y, s] = toyPoint(edge ? T().edges[edgeI++ % T().edges.length] : T().spot), img = $.mitt.firstElementChild, ring = $.mitt.lastElementChild, my = [];
  $.mitt.style.setProperty('--m', Math.round(Math.max(84, Math.min(132, s * 2.4))) + 'px'); $.mitt.style.transform = `translate(${x}px,${y}px)`;
  const fade = play($.mitt, [{ opacity: 0 }, { opacity: 1 }], { duration: 260 });
  if (!ctx.reduced) {
    const up = 'translate(16px,30px) rotate(9deg) scale(1.1)', dn = 'translate(0,3px) rotate(0) scale(.93)', loop = { duration: 2400, iterations: 3 };
    if (phase !== 'knead') my.push(
      play(img, [{ transform: up }, { transform: up, offset: .12, easing: 'cubic-bezier(.5,0,.8,.5)' }, { transform: dn, offset: .24, easing: 'ease-out' }, { transform: 'translate(0,5px) scale(.86)', offset: .74, easing: 'ease-out' }, { transform: up, offset: .9 }, { transform: up }], loop),
      play(ring, [{ opacity: 0, transform: 'scale(.4)' }, { opacity: 0, transform: 'scale(.4)', offset: .24 }, { opacity: .95, transform: 'scale(.5)', offset: .26, easing: 'ease-out' }, { opacity: .8, transform: 'scale(1.35)', offset: .72 }, { opacity: 0, transform: 'scale(1.6)', offset: .82 }, { opacity: 0, transform: 'scale(1.6)' }], loop));
    else { const r = T().swirl * s * (edge ? .5 : 1), k = [{ transform: up }]; for (let i = 0; i <= 20; i++) { const a = i / 20 * Math.PI * 3.5 - Math.PI / 2, q = r * Math.min(1, i / 5); k.push({ offset: .14 + i / 20 * .68, transform: `translate(${Math.cos(a) * q}px,${Math.sin(a) * q * .8}px) rotate(${Math.cos(a) * 5}deg) scale(.93)` }); } k.push({ transform: up, offset: .95 }, { transform: up }); my.push(play(img, k, { duration: 3400, iterations: 2 })); }
    my[0].finished.then(() => { if (mittOff) { hintOff(); hintIn(C.idle); } }, () => {});
  }
  mittOff = () => { fade.cancel(); const out = play($.mitt, [{ opacity: 1 }, { opacity: 0 }], { duration: 160, fill: 'none' }); out.finished.then(() => my.forEach(a => a.cancel()), () => my.forEach(a => a.cancel())); };
}

// ------------------------------------------------------------ 捏碎时旁边的小装饰跟着晃一下
function sway({ n }) {
  const t = performance.now(); if (ctx.reduced || t - swayAt < C.swayGap) return; swayAt = t; const a = Math.min(9, 3 + n / 90);
  $.decos.forEach((el, i) => { const q = i % 2 ? -a : a; play(el, [{ transform: 'none' }, { transform: `rotate(${q}deg)`, offset: .18 }, { transform: `rotate(${-q * .6}deg)`, offset: .45 }, { transform: `rotate(${q * .25}deg)`, offset: .72 }, { transform: 'none' }], { duration: 1100, delay: i * 40, easing: 'ease-in-out', fill: 'none' }); });
}

// ------------------------------------------------------------ 捏透了
function finish() {
  done = true; seam(1); hintOff();
  say(line('done'), C.tips.done, { now: true }); sticker('renew'); onward(true);
  if (!ctx.reduced) for (const [el, r] of [[$.next, 0], [$.whole, 6]]) play(el, [{ transform: `rotate(${r}deg) scale(.9)` }, { transform: `rotate(${r}deg) scale(1.09)`, offset: .45 }, { transform: `rotate(${r}deg) scale(1)` }], { duration: 340, easing: 'ease-out', fill: 'none' });
  burst(); [1047, 1319, 1568, 2093].forEach((f, i) => ctx.sound.chime(f, .07, i * .09));
  const go = () => { if (printed || !done) return; if (held || performance.now() - freeAt < C.restFor) return after(200, go); printed = true; print(); }; after(C.receiptAfter, go);
}
function burst() {
  if (ctx.reduced) return; const [x, y, s] = toyPoint([0, 1.6]);
  for (let k = 0; k < 28; k++) {
    const o = document.createElement('div'), i = document.createElement('i'), a = rnd(-Math.PI * .95, -Math.PI * .05), v = rnd(2.2, 5.4) * s, dx = Math.cos(a) * v, up = Math.sin(a) * v * .9, dur = rnd(1500, 2300);
    o.className = 'bit'; i.style.backgroundPositionX = -26 * (k % 8) + 'px'; o.append(i); $.air.append(o);
    play(o, [{ transform: `translate(${x}px,${y}px)`, opacity: 1, easing: 'cubic-bezier(.1,.7,.3,1)' }, { transform: `translate(${x + dx * .8}px,${y + up}px)`, opacity: 1, offset: .32, easing: 'cubic-bezier(.4,0,.8,.7)' }, { transform: `translate(${x + dx + rnd(-20, 20)}px,${y + up + 3.2 * s}px)`, opacity: 1, offset: .82 }, { transform: `translate(${x + dx + rnd(-30, 30)}px,${y + up + 4.6 * s}px)`, opacity: 0 }], { duration: dur, delay: rnd(0, 90) }).finished.then(() => o.remove(), () => o.remove());
    play(i, [{ transform: `rotate(0) scale(${rnd(.4, .7)})` }, { transform: `rotate(${rnd(-540, 540)}deg) scale(${rnd(.7, 1.25)}, ${rnd(.5, 1.2)})` }], { duration: dur });
  }
}
function print() {
  const d = { ...last, name: T().name, from: ctx.card.from }, R = C.receipt; hideReceipt();
  const dl = rows => { const l = document.createElement('dl'); for (const [k, f] of rows) { if (!f(d)) continue; const a = document.createElement('dt'), b = document.createElement('dd'); a.textContent = k; b.textContent = f(d); if (b.textContent === d.from) b.style.fontWeight = 700; l.append(a, b); } return l; };
  $.bill.replaceChildren(dl(R.rows), dl(R.foot)); $.receipt.classList.add('on'); $.root.classList.add('billed'); $.receipt.inert = false; $.receipt.style.transform = 'rotate(-1.5deg)';
  inked = ctx.reduced; if (ctx.reduced) { $.stamp.style.opacity = 1; return; }
  // 一截一截往上吐：走一格、顿一下，跟着打印头「滋、滋」
  const N = 9, k = []; for (let i = 0; i <= N; i++) { const y = 112 - 112 * i / N; k.push({ transform: `translateY(${y}%) rotate(0)`, offset: Math.min(.9, i / N * .9) }); if (i < N) k.push({ transform: `translateY(${y}%) rotate(0)`, offset: Math.min(.9, (i + .42) / N * .9), easing: 'ease-out' }); if (i) ctx.sound.noise({ dur: .075, vol: .07, freq: 2600, to: 3300, q: 1.6, at: (i - .55) / N * 1.53 }); }
  k.push({ transform: 'translateY(-2%) rotate(-2.2deg)', offset: .95, easing: 'ease-in-out' }, { transform: 'translateY(0) rotate(-1.5deg)' });
  play($.receipt, k, { duration: 1700 });
  play($.stamp, [{ opacity: 0, transform: 'rotate(-26deg) scale(2.3)', easing: 'cubic-bezier(.6,0,1,.6)' }, { opacity: 1, transform: 'rotate(-14deg) scale(.94)', offset: .55 }, { opacity: 1, transform: 'rotate(-14deg) scale(1)' }], { duration: 300, delay: 1950 });
  after(2110, () => { if ($.receipt.inert) return; after(500, () => { inked = true; }); ctx.sound.tone({ freq: 150, to: 62, dur: .16, vol: .32 }); ctx.sound.noise({ dur: .05, vol: .12, freq: 900 }); });
}
/** 直接收掉，连同上一次停在最后一帧的动画，下一张才能从头打 */
function hideReceipt() { $.receipt.classList.remove('on'); $.root.classList.remove('billed'); $.receipt.inert = true; $.stamp.style.opacity = ''; for (const el of [$.receipt, $.stamp]) for (const a of el.getAnimations()) { anims.delete(a); a.cancel(); } }
function closeReceipt(force) {   // 盖好章之前先不收，免得还没看见就被点掉
  if (!$.receipt.classList.contains('on') || $.receipt.inert || !(inked || force === true)) return; $.receipt.inert = true;
  ctx.sound.noise({ dur: .16, vol: .09, freq: 1800, to: 4200, q: .9 });
  if (ctx.reduced) return hideReceipt();
  const now = getComputedStyle($.receipt).transform, to = v => `translate(${v[0]}%,${v[1]}%) rotate(${v[2]}deg)`;
  play($.receipt, [{ transform: now, easing: 'cubic-bezier(.3,0,.6,1)' }, { transform: to([-6, -3, -4]), offset: .22, easing: 'cubic-bezier(.6,0,.9,.6)' }, { transform: to([150, 22, 20]) }], { duration: 340 }).finished.then(hideReceipt, () => {});
}

// ------------------------------------------------------------ 页面
function zigzag() { let d = 'M0 5', x = 0, i = 0; while (x < 460) { x += rnd(3.6, 4.6); d += `L${x.toFixed(1)} ${(i++ % 2 ? rnd(7.6, 9) : rnd(1, 2.4)).toFixed(1)}`; } return `<svg aria-hidden="true"><path d="${d}"/></svg>`; }

export default {
  mount(root, c) {
    ctx = c; const z = zigzag();
    root.innerHTML = `
      <header><h1 class="title">${C.title.replace('，', '<i>，</i>')}</h1><p class="sub">${C.sub}</p></header>
      <img class="lights" src="${C.deco.lights}" alt="" draggable="false">
      <div class="toy">
        <div class="halo"></div><img class="flake a" src="${C.deco.flakes[0]}" alt="" draggable="false"><img class="flake b" src="${C.deco.flakes[1]}" alt="" draggable="false"><div class="tag"><p></p></div>
        <div class="bag"><img class="poster" alt="" draggable="false"></div>
        <button class="whole" type="button"></button>
        <div class="air" aria-hidden="true"><div class="mitt"><img src="${ART}mitten.webp" alt="" draggable="false"><i></i></div></div>
        <div class="printer"><button class="receipt" type="button" aria-label="${C.receipt.close}"><h2>${C.receipt.shop}</h2><div class="bill"></div><small>${C.receipt.close}</small><img class="stamp" src="${ART}stamp.webp" alt="" draggable="false"></button></div>
      </div>
      <div class="slip"><img class="tail" src="${ART}slip-tail.webp" alt="" draggable="false"><img class="paper" src="${ART}slip.webp" alt="" draggable="false"><div class="words" role="status"><p class="say"></p><p class="tip"></p></div>
        <div class="seam"><div>${z}<div class="run">${z}</div></div><span>0%</span></div><img class="cane" src="${C.deco.cane}" alt="" draggable="false"></div>
      <button class="btn next quiet" type="button">${C.skip}</button>`;
    for (const k in C.pad) root.style.setProperty('--' + k, C.pad[k] + 'px');
    const q = s => root.querySelector(s);
    $ = { root, head: q('header'), bag: q('.bag'), poster: q('.poster'), tag: q('.tag'), whole: q('.whole'), air: q('.air'), mitt: q('.mitt'), slip: q('.slip'), say: q('.say'), tip: q('.tip'), run: q('.run'), runSvg: q('.run svg'), pct: q('.seam span'), decos: [...root.querySelectorAll('.lights,.flake,.cane')], next: q('.next'), receipt: q('.receipt'), bill: q('.bill'), stamp: q('.stamp') };
    $.slip.addEventListener('click', () => { if (!held && !done && ['tap', 'hold', 'knead'].includes(phase)) { clearTimeout(hintIn.t); hintOn(); } });   // 点纸条：再示范一次
    $.next.onclick = () => ctx.next(); $.receipt.onclick = closeReceipt;
    $.bag.addEventListener('pointerdown', () => { if (phase !== 'load') return; $.tip.textContent = C.tips.early; if (!ctx.reduced) play($.poster, [{ transform: 'none' }, { transform: 'rotate(-2deg)' }, { transform: 'rotate(1.6deg)' }, { transform: 'none' }], { duration: 320 }); ctx.sound.chime(2350, .05); });
    // 圆贴纸：按住整只捏；捏透后换一只；出错时重试
    const w = $.whole, squeeze = d => { w.classList.toggle('on', d); if (d) { hintOff(); if (!done) $.tip.textContent = C.tips.grip; } else if (!done && phase === 'knead') $.tip.textContent = kneadTip(); tell('squeeze', { down: d }); }; let own = null, spent = false;
    w.addEventListener('pointerdown', e => { spent = false; if (e.button || w.disabled || w.dataset.kind !== 'whole') return; own = e.pointerId; try { w.setPointerCapture(own); } catch { /* 有的浏览器不让 */ } squeeze(true); });
    // 按着按着捏透了，贴纸会当场变成「再捏一次」：松手一定要放开玩具，松手带出来的那一下点击不算数
    for (const t of ['pointerup', 'pointercancel', 'lostpointercapture']) w.addEventListener(t, e => { if (own !== e.pointerId) return; own = null; spent = w.dataset.kind !== 'whole'; squeeze(false); });
    w.addEventListener('contextmenu', e => e.preventDefault());
    w.addEventListener('click', e => {
      if (spent && e.detail) { spent = false; return; }
      if (w.dataset.kind === 'retry') return show();
      if (w.dataset.kind === 'renew') return again();
      if (e.detail === 0) { squeeze(true); after(320, () => squeeze(false)); }   // 键盘
    });
    ctx.sound.onChange(v => tell('sound', { on: v }));
    draw(); new MutationObserver(() => { if (played && ctx.stage.dataset.page === ctx.card.pages[0]) draw(); }).observe(ctx.stage, { attributes: true, attributeFilter: ['data-page'] });
    new ResizeObserver(() => { place(); if (mittOff) { hintOff(); hintIn(600); } }).observe($.bag);
  },
  enter() { ctx.sound.duck(true); show(true); },
  leave() { stopAll(); retire(650); ctx.sound.duck(false); },
  preload() { ctx.preload([`${ART}poster-${toy}.webp`]); fetchToy(toy).catch(() => {}); },
};
/** 同一只换新的：小票和纸屑先让开，然后引擎让旧的滑出去、新的滑进来 */
function again() {
  if (!frame || phase === 'load' || phase === 'error') return; const g = $.receipt.classList.contains('on') ? 330 : 0; closeReceipt(true); hintOff();
  for (const b of $.air.querySelectorAll('.bit')) b.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 180, fill: 'forwards' });
  round++; done = printed = held = false; nudged = 0; phase = 'tap'; p = 0; last = null; lineI = edgeI = 0; unseam(); sticker('whole', true); onward(false);
  after(g, () => tell('renew', { round })); after(g + 700, () => sticker('whole'));
  if (!ctx.reduced) play($.tag, [{ opacity: 1 }, { opacity: 0, offset: .2 }, { opacity: 0, offset: .7 }, { opacity: 1 }], { duration: 620, delay: Math.max(0, g - 80), fill: 'none' });   // 小字跟着袋子走，再跟着新的回来
  say(T().lines[0][1], C.tips.tap, { now: true }); hintIn(2400 + g);
}
