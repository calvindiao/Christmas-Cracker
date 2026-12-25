// Names: packs who sends and who receives into the link. Shared by the browser, the sender page and api/card.js
// Links look like address/c/QWxpY2U, or address/en/c/QWxpY2U for the English card. Without a server, address/?c=QWxpY2U works too
const MAX = 20;   // Longest name: a Chinese character counts 2, a Latin letter 1, so 10 characters or 20 letters
export const NOTE = 60;   // Longest note, 30 Chinese characters
export const NOTE_EN = 120;   // Longest note in an English card, whose links start with /en
export const width = s => [...s].reduce((n, c) => n + (c > '\u2e7f' ? 2 : 1), 0);
export function cut(s, max = MAX) { let n = 0; return [...s].filter(c => (n += width(c)) <= max).join(''); }
/** Latin names next to Chinese characters get a space */
export const gap = s => (/[!-~\u00c0-\u024f]$/.test(s) ? ' ' : '');

export function clean(s, max = MAX) {
  return cut(String(s ?? '').normalize('NFC').replace(/[\p{Cc}\p{Zl}\p{Zp}\u202a-\u202e\u2066-\u2069]/gu, ' ').replace(/\s+/g, ' ').trim(), max).trim();
}
/** One line each: from, to, an empty line, note. The third line held an id in earlier links. It is ignored, so those links open for everyone too */
export function encode({ from, to, note } = {}, max = NOTE) {
  const text = [clean(from), clean(to), '', clean(note, max)].join('\n').trimEnd(); if (!text) return '';
  return btoa(String.fromCharCode(...new TextEncoder().encode(text))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}
export function decode(code, note = NOTE) {
  try {
    if (!code || code.length > 660) throw 0;   // The longest names and English note, at 3 bytes a letter, make 646 characters
    const bin = atob(code.replace(/-/g, '+').replace(/_/g, '/'));
    const [from, to, , said] = new TextDecoder('utf-8', { fatal: true }).decode(Uint8Array.from(bin, c => c.charCodeAt(0))).split('\n');
    return { from: clean(from), to: clean(to), note: clean(said, note) };
  } catch { return { from: '', to: '', note: '' }; }
}
export function codeOf({ pathname, search }) {
  return pathname.match(/\/c\/([\w-]+)\/?$/)?.[1] || new URLSearchParams(search).get('c') || '';
}
/** Title of the preview in chats, and of the page itself */
export function headline({ from, to }, en) {
  if (en) return from ? `${to ? to + ', ' : ''}${from} sent you a Christmas surprise` : to ? `${to}, a Christmas surprise is waiting for you` : 'A Christmas surprise for you';
  if (!from) return to ? `${to}，你有一份圣诞惊喜` : '你收到一份圣诞惊喜';
  return `${to ? to + '，' : ''}${from}${gap(from)}给你寄来一份圣诞惊喜`;
}
export const BLURB = '一份来自冬夜的礼物，点开拆拆看', BLURB_EN = 'A little gift from a snowy night. Tap to unwrap it';
