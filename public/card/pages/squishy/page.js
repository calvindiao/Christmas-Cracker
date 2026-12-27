// Page 3: the squishy toy. Each recipient gets a random one. The 3D part comes from public/squishy/, runs in an iframe and talks through postMessage (the protocol is at the top of squishy/card/embed.js).
import { CONFIG as C } from './config.js';
import { VIEW } from '../../../squishy/card/view.js';

const BASE = new URL(C.base, import.meta.url).href, ART = BASE + 'card/', TOYS = Object.keys(C.toys);
const wait = ms => new Promise(r => setTimeout(r, ms)), rnd = (a, b) => a + Math.random() * (b - a);
let ctx, $ = {};

// ------------------------------------------------------------ Download: each toy only once, kept in memory, so returning does not download again
const store = {};
// The iframe fetches its own code. Fetching it here first puts it into the browser cache. If a phone holds an old copy (version does not match), every file is checked for updates and the toy starts only when all are new, so old and new files never mix
const code = toy => [`${toy}/card.html`, `${toy}/app.js`, `${toy}/sim.js`, `${toy}/film.js`, `${toy}/audio.js`, ...(toy === 'gingerbread' ? [] : [`${toy}/toy.js`]), 'card/embed.js', 'card/view.js', 'card/lite.js', 'gingerbread/lib/three.module.js', 'gingerbread/lib/three.core.js'];
const stamp = toy => `card-squishy-v-${toy}`, isOld = toy => { try { return localStorage.getItem(stamp(toy)) !== C.version; } catch { return true; } };
function fetchToy(toy) {
  const s = store[toy] ||= { got: 0, more: 0, files: null, job: null, listen: null }, dir = `${BASE}${toy}/`; if (s.job) return s.job;
  const old = isOld(toy), how = old ? { cache: 'no-cache' } : {}, codes = Promise.all(code(toy).map(f => fetch(BASE + f, how).then(async r => { await r.blob(); return r.ok; }).catch(() => false)));
  return s.job = Promise.all(C.files.map(async name => {
    let r = name === 'model.bin' && !window.DecompressionStream ? null : await fetch(dir + name, how).catch(e => { if (name !== 'model.bin') throw e; });
    if (name === 'model.bin' && !r?.ok) { name = 'model.json'; s.more = 9.5e6; r = await fetch(dir + name, how); } // Old browsers cannot unpack it, or the host refuses .bin files: use the original model.json, larger but just as playable
    if (!r.ok) throw new Error(`${name} ${r.status}`);
    if (!r.body?.getReader) { const b = await r.blob(); s.got += b.size; return [name, b]; }
    const rd = r.body.getReader(), parts = [];
    for (;;) { const { done, value } = await rd.read(); if (done) break; parts.push(value); s.got += value.length; s.listen?.(Math.min(.99, s.got / (C.toys[toy].bytes + s.more))); }
    return [name, new Blob(parts, { type: name.endsWith('.jpg') ? 'image/jpeg' : 'application/octet-stream' })];
  })).then(async list => { if (old && !(await codes).every(Boolean)) throw new Error('old and new code mixed'); /* Never start with a mix of old and new files. The sticker offers a retry instead */ if (old) try { localStorage.setItem(stamp(toy), C.version); } catch { /* If storage is not allowed, ask every time */ } return (s.files = Object.fromEntries(list)); }).catch(e => { s.job = null; s.got = s.more = 0; throw e; });
}

// ------------------------------------------------------------ Draw a toy. It stays the same during this visit. Starting over from page 1, or opening the card again, brings another one
let toy = null, played = false, coming = null, before = null;   // coming: already drawn for the next turn, before: the one before this (both only in the game)
const pick = was => { const left = TOYS.filter(t => t !== was && t !== before); return C.force || left[Math.floor(Math.random() * left.length)]; };
function draw() {
  if (warm) { drop(warm.f, 0); warm = null; }
  const key = 'card-squishy'; let was = toy; try { was ||= localStorage.getItem(key); } catch { /* Some environments do not allow storage */ }
  if (toy && !C.force) delete store[toy];
  toy = coming || pick(was); coming = null; played = false; try { localStorage.setItem(key, toy); } catch { /* Same as above */ }
}

