// The sender page: enter names → get a link → send it. Names are only written into the link, they are not uploaded or stored on a server
// Links for one person carry an id and belong to whoever pulls the cracker first. Each send uses a new id, so two people never get the same link
import { BLURB, clean, cut, encode, gap, headline, NOTE, PEEK } from './sign.js';
import { look } from './seat.js';
import { save } from './save.js';
import qrcode from './lib/qrcode.js';

const $ = s => document.querySelector(s), from = $('#from'), to = $('#to'), note = $('#note'), form = $('#send form');
const KEY = 'xmas-card-from', root = new URL('../', import.meta.url);
try { from.value = localStorage.getItem(KEY) || ''; } catch { /* Private browsing */ }

const names = () => ({ from: clean(from.value), to: clean(to.value), note: clean(note.value, NOTE) });
const link = n => new URL('c/' + encode(n), root).href;
// Keeps an id ready in advance: copying and sharing must finish at the moment of the tap and cannot wait for the network
const RULE = { one: '一位朋友一条链接，转给别人就打不开', all: '群里谁都能打开，也能被转发出去' };
const WECHAT = '微信里发图片更稳，图上带二维码\n朋友长按图片就能打开';
/** After sending, tells the sender what to do next */
function sent(n) { const el = $('.tip'); el.classList.add('sent'); el.textContent = n.id ? `这条${n.to ? `是给${/^[!-~]/.test(n.to) ? ' ' : ''}${n.to}${gap(n.to)}的` : '只给一位朋友'}\n发下一位，改好名字再点一次` : '链接好了，发到群里吧'; }
const one = () => form.mode.value === 'one';
const local = () => btoa(String.fromCharCode(...crypto.getRandomValues(new Uint8Array(9)))).replace(/\+/g, '-').replace(/\//g, '_');
let spare = local();
const refill = () => { spare = local(); fetch(new URL('api/seat', root), { cache: 'no-store' }).then(r => r.json()).then(r => { if (r.id) spare = r.id; }).catch(() => {}); };
const peek = () => ({ ...names(), id: PEEK });
/** Takes a link that is ready to send */
function take() { const n = names(); if (one()) { n.id = spare; refill(); } return { ...n, url: link(n) }; }
function draw() {
  note.style.height = 'auto'; note.style.height = note.scrollHeight + 2 + 'px';   // Longer text gets another line
  const b = $('.bubble b'), text = headline(names().from ? names() : { from: '你的名字', to: names().to });
  if (b.textContent !== text) { b.textContent = text; b.classList.remove('new'); void b.offsetWidth; b.classList.add('new'); }
  $('.bubble small').textContent = BLURB;
  $('.tip').classList.remove('sent'); $('.tip').textContent = WECHAT;
  $('.rule').textContent = RULE[form.mode.value];
  if (names().from) { $('.bubble').href = link(peek()); form.classList.remove('need'); } else $('.bubble').removeAttribute('href');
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
for (const i of [from, to, note]) i.addEventListener('input', () => { const max = i === note ? NOTE : undefined; if (!i.composing && cut(i.value, max) !== i.value) i.value = cut(i.value, max); draw(); });
for (const i of [from, to, note]) { i.addEventListener('compositionstart', () => { i.composing = true; }); i.addEventListener('compositionend', () => { i.composing = false; i.dispatchEvent(new Event('input')); }); }
note.addEventListener('keydown', e => { if (e.key === 'Enter' && !e.isComposing) { e.preventDefault(); note.blur(); } });
form.addEventListener('submit', e => { e.preventDefault(); document.activeElement.blur(); });
$('#copy').onclick = e => ready() && copy(e.currentTarget);
$('#go').onclick = async e => {
  const btn = e.currentTarget; if (!ready()) return;
  const n = take();
  try { await navigator.share({ title: headline(n), url: n.url }); sent(n); } catch (err) { if (err.name !== 'AbortError') copy(btn, n); }
};

// ---------- Picture with a QR code ----------
const load = src => new Promise((ok, no) => { const i = new Image(); i.onload = () => ok(i); i.onerror = no; i.src = new URL(src, root).href; });
async function picture(n) {
  const W = 1080, H = 1440, cv = Object.assign(document.createElement('canvas'), { width: W, height: H }), c = cv.getContext('2d');
  const [bg, label] = await Promise.all([load('assets/share-tall.jpg'), load('assets/cracker-label.webp')]);
  const text = `${n.to ? `给 ${n.to}，` : ''}来自 ${n.from}`;
  await Promise.all([document.fonts.load('700 50px "Card Text"', text), document.fonts.load('50px "Card Name"', text)]).catch(() => {});
  c.drawImage(bg, 0, 0, W, H);
  c.drawImage(label, 90, 900, 900, 450);
  const qr = qrcode(0, 'M'); qr.addData(n.url); qr.make(); const k = qr.getModuleCount(), cell = Math.floor(300 / k), size = cell * k, x0 = 160, y0 = 900 + (450 - size) / 2;
  c.fillStyle = '#fff'; c.fillRect(x0 - 18, y0 - 18, size + 36, size + 36); c.fillStyle = '#3a211a';
  for (let y = 0; y < k; y++) for (let x = 0; x < k; x++) if (qr.isDark(y, x)) c.fillRect(x0 + x * cell, y0 + y * cell, cell, cell);
  const css = getComputedStyle(document.documentElement).getPropertyValue('--text'), x = x0 + size + 54, room = 930 - x;
  const lines = [...(n.to ? [[`给 ${n.to}`, 46, '#4a2c22']] : []), [`来自 ${n.from}`, 46, '#8f2620'], ['长按或扫一扫', 38, '#4a2c22'], ['拆开看看', 38, '#4a2c22']];
  let y = 1125 - (lines.length - 1) * 35 + 14;
  for (const [s, px, color] of lines) { let f = px; do { c.font = `700 ${f}px ${css}`; } while (c.measureText(s).width > room && --f > 22); c.fillStyle = color; c.fillText(s, x, y); y += 70; }
  return new Promise((ok, no) => cv.toBlob(b => b ? ok(b) : no(new Error('toBlob')), 'image/jpeg', .92));
}
$('#pic').onclick = async e => {
  const btn = e.currentTarget; if (!ready() || btn.disabled) return;
  btn.disabled = true;
  try {
    const n = take(), blob = await picture(n), r = await save(blob, `圣诞贺卡-${n.from}.jpg`);
    if (r === 'manual') { $('#hold img').src = URL.createObjectURL(blob); $('#hold').hidden = false; } else if (r === 'saved') say(btn, '图片好了');
    if (r !== 'declined') sent(n);
  } catch (err) { console.error(err); say(btn, '没存成，再点一次'); }
  btn.disabled = false;
};
$('#hold button').onclick = () => { $('#hold').hidden = true; URL.revokeObjectURL($('#hold img').src); };
for (const r of form.mode) r.addEventListener('change', draw);
$('.bubble').onclick = e => { if (ready()) look(encode(peek())); else e.preventDefault(); };
if (!navigator.share) { $('#go').hidden = true; $('#copy').classList.remove('soft'); }   // Computers have no share sheet, so copying the link is the main button
if (/MicroMessenger/i.test(navigator.userAgent)) { $('#go').hidden = true; $('#copy').classList.add('soft'); $('#pic').classList.remove('soft'); $('.row').before($('#pic')); }   // Opened in WeChat: sending a picture is most reliable, so the picture is the main button
refill(); draw();
