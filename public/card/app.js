import { CARD } from './config.js';
import { sound } from './audio.js';
import { startSnow } from './snow.js';
import { startMusic } from './music.js';
import { save } from './save.js';
import { codeOf, decode, headline } from './sign.js';
import { looking, mayOpen } from './seat.js';
import { showClosed } from './closed.js';

// 链接里带着署名（和捎的一句话）就用链接里的
const code = codeOf(location), signed = decode(code);
if (signed.from || signed.to || signed.note) Object.assign(CARD, { from: signed.from, to: signed.to, note: signed.note });
CARD.id = signed.id || code; CARD.owner = looking(code);   // 收卡人的标识；寄卡的人从写署名的页面点「先看一眼」进来时 owner 为真
if (CARD.from || CARD.to) {
  document.title = headline(CARD);
  document.head.append(Object.assign(document.createElement('link'), { rel: 'stylesheet', href: new URL('./fonts/names.css', import.meta.url).href }));   // 名字里的字可能不在裁剪过的字体里
}

const $ = s => document.querySelector(s), stage = $('#stage'), host = $('#pages'), dots = $('#dots');
const N = CARD.pages.length, clamp = i => Math.max(0, Math.min(N - 1, i));
const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
const pages = CARD.pages.map(name => ({ name, el: null, mod: null, ready: null }));
// 防转发：专属链接先问一声是不是已经被别人拉响过
const guarded = !!signed.id && !CARD.owner;
let closed = false;
function close() { if (closed) return; closed = true; host.replaceChildren(); dots.style.display = 'none'; stage.dataset.page = 'closed'; showClosed(host, CARD); }
let cur = -1, seen = 0, busy = false, queued = null, lockT = 0;

/** 交给每一页的工具 */
const ctx = {
  card: CARD, sound, reduced, stage,
  next: () => go(cur + 1),
  prev: () => go(cur - 1),
  goTo: i => go(i),
  restart: () => go(0),
  /** 静默预加载图片，失败也不报错 */
  preload: urls => Promise.all(urls.map(u => new Promise(ok => { const i = new Image(); i.onload = i.onerror = ok; i.src = u; }))),
  save,
  /** 拉炮拉响了：专属链接从这一刻起归这个人 */
  opened: () => { if (guarded) mayOpen(signed.id, true).then(ok => ok || close()); },
};

function load(i) {
  const p = pages[i]; if (!p) return Promise.resolve();
  return p.ready ||= (async () => {
    const base = new URL(`./pages/${p.name}/`, import.meta.url).href;
    await new Promise(ok => { const l = document.createElement('link'); l.rel = 'stylesheet'; l.href = base + 'page.css'; l.onload = l.onerror = ok; document.head.append(l); });
    p.mod = (await import(base + 'page.js')).default;
    p.el = document.createElement('section'); p.el.className = `page p-${p.name}`; p.el.inert = true;
    host.append(p.el);
    await p.mod.mount(p.el, ctx);
  })().catch(e => { p.ready = null; p.el?.remove(); throw e; });
}