// ------------------------------------------------------------ State of this toy. gen goes up with every new toy and every enter or leave, so late callbacks can tell they are out of date
let gen = 0, frame = null, phase = 'load', p = 0, held = false, last = null, lineAt = 0, lineI = 0, lineT = 0, idleI = 0, edgeI = 0, swayAt = 0, done = false, printed = false, inked = false, total = 0, bellSaid = false, nudged = 0, freeAt = 0, round = 0, shownAt = 0;
const timers = new Set(), anims = new Set();
const after = (ms, fn) => { const g = gen, t = setTimeout(() => { timers.delete(t); if (g === gen) fn(); }, ms); timers.add(t); return t; };
const play = (el, frames, opt) => { const a = el.animate(frames, { fill: 'both', ...opt }); anims.add(a); if (opt.fill === 'none') a.finished.then(() => anims.delete(a), () => {}); return a; }; // Keep finished animations on record too, because those holding their last frame must be removable
// A toy built in the background while page 2 is at rest: { toy, f, ready }. show() takes it over, so the wait on this page is only the short sealing
let warm = null;
const tell = (cmd, more) => frame?.contentWindow?.postMessage({ squishy: 1, cmd, ...more }, '*');

function stopAll() { gen++; for (const t of timers) clearTimeout(t); timers.clear(); mittOff = null; lineT = 0; for (const a of anims) a.cancel(); anims.clear(); $.air.replaceChildren($.mitt); }
/** Put 3D away: stop sound and the loop first, remove it once the picture has faded, so graphics memory is returned right away */
function retire(ms) { const f = frame; frame = null; drop(f, ms); }
function drop(f, ms) {
  if (!f) return; tellTo(f, 'pause');
  setTimeout(() => { tellTo(f, 'bye'); setTimeout(() => f.remove(), 60); }, ms);
}
const tellTo = (f, cmd) => f.contentWindow?.postMessage({ squishy: 1, cmd }, '*');

// ------------------------------------------------------------ Talking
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
function unseam() { $.slip.classList.add('snap'); $.slip.classList.remove('loading'); seam(0); void $.run.offsetWidth; $.slip.classList.remove('snap'); }   // Going to zero does not run backwards, it simply becomes empty
const kneadTip = () => $.whole.classList.contains('on') ? C.tips.grip : last?.taps >= C.nudgeAfter ? C.tips.whole : p > C.late ? C.tips.late : C.tips.knead;
const ARROW = '<svg viewBox="0 0 28 16" aria-hidden="true"><path d="M2 8.6c7-.9 14-1 22.5-.5M18.5 2.5c1.8 2.3 3.8 4.2 6.5 5.6-2.7 1.3-4.8 3-6.7 5.5"/></svg>';   // The same hand-drawn arrow as on the button of page 2
/** The lower button is always there: a modest way out before finishing, the main red button afterwards */
function onward(main) { $.next.className = main ? 'btn next' : 'btn next quiet'; $.next.textContent = main ? C.next : C.skip; if (main) $.next.insertAdjacentHTML('beforeend', ARROW); }

/** Says that something is still going on. The dots keep blinking even while the phone is busy building the toy */
function busy(text) { $.tip.textContent = text; const i = document.createElement('i'); i.className = 'dots'; i.setAttribute('aria-hidden', 'true'); i.innerHTML = '<b></b><b></b><b></b>'; $.tip.append(i); }

// ------------------------------------------------------------ Bring out the toy
function build(files) { const f = document.createElement('iframe'); f.title = C.frame(T().name); f.allow = 'autoplay'; f.src = `${BASE}${toy}/card.html`; f.files = files; $.bag.append(f); if (C.canvas) f.addEventListener('load', () => { try { f.contentDocument.documentElement.lang = document.documentElement.lang; f.contentDocument.getElementById('c').setAttribute('aria-label', C.canvas(T().name)); } catch { /* Only a label */ } }); return f; }
const swing = delay => play($.bag, [
  { transform: 'translateY(-125%) rotate(7deg)', easing: 'cubic-bezier(.35,.1,.5,1)' }, { transform: 'translateY(2.5%) rotate(-5deg)', offset: .46, easing: 'ease-in-out' },
  { transform: 'translateY(-.6%) rotate(3deg)', offset: .64, easing: 'ease-in-out' }, { transform: 'translateY(0) rotate(-1.4deg)', offset: .82, easing: 'ease-in-out' }, { transform: 'none' }], { duration: 1150, delay });
