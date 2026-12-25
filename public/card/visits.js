// Counts visits with Vercel Web Analytics, on the real website only. One opening of the card is one view, however many pages are turned.
// A link code holds the names and the note, so it never goes into the statistics: every personal link is counted as /c, or /en/c for the English card
export function plain(url) { const u = new URL(url); const en = /^\/en(\/|$)/.test(u.pathname) ? '/en' : ''; return u.origin + (/^(\/en)?\/c(\/|$)/.test(u.pathname) || u.searchParams.has('c') ? en + '/c' : u.pathname); }

export function countVisits() {
  if (!/(^|\.)(techliker\.com|vercel\.app)$/.test(location.hostname)) return;
  window.va ||= (...a) => { (window.vaq ||= []).push(a); };
  window.va('beforeSend', e => ({ ...e, url: plain(e.url) }));
  document.head.append(Object.assign(document.createElement('script'), { src: '/_vercel/insights/script.js', defer: true }));
}
