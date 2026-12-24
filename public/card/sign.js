// 署名：把「谁寄的、寄给谁」压进链接里。浏览器、写署名的页面和 api/card.js 共用这一份
// 链接长这样：网址/c/Q2hlbmhhbw。没有服务器的地方用 网址/?c=Q2hlbmhhbw 也认
const MAX = 20;   // 每个名字的长度上限：汉字算 2，英文字母算 1，也就是 10 个汉字或 20 个字母
export const NOTE = 60;   // 捎的一句话的上限，也就是 30 个汉字
export const width = s => [...s].reduce((n, c) => n + (c > '\u2e7f' ? 2 : 1), 0);
export function cut(s, max = MAX) { let n = 0; return [...s].filter(c => (n += width(c)) <= max).join(''); }
/** 名字挨着汉字时，英文名留一个空格 */
export const gap = s => (/[!-~\u00c0-\u024f]$/.test(s) ? ' ' : '');

export function clean(s, max = MAX) {
  return cut(String(s ?? '').normalize('NFC').replace(/[\p{Cc}\p{Zl}\p{Zp}\u202a-\u202e\u2066-\u2069]/gu, ' ').replace(/\s+/g, ' ').trim(), max).trim();
}
/** 专属号：有它的链接只认第一个拉响拉炮的人（见 api/seat.js），没有的谁都能看 */
export const isSeat = id => typeof id === 'string' && /^[\w-]{12}$/.test(id);
/** 「先看一眼」用的号：只在写署名的那个标签页里打得开，被复制走也没用 */
export const PEEK = 'just-looking';
export function encode({ from, to, id, note } = {}) {
  const text = [clean(from), clean(to), id || '', clean(note, NOTE)].join('\n').trimEnd(); if (!text) return '';
  return btoa(String.fromCharCode(...new TextEncoder().encode(text))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}
export function decode(code) {
  try {
    if (!code || code.length > 480) throw 0;
    const bin = atob(code.replace(/-/g, '+').replace(/_/g, '/'));
    const [from, to, id, note] = new TextDecoder('utf-8', { fatal: true }).decode(Uint8Array.from(bin, c => c.charCodeAt(0))).split('\n');
    return { from: clean(from), to: clean(to), id: isSeat(id) ? id : '', note: clean(note, NOTE) };
  } catch { return { from: '', to: '', id: '', note: '' }; }
}
export function codeOf({ pathname, search }) {
  return pathname.match(/\/c\/([\w-]+)\/?$/)?.[1] || new URLSearchParams(search).get('c') || '';
}
/** 聊天里小卡片的标题，也是网页标题 */
export function headline({ from, to }) {
  if (!from) return to ? `${to}，你有一份圣诞惊喜` : '你收到一份圣诞惊喜';
  return `${to ? to + '，' : ''}${from}${gap(from)}给你寄来一份圣诞惊喜`;
}
export const BLURB = '一份来自冬夜的礼物，点开拆拆看';