/** The small text next to the toy */
function label() { const b = document.createElement('b'), n = $.tag.firstElementChild; b.textContent = T().tag[1]; n.replaceChildren(T().tag[0], b); place(); }
async function show(first) {
  const hung = phase === 'lobby'; $.root.classList.remove('lobby');   // The game: the bag is hanging there already
  stopAll(); retire(0); const g = gen; played = true; phase = 'load'; done = held = printed = bellSaid = false; nudged = round = 0; hideReceipt(); onward(false); sticker('whole', true);
  p = 0; last = null; lineI = edgeI = 0; idleI = Math.floor(rnd(0, 3)); lineAt = 0;
  $.bag.classList.remove('live'); $.poster.src = `${ART}poster-${toy}.webp`; $.poster.alt = C.poster(T().name); unseam();
  label();
  const w = warm?.f && warm.toy === toy ? warm : null; warm = null; say(T().load, null, { now: true }); busy(w ? C.tips.open : C.tips.load);
  // Swings down from above on its star clip, with one ring of the bell
  if (!ctx.reduced && !hung) swing(first ? 120 : 0);
  if (!ctx.reduced && !hung) { if (first) play($.head, [{ opacity: 0, transform: 'translateY(6px)' }, { opacity: 1, transform: 'none' }], { duration: 340, delay: 520, easing: 'ease-out' }); play($.tag, [{ opacity: 0 }, { opacity: 1 }], { duration: 340, delay: 860 }); }   // Title and small text wait until the bag has settled, so they never overlap
  if (!hung) after(620, () => { ctx.sound.chime(2350, .07); ctx.sound.chime(3560, .035, .07); });

  const s = store[toy] ||= { got: 0, more: 0, files: null, job: null, listen: null }, t0 = performance.now();
  s.listen = v => { if (g === gen) { busy(`${C.tips.load} ${Math.round(v * 100)}%`); seam(v); $.slip.classList.add('loading'); } };
  shownAt = t0;
  try {
    after(C.timeout, () => { if (phase === 'load') fail(); });
    if (w) { frame = w.f; tell('sound', { on: ctx.sound.on }); if (w.ready) after(C.seal, () => { tell('go'); ready(); }); else tell('go'); return; }
    const files = await fetchToy(toy); if (g !== gen) return;
    s.listen = null; await wait(Math.max(0, (first ? C.settle : 1150) - (performance.now() - t0))); if (g !== gen) return;
    busy(C.tips.open); frame = build(files);
  } catch (e) { console.error(e); if (g === gen) fail(); }
}
function fail() { stopAll(); retire(0); phase = 'error'; unseam(); say(C.stuck(T().name), C.tips.error, { now: true }); sticker('retry'); onward(true); }

function sticker(kind, off) { $.whole.dataset.kind = kind; $.whole.disabled = !!off; $.whole.classList.toggle('hot', kind === 'retry'); $.whole.replaceChildren(...C[kind].map(t => { const s = document.createElement('span'); s.textContent = t; return s; })); }

// ------------------------------------------------------------ Messages from the iframe
addEventListener('message', e => {
  const m = e.data; if (!m?.squishy) return;
  const f = [frame, warm?.f].find(f => f && e.source === f.contentWindow); if (!f) return;
  if (m.type === 'hello') return f.contentWindow.postMessage({ squishy: 1, cmd: 'init', files: f.files, sound: ctx.sound.on, pad: C.pad, pace: C.pace, early: !!C.start, asleep: f !== frame }, '*');
  if (f !== frame) { if (m.type === 'ready') warm.ready = true; else if (m.type === 'error') { drop(f, 0); warm = null; } return; }
  if (m.type === 'ready') after(Math.max(0, C.seal - (performance.now() - shownAt)), ready);
  else if (m.type === 'error') fail();
  else if (m.type === 'mute') ctx.sound.toggle();
  else if (m.type === 'press') touch(m);
  else if (m.type === 'crack') sway(m);
  else if (m.type === 'again') again();
  else if (m.type === 'state' && phase !== 'load' && phase !== 'leaving' && m.round === round) update(m);
});
function ready() {
  phase = 'tap'; if (ctx.reduced) unseam(); else { play($.run, [{ opacity: 1 }, { opacity: 0 }], { duration: 260, fill: 'none' }); after(240, unseam); } $.bag.classList.add('live'); sticker('whole');   // The golden line of the wrapping fades, then the empty progress line takes its place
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
    else lineT ||= after(C.lineGap - (performance.now() - lineAt) + 20, () => { lineT = 0; if (last && !done) update(last); });   // Spoke just now: show the latest line once the pause is over
  }
}

