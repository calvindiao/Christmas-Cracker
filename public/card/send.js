// The sender page: enter names → get a link → send it. Names are only written into the link, they are not uploaded or stored on a server
// A link can be opened by anyone, as often as they like
import { BLURB, BLURB_EN, clean, cut, encode, gap, headline, NOTE, NOTE_EN } from './sign.js';
import { save } from './save.js';
import { countVisits } from './visits.js';
import qrcode from './lib/qrcode.js';

const $ = s => document.querySelector(s), from = $('#from'), to = $('#to'), note = $('#note'), form = $('#send form');
const KEY = 'xmas-card-from', root = new URL('../', import.meta.url);
try { from.value = localStorage.getItem(KEY) || ''; } catch { /* Private browsing */ }

let en = false;   // Whether the card itself is in English. This page stays Chinese
const noteMax = () => (en ? NOTE_EN : NOTE);
const names = () => ({ from: clean(from.value), to: clean(to.value), note: clean(note.value, noteMax()) });
const link = n => new URL((en ? 'en/c/' : 'c/') + encode(n, noteMax()), root).href;
const WECHAT = '微信里发图片更稳，图上带二维码\n朋友长按图片就能打开';
/** After sending, tells the sender what to do next */
function sent(n) { const el = $('.tip'); el.classList.add('sent'); el.textContent = n.to ? `这条是给${/^[!-~]/.test(n.to) ? ' ' : ''}${n.to}${gap(n.to)}的\n发下一位，改好名字再点一次` : '链接好了，发给朋友或群里都行'; }
/** Takes a link that is ready to send */
function take() { const n = names(); return { ...n, url: link(n) }; }
function draw() {
  note.style.height = 'auto'; note.style.height = note.scrollHeight + 2 + 'px';   // Longer text gets another line
  const b = $('.bubble b'), text = headline(names().from ? names() : { from: en ? 'Your name' : '你的名字', to: names().to }, en);
  if (b.textContent !== text) { b.textContent = text; b.classList.remove('new'); void b.offsetWidth; b.classList.add('new'); }
  $('.bubble small').textContent = en ? BLURB_EN : BLURB;
  $('.tip').classList.remove('sent'); $('.tip').textContent = WECHAT;
  if (names().from) { $('.bubble').href = link(names()); form.classList.remove('need'); } else $('.bubble').removeAttribute('href');
}
/** Ask for a name first if there is none */
function ready() {
  const ok = !!names().from; form.classList.toggle('need', !ok); if (!ok) { from.focus(); return false; }
  try { localStorage.setItem(KEY, names().from); } catch { /* Same as above */ }
  return true;
}
let sayT = 0;
function say(btn, text) { const was = btn.dataset.text ||= btn.textContent; btn.textContent = text; clearTimeout(sayT); sayT = setTimeout(() => { btn.textContent = was; }, 1800); }
async function copy(btn, n = take()) {
  const { url } = n;
  try { await navigator.clipboard.writeText(url); }
  catch {   // Some in-app browsers refuse access to the clipboard
    const t = document.createElement('textarea'); t.value = url; t.style.cssText = 'position:fixed;opacity:0;font-size:16px;user-select:text;-webkit-user-select:text'; document.body.append(t); t.select(); t.setSelectionRange(0, 999);
    const ok = document.execCommand('copy'); t.remove(); if (!ok) { prompt('长按复制这条链接', url); return; }
  }
  say(btn, '复制好了'); sent(n);
}
for (const i of [from, to, note]) i.addEventListener('input', () => { const max = i === note ? noteMax() : undefined; if (!i.composing && cut(i.value, max) !== i.value) i.value = cut(i.value, max); draw(); });
for (const i of [from, to, note]) { i.addEventListener('compositionstart', () => { i.composing = true; }); i.addEventListener('compositionend', () => { i.composing = false; i.dispatchEvent(new Event('input')); }); }
const langs = [...document.querySelectorAll('.lang button')];
let long = '';
function speak(v) {
  en = v; langs.forEach((b, i) => { b.setAttribute('aria-checked', !!i === en); b.tabIndex = !!i === en ? 0 : -1; });
  const short = cut(note.value, noteMax());
  if (short !== note.value) { long = note.value; note.value = short; } else if (en && long && note.value === cut(long, NOTE)) note.value = long;   // Switching there and back does not lose the end of a longer note
  $('#send').classList.toggle('en', en); if (en) english().catch(() => {});
  draw();
}
langs.forEach((b, i) => { b.onclick = () => speak(!!i); b.onkeydown = e => { if (/^Arrow/.test(e.key)) { e.preventDefault(); speak(!i); langs[+en].focus(); } }; });
note.addEventListener('keydown', e => { if (e.key === 'Enter' && !e.isComposing) { e.preventDefault(); note.blur(); } });
form.addEventListener('submit', e => { e.preventDefault(); document.activeElement.blur(); });
$('#copy').onclick = e => ready() && copy(e.currentTarget);
$('#go').onclick = async e => {
  const btn = e.currentTarget; if (!ready()) return;
  const n = take();
  try { await navigator.share({ title: headline(n, en), url: n.url }); sent(n); } catch (err) { if (err.name !== 'AbortError') copy(btn, n); }
};

