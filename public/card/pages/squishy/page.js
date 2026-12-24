// 第三页：捏捏乐。3D 部分是 public/squishy/ 里现成的三款，放在 iframe 里，用 postMessage 说话（协议写在 squishy/card/embed.js 开头）。
import { CONFIG as C } from './config.js';
import { VIEW } from '../../../squishy/card/view.js';

const BASE = new URL(C.base, import.meta.url).href, ART = BASE + 'card/', TOYS = Object.keys(C.toys);
const wait = ms => new Promise(r => setTimeout(r, ms)), rnd = (a, b) => a + Math.random() * (b - a);
let ctx, $ = {}, on = false;

// ------------------------------------------------------------ 下载：每只只下一次，留在内存里，换来换去、返回再进都不用重下
const store = {};
function fetchToy(toy) {
  const s = store[toy] ||= { got: 0, more: 0, files: null, job: null, listen: null }, dir = `${BASE}${toy}/`;
  return s.job ||= Promise.all(C.files.map(async name => {
    let r = name === 'model.bin' && !window.DecompressionStream ? null : await fetch(dir + name).catch(e => { if (name !== 'model.bin') throw e; });
    if (name === 'model.bin' && !r?.ok) { name = 'model.json'; s.more = 9.5e6; r = await fetch(dir + name); } // 旧浏览器解不开，或者网站不收 .bin：用原来的 model.json，大一些但一样能玩
    if (!r.ok) throw new Error(`${name} ${r.status}`);
    if (!r.body?.getReader) { const b = await r.blob(); s.got += b.size; return [name, b]; }
    const rd = r.body.getReader(), parts = [];
    for (;;) { const { done, value } = await rd.read(); if (done) break; parts.push(value); s.got += value.length; s.listen?.(Math.min(.99, s.got / (C.toys[toy].bytes + s.more))); }
    return [name, new Blob(parts, { type: name.endsWith('.jpg') ? 'image/jpeg' : 'application/octet-stream' })];
  })).then(list => (s.files = Object.fromEntries(list))).catch(e => { s.job = null; s.got = s.more = 0; throw e; });
}
const warm = toy => { for (const f of [`${toy}/card.html`, `${toy}/app.js`, `${toy}/sim.js`, `${toy}/film.js`, `${toy}/audio.js`, ...(toy === 'gingerbread' ? [] : [`${toy}/toy.js`]), 'card/embed.js', 'gingerbread/lib/three.module.js', 'gingerbread/lib/three.core.js']) fetch(BASE + f).catch(() => {}); };

// ------------------------------------------------------------ 这一只的状态。gen 每换一只、每次进出都加一，旧的回调看到号码不对就作废
let gen = 0, toy = C.first, frame = null, phase = 'load', p = 0, held = false, pressed = false, last = null, lineAt = 0, lineI = 0, idleI = 0, popAt = 0, done = false, printed = false, bellSaid = false;
const finished = new Set(), timers = new Set(), anims = new Set();
const after = (ms, fn) => { const g = gen, t = setTimeout(() => { timers.delete(t); if (g === gen) fn(); }, ms); timers.add(t); return t; };
const play = (el, frames, opt) => { const a = el.animate(frames, { fill: 'both', ...opt }); anims.add(a); if (opt.fill === 'none') a.finished.then(() => anims.delete(a), () => {}); return a; }; // 播完也留着记录：停在最后一帧的也要能撤掉
const tell = (cmd, more) => frame?.contentWindow?.postMessage({ squishy: 1, cmd, ...more }, '*');

function stopAll() { gen++; for (const t of timers) clearTimeout(t); timers.clear(); mittOff = null; for (const a of anims) a.cancel(); anims.clear(); $.air.replaceChildren($.mitt); }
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
  if (!ctx.reduced) play($.say, [{ transform: 'translateY(7px) rotate(-.6deg)', opacity: 0 }, { transform: 'none', opacity: 1 }], { duration: 320, easing: 'cubic-bezier(.3,1.4,.5,1)' });
  return true;
}
const T = () => C.toys[toy], line = key => T().lines.find(l => l[0] === key)?.[1];
function seam(v) { $.run.style.transform = `translateX(${(v - 1) * 100}%)`; $.runSvg.style.transform = `translateX(${(1 - v) * 100}%)`; $.pct.textContent = Math.round(v * 100) + '%'; }