// ------------------------------------------------------------ The mitten demonstrates: press and hold first, then circles once it has cracked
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

// ------------------------------------------------------------ Decorations sway along when something breaks
function sway({ n }) {
  const t = performance.now(); if (ctx.reduced || t - swayAt < C.swayGap) return; swayAt = t; const a = Math.min(9, 3 + n / 90);
  $.decos.forEach((el, i) => { const q = i % 2 ? -a : a; play(el, [{ transform: 'none' }, { transform: `rotate(${q}deg)`, offset: .18 }, { transform: `rotate(${-q * .6}deg)`, offset: .45 }, { transform: `rotate(${q * .25}deg)`, offset: .72 }, { transform: 'none' }], { duration: 1100, delay: i * 40, easing: 'ease-in-out', fill: 'none' }); });
}

// ------------------------------------------------------------ Finished
function finish() {
  done = true; seam(1); hintOff(); total = C.tally?.() || 0;
  if (C.another) fetchToy(coming ||= pick(toy)).catch(() => {});   // The game: the next toy is on its way already
  say(line('done'), C.tips.done, { now: true }); sticker('renew'); onward(true);
  if (!ctx.reduced) for (const [el, r] of [[$.next, 0], [$.whole, 6]]) play(el, [{ transform: `rotate(${r}deg) scale(.9)` }, { transform: `rotate(${r}deg) scale(1.09)`, offset: .45 }, { transform: `rotate(${r}deg) scale(1)` }], { duration: 340, easing: 'ease-out', fill: 'none' });
  burst(); [1047, 1319, 1568, 2093].forEach((f, i) => ctx.sound.chime(f, .07, i * .09));
  const by = performance.now() + C.receiptBy, go = () => { const t = performance.now(); if (printed || !done) return; if (t < by && (held || t - freeAt < C.restFor)) return after(100, go); printed = true; print(); }; after(C.receiptAfter, go);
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
  const d = { ...last, name: T().name, from: ctx.card.from, total }, R = C.receipt; hideReceipt();
  const dl = rows => { const l = document.createElement('dl'); for (const [k, f] of rows) { if (!f(d)) continue; const a = document.createElement('dt'), b = document.createElement('dd'); a.textContent = k; b.textContent = f(d); if (b.textContent === d.from) b.style.fontWeight = 700; l.append(a, b); } return l; };
  $.bill.replaceChildren(dl(R.rows), dl(R.foot)); $.receipt.classList.add('on'); $.root.classList.add('billed'); $.receipt.inert = false; $.receipt.style.transform = 'rotate(-1.5deg)';
  inked = ctx.reduced; if (ctx.reduced) { $.stamp.style.opacity = 1; return; }
  // Comes out bit by bit: one step, a short stop, with the buzz of the print head
  const N = 9, k = []; for (let i = 0; i <= N; i++) { const y = 112 - 112 * i / N; k.push({ transform: `translateY(${y}%) rotate(0)`, offset: Math.min(.9, i / N * .9) }); if (i < N) k.push({ transform: `translateY(${y}%) rotate(0)`, offset: Math.min(.9, (i + .42) / N * .9), easing: 'ease-out' }); if (i) ctx.sound.noise({ dur: .075, vol: .07, freq: 2600, to: 3300, q: 1.6, at: (i - .55) / N * .77 }); }
  k.push({ transform: 'translateY(-2%) rotate(-2.2deg)', offset: .95, easing: 'ease-in-out' }, { transform: 'translateY(0) rotate(-1.5deg)' });
  play($.receipt, k, { duration: 850 });
  play($.stamp, [{ opacity: 0, transform: 'rotate(-26deg) scale(2.3)', easing: 'cubic-bezier(.6,0,1,.6)' }, { opacity: 1, transform: 'rotate(-14deg) scale(.94)', offset: .55 }, { opacity: 1, transform: 'rotate(-14deg) scale(1)' }], { duration: 460, delay: 1150 });
  after(1400, () => { if ($.receipt.inert) return; after(500, () => { inked = true; }); ctx.sound.tone({ freq: 150, to: 62, dur: .16, vol: .32 }); ctx.sound.noise({ dur: .05, vol: .12, freq: 900 }); });
}
/** Remove it at once, together with the last animation that is holding its final frame, so the next receipt can start from the top */
function hideReceipt() { $.receipt.classList.remove('on'); $.root.classList.remove('billed'); $.receipt.inert = true; $.stamp.style.opacity = ''; for (const el of [$.receipt, $.stamp]) for (const a of el.getAnimations()) { anims.delete(a); a.cancel(); } }
function closeReceipt(force) {   // Stays until it has been stamped, so it is not tapped away before anyone sees it
  if (!$.receipt.classList.contains('on') || $.receipt.inert || !(inked || force === true)) return; $.receipt.inert = true;
  ctx.sound.noise({ dur: .16, vol: .09, freq: 1800, to: 4200, q: .9 });
  if (ctx.reduced) return hideReceipt();
  const now = getComputedStyle($.receipt).transform, to = v => `translate(${v[0]}%,${v[1]}%) rotate(${v[2]}deg)`;
  play($.receipt, [{ transform: now, easing: 'cubic-bezier(.3,0,.6,1)' }, { transform: to([-6, -3, -4]), offset: .22, easing: 'cubic-bezier(.6,0,.9,.6)' }, { transform: to([150, 22, 20]) }], { duration: 340 }).finished.then(hideReceipt, () => {});
}