// ---------- Picture with a QR code ----------
const load = src => new Promise((ok, no) => { const i = new Image(); i.onload = () => ok(i); i.onerror = no; i.src = new URL(src, root).href; });
/** The font of the English card, fetched only when it is needed. It has the accents that the Chinese fonts lack */
let latin;
const english = () => latin ||= new FontFace('Card English', `url(${new URL('./fonts/en-text.woff2', import.meta.url).href})`, { weight: '400 700' }).load().then(f => document.fonts.add(f), e => { latin = null; throw e; });
async function picture(n) {
  const W = 1080, H = 1440, cv = Object.assign(document.createElement('canvas'), { width: W, height: H }), c = cv.getContext('2d');
  const [bg, label] = await Promise.all([load('assets/share-tall.jpg'), load('assets/cracker-label.webp')]);
  const words = en ? { to: `For ${n.to}`, from: `From ${n.from}`, how: ['Scan me, or press', 'and hold to open'] } : { to: `给 ${n.to}`, from: `来自 ${n.from}`, how: ['长按或扫一扫', '拆开看看'] }, text = Object.values(words).join('');
  await Promise.all([document.fonts.load('700 50px "Card Text"', text), document.fonts.load('50px "Card Name"', text), ...(en ? [english().catch(() => {})] : [])]).catch(() => {});
  c.drawImage(bg, 0, 0, W, H);
  c.drawImage(label, 90, 900, 900, 450);
  const qr = qrcode(0, 'M'); qr.addData(n.url); qr.make(); const k = qr.getModuleCount(), cell = Math.floor(300 / k), size = cell * k, x0 = 160, y0 = 900 + (450 - size) / 2;
  c.fillStyle = '#fff'; c.fillRect(x0 - 18, y0 - 18, size + 36, size + 36); c.fillStyle = '#3a211a';
  for (let y = 0; y < k; y++) for (let x = 0; x < k; x++) if (qr.isDark(y, x)) c.fillRect(x0 + x * cell, y0 + y * cell, cell, cell);
  const css = (en ? '"Card English",' : '') + getComputedStyle(document.documentElement).getPropertyValue('--text'), x = x0 + size + 54, room = 930 - x;
  const lines = [...(n.to ? [[words.to, 46, '#4a2c22']] : []), [words.from, 46, '#8f2620'], ...words.how.map(s => [s, 38, '#4a2c22'])];
  let y = 1125 - (lines.length - 1) * 35 + 14;
  for (const [s, px, color] of lines) { let f = px; do { c.font = `700 ${f}px ${css}`; } while (c.measureText(s).width > room && --f > 22); c.fillStyle = color; c.fillText(s, x, y); y += 70; }
  return new Promise((ok, no) => cv.toBlob(b => b ? ok(b) : no(new Error('toBlob')), 'image/jpeg', .92));
}
$('#pic').onclick = async e => {
  const btn = e.currentTarget; if (!ready() || btn.disabled) return;
  btn.disabled = true;
  try {
    const n = take(), blob = await picture(n), r = await save(blob, en ? `Christmas card - ${n.from}.jpg` : `圣诞贺卡-${n.from}.jpg`);
    if (r === 'manual') { $('#hold img').src = URL.createObjectURL(blob); $('#hold').hidden = false; } else if (r === 'saved') say(btn, '图片好了');
    if (r !== 'declined') sent(n);
  } catch (err) { console.error(err); say(btn, '没存成，再点一次'); }
  btn.disabled = false;
};
$('#hold button').onclick = () => { $('#hold').hidden = true; URL.revokeObjectURL($('#hold img').src); };
$('.bubble').onclick = e => { if (!ready()) e.preventDefault(); };
if (!navigator.share) { $('#go').hidden = true; $('#copy').classList.remove('soft'); }   // Computers have no share sheet, so copying the link is the main button
if (/MicroMessenger/i.test(navigator.userAgent)) { $('#go').hidden = true; $('#copy').classList.add('soft'); $('#pic').classList.remove('soft'); $('.row').before($('#pic')); }   // Opened in WeChat: sending a picture is most reliable, so the picture is the main button
draw();
countVisits();