// ------------------------------------------------------------ 换一只
async function show(next, first) {
  stopAll(); const g = gen; toy = next; phase = 'load'; done = held = false; $.receipt.classList.remove('on'); $.receipt.inert = true; $.next.className = 'btn soft next'; sticker('whole', true);
  for (const b of $.picks.children) { const me = b.dataset.toy === toy; b.setAttribute('aria-checked', me); b.tabIndex = me ? 0 : -1; b.classList.toggle('done', finished.has(b.dataset.toy)); }
  if (first || ctx.reduced) retire(0); else { // 旧的先往下一沉，让出位置
    retire(230); play($.bag, [{ transform: 'none', opacity: 1, easing: 'cubic-bezier(.5,0,.9,.5)' }, { transform: 'translateY(34%) rotate(-9deg)', opacity: 0 }], { duration: 230 }); await wait(230); if (g !== gen) return;
    for (const a of $.bag.getAnimations()) a.cancel();
  }
  p = 0; pressed = printed = bellSaid = false; last = null; lineI = 0; idleI = Math.floor(rnd(0, 3)); lineAt = 0;
  $.bag.classList.remove('live'); $.poster.src = `${ART}poster-${toy}.webp`; $.poster.alt = `装在透明小袋里的${T().name}`; seam(0);
  { const b = document.createElement('b'), n = $.tag.firstElementChild; b.textContent = T().tag[1]; n.replaceChildren(T().tag[0], b); } place();
  say(T().load, C.tips.load, { now: true });
  // 挂着星扣从上面荡下来，铃铛响一声
  if (!ctx.reduced) play($.bag, [
    { transform: 'translateY(-115%) rotate(7deg)', easing: 'cubic-bezier(.35,.1,.5,1)' }, { transform: 'translateY(2.5%) rotate(-5deg)', offset: .46, easing: 'ease-in-out' },
    { transform: 'translateY(-.6%) rotate(3deg)', offset: .64, easing: 'ease-in-out' }, { transform: 'translateY(0) rotate(-1.4deg)', offset: .82, easing: 'ease-in-out' }, { transform: 'none' }], { duration: 1150, delay: first ? 120 : 0 });
  after(first ? 620 : 500, () => { ctx.sound.chime(2350, .07); ctx.sound.chime(3560, .035, .07); });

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
function fail() { stopAll(); retire(0); phase = 'error'; say(`${T().name}卡在半路上了`, C.tips.error, { now: true }); sticker('retry'); $.next.className = 'btn next'; }

function sticker(kind, off) { $.whole.dataset.kind = kind; $.whole.disabled = !!off; $.whole.classList.toggle('hot', kind !== 'whole'); $.whole.replaceChildren(...C[kind].map(t => { const s = document.createElement('span'); s.textContent = t; return s; })); }

// ------------------------------------------------------------ iframe 发来的消息
addEventListener('message', e => {
  const f = frame, m = e.data; if (!f || !m?.squishy || e.source !== f.contentWindow) return;
  if (m.type === 'hello') f.contentWindow.postMessage({ squishy: 1, cmd: 'init', files: f.files, sound: ctx.sound.on, up: C.headroom }, '*');
  else if (m.type === 'ready') ready();
  else if (m.type === 'error') fail();
  else if (m.type === 'mute') ctx.sound.toggle();
  else if (m.type === 'press') touch(m);
  else if (m.type === 'crack') pop(m);
  else if (m.type === 'state' && phase !== 'load') update(m);
});
function ready() {
  phase = 'tap'; $.slip.classList.remove('loading'); seam(0); $.bag.classList.add('live'); sticker('whole');
  say(T().lines[0][1], C.tips.tap, { now: true }); hintIn(C.hintAfter);
}
function touch(m) {
  hintOff();
  if (m.k === 'bell') { if (!bellSaid && say(C.bell)) bellSaid = true; return; }
  if (m.k === 'press') { pressed = true; closeReceipt(); }
}
function update(m) {
  const was = held; last = m; held = m.held; p = m.p; seam(p); if (held) hintOff();
  if (m.done && !done) return finish();
  if (done) { if (held) closeReceipt(); return; }
  if (was && !held) {
    if (phase === 'tap') { phase = p > .03 ? 'knead' : 'hold'; if (phase === 'hold') say(line('tap'), C.tips.hold, { now: true }); }
    hintIn(phase === 'hold' ? 1500 : C.idle);
  }
  if (p > .03 && phase !== 'knead') { phase = 'knead'; $.tip.textContent = C.tips.knead; }
  const marks = T().lines.filter(l => typeof l[0] === 'number'); let i = lineI; while (i + 1 < marks.length && p >= marks[i + 1][0]) i++;
  if (i > lineI && say(marks[i][1], p > .6 ? C.tips.late : C.tips.knead)) lineI = i;
  if (p > C.fetchOthersAt && !navigator.connection?.saveData) others();
}
let othersOn = false;
async function others() { if (othersOn) return; othersOn = true; for (const t of TOYS) if (t !== toy) { try { await fetchToy(t); warm(t); } catch { othersOn = false; return; } } }

// ------------------------------------------------------------ 小手套示范：敲一下 → 按住 → 揉圈
let mittOff = null;
function toyPoint([x, y]) { const v = VIEW[toy], W = $.bag.clientWidth, H = $.bag.clientHeight, s = Math.min(W / v.w, H / v.h); return [W / 2 + (x - v.x) * s, H / 2 - (y - v.y) * s, s]; }
function place() { const [x, y, side] = T().tagAt, [X, Y] = toyPoint([x, y]); $.tag.className = 'tag ' + side; $.tag.style.transform = `translate(${X}px,${Math.max(0, Y)}px)`; }
function hintIn(ms) { clearTimeout(hintIn.t); hintIn.t = after(ms, () => { if (!held && !done && phase !== 'load' && phase !== 'error') { if (ms === C.idle) say(T().idle[idleI++ % T().idle.length], phase === 'knead' ? C.tips.knead : null); hintOn(); } }); }
function hintOff() { clearTimeout(hintIn.t); if (!mittOff) return; const f = mittOff; mittOff = null; f(); }
function hintOn() {
  if (mittOff) return; const [x, y, s] = toyPoint(T().spot), img = $.mitt.firstElementChild, ring = $.mitt.lastElementChild, my = [];
  $.mitt.style.setProperty('--m', Math.round(Math.max(84, Math.min(132, s * 2.4))) + 'px'); $.mitt.style.transform = `translate(${x}px,${y}px)`;
  const fade = play($.mitt, [{ opacity: 0 }, { opacity: 1 }], { duration: 260 });
  if (!ctx.reduced) {
    const up = 'translate(16px,30px) rotate(9deg) scale(1.1)', dn = 'translate(0,3px) rotate(0) scale(.93)', loop = { duration: 2400, iterations: 3 };
    const ringTap = (a, b) => [{ opacity: 0, transform: 'scale(.3)' }, { opacity: 0, transform: 'scale(.3)', offset: a }, { opacity: .95, transform: 'scale(.45)', offset: a + .01 }, { opacity: 0, transform: 'scale(1.5)', offset: b }, { opacity: 0, transform: 'scale(1.5)' }];
    if (phase === 'tap') my.push(
      play(img, [{ transform: up }, { transform: up, offset: .22, easing: 'cubic-bezier(.5,0,.9,.5)' }, { transform: dn, offset: .32 }, { transform: dn, offset: .38, easing: 'ease-out' }, { transform: up, offset: .52, easing: 'cubic-bezier(.5,0,.9,.5)' }, { transform: dn, offset: .62 }, { transform: dn, offset: .68, easing: 'ease-out' }, { transform: up, offset: .84 }, { transform: up }], loop),
      play(ring, ringTap(.32, .55), loop));
    else if (phase === 'hold') my.push(
      play(img, [{ transform: up }, { transform: up, offset: .12, easing: 'cubic-bezier(.5,0,.8,.5)' }, { transform: dn, offset: .24, easing: 'ease-out' }, { transform: 'translate(0,5px) scale(.86)', offset: .74, easing: 'ease-out' }, { transform: up, offset: .9 }, { transform: up }], loop),
      play(ring, [{ opacity: 0, transform: 'scale(.4)' }, { opacity: 0, transform: 'scale(.4)', offset: .24 }, { opacity: .95, transform: 'scale(.5)', offset: .26, easing: 'ease-out' }, { opacity: .8, transform: 'scale(1.35)', offset: .72 }, { opacity: 0, transform: 'scale(1.6)', offset: .82 }, { opacity: 0, transform: 'scale(1.6)' }], loop));
    else { const r = T().swirl * s, k = [{ transform: up }]; for (let i = 0; i <= 20; i++) { const a = i / 20 * Math.PI * 3.5 - Math.PI / 2, q = r * Math.min(1, i / 5); k.push({ offset: .14 + i / 20 * .68, transform: `translate(${Math.cos(a) * q}px,${Math.sin(a) * q * .8}px) rotate(${Math.cos(a) * 5}deg) scale(.93)` }); } k.push({ transform: up, offset: .95 }, { transform: up }); my.push(play(img, k, { duration: 3400, iterations: 2 })); }
    my[0].finished.then(() => { if (mittOff) { hintOff(); hintIn(C.idle); } }, () => {});
  }
  mittOff = () => { fade.cancel(); const out = play($.mitt, [{ opacity: 1 }, { opacity: 0 }], { duration: 160, fill: 'none' }); out.finished.then(() => my.forEach(a => a.cancel()), () => my.forEach(a => a.cancel())); };
}

// ------------------------------------------------------------ 咔嚓！
function pop({ x, y, n }) {
  const t = performance.now(); if (t - popAt < C.popGap || ctx.reduced) return; popAt = t;
  const set = C.pops[p < .3 ? 0 : p < .7 ? 1 : 2], el = document.createElement('b'), i = document.createElement('i'), W = $.bag.clientWidth, big = Math.min(1.25, .8 + n / 900);
  let w; do w = set[Math.floor(Math.random() * set.length)]; while (w === pop.was); pop.was = w; i.textContent = w; el.className = 'pop'; el.append(i); $.air.append(el);
  const X = Math.max(48, Math.min(W - 48, x + rnd(-46, 46))), Y = Math.max(40, y - rnd(56, 84)), r = rnd(-14, 14);
  play(el, [{ transform: `translate(${X}px,${Y + 18}px) rotate(${r * 1.6}deg) scale(${big * .4})`, opacity: 0, easing: 'cubic-bezier(.2,1.5,.4,1)' }, { transform: `translate(${X}px,${Y}px) rotate(${r}deg) scale(${big})`, opacity: 1, offset: .24, easing: 'linear' }, { transform: `translate(${X}px,${Y - 12}px) rotate(${r}deg) scale(${big})`, opacity: 1, offset: .62, easing: 'ease-in' }, { transform: `translate(${X}px,${Y - 34}px) rotate(${r * .6}deg) scale(${big * .94})`, opacity: 0 }], { duration: 900 }).finished.then(() => el.remove(), () => el.remove());
}

// ------------------------------------------------------------ 捏透了
function finish() {
  done = true; seam(1); hintOff(); finished.add(toy); [...$.picks.children].find(b => b.dataset.toy === toy).classList.add('done');
  say(finished.size === TOYS.length ? C.all : line('done'), C.tips.done, { now: true }); sticker('renew'); $.next.className = 'btn next';
  burst(); [1047, 1319, 1568, 2093].forEach((f, i) => ctx.sound.chime(f, .07, i * .09));
  const go = () => { if (printed || !done) return; if (held) return after(400, go); printed = true; print(); }; after(C.receiptAfter, go);
}
function burst() {
  if (ctx.reduced) return; const [x, y, s] = toyPoint([0, -.2]);
  for (let k = 0; k < 28; k++) {
    const o = document.createElement('div'), i = document.createElement('i'), a = rnd(-Math.PI * .95, -Math.PI * .05), v = rnd(2.2, 5.4) * s, dx = Math.cos(a) * v, up = Math.sin(a) * v * .9, dur = rnd(1500, 2300);
    o.className = 'bit'; i.style.backgroundPositionX = -26 * (k % 8) + 'px'; o.append(i); $.air.append(o);
    play(o, [{ transform: `translate(${x}px,${y}px)`, opacity: 1, easing: 'cubic-bezier(.1,.7,.3,1)' }, { transform: `translate(${x + dx * .8}px,${y + up}px)`, opacity: 1, offset: .32, easing: 'cubic-bezier(.4,0,.8,.7)' }, { transform: `translate(${x + dx + rnd(-20, 20)}px,${y + up + 3.2 * s}px)`, opacity: 1, offset: .82 }, { transform: `translate(${x + dx + rnd(-30, 30)}px,${y + up + 4.6 * s}px)`, opacity: 0 }], { duration: dur, delay: rnd(0, 90) }).finished.then(() => o.remove(), () => o.remove());
    play(i, [{ transform: `rotate(0) scale(${rnd(.4, .7)})` }, { transform: `rotate(${rnd(-540, 540)}deg) scale(${rnd(.7, 1.25)}, ${rnd(.5, 1.2)})` }], { duration: dur });
  }
}
function print() {
  const d = { name: T().name, count: last.count, pieces: last.pieces, time: last.secs < 60 ? last.secs + ' 秒' : `${Math.floor(last.secs / 60)} 分 ${last.secs % 60} 秒` }, R = C.receipt;
  const dl = rows => { const l = document.createElement('dl'); for (const [k, f] of rows) { const a = document.createElement('dt'), b = document.createElement('dd'); a.textContent = k; b.textContent = f(d); l.append(a, b); } return l; };
  $.bill.replaceChildren(dl(R.rows), dl(R.foot)); $.receipt.classList.add('on'); $.receipt.inert = false; $.receipt.style.transform = 'rotate(-1.5deg)';
  if (ctx.reduced) { $.stamp.style.opacity = 1; return; }
  // 一截一截往上吐：走一格、顿一下，跟着打印头「滋、滋」
  const N = 9, k = []; for (let i = 0; i <= N; i++) { const y = 112 - 112 * i / N; k.push({ transform: `translateY(${y}%) rotate(0)`, offset: Math.min(.9, i / N * .9) }); if (i < N) k.push({ transform: `translateY(${y}%) rotate(0)`, offset: Math.min(.9, (i + .42) / N * .9), easing: 'ease-out' }); if (i) ctx.sound.noise({ dur: .075, vol: .07, freq: 2600, to: 3300, q: 1.6, at: (i - .55) / N * 1.53 }); }
  k.push({ transform: 'translateY(-2%) rotate(-2.2deg)', offset: .95, easing: 'ease-in-out' }, { transform: 'translateY(0) rotate(-1.5deg)' });
  play($.receipt, k, { duration: 1700 });
  play($.stamp, [{ opacity: 0, transform: 'rotate(-26deg) scale(2.3)', easing: 'cubic-bezier(.6,0,1,.6)' }, { opacity: 1, transform: 'rotate(-14deg) scale(.94)', offset: .55 }, { opacity: 1, transform: 'rotate(-14deg) scale(1)' }], { duration: 300, delay: 1950 });
  after(2110, () => { ctx.sound.tone({ freq: 150, to: 62, dur: .16, vol: .32 }); ctx.sound.noise({ dur: .05, vol: .12, freq: 900 }); });
}
function closeReceipt() {
  if (!$.receipt.classList.contains('on') || $.receipt.inert) return; $.receipt.inert = true;
  ctx.sound.noise({ dur: .16, vol: .09, freq: 1800, to: 4200, q: .9 });
  const end = () => $.receipt.classList.remove('on'); if (ctx.reduced) return end();
  play($.receipt, [{ transform: 'translateY(0) rotate(-1.5deg)', opacity: 1, easing: 'cubic-bezier(.4,0,.9,.6)' }, { transform: 'translate(12%,-6%) rotate(5deg)', opacity: 1, offset: .3, easing: 'cubic-bezier(.5,0,1,.7)' }, { transform: 'translate(38%,70%) rotate(24deg)', opacity: 0 }], { duration: 520 }).finished.then(end, end);
}

// ------------------------------------------------------------ 页面
function zigzag() { let d = 'M0 5', x = 0, i = 0; while (x < 460) { x += rnd(3.6, 4.6); d += `L${x.toFixed(1)} ${(i++ % 2 ? rnd(7.6, 9) : rnd(1, 2.4)).toFixed(1)}`; } return `<svg aria-hidden="true"><path d="${d}"/></svg>`; }

export default {
  mount(root, c) {
    ctx = c; const z = zigzag();
    root.innerHTML = `
      <header><h1 class="title">${C.title.replace('，', '<i>，</i>')}</h1><p class="sub">${C.sub}</p></header>
      <div class="toy">
        <div class="halo"></div><div class="tag"><p></p></div>
        <div class="bag"><img class="poster" alt="" draggable="false"></div>
        <button class="whole" type="button"></button>
        <div class="air" aria-hidden="true"><div class="mitt"><img src="${ART}mitten.webp" alt="" draggable="false"><i></i></div></div>
        <div class="printer"><button class="receipt" type="button" aria-label="${C.receipt.close}"><h2>${C.receipt.shop}</h2><div class="bill"></div><small>${C.receipt.close}</small><img class="stamp" src="${ART}stamp.webp" alt="" draggable="false"></button></div>
      </div>
      <div class="slip"><img class="paper" src="${ART}slip.webp" alt="" draggable="false"><div class="words" role="status"><p class="say"></p><p class="tip"></p></div>
        <div class="seam"><div>${z}<div class="run">${z}</div></div><span>0%</span></div></div>
      <div class="row"><div class="picks" role="radiogroup" aria-label="挑一只"></div><button class="btn soft next" type="button">${C.next}</button></div>`;
    root.style.setProperty('--up', C.headroom + 'px');
    const q = s => root.querySelector(s);
    $ = { root, bag: q('.bag'), poster: q('.poster'), tag: q('.tag'), whole: q('.whole'), air: q('.air'), mitt: q('.mitt'), slip: q('.slip'), say: q('.say'), tip: q('.tip'), run: q('.run'), runSvg: q('.run svg'), pct: q('.seam span'), picks: q('.picks'), next: q('.next'), receipt: q('.receipt'), bill: q('.bill'), stamp: q('.stamp') };
    for (const t of TOYS) { const b = document.createElement('button'); b.type = 'button'; b.className = 'pick'; b.dataset.toy = t; b.setAttribute('role', 'radio'); b.setAttribute('aria-label', C.toys[t].name); b.innerHTML = `<img src="${ART}head-${t}.webp" alt="" draggable="false"><i></i>`; b.onclick = () => pickToy(t); $.picks.append(b); }
    $.picks.onkeydown = e => { const d = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }[e.key]; if (!d) return; e.preventDefault(); const t = TOYS[(TOYS.indexOf(toy) + d + TOYS.length) % TOYS.length]; pickToy(t); [...$.picks.children].find(b => b.dataset.toy === t).focus(); };
    $.next.onclick = () => ctx.next(); $.receipt.onclick = closeReceipt;
    $.bag.addEventListener('pointerdown', () => { if (phase !== 'load') return; $.tip.textContent = C.tips.early; if (!ctx.reduced) play($.poster, [{ transform: 'none' }, { transform: 'rotate(-2deg)' }, { transform: 'rotate(1.6deg)' }, { transform: 'none' }], { duration: 320 }); ctx.sound.chime(2350, .05); });
    // 圆贴纸：按住整只捏；捏透后换一只；出错时重试
    const w = $.whole, squeeze = d => { if (w.dataset.kind !== 'whole' || w.disabled) return; w.classList.toggle('on', d); if (d) { hintOff(); pressed = true; } tell('squeeze', { down: d }); }; let own = null;
    w.addEventListener('pointerdown', e => { if (e.button || w.dataset.kind !== 'whole') return; own = e.pointerId; try { w.setPointerCapture(own); } catch { /* 有的浏览器不让 */ } squeeze(true); });
    for (const t of ['pointerup', 'pointercancel', 'lostpointercapture']) w.addEventListener(t, e => { if (own !== e.pointerId) return; own = null; squeeze(false); });
    w.addEventListener('contextmenu', e => e.preventDefault());
    w.addEventListener('click', e => {
      if (w.dataset.kind === 'retry') return show(toy);
      if (w.dataset.kind === 'renew') return again();
      if (e.detail === 0) { squeeze(true); after(320, () => squeeze(false)); }   // 键盘
    });
    ctx.sound.onChange(v => tell('sound', { on: v }));
    new ResizeObserver(() => { place(); if (mittOff) { hintOff(); hintIn(600); } }).observe($.bag);
  },
  enter() { on = true; ctx.sound.duck(true); finished.clear(); show(C.force || C.first, true); },
  leave() { on = false; stopAll(); retire(650); ctx.sound.duck(false); },
  preload() { warm(C.first); ctx.preload([`${ART}poster-${C.first}.webp`]); fetchToy(C.first).catch(() => {}); },
};
function pickToy(t) { if (!on) return; if (t !== toy || phase === 'error') show(t); else if (done || p > .05) again(); }
/** 同一只换新的：引擎自己会让旧的滑出去、新的滑进来 */
function again() {
  if (!frame || phase === 'load') return; closeReceipt(); hintOff(); tell('renew'); done = printed = false; phase = 'tap'; p = 0; lineI = 0; seam(0); sticker('whole'); $.next.className = 'btn soft next';
  say(T().lines[0][1], C.tips.tap, { now: true }); hintIn(2200);
}