// ------------------------------------------------------------ Page
function zigzag() { let d = 'M0 5', x = 0, i = 0; while (x < 460) { x += rnd(3.6, 4.6); d += `L${x.toFixed(1)} ${(i++ % 2 ? rnd(7.6, 9) : rnd(1, 2.4)).toFixed(1)}`; } return `<svg aria-hidden="true"><path d="${d}"/></svg>`; }

const page = {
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
        <div class="printer"><button class="receipt" type="button" aria-label="${C.receipt.close}"><h2>${C.receipt.shop}</h2><div class="bill"></div><small>${C.receipt.close}</small><img class="stamp" src="${C.receipt.stamp || ART + 'stamp.webp'}" alt="" draggable="false"></button></div>
      </div>
      <div class="slip"><img class="tail" src="${ART}slip-tail.webp" alt="" draggable="false"><img class="paper" src="${ART}slip.webp" alt="" draggable="false"><div class="words" role="status"><p class="say"></p><p class="tip"></p></div>
        <div class="seam"><div>${z}<div class="run">${z}</div></div><span>0%</span></div><img class="cane" src="${C.deco.cane}" alt="" draggable="false"></div>
      <button class="btn next quiet" type="button">${C.skip}</button>`;
    for (const k in C.pad) root.style.setProperty('--' + k, C.pad[k] + 'px');
    const q = s => root.querySelector(s);
    $ = { root, head: q('header'), bag: q('.bag'), poster: q('.poster'), tag: q('.tag'), whole: q('.whole'), air: q('.air'), mitt: q('.mitt'), slip: q('.slip'), say: q('.say'), tip: q('.tip'), run: q('.run'), runSvg: q('.run svg'), pct: q('.seam span'), decos: [...root.querySelectorAll('.lights,.flake,.cane')], next: q('.next'), receipt: q('.receipt'), bill: q('.bill'), stamp: q('.stamp') };
    $.slip.addEventListener('click', () => { if (!held && !done && ['tap', 'hold', 'knead'].includes(phase)) { clearTimeout(hintIn.t); hintOn(); } });   // Tap the slip: demonstrate once more
    $.next.onclick = () => phase === 'lobby' ? show(true) : C.another ? another() : ctx.next();
    if (C.start) $.bag.addEventListener('click', () => { if (phase === 'lobby') show(true); });
    $.receipt.onclick = closeReceipt;
    $.bag.addEventListener('pointerdown', () => { if (phase !== 'load') return; $.tip.textContent = C.tips.early; if (!ctx.reduced) play($.poster, [{ transform: 'none' }, { transform: 'rotate(-2deg)' }, { transform: 'rotate(1.6deg)' }, { transform: 'none' }], { duration: 320 }); ctx.sound.chime(2350, .05); });
    // Round sticker: hold to squeeze the whole toy. New toy once finished. Retry after an error
    const w = $.whole, squeeze = d => { w.classList.toggle('on', d); if (d) { hintOff(); if (!done) $.tip.textContent = C.tips.grip; } else if (!done && phase === 'knead') $.tip.textContent = kneadTip(); tell('squeeze', { down: d }); }; let own = null, spent = false;
    w.addEventListener('pointerdown', e => { spent = false; if (e.button || w.disabled || w.dataset.kind !== 'whole') return; own = e.pointerId; try { w.setPointerCapture(own); } catch { /* Some browsers refuse */ } squeeze(true); });
    // If the toy is finished while the sticker is held, the sticker changes on the spot. Letting go must release the toy, and the click that follows does not count
    for (const t of ['pointerup', 'pointercancel', 'lostpointercapture']) w.addEventListener(t, e => { if (own !== e.pointerId) return; own = null; spent = w.dataset.kind !== 'whole'; squeeze(false); });
    w.addEventListener('contextmenu', e => e.preventDefault());
    w.addEventListener('click', e => {
      if (spent && e.detail) { spent = false; return; }
      if (w.dataset.kind === 'retry') return show();
      if (w.dataset.kind === 'renew') return again();
      if (e.detail === 0) { squeeze(true); after(320, () => squeeze(false)); }   // Keyboard
    });
    ctx.sound.onChange(v => tell('sound', { on: v }));
    draw(); new MutationObserver(() => { if (!C.another && played && ctx.stage.dataset.page === ctx.card.pages[0]) draw(); }).observe(ctx.stage, { attributes: true, attributeFilter: ['data-page'] });
    new ResizeObserver(() => { place(); if (mittOff) { hintOff(); hintIn(600); } }).observe($.bag);
  },
  enter() { ctx.sound.duck(true); C.start ? lobby() : show(true); },
  leave() { stopAll(); retire(650); ctx.sound.duck(false); },
  preload() { ctx.preload([`${ART}poster-${toy}.webp`]); fetchToy(toy).catch(() => {}); },
  /** The previous page is at rest: build the toy in the background now */
  warm() {
    if (warm || frame) return; const w = warm = { toy, f: null, ready: false };
    fetchToy(toy).then(files => { if (warm === w) w.f = build(files); }).catch(() => { if (warm === w) warm = null; });
  },
};
/** The game (card/play.js) opens with the toy hanging in its bag and a start button. That tap also unlocks the sound, and the toy is built meanwhile */
function lobby() {
  stopAll(); phase = 'lobby'; $.root.classList.add('lobby'); hideReceipt(); sticker('whole', true); unseam();
  $.poster.src = `${ART}poster-${toy}.webp`; $.poster.alt = C.poster(T().name); label();
  say(T().lines[0][1], C.start.tip, { now: true }); $.next.className = 'btn next'; $.next.textContent = C.start.button;
  if (!ctx.reduced) swing(120);
  page.warm(); ctx.preload(TOYS.map(t => `${ART}poster-${t}.webp`));
}
/** The game: this bag slides away and another toy comes down. All three have a turn before one returns. A second tap right after starting does not count */
function another() {
  if (phase === 'leaving' || performance.now() - shownAt < 700) return; phase = 'leaving'; closeReceipt(true); hintOff(); tell('pause');
  const go = () => { coming ||= pick(toy); before = toy; draw(); show(false); };
  if (ctx.reduced) return go();
  play($.tag, [{ opacity: 1 }, { opacity: 0 }], { duration: 160 });
  play($.bag, [{ transform: 'none' }, { transform: 'translateX(6%) rotate(2deg)', offset: .25, easing: 'cubic-bezier(.6,0,.9,.6)' }, { transform: 'translateX(-135%) rotate(-12deg)' }], { duration: 420 });
  after(430, go);
}
/** A fresh one of the same toy: receipt and scraps make room first, then the engine slides the old one out and the new one in */
function again() {
  if (!frame || phase === 'load' || phase === 'leaving' || phase === 'error') return; const g = $.receipt.classList.contains('on') ? 330 : 0; closeReceipt(true); hintOff();
  for (const b of $.air.querySelectorAll('.bit')) b.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 180, fill: 'forwards' });
  round++; done = printed = held = false; nudged = 0; phase = 'tap'; p = 0; last = null; lineI = edgeI = 0; unseam(); sticker('whole', true); onward(false);
  after(g, () => tell('renew', { round })); after(g + 700, () => sticker('whole'));
  if (!ctx.reduced) play($.tag, [{ opacity: 1 }, { opacity: 0, offset: .2 }, { opacity: 0, offset: .7 }, { opacity: 1 }], { duration: 620, delay: Math.max(0, g - 80), fill: 'none' });   // The small text leaves with the bag and returns with the new one
  say(T().lines[0][1], C.tips.tap, { now: true }); hintIn(2400 + g);
}
export default page;
