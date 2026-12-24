import { CARD } from './config.js';
import { sound } from './audio.js';
import { startSnow } from './snow.js';
import { startMusic } from './music.js';
import { save } from './save.js';
import { codeOf, decode, headline } from './sign.js';
import { looking, mayOpen } from './seat.js';
import { showClosed } from './closed.js';

// Use the names (and the note) from the link if it has them
const code = codeOf(location), signed = decode(code);
if (signed.from || signed.to || signed.note) Object.assign(CARD, { from: signed.from, to: signed.to, note: signed.note });
CARD.id = signed.id || code; CARD.owner = looking(code);   // Marks the recipient. owner is true when the sender arrives through the preview button on the sender page
if (CARD.from || CARD.to) {
  document.title = headline(CARD);
  document.head.append(Object.assign(document.createElement('link'), { rel: 'stylesheet', href: new URL('./fonts/names.css', import.meta.url).href }));   // A name may contain characters missing from the trimmed fonts
}

const $ = s => document.querySelector(s), stage = $('#stage'), host = $('#pages'), dots = $('#dots');
const N = CARD.pages.length, clamp = i => Math.max(0, Math.min(N - 1, i));
const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
const pages = CARD.pages.map(name => ({ name, el: null, mod: null, ready: null }));
// Stops forwarding: ask first whether someone else has already pulled this cracker
const guarded = !!signed.id && !CARD.owner;
let closed = false;
function close() { if (closed) return; closed = true; host.replaceChildren(); dots.style.display = 'none'; stage.dataset.page = 'closed'; showClosed(host, CARD); }
let cur = -1, seen = 0, busy = false, queued = null, lockT = 0;

/** Tools handed to every page */
const ctx = {
  card: CARD, sound, reduced, stage,
  next: () => go(cur + 1),
  prev: () => go(cur - 1),
  goTo: i => go(i),
  restart: () => go(0),
  /** Preload images quietly, ignore failures */
  preload: urls => Promise.all(urls.map(u => new Promise(ok => { const i = new Image(); i.onload = i.onerror = ok; i.src = u; }))),
  save,
  /** The page has come to rest and heavy work no longer disturbs it: the next page may prepare in the background */
  idle: () => { const i = cur; load(i + 1).then(() => { if (cur === i) pages[i + 1]?.mod.warm?.(); }).catch(() => {}); },
  /** The cracker was pulled: from now on a one-person link belongs to this person */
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
  busy = true; clearTimeout(lockT); host.style.pointerEvents = 'none';   // Keeps fast taps from landing on the page that has just appeared
  try {
    await load(i);
    if (closed) return;
    if (queued?.[1]) return;   // The user pressed back while loading: follow the browser history and drop this page turn
    const a = pages[cur], b = pages[i];
    if (a) { a.el.classList.remove('on'); a.el.classList.add('gone'); a.el.inert = true; a.mod.leave?.(); }
    b.el.classList.remove('gone'); void b.el.offsetWidth; b.el.classList.add('on'); b.el.inert = false;
    // Page turns go into the browser history, so the back gesture on a phone returns to the previous page instead of leaving the card. The address stays the same, so a forwarded link always starts at the beginning
    if (!fromHistory) try { history[cur < 0 ? 'replaceState' : 'pushState']({ card: i }, ''); } catch {}
    cur = i; seen = Math.max(seen, i); stage.dataset.page = b.name;
    $('#bg .bg1').classList.toggle('on', CARD.backgrounds[i] === 1);
    $('#bg .bg2').classList.toggle('on', CARD.backgrounds[i] === 2);
    drawDots();
    await b.mod.enter?.();
    // Preload the next page in the background
    if (i + 1 < N) setTimeout(() => load(i + 1).then(() => pages[i + 1].mod.preload?.()).then(() => { if (!i && cur === i) return load(2).then(() => pages[2].mod.preload?.()); }).catch(() => {}), 600);   // Page 3 is by far the largest download, so it already starts on page 1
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

// The stage never scrolls. Browsers try to scroll focused elements into view, which would push the whole page off centre
stage.addEventListener('scroll', () => stage.scrollTo(0, 0));

addEventListener('popstate', e => { if (Number.isInteger(e.state?.card)) go(e.state.card, true); });

// The bell in the top right corner. Browsers usually allow sound only after the first touch. Until then a hint sits next to the bell, and tapping it turns sound on instead of muting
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
// During development, #3 opens page 3 directly
const start = clamp((parseInt(location.hash.slice(1), 10) || 1) - 1);
window.__card = { go: i => go(i), ctx, pages, get current() { return cur; } };
if (guarded) {
  load(start).catch(() => {});
  const ask = mayOpen(signed.id).then(ok => ok || close());
  Promise.race([ask, new Promise(ok => setTimeout(ok, 1500))]).then(() => go(start));   // On a slow network, open the door first and deal with the answer when it arrives
} else go(start);
