// Browser side of the one-person rule: asks /api/seat with its own random id. If there is no answer (offline or no server), the card opens
const KEY = 'xmas-card-me', LOOK = 'xmas-card-look', API = new URL('../api/seat', import.meta.url);
function me() {
  let id; try { id = localStorage.getItem(KEY); } catch { /* Private browsing */ }
  id ||= document.cookie.match(/(?:^|; )xmas-card-me=([\w-]+)/)?.[1] || [...crypto.getRandomValues(new Uint8Array(12))].map(b => b.toString(16).padStart(2, '0')).join('');
  try { localStorage.setItem(KEY, id); } catch { /* Same as above */ }
  document.cookie = `xmas-card-me=${id}; path=/; max-age=31536000; samesite=lax`;
  return id;
}
export async function mayOpen(id, open = false) {
  try {
    const r = await fetch(API, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ id, me: me(), open }), keepalive: open, signal: AbortSignal.timeout?.(8000) });
    return !r.ok || (await r.json()).ok !== false;
  } catch { return true; }
}
/** The preview button on the sender page: valid only in this tab, never takes the place of the friend */
export const look = code => { try { sessionStorage.setItem(LOOK, code); } catch { /* Same as above */ } };
export const looking = code => { try { return !!code && sessionStorage.getItem(LOOK) === code; } catch { return false; } };