async function go(i, fromHistory = false) {
  i = clamp(i); if (i === cur || closed) return;
  if (busy) { queued = [i, fromHistory]; return; }
  busy = true; clearTimeout(lockT); host.style.pointerEvents = 'none';   // 连点不会落到刚翻出来的下一页上
  try {
    await load(i);
    if (closed) return;
    if (queued?.[1]) return;   // 加载途中用户按了后退：以浏览器历史为准，这次翻页作废
    const a = pages[cur], b = pages[i];
    if (a) { a.el.classList.remove('on'); a.el.classList.add('gone'); a.el.inert = true; a.mod.leave?.(); }
    b.el.classList.remove('gone'); void b.el.offsetWidth; b.el.classList.add('on'); b.el.inert = false;
    // 翻页记进浏览器历史，手机上的返回手势会回到上一页，不会离开贺卡。网址不变，转发出去的链接总是从头开始
    if (!fromHistory) try { history[cur < 0 ? 'replaceState' : 'pushState']({ card: i }, ''); } catch {}
    cur = i; seen = Math.max(seen, i); stage.dataset.page = b.name;
    $('#bg .bg1').classList.toggle('on', CARD.backgrounds[i] === 1);
    $('#bg .bg2').classList.toggle('on', CARD.backgrounds[i] === 2);
    drawDots();
    await b.mod.enter?.();
    // 后台预加载下一页
    if (i + 1 < N) setTimeout(() => load(i + 1).then(() => pages[i + 1].mod.preload?.()).catch(() => {}), 600);
  } catch (e) {
    console.error(e); toast('这一页没有加载出来，请检查网络后再试一次');
  } finally {
    lockT = setTimeout(() => { host.style.pointerEvents = ''; }, 500);
    busy = false; if (queued !== null) { const q = queued; queued = null; go(...q); }
  }
}

function drawDots() {
  if (!dots.children.length) pages.forEach((_, i) => { const b = document.createElement('button'); b.type = 'button'; b.setAttribute('aria-label', `第 ${i + 1} 页`); b.onclick = () => go(i); dots.append(b); });
  [...dots.children].forEach((b, i) => { b.disabled = i > seen; i === cur ? b.setAttribute('aria-current', 'page') : b.removeAttribute('aria-current'); });
}

let toastEl;
function toast(msg) {
  toastEl?.remove(); toastEl = document.createElement('p'); toastEl.setAttribute('role', 'status'); toastEl.textContent = msg;
  toastEl.style.cssText = 'position:absolute;z-index:30;left:50%;bottom:64px;transform:translateX(-50%);width:max-content;max-width:86%;margin:0;padding:10px 18px;border-radius:18px;background:var(--paper);color:var(--ink);box-shadow:0 6px 20px #0c1f4980;text-align:center';
  stage.append(toastEl); setTimeout(() => toastEl?.remove(), 3200);
}
ctx.toast = toast;

// 舞台永远不滚动：浏览器在获得焦点时会试着把画外的元素滚进来，整页就会歪掉
stage.addEventListener('scroll', () => stage.scrollTo(0, 0));

addEventListener('popstate', e => { if (Number.isInteger(e.state?.card)) go(e.state.card, true); });

// 右上角的铃铛。浏览器通常要等收卡人碰一下屏幕才放行声音；在那之前铃铛旁边写一句提示，这时点铃铛是打开声音，不是静音
const btn = $('#sound'), hint = $('#sound-hint');
let asleep = false;
const showSound = on => {
  btn.setAttribute('aria-pressed', on); btn.setAttribute('aria-label', on ? '声音已开，点一下静音' : '已静音，点一下打开声音');
  if (sound.running || !on) hint.classList.remove('on');
};
for (const e of ['pointerdown', 'keydown']) btn.addEventListener(e, () => { asleep = sound.on && !sound.running; });
btn.onclick = () => { if (asleep) { asleep = false; return; } sound.toggle(); if (sound.on) sound.chime(); };
sound.onChange(showSound); showSound(sound.on);
if (CARD.music) startMusic(CARD.musicVolume);
setTimeout(() => hint.classList.toggle('on', CARD.music && sound.on && !sound.running), 1200);

if (!reduced && CARD.snow) startSnow($('#snow'), CARD.snow, () => stage.dataset.page === 'squishy');
// 开发时可以用 #3 直接打开第 3 页
const start = clamp((parseInt(location.hash.slice(1), 10) || 1) - 1);
window.__card = { go: i => go(i), ctx, pages, get current() { return cur; } };
if (guarded) {
  load(start).catch(() => {});
  const ask = mayOpen(signed.id).then(ok => ok || close());
  Promise.race([ask, new Promise(ok => setTimeout(ok, 1500))]).then(() => go(start));   // 网络慢就先开门，回话到了再说
} else go(start);
