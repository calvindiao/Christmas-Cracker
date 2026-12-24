// 防转发的浏览器这一半：带着自己的随机号去问 /api/seat。问不到（断网、没有服务器）一律放行
const KEY = 'xmas-card-me', LOOK = 'xmas-card-look', API = new URL('../api/seat', import.meta.url);
function me() {
  let id; try { id = localStorage.getItem(KEY); } catch { /* 隐私模式 */ }
  id ||= document.cookie.match(/(?:^|; )xmas-card-me=([\w-]+)/)?.[1] || [...crypto.getRandomValues(new Uint8Array(12))].map(b => b.toString(16).padStart(2, '0')).join('');
  try { localStorage.setItem(KEY, id); } catch { /* 同上 */ }
  document.cookie = `xmas-card-me=${id}; path=/; max-age=31536000; samesite=lax`;
  return id;
}
export async function mayOpen(id, open = false) {
  try {
    const r = await fetch(API, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ id, me: me(), open }), keepalive: open, signal: AbortSignal.timeout?.(8000) });
    return !r.ok || (await r.json()).ok !== false;
  } catch { return true; }
}
/** 写署名的页面点「先看一眼」：只在这个标签页里有效，不占朋友的位置 */
export const look = code => { try { sessionStorage.setItem(LOOK, code); } catch { /* 同上 */ } };
export const looking = code => { try { return !!code && sessionStorage.getItem(LOOK) === code; } catch { return false; } };
